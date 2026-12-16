create extension if not exists vector with schema extensions;

create table public.documents (
    id uuid primary key default gen_random_uuid(),
    bot_id uuid not null references public.bots(id) on delete cascade,
    title text not null constraint documents_title_not_empty check (char_length(trim(title)) > 0),
    url text,
    category text,
    type text not null constraint documents_type_not_empty check (char_length(trim(type)) > 0),
    description text,
    created_at timestamptz not null default now()
);

create index documents_bot_id_idx on public.documents (bot_id);

alter table public.documents enable row level security;

create table public.chunks (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.documents(id) on delete cascade,
    chunk_index integer not null constraint chunks_index_non_negative check (chunk_index >= 0),
    header text not null constraint chunks_header_not_empty check (char_length(trim(header)) > 0),
    content text not null constraint chunks_content_not_empty check (char_length(trim(content)) > 0),
    embedding extensions.vector(1536) not null,
    embedding_model text not null constraint chunks_embedding_model_not_empty check (char_length(trim(embedding_model)) > 0),
    created_at timestamptz not null default now()
);

alter table public.chunks add constraint chunks_document_id_chunk_index_unique unique (document_id, chunk_index);
alter table public.chunks enable row level security;