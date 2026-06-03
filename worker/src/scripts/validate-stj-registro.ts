import fs from "node:fs";
import path from "node:path";
import { parseExcelRows } from "../services/excel.js";
import { collectStjDecisionDocuments } from "../services/stj-decision-documents.js";
import type { ImportedRowRaw } from "../types.js";

const limit = Number(process.argv[2] ?? 50);
const inputPath = process.argv[3] ?? path.resolve("docs", "LAI___0392772025_1.xlsx");
const outputPath = path.resolve("docs", `stj_registro_validation_${limit}.json`);

const toImportedRow = (parsed: { rowNumber: number; rawData: Record<string, string> }, index: number): ImportedRowRaw => ({
  id: `tmp-${index + 1}`,
  batch_id: "validation",
  row_number: parsed.rowNumber,
  registro: parsed.rawData.REGISTRO || null,
  classe: parsed.rawData.CLASSE || null,
  numero: parsed.rawData.NUMERO || null,
  nr_peticao: parsed.rawData.NR_PETICAO || null,
  peticao: parsed.rawData.PETICAO || null,
  segredo_justica: parsed.rawData.SEGREDO_JUSTICA || null,
  assunto_principal: parsed.rawData.ASSUNTO_PRINCIPAL || null,
  assunto_complementar: parsed.rawData.ASSUNTO_COMPLEMENTAR || null,
  oj: parsed.rawData.OJ || null,
  ministro: parsed.rawData.MINISTRO || null,
  dt_recebimento: parsed.rawData.DT_RECEBIMENTO || null,
  dt_publicacao_decisao: parsed.rawData.DT_PUBLICACAO_DECISAO || null,
  teor_decisao: parsed.rawData.TEOR_DECISAO || null,
  tipo_despacho: parsed.rawData.TIPO_DESPACHO || null,
  tipo_decisao: parsed.rawData.TIPO_DECISAO || null,
  documento_decisao_raw: parsed.rawData.DOCUMENTO_DECISAO || null,
  raw_data: parsed.rawData,
  status: "pending",
});

async function main() {
  const buffer = fs.readFileSync(inputPath);
  const parsedRows = parseExcelRows(buffer, limit);
  const results = [] as unknown[];

  for (const [index, parsed] of parsedRows.entries()) {
    const row = toImportedRow(parsed, index);
    const documents = await collectStjDecisionDocuments(row);
    results.push({
      input: {
        row_number: row.row_number,
        registro: row.registro,
        classe: row.classe,
        numero: row.numero,
        peticao: row.peticao,
        ministro: row.ministro,
        dt_publicacao_decisao: row.dt_publicacao_decisao,
      },
      documents,
    });
    console.log(`${index + 1}/${parsedRows.length} ${row.registro} -> ${documents.length} documento(s)`);
  }

  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), "utf-8");
  console.log(`Saved validation output to ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
