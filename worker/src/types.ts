export type BatchStatus = "uploaded" | "processing" | "completed" | "failed";
export type RowStatus = "pending" | "processing" | "processed" | "failed";

export type ImportedBatch = {
  id: string;
  file_name: string;
  file_path: string;
  requested_limit: number;
  imported_rows_count: number;
  processed_rows_count: number;
  processing_version: string;
  status: BatchStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ImportedRowRaw = {
  id: string;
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
  status: RowStatus;
};

export type ExtractionInsert = {
  batch_id: string;
  raw_row_id: string;
  pedido_identificado: string | null;
  decisao_identificada: string | null;
  resultado_classificado: string | null;
  deferimento_classificado: string | null;
  processo_origem_cnjs: string[];
  tribunal_origem_inferido: string | null;
  orgao_origem_inferido: string | null;
  nome_julgador_final: string | null;
  confianca_extracao: "alta" | "media" | "baixa";
  needs_manual_review: boolean;
  review_reason: string | null;
  stj_lookup_status: "pending" | "found" | "not_found" | "failed" | "skipped" | null;
  stj_source_type: string | null;
  stj_result_title: string | null;
  stj_result_url: string | null;
  stj_document_url: string | null;
  stj_document_sequencial: string | null;
  stj_peticao_numero: string | null;
  stj_document_publication_date: string | null;
  stj_document_text: string | null;
  stj_processo_identificado: string | null;
  tjpr_lookup_status: "pending" | "found" | "not_found" | "failed" | "skipped" | null;
  tjpr_result_url: string | null;
  tjpr_result_text: string | null;
  online_lookup_metadata: Record<string, unknown>;
};

export type StjSearchResult = {
  title: string;
  resultUrl: string;
  documentUrl: string;
  sourceType: "monocraticas" | "revista";
  publicationDate: string | null;
  documentSequencial: string | null;
  peticaoNumero: string | null;
  processoIdentificado: string | null;
};

export type StjLookupResult = {
  status: "found" | "not_found" | "failed";
  sourceType: "monocraticas" | "revista" | null;
  resultTitle: string | null;
  resultUrl: string | null;
  documentUrl: string | null;
  documentSequencial: string | null;
  peticaoNumero: string | null;
  publicationDate: string | null;
  processoIdentificado: string | null;
  documentText: string | null;
  metadata: Record<string, unknown>;
  errorMessage?: string;
};

export type TjprLookupResult = {
  status: "found" | "not_found" | "failed" | "skipped";
  resultUrl: string | null;
  resultText: string | null;
  metadata: Record<string, unknown>;
  errorMessage?: string;
};

export type StjDecisionDocument = {
  registro: string;
  classe: string | null;
  numero: string | null;
  sourceType: "monocraticas" | "revista";
  documentKind: string;
  title: string;
  resultUrl: string;
  documentUrl: string;
  publicationDate: string | null;
  documentSequencial: string | null;
  peticaoNumero: string | null;
  retrievalStatus: "found" | "wrapper_only" | "not_found" | "failed";
  signatory: string | null;
  decisionExcerpt: string | null;
  fullText: string | null;
  metadata: Record<string, unknown>;
};

export type StjDecisionDocumentInsert = {
  batch_id: string;
  raw_row_id: string;
  registro: string;
  classe: string | null;
  numero: string | null;
  source_type: "monocraticas" | "revista";
  document_kind: string;
  title: string;
  result_url: string;
  document_url: string;
  publication_date: string | null;
  document_sequencial: string | null;
  peticao_numero: string | null;
  retrieval_status: "found" | "wrapper_only" | "not_found" | "failed";
  signatory: string | null;
  decision_excerpt: string | null;
  full_text: string | null;
  metadata: Record<string, unknown>;
};
