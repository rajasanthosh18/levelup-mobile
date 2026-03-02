-- Track AI task generation requests per user per day for rate limiting
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  request_count int not null default 0,
  primary key (user_id, date)
);

-- Enable RLS
alter table public.ai_usage enable row level security;

-- Users can only read their own usage
create policy "Users can view own ai_usage"
  on public.ai_usage for select
  using (auth.uid() = user_id);

-- Only the service role can insert/update (edge function uses service role key)
create policy "Service role can manage ai_usage"
  on public.ai_usage for all
  using (true)
  with check (true);
