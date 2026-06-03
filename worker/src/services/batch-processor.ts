import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { supabaseAdmin } from "../lib/supabase.js";
import type { ExtractionInsert, ImportedBatch, ImportedRowRaw, StjDecisionDocument, StjDecisionDocumentInsert, StjLookupResult } from "../types.js";
import { parseExcelRows } from "./excel.js";
import { extractFromRow } from "./extractor.js";
import { downloadBatchFile } from "./storage.js";
import { collectStjDecisionDocuments } from "./stj-decision-documents.js";
import { lookupTjpr } from "./tjpr-connector.js";

const toNullable = (value: string | undefined): string | null => (value && value.length ? value : null);

const parsedRowToRawInsert = (batchId: string, parsedRow: { rowNumber: number; rawData: Record<string, string> }) => ({
  batch_id: batchId,
  row_number: parsedRow.rowNumber,
  registro: toNullable(parsedRow.rawData.REGISTRO),
  classe: toNullable(parsedRow.rawData.CLASSE),
  numero: toNullable(parsedRow.rawData.NUMERO),
  nr_peticao: toNullable(parsedRow.rawData.NR_PETICAO),
  peticao: toNullable(parsedRow.rawData.PETICAO),
  segredo_justica: toNullable(parsedRow.rawData.SEGREDO_JUSTICA),
  assunto_principal: toNullable(parsedRow.rawData.ASSUNTO_PRINCIPAL),
  assunto_complementar: toNullable(parsedRow.rawData.ASSUNTO_COMPLEMENTAR),
  oj: toNullable(parsedRow.rawData.OJ),
  ministro: toNullable(parsedRow.rawData.MINISTRO),
  dt_recebimento: toNullable(parsedRow.rawData.DT_RECEBIMENTO),
  dt_publicacao_decisao: toNullable(parsedRow.rawData.DT_PUBLICACAO_DECISAO),
  teor_decisao: toNullable(parsedRow.rawData.TEOR_DECISAO),
  tipo_despacho: toNullable(parsedRow.rawData.TIPO_DESPACHO),
  tipo_decisao: toNullable(parsedRow.rawData.TIPO_DECISAO),
  documento_decisao_raw: toNullable(parsedRow.rawData.DOCUMENTO_DECISAO),
  raw_data: parsedRow.rawData,
  status: "pending",
});

