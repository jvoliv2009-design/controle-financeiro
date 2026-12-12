-- ============================================================
-- 002 — Row Level Security: cada usuário acessa somente seus dados
-- ============================================================

alter table public.profiles        enable row level security;
alter table public.categories      enable row level security;
alter table public.transactions    enable row level security;
alter table public.financial_goals enable row level security;

-- profiles (criado pelo trigger; usuário só lê e edita o próprio)
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- categories
create policy "categories_select_own" on public.categories
  for select to authenticated using (user_id = (select auth.uid()));
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "categories_update_own" on public.categories
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "categories_delete_own" on public.categories
  for delete to authenticated using (user_id = (select auth.uid()));

-- transactions
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- financial_goals
create policy "goals_select_own" on public.financial_goals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "goals_insert_own" on public.financial_goals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "goals_update_own" on public.financial_goals
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "goals_delete_own" on public.financial_goals
  for delete to authenticated using (user_id = (select auth.uid()));

-- Permissões de tabela para usuários logados (o RLS acima filtra as linhas).
-- Necessário porque projetos novos do Supabase nem sempre concedem isso automaticamente.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.categories, public.transactions, public.financial_goals to authenticated;

-- Visitantes anônimos não têm acesso a nada.
revoke all on public.profiles, public.categories, public.transactions, public.financial_goals from anon;
revoke execute on function public.current_balance_cents() from anon, public;
grant  execute on function public.current_balance_cents() to authenticated;
