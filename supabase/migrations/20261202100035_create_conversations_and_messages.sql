create table public.conversations (
    id uuid primary key default gen_random_uuid(),
    bot_id uuid not null references public.bots(id) on delete cascade,
    created_at timestamptz not null default now()
);
alter table public.conversations enable row level security;
/*Создаем индекс для столбца bot_id */
create index idx_conversations_bot_id
on public.conversations (bot_id);

create table public.messages (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null references public.conversations(id) on delete cascade,
    role text not null constraint messages_role_check check (role in ('user', 'assistant')),
    /*запас под maxOutputTokens в lib/ai/config.ts; если поднимешь его, пересмотри границу*/
    content text not null constraint messages_content_check check (char_length(trim(content)) >= 1 and char_length(trim(content)) <= 10000),
    created_at timestamptz not null default clock_timestamp()
);
alter table public.messages enable row level security;
/*сообщения диалога по порядку */
create index idx_messages_conversation_created_at
on public.messages (conversation_id, created_at);
