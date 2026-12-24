alter table public.model_calls
add column purpose text not null default 'answer'
constraint model_calls_purpose_check check (purpose in ('answer', 'rewrite'));