import * as XLSX from "xlsx";

const REQUIRED_HEADERS = ["REGISTRO", "CLASSE", "NUMERO", "PETICAO", "MINISTRO", "DOCUMENTO_DECISAO"];

export type ParsedExcelRow = {
  rowNumber: number;
  rawData: Record<string, string>;
};

const normalizeCell = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toString();
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return String(value).trim();
};

const normalizeHeader = (value: unknown): string =>
  normalizeCell(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

const findHeader = (rows: unknown[][]) => {
  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 30); rowIndex += 1) {
    const row = rows[rowIndex] ?? [];
    const indexes: number[] = [];
    const headers: string[] = [];
    row.forEach((cell, index) => {
      const normalized = normalizeHeader(cell);
      if (normalized) {
        headers.push(normalized);
        indexes.push(index);
      }
    });
    if (REQUIRED_HEADERS.every((header) => headers.includes(header))) {
      return { headerRowNumber: rowIndex + 1, indexes, headers };
    }
  }
  throw new Error("Cabecalho esperado nao encontrado no Excel.");
};

const rowToObject = (row: unknown[], headers: string[], indexes: number[]) =>
  headers.reduce<Record<string, string>>((acc, header, idx) => {
    acc[header] = normalizeCell(row[indexes[idx]]);
    return acc;
  }, {});

export const parseExcelRows = (buffer: Buffer, limit: number): ParsedExcelRow[] => {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
    dense: true,
    sheetRows: limit + 40,
    cellFormula: false,
    cellHTML: false,
  });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("Nenhuma aba encontrada no Excel.");

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: false,
  });

  const header = findHeader(rows);
  const parsedRows: ParsedExcelRow[] = [];

  for (let rowIndex = header.headerRowNumber; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex] ?? [];
    const rawData = rowToObject(row, header.headers, header.indexes);
    if (!Object.values(rawData).some((value) => value.length > 0)) continue;

    parsedRows.push({ rowNumber: rowIndex + 1, rawData });
    if (parsedRows.length >= limit) break;
  }

  return parsedRows;
};
