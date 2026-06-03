import "server-only";

import { getSupabaseAdmin } from "./supabase";

export type BatchRow = {
  id: string;
  file_name: string;
  status: string;
  requested_limit: number;
  imported_rows_count: number;
  processed_rows_count: number;
  processing_version: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export async function getDashboardMetrics() {
  const supabaseAdmin = getSupabaseAdmin();
  const [batches, rows, documents] = await Promise.all([
    supabaseAdmin.from("imported_batches").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("imported_rows_raw").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("stj_decision_documents").select("id", { count: "exact", head: true }),
  ]);

  const { data: latestBatches } = await supabaseAdmin
    .from("imported_batches")
    .select("id,file_name,status,requested_limit,imported_rows_count,processed_rows_count,created_at,updated_at,processing_version,error_message")
    .order("created_at", { ascending: false })
    .limit(5);

  return {
    totalBatches: batches.count ?? 0,
    totalRows: rows.count ?? 0,
    totalDocuments: documents.count ?? 0,
    latestBatches: (latestBatches ?? []) as BatchRow[],
  };
}

export async function getBatches() {
  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from("imported_batches")
    .select("id,file_name,status,requested_limit,imported_rows_count,processed_rows_count,created_at,updated_at,processing_version,error_message")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as BatchRow[];
}

export async function getBatchDetail(batchId: string) {
  const supabaseAdmin = getSupabaseAdmin();
  const { data: batch, error: batchError } = await supabaseAdmin
    .from("imported_batches")
    .select("*")
    .eq("id", batchId)
    .single();

  if (batchError) throw batchError;

  const [rows, documents] = await Promise.all([
    supabaseAdmin
      .from("imported_rows_raw")
      .select("id,row_number,registro,classe,numero,peticao,ministro,status,dt_publicacao_decisao")
      .eq("batch_id", batchId)
      .order("row_number", { ascending: true })
      .limit(12),
    supabaseAdmin
      .from("stj_decision_documents")
      .select("id,registro,document_kind,title,retrieval_status,signatory,publication_date")
      .eq("batch_id", batchId)
      .order("publication_date", { ascending: false })
      .limit(18),
  ]);

  if (rows.error) throw rows.error;
  if (documents.error) throw documents.error;

  return {
    batch,
    rows: rows.data ?? [],
    documents: documents.data ?? [],
  };
}
