-- Daily AI request counts for the `ai` edge function. Only a count is kept:
-- no prompts, requests or replies are stored.

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);

-- No policies: app users can neither read nor write this table. Only the edge
-- function, using the service role, updates it through ai_use().
alter table public.ai_usage enable row level security;

-- Count one request and report whether the user is still within the limit.
-- The upsert is atomic, so parallel requests can't slip past the limit.
create or replace function public.ai_use(p_user uuid, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  used integer;
begin
  insert into public.ai_usage as usage (user_id, day, count)
  values (p_user, current_date, 1)
  on conflict (user_id, day)
  do update set count = usage.count + 1
  returning usage.count into used;
  return used <= p_limit;
end;
$$;

revoke execute on function public.ai_use(uuid, integer) from public, anon, authenticated;
grant execute on function public.ai_use(uuid, integer) to service_role;
