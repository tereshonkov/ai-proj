create or replace function public.match_chunks(p_bot_id uuid, p_embedding extensions.vector(1536), p_match_count integer)
returns table(
    header text,
    content text,
    title text,
    url text,
    similarity double precision
)
language sql
set search_path = public, extensions
as $$
select
    c.header,
    c.content,
    d.title,
    d.url,
    1 - (c.embedding <=> p_embedding) as similarity
from public.chunks as c
join public.documents as d
    on c.document_id = d.id
where d.bot_id = p_bot_id
order by c.embedding <=> p_embedding
limit p_match_count
$$;

revoke execute on function public.match_chunks(uuid, extensions.vector(1536), integer)
from public, anon, authenticated;