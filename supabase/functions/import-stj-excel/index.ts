import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";
import { unzipSync } from "fflate";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 50;
const IMPORTS_BUCKET = Deno.env.get("IMPORTS_BUCKET") ?? "imports";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const REQUIRED_HEADERS = [
  "REGISTRO",
  "CLASSE",
  "NUMERO",
  "PETICAO",
  "MINISTRO",
  "DOCUMENTO_DECISAO",
] as const;

type HeaderMap = {
  headerRowNumber: number;
  indexes: number[];
  headers: string[];
};

type RawRowInsert = {
  batch_id: string;
  row_number: number;
  registro: string | null;
  classe: string | null;
  numero: string | null;
  nr_peticao: string | null;
  peticao: string | null;
  segredo_justica: string | null;
  assunto_principal: string | null;
  assunto_complementar: string | null;
  oj: string | null;
  ministro: string | null;
  dt_recebimento: string | null;
  dt_publicacao_decisao: string | null;
  teor_decisao: string | null;
  tipo_despacho: string | null;
  tipo_decisao: string | null;
  documento_decisao_raw: string | null;
  raw_data: Record<string, string>;
  status: "pending";
};

type ParsedWorkbook = {
  firstSheetName: string;
  rows: unknown[][];
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function normalizeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toString();
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return String(value).trim();
}

function decodeXml(bytes: Uint8Array | undefined): string {
  if (!bytes) return "";
  return new TextDecoder("utf-8").decode(bytes);
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function columnLettersToIndex(reference: string): number {
  const letters = reference.replace(/\d+/g, "").toUpperCase();
  let index = 0;

  for (const letter of letters) {
    index = index * 26 + (letter.charCodeAt(0) - 64);
  }

  return index - 1;
}

function extractSharedStrings(sharedStringsXml: string): string[] {
  if (!sharedStringsXml) return [];

  const sharedStrings: string[] = [];
  const stringRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;

  for (const match of sharedStringsXml.matchAll(stringRegex)) {
    const rawItem = match[1] ?? "";
    const fragments = [...rawItem.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((fragment) => decodeXmlEntities(fragment[1] ?? ""));
    sharedStrings.push(fragments.join(""));
  }

  return sharedStrings;
}

function extractFirstSheetName(workbookXml: string): { sheetName: string; relationshipId: string } {
  const sheetMatch = workbookXml.match(/<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/i);

  if (!sheetMatch) {
    throw new Error("Nao foi possivel identificar a primeira aba do Excel.");
  }

  return {
    sheetName: decodeXmlEntities(sheetMatch[1] ?? "Plan1"),
    relationshipId: sheetMatch[2] ?? "",
  };
}

function extractSheetTarget(relsXml: string, relationshipId: string): string {
  for (const relMatch of relsXml.matchAll(/<Relationship\b([^>]*)\/>/gi)) {
    const attributes = relMatch[1] ?? "";
    const id = attributes.match(/\bId="([^"]+)"/i)?.[1] ?? "";
    if (id !== relationshipId) continue;

    const targetValue = attributes.match(/\bTarget="([^"]+)"/i)?.[1] ?? "";
    if (!targetValue) break;

    const target = targetValue.replace(/^\//, "");
    return target.startsWith("xl/") ? target : `xl/${target}`;
  }

  throw new Error("Nao foi possivel identificar o arquivo XML da aba principal.");
}

function extractCellValue(cellXml: string, sharedStrings: string[]): string {
  const typeMatch = cellXml.match(/\bt="([^"]+)"/i);
  const cellType = typeMatch?.[1] ?? "";

  if (cellType === "inlineStr") {
    const inlineParts = [...cellXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((match) => decodeXmlEntities(match[1] ?? ""));
    return inlineParts.join("");
  }

  const valueMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/i);
  const rawValue = valueMatch?.[1] ?? "";

  if (cellType === "s") {
    const sharedStringIndex = Number(rawValue);
    return Number.isInteger(sharedStringIndex) ? sharedStrings[sharedStringIndex] ?? "" : "";
  }

  return decodeXmlEntities(rawValue);
}

