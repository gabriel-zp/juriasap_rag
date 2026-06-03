create extension if not exists pgcrypto;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imports',
  'imports',
  false,
  52428800,
  array[
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel'
  ]
)
on conflict (id) do nothing;

create table if not exists public.imported_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  file_path text not null,
  source text not null default 'stj_excel',
  requested_limit integer not null default 50,
  imported_rows_count integer not null default 0,
  processed_rows_count integer not null default 0,
  processing_version text not null default 'v1',
  status text not null default 'uploaded',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint imported_batches_requested_limit_check check (requested_limit > 0 and requested_limit <= 50),
  constraint imported_batches_status_check check (status in ('uploaded', 'processing', 'completed', 'failed'))
);

create table if not exists public.imported_rows_raw (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.imported_batches(id) on delete cascade,
  row_number integer not null,
  registro text,
  classe text,
  numero text,
  nr_peticao text,
  peticao text,
  segredo_justica text,
  assunto_principal text,
  assunto_complementar text,
  oj text,
  ministro text,
  dt_recebimento text,
  dt_publicacao_decisao text,
  teor_decisao text,
  tipo_despacho text,
  tipo_decisao text,
  documento_decisao_raw text,
  raw_data jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint imported_rows_raw_status_check check (status in ('pending', 'processing', 'processed', 'failed')),
  constraint imported_rows_raw_batch_row_unique unique (batch_id, row_number)
);

create index if not exists imported_rows_raw_batch_id_idx on public.imported_rows_raw(batch_id);
create index if not exists imported_rows_raw_status_idx on public.imported_rows_raw(status);

create table if not exists public.stj_row_extractions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.imported_batches(id) on delete cascade,
  raw_row_id uuid not null references public.imported_rows_raw(id) on delete cascade,
  pedido_identificado text,
  decisao_identificada text,
  resultado_classificado text,
  deferimento_classificado text,
  processo_origem_cnjs jsonb not null default '[]'::jsonb,
  tribunal_origem_inferido text,
  orgao_origem_inferido text,
  nome_julgador_final text,
  confianca_extracao text,
  needs_manual_review boolean not null default false,
  review_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stj_row_extractions_raw_row_unique unique (raw_row_id),
  constraint stj_row_extractions_confianca_check check (confianca_extracao is null or confianca_extracao in ('alta', 'media', 'baixa'))
);

create index if not exists stj_row_extractions_batch_id_idx on public.stj_row_extractions(batch_id);
create index if not exists stj_row_extractions_manual_review_idx on public.stj_row_extractions(needs_manual_review);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_imported_batches_updated_at on public.imported_batches;
create trigger set_imported_batches_updated_at
before update on public.imported_batches
for each row execute function public.set_updated_at();

drop trigger if exists set_imported_rows_raw_updated_at on public.imported_rows_raw;
create trigger set_imported_rows_raw_updated_at
before update on public.imported_rows_raw
for each row execute function public.set_updated_at();

drop trigger if exists set_stj_row_extractions_updated_at on public.stj_row_extractions;
create trigger set_stj_row_extractions_updated_at
before update on public.stj_row_extractions
for each row execute function public.set_updated_at();
