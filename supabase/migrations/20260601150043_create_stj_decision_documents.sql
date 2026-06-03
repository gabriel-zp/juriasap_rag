create table if not exists public.stj_decision_documents (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.imported_batches(id) on delete cascade,
  raw_row_id uuid not null references public.imported_rows_raw(id) on delete cascade,
  registro text not null,
  classe text,
  numero text,
  source_type text not null,
  document_kind text not null,
  title text not null,
  result_url text not null,
  document_url text not null,
  publication_date text,
  document_sequencial text,
  peticao_numero text,
  retrieval_status text not null,
  signatory text,
  decision_excerpt text,
  full_text text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stj_decision_documents_source_type_check check (source_type in ('monocraticas', 'revista')),
  constraint stj_decision_documents_retrieval_status_check check (retrieval_status in ('found', 'wrapper_only', 'not_found', 'failed')),
  constraint stj_decision_documents_unique_doc unique (raw_row_id, document_url)
);

create index if not exists stj_decision_documents_batch_id_idx on public.stj_decision_documents(batch_id);
create index if not exists stj_decision_documents_raw_row_id_idx on public.stj_decision_documents(raw_row_id);
create index if not exists stj_decision_documents_source_type_idx on public.stj_decision_documents(source_type);
create index if not exists stj_decision_documents_retrieval_status_idx on public.stj_decision_documents(retrieval_status);

drop trigger if exists set_stj_decision_documents_updated_at on public.stj_decision_documents;
create trigger set_stj_decision_documents_updated_at
before update on public.stj_decision_documents
for each row execute function public.set_updated_at();
