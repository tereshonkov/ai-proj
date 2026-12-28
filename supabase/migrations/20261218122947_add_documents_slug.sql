alter table public.documents
add column slug text not null constraint documents_slug_format check (slug ~ '^[a-z0-9-]+$');

alter table public.documents add constraint documents_bot_id_slug_unique unique (bot_id, slug);

drop index if exists public.documents_bot_id_idx;