export const fetchNextBatch = async (): Promise<ImportedBatch | null> => {
  const { data, error } = await supabaseAdmin
    .from("imported_batches")
    .select("*")
    .eq("status", "uploaded")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch next batch: ${error.message}`);
  return data as ImportedBatch | null;
};

const ensureRawRows = async (batch: ImportedBatch): Promise<ImportedRowRaw[]> => {
  const { data: existingRows, error: selectError } = await supabaseAdmin
    .from("imported_rows_raw")
    .select("*")
    .eq("batch_id", batch.id)
    .order("row_number", { ascending: true });

  if (selectError) throw new Error(`Failed to fetch raw rows: ${selectError.message}`);
  if (existingRows && existingRows.length > 0) return existingRows as ImportedRowRaw[];

  logger.info("No raw rows found for batch, parsing file from storage", { batchId: batch.id, filePath: batch.file_path });
  const fileBuffer = await downloadBatchFile(batch.file_path);
  const parsedRows = parseExcelRows(fileBuffer, Math.min(batch.requested_limit || config.maxBatchRows, config.maxBatchRows));
  const inserts = parsedRows.map((row) => parsedRowToRawInsert(batch.id, row));

  const { error: insertError } = await supabaseAdmin.from("imported_rows_raw").insert(inserts);
  if (insertError) throw new Error(`Failed to insert parsed raw rows: ${insertError.message}`);

  const { data: refreshedRows, error: refreshError } = await supabaseAdmin
    .from("imported_rows_raw")
    .select("*")
    .eq("batch_id", batch.id)
    .order("row_number", { ascending: true });

  if (refreshError) throw new Error(`Failed to refetch raw rows: ${refreshError.message}`);

  await supabaseAdmin
    .from("imported_batches")
    .update({ imported_rows_count: refreshedRows?.length ?? 0 })
    .eq("id", batch.id);

  return (refreshedRows ?? []) as ImportedRowRaw[];
};

const persistExtractions = async (extractions: ExtractionInsert[]) => {
  const { error } = await supabaseAdmin.from("stj_row_extractions").upsert(extractions, { onConflict: "raw_row_id" });
  if (error) throw new Error(`Failed to upsert extractions: ${error.message}`);
};

const loadExistingDecisionDocumentsByRegistro = async (registro: string | null): Promise<StjDecisionDocument[]> => {
  if (!registro) return [];

  const { data, error } = await supabaseAdmin
    .from("stj_decision_documents")
    .select("registro, classe, numero, source_type, document_kind, title, result_url, document_url, publication_date, document_sequencial, peticao_numero, retrieval_status, signatory, decision_excerpt, full_text, metadata")
    .eq("registro", registro)
    .eq("source_type", "monocraticas")
    .order("publication_date", { ascending: false });

  if (error) throw new Error(`Failed to load existing decision documents for registro ${registro}: ${error.message}`);

  return (data ?? []).map((item) => ({
    registro: item.registro,
    classe: item.classe,
    numero: item.numero,
    sourceType: item.source_type,
    documentKind: item.document_kind,
    title: item.title,
    resultUrl: item.result_url,
    documentUrl: item.document_url,
    publicationDate: item.publication_date,
    documentSequencial: item.document_sequencial,
    peticaoNumero: item.peticao_numero,
    retrievalStatus: item.retrieval_status,
    signatory: item.signatory,
    decisionExcerpt: item.decision_excerpt,
    fullText: item.full_text,
    metadata: item.metadata ?? {},
  })) as StjDecisionDocument[];
};

const toDecisionDocumentInsert = (row: ImportedRowRaw, document: StjDecisionDocument): StjDecisionDocumentInsert => ({
  batch_id: row.batch_id,
  raw_row_id: row.id,
  registro: document.registro,
  classe: document.classe,
  numero: document.numero,
  source_type: document.sourceType,
  document_kind: document.documentKind,
  title: document.title,
  result_url: document.resultUrl,
  document_url: document.documentUrl,
  publication_date: document.publicationDate,
  document_sequencial: document.documentSequencial,
  peticao_numero: document.peticaoNumero,
  retrieval_status: document.retrievalStatus,
  signatory: document.signatory,
  decision_excerpt: document.decisionExcerpt,
  full_text: document.fullText,
  metadata: document.metadata,
});

const persistDecisionDocuments = async (documents: StjDecisionDocumentInsert[]) => {
  if (!documents.length) return;
  const registros = [...new Set(documents.map((document) => document.registro))];
  const { data: existingDocs, error: existingError } = await supabaseAdmin
    .from("stj_decision_documents")
    .select("registro, document_url")
    .in("registro", registros);

  if (existingError) throw new Error(`Failed to load existing persisted decision documents: ${existingError.message}`);

  const existingKeys = new Set((existingDocs ?? []).map((doc) => `${doc.registro}::${doc.document_url}`));
  const documentsToInsert = documents.filter((document) => !existingKeys.has(`${document.registro}::${document.document_url}`));
  if (!documentsToInsert.length) return;

  const { error } = await supabaseAdmin.from("stj_decision_documents").insert(documentsToInsert);
  if (error) throw new Error(`Failed to upsert decision documents: ${error.message}`);
};

const buildStjLookupFromDocument = (document: StjDecisionDocument | null): StjLookupResult | null => {
  if (!document) return null;
  return {
    status: document.retrievalStatus === "found" ? "found" : document.retrievalStatus === "failed" ? "failed" : "not_found",
    sourceType: document.sourceType,
    resultTitle: document.title,
    resultUrl: document.resultUrl,
    documentUrl: document.documentUrl,
    documentSequencial: document.documentSequencial,
    peticaoNumero: document.peticaoNumero,
    publicationDate: document.publicationDate,
    processoIdentificado: document.title,
    documentText: document.fullText,
    metadata: {
      documentKind: document.documentKind,
      retrievalStatus: document.retrievalStatus,
      signatory: document.signatory,
    },
  };
};

const markRowsProcessed = async (rowIds: string[]) => {
  const { error } = await supabaseAdmin.from("imported_rows_raw").update({ status: "processed" }).in("id", rowIds);
  if (error) throw new Error(`Failed to mark rows as processed: ${error.message}`);
};

export const processBatch = async (batch: ImportedBatch): Promise<void> => {
  logger.info("Starting batch processing", { batchId: batch.id, fileName: batch.file_name });

  await supabaseAdmin.from("imported_batches").update({ status: "processing", error_message: null }).eq("id", batch.id);

  try {
    const rawRows = await ensureRawRows(batch);
    const targetRows = rawRows.slice(0, config.maxBatchRows);
    const extractions: ExtractionInsert[] = [];
    const decisionDocuments: StjDecisionDocumentInsert[] = [];

    for (const row of targetRows) {
      const existingMonocraticDocuments = await loadExistingDecisionDocumentsByRegistro(row.registro);
      const monocraticDocuments = existingMonocraticDocuments.length > 0
        ? existingMonocraticDocuments
        : (await collectStjDecisionDocuments(row)).filter((document) => document.sourceType === "monocraticas");

      logger.info("Row monocratic collection summary", {
        batchId: batch.id,
        rawRowId: row.id,
        registro: row.registro,
        monocraticDocuments: monocraticDocuments.length,
        reusedExisting: existingMonocraticDocuments.length > 0,
      });

      if (existingMonocraticDocuments.length === 0) {
        decisionDocuments.push(...monocraticDocuments.map((document) => toDecisionDocumentInsert(row, document)));
      }

      const bestMonocraticDocument = monocraticDocuments.find((document) => document.retrievalStatus === "found")
        ?? monocraticDocuments[0]
        ?? null;
      const stjLookup = buildStjLookupFromDocument(bestMonocraticDocument);
      const tjprLookup = await lookupTjpr(row, bestMonocraticDocument?.fullText ?? row.documento_decisao_raw);
      extractions.push(extractFromRow(row, { stjLookup, tjprLookup }));
    }

    await persistDecisionDocuments(decisionDocuments);
    logger.info("Persisted monocratic decision documents", {
      batchId: batch.id,
      documents: decisionDocuments.length,
    });
    await persistExtractions(extractions);
    await markRowsProcessed(targetRows.map((row) => row.id));

    const { error: updateBatchError } = await supabaseAdmin
      .from("imported_batches")
      .update({
        status: "completed",
        processed_rows_count: targetRows.length,
        processing_version: config.processingVersion,
        error_message: null,
      })
      .eq("id", batch.id);

    if (updateBatchError) throw new Error(`Failed to finalize batch: ${updateBatchError.message}`);

    logger.info("Batch processing completed", { batchId: batch.id, processedRows: targetRows.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown batch processing error";
    await supabaseAdmin
      .from("imported_batches")
      .update({ status: "failed", error_message: message, processing_version: config.processingVersion })
      .eq("id", batch.id);
    logger.error("Batch processing failed", { batchId: batch.id, error: message });
    throw error;
  }
};
