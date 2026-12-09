create table public.bots (
    id uuid primary key default gen_random_uuid(),
    name text not null constraint bots_name_length check (char_length(trim(name)) >= 3 and char_length(trim(name)) <= 50),
    instructions text not null constraint bots_instructions_length check (char_length(trim(instructions)) >= 10),
    greeting text not null constraint bots_greeting_length check (char_length(trim(greeting)) >= 6 and char_length(trim(greeting)) <= 500),
    max_user_messages integer not null default 15 constraint bots_max_user_messages_range check (max_user_messages between 5 and 40),
    created_at timestamptz not null default now()
);
alter table public.bots enable row level security;