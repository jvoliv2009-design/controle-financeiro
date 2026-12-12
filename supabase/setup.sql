-- Cole este arquivo inteiro no SQL Editor do Supabase (equivale a 001 + 002).
-- ============================================================
-- 001 — Esquema principal
-- Valores monetários em CENTAVOS (bigint): sem erros de ponto flutuante.
-- ============================================================

create type public.transaction_type as enum ('income', 'expense');

-- ---------- profiles ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  created_at  timestamptz not null default now()
);

-- ---------- categories ----------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  type        public.transaction_type not null,
  created_at  timestamptz not null default now(),
  unique (user_id, type, name),
  -- necessário para a chave estrangeira composta de transactions
  unique (id, user_id, type)
);

-- ---------- transactions ----------
create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  category_id     uuid not null,
  type            public.transaction_type not null,
  description     text not null check (char_length(btrim(description)) between 1 and 140),
  amount_cents    bigint not null check (amount_cents > 0 and amount_cents <= 100000000000),
  occurred_on     date not null,
  payment_method  text check (char_length(payment_method) <= 40),
  expense_kind    text check (expense_kind in ('fixed', 'variable')),
  notes           text check (char_length(notes) <= 500),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  -- Integridade: a categoria precisa ser do mesmo usuário E do mesmo tipo.
  constraint transactions_category_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete restrict,

  -- Só despesas têm classificação fixa/variável.
  constraint expense_kind_only_for_expenses
    check (type = 'expense' or expense_kind is null)
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_user_type_date_idx on public.transactions (user_id, type, occurred_on);
create index transactions_category_idx on public.transactions (category_id);

-- ---------- financial_goals (preparação para o futuro; ainda sem interface) ----------
create table public.financial_goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 100),
  target_cents   bigint not null check (target_cents > 0),
  current_cents  bigint not null default 0 check (current_cents >= 0),
  deadline       date,
  created_at     timestamptz not null default now()
);
create index financial_goals_user_idx on public.financial_goals (user_id);

-- ---------- updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------- novo usuário: cria perfil + categorias iniciais ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''));

  insert into public.categories (user_id, name, type)
  select new.id, c.name, 'income'::public.transaction_type
  from unnest(array['Salário','Freelance','Investimentos','Vendas','Outros']) as c(name);

  insert into public.categories (user_id, name, type)
  select new.id, c.name, 'expense'::public.transaction_type
  from unnest(array['Alimentação','Moradia','Transporte','Saúde','Educação','Lazer','Assinaturas','Compras','Outros']) as c(name);

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- saldo atual (soma de todos os lançamentos do usuário logado) ----------
-- security invoker: respeita RLS, então só soma os dados de quem chamou.
create or replace function public.current_balance_cents()
returns bigint language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(case when type = 'income' then amount_cents else -amount_cents end), 0)::bigint
  from public.transactions;
$$;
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

-- Visitantes anônimos não têm acesso a nada.
revoke all on public.profiles, public.categories, public.transactions, public.financial_goals from anon;
revoke execute on function public.current_balance_cents() from anon, public;
grant  execute on function public.current_balance_cents() to authenticated;
