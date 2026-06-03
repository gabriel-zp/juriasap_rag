alter table public.imported_batches
  drop constraint if exists imported_batches_requested_limit_check;

alter table public.imported_batches
  add constraint imported_batches_requested_limit_check
  check (requested_limit > 0 and requested_limit <= 500);
