alter table public.stj_row_extractions
  add column if not exists stj_lookup_status text,
  add column if not exists stj_source_type text,
  add column if not exists stj_result_title text,
  add column if not exists stj_result_url text,
  add column if not exists stj_document_url text,
  add column if not exists stj_document_sequencial text,
  add column if not exists stj_peticao_numero text,
  add column if not exists stj_document_publication_date text,
  add column if not exists stj_document_text text,
  add column if not exists stj_processo_identificado text,
  add column if not exists tjpr_lookup_status text,
  add column if not exists tjpr_result_url text,
  add column if not exists tjpr_result_text text,
  add column if not exists online_lookup_metadata jsonb not null default '{}'::jsonb;

alter table public.stj_row_extractions
  drop constraint if exists stj_row_extractions_confianca_check;

alter table public.stj_row_extractions
  add constraint stj_row_extractions_confianca_check
  check (confianca_extracao is null or confianca_extracao in ('alta', 'media', 'baixa'));

alter table public.stj_row_extractions
  add constraint stj_row_extractions_stj_lookup_status_check
  check (
    stj_lookup_status is null
    or stj_lookup_status in ('pending', 'found', 'not_found', 'failed', 'skipped')
  );

alter table public.stj_row_extractions
  add constraint stj_row_extractions_tjpr_lookup_status_check
  check (
    tjpr_lookup_status is null
    or tjpr_lookup_status in ('pending', 'found', 'not_found', 'failed', 'skipped')
  );
