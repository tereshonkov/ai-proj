/* p_chunks jsonb [{ chunk_index integer, header text, content text, embedding float[], embedding_model text}] */
create or replace function public.replace_document(p_bot_id uuid, p_slug text, p_title text, p_type text, p_chunks jsonb, p_url text default null, p_category text default null, p_description text default null)
returns uuid
language plpgsql
as $$
declare
  v_document_id uuid;
begin
    delete from public.documents
    where bot_id = p_bot_id
    and slug = p_slug;

    insert into public.documents (
    bot_id,
    slug,
    title,
    type,
    url,
    category,
    description
    )
    values (
    p_bot_id,
    p_slug,
    p_title,
    p_type,
    p_url,
    p_category,
    p_description
    )
    returning id into v_document_id;

    insert into public.chunks (
    document_id,
    chunk_index,
    header,
    content,
    embedding,
    embedding_model
    )
    select
    v_document_id,
    (c->>'chunk_index')::integer,
    c->>'header',
    c->>'content',
    (c->>'embedding')::extensions.vector,
    c->>'embedding_model'
    from jsonb_array_elements(p_chunks) as c;

    return v_document_id;
end;
$$;

revoke execute on function public.replace_document(uuid, text, text, text, jsonb, text, text, text)
from public, anon, authenticated;