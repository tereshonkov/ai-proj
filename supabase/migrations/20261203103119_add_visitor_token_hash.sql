alter table public.conversations
    add column visitor_token_hash text not null
    constraint conversations_visitor_token_hash_length
    check (char_length(visitor_token_hash) = 64);