function parseSheetRows(sheetXml: string, sharedStrings: string[], maxRowsToParse: number): unknown[][] {
  const rows: unknown[][] = [];
  const rowRegex = /<row\b[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g;

  for (const rowMatch of sheetXml.matchAll(rowRegex)) {
    const rowNumber = Number(rowMatch[1] ?? 0);
    if (!rowNumber) continue;

    const rowBody = rowMatch[2] ?? "";
    const row: unknown[] = [];
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g;

    for (const cellMatch of rowBody.matchAll(cellRegex)) {
      const cellAttributes = cellMatch[1] ?? cellMatch[3] ?? "";
      const referenceMatch = cellAttributes.match(/\br="([A-Z]+\d+)"/i);
      if (!referenceMatch?.[1]) continue;

      const columnIndex = columnLettersToIndex(referenceMatch[1]);
      const fullCellXml = cellMatch[0] ?? "";
      row[columnIndex] = extractCellValue(fullCellXml, sharedStrings);
    }

    rows[rowNumber - 1] = row;

    if (rowNumber >= maxRowsToParse) {
      break;
    }
  }

  return rows;
}

function parseWorkbook(workbookBuffer: ArrayBuffer, maxRowsToParse: number): ParsedWorkbook {
  const files = unzipSync(new Uint8Array(workbookBuffer));
  const workbookXml = decodeXml(files["xl/workbook.xml"]);
  const relsXml = decodeXml(files["xl/_rels/workbook.xml.rels"]);

  if (!workbookXml || !relsXml) {
    throw new Error("Estrutura XLSX invalida ou incompleta.");
  }

  const { sheetName, relationshipId } = extractFirstSheetName(workbookXml);
  const sheetTarget = extractSheetTarget(relsXml, relationshipId);
  const sheetXml = decodeXml(files[sheetTarget]);
  const sharedStringsXml = decodeXml(files["xl/sharedStrings.xml"]);

  if (!sheetXml) {
    throw new Error("Nao foi possivel ler o conteudo da primeira aba do Excel.");
  }

  const sharedStrings = extractSharedStrings(sharedStringsXml);
  const rows = parseSheetRows(sheetXml, sharedStrings, maxRowsToParse);

  return {
    firstSheetName: sheetName,
    rows,
  };
}

function normalizeHeader(value: unknown): string {
  return normalizeCell(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

function clampLimit(limitValue: FormDataEntryValue | null): number {
  const parsed = Number(limitValue ?? DEFAULT_LIMIT);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.trunc(parsed), MAX_LIMIT);
}

function findHeaderMap(sheetRows: unknown[][]): HeaderMap {
  for (let rowIndex = 0; rowIndex < Math.min(sheetRows.length, 30); rowIndex += 1) {
    const row = sheetRows[rowIndex] ?? [];
    const indexes: number[] = [];
    const headers: string[] = [];

    row.forEach((cell, index) => {
      const normalized = normalizeHeader(cell);
      if (normalized) {
        indexes.push(index);
        headers.push(normalized);
      }
    });

    if (!headers.length) continue;
    const hasRequiredHeaders = REQUIRED_HEADERS.every((requiredHeader) => headers.includes(requiredHeader));
    if (hasRequiredHeaders) {
      return {
        headerRowNumber: rowIndex + 1,
        indexes,
        headers,
      };
    }
  }

  throw new Error("Nao foi possivel localizar o cabecalho esperado no Excel.");
}

function rowToObject(row: unknown[], headerMap: HeaderMap): Record<string, string> {
  return headerMap.headers.reduce<Record<string, string>>((accumulator, header, position) => {
    const columnIndex = headerMap.indexes[position];
    accumulator[header] = normalizeCell(row[columnIndex]);
    return accumulator;
  }, {});
}

function isMeaningfulRow(rowObject: Record<string, string>): boolean {
  return Object.values(rowObject).some((value) => value.length > 0);
}

function toNullable(value: string | undefined): string | null {
  if (!value) return null;
  return value;
}

function buildRawRowInsert(batchId: string, rowNumber: number, rowObject: Record<string, string>): RawRowInsert {
  return {
    batch_id: batchId,
    row_number: rowNumber,
    registro: toNullable(rowObject.REGISTRO),
    classe: toNullable(rowObject.CLASSE),
    numero: toNullable(rowObject.NUMERO),
    nr_peticao: toNullable(rowObject.NR_PETICAO),
    peticao: toNullable(rowObject.PETICAO),
    segredo_justica: toNullable(rowObject.SEGREDO_JUSTICA),
    assunto_principal: toNullable(rowObject.ASSUNTO_PRINCIPAL),
    assunto_complementar: toNullable(rowObject.ASSUNTO_COMPLEMENTAR),
    oj: toNullable(rowObject.OJ),
    ministro: toNullable(rowObject.MINISTRO),
    dt_recebimento: toNullable(rowObject.DT_RECEBIMENTO),
    dt_publicacao_decisao: toNullable(rowObject.DT_PUBLICACAO_DECISAO),
    teor_decisao: toNullable(rowObject.TEOR_DECISAO),
    tipo_despacho: toNullable(rowObject.TIPO_DESPACHO),
    tipo_decisao: toNullable(rowObject.TIPO_DECISAO),
    documento_decisao_raw: toNullable(rowObject.DOCUMENTO_DECISAO),
    raw_data: rowObject,
    status: "pending",
  };
}

function buildFilePath(batchId: string, originalFileName: string): string {
  const safeName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `stj-excel/${batchId}/${safeName}`;
}

function getSupabaseAdmin() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY nao configurados na function.");
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Metodo nao suportado." }, 405);
  }

  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File)) {
      return jsonResponse({ error: "Envie o arquivo no campo 'file'." }, 400);
    }

    if (!fileEntry.name.toLowerCase().endsWith(".xlsx")) {
      return jsonResponse({ error: "Apenas arquivos .xlsx sao aceitos nesta versao." }, 400);
    }

    const requestedLimit = clampLimit(formData.get("limit"));
    const supabase = getSupabaseAdmin();
    const batchId = crypto.randomUUID();
    const filePath = buildFilePath(batchId, fileEntry.name);

    const workbookBuffer = await fileEntry.arrayBuffer();
    const { firstSheetName, rows: sheetRows } = parseWorkbook(workbookBuffer, requestedLimit + 40);

    const headerMap = findHeaderMap(sheetRows);
    const rawRows: RawRowInsert[] = [];

    for (let rowIndex = headerMap.headerRowNumber; rowIndex < sheetRows.length; rowIndex += 1) {
      const row = sheetRows[rowIndex] ?? [];
      const rowObject = rowToObject(row, headerMap);
      if (!isMeaningfulRow(rowObject)) continue;

      rawRows.push(buildRawRowInsert(batchId, rowIndex + 1, rowObject));

      if (rawRows.length >= requestedLimit) {
        break;
      }
    }

    if (!rawRows.length) {
      return jsonResponse({ error: "Nenhuma linha util foi encontrada apos o cabecalho." }, 400);
    }

    const { error: uploadError } = await supabase.storage
      .from(IMPORTS_BUCKET)
      .upload(filePath, fileEntry, {
        contentType: fileEntry.type || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Falha ao salvar arquivo no Storage: ${uploadError.message}`);
    }

    const { error: batchError } = await supabase.from("imported_batches").insert({
      id: batchId,
      file_name: fileEntry.name,
      file_path: filePath,
      requested_limit: requestedLimit,
      imported_rows_count: rawRows.length,
      processing_version: "v1",
      status: "uploaded",
    });

    if (batchError) {
      throw new Error(`Falha ao criar batch: ${batchError.message}`);
    }

    const { error: rowsError } = await supabase.from("imported_rows_raw").insert(rawRows);

    if (rowsError) {
      await supabase.from("imported_batches").update({
        status: "failed",
        error_message: rowsError.message,
      }).eq("id", batchId);

      throw new Error(`Falha ao inserir linhas brutas: ${rowsError.message}`);
    }

    return jsonResponse({
      batch_id: batchId,
      file_name: fileEntry.name,
      file_path: filePath,
      sheet_name: firstSheetName,
      header_row_number: headerMap.headerRowNumber,
      rows_imported: rawRows.length,
      requested_limit: requestedLimit,
      status: "uploaded",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado ao importar Excel.";
    return jsonResponse({ error: message }, 500);
  }
});
