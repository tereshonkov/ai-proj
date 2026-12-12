alter table public.conversations
add constraint conversations_bot_id_id_unique
unique (bot_id, id);

create table public.model_calls (
    id uuid primary key default gen_random_uuid(),
    bot_id uuid not null references public.bots(id) on delete cascade,
    conversation_id uuid,
    constraint model_calls_bot_conversation_fk
    foreign key (bot_id, conversation_id)
    references public.conversations(bot_id, id)
    on delete set null (conversation_id),
    model text not null constraint model_calls_model_not_empty check(char_length(trim(model)) > 0),
    finish_reason text not null constraint model_calls_finish_reason_not_empty check(char_length(trim(finish_reason)) > 0),
    input_tokens integer constraint model_calls_input_tokens_non_negative check (input_tokens >= 0),
    output_tokens integer constraint model_calls_output_tokens_non_negative check (output_tokens >= 0),
    cost_usd numeric(12, 8) constraint model_calls_cost_usd_non_negative check (cost_usd >= 0),
    ttft_ms integer constraint model_calls_ttft_ms_non_negative check (ttft_ms >= 0),
    duration_ms integer constraint model_calls_duration_ms_non_negative check (duration_ms >= 0),
    answer_saved boolean not null default false,
    created_at timestamptz not null default clock_timestamp()
);

alter table public.model_calls enable row level security;

create index idx_model_calls_bot_id_created_at
on public.model_calls (bot_id, created_at);

create index idx_model_calls_bot_id_conversation_id
on public.model_calls (bot_id, conversation_id);