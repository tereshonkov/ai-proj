alter table public.bots
add column facts text constraint bots_facts_length check(char_length(trim(facts)) between 1 and 8000); 