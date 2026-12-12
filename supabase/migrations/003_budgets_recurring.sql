-- ============================================================
-- 003 — Orçamentos por categoria e despesas/receitas recorrentes
-- Requer 001 e 002 já aplicados. Pode ser colado sozinho no SQL Editor.
-- ============================================================

-- ---------- budgets: limite mensal por categoria de despesa ----------
create table public.budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  category_id   uuid not null,
  -- fixo em 'expense': orçamento só faz sentido para despesas
  type          public.transaction_type not null default 'expense' check (type = 'expense'),
  amount_cents  bigint not null check (amount_cents > 0 and amount_cents <= 100000000000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, category_id),
  -- a categoria precisa ser do mesmo usuário e de despesa; se a categoria sumir, o orçamento some junto
  constraint budgets_category_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete cascade
);

create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- ---------- recurring_transactions: modelos que geram lançamentos todo mês ----------
create table public.recurring_transactions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.profiles (id) on delete cascade,
  category_id           uuid not null,
  type                  public.transaction_type not null,
  description           text not null check (char_length(btrim(description)) between 1 and 140),
  amount_cents          bigint not null check (amount_cents > 0 and amount_cents <= 100000000000),
  day_of_month          smallint not null check (day_of_month between 1 and 31),
  start_on              date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  payment_method        text check (char_length(payment_method) <= 40),
  expense_kind          text check (expense_kind in ('fixed', 'variable')),
  notes                 text check (char_length(notes) <= 500),
  active                boolean not null default true,
  -- primeiro dia do último mês já processado (evita duplicar e evita recriar o que o usuário apagou)
  last_generated_month  date,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  unique (id, user_id),

  constraint recurring_category_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete restrict,

  constraint recurring_expense_kind_only_for_expenses
    check (type = 'expense' or expense_kind is null)
);

create index recurring_user_idx on public.recurring_transactions (user_id);

create trigger recurring_set_updated_at
  before update on public.recurring_transactions
  for each row execute function public.set_updated_at();

-- ---------- vínculo opcional lançamento → recorrência ----------
alter table public.transactions add column recurring_id uuid;

-- FK composta: o lançamento só pode apontar para recorrência do MESMO usuário.
-- Ao apagar a recorrência, só recurring_id vira null (os lançamentos já gerados ficam).
alter table public.transactions
  add constraint transactions_recurring_fk
  foreign key (recurring_id, user_id)
  references public.recurring_transactions (id, user_id)
  on delete set null (recurring_id);

create index transactions_recurring_idx on public.transactions (recurring_id) where recurring_id is not null;

-- ---------- geração idempotente dos lançamentos recorrentes ----------
-- Cria apenas ocorrências com data <= hoje (fuso de Brasília). Dia 31 em mês curto vira o último dia.
-- Retorna quantos lançamentos foram criados. security invoker: respeita RLS.
create or replace function public.generate_recurring_transactions()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r         record;
  today     date := (now() at time zone 'America/Sao_Paulo')::date;
  m         date;
  occurred  date;
  last_done date;
  total     integer := 0;
begin
  if auth.uid() is null then
    return 0;
  end if;

  for r in
    select * from public.recurring_transactions
    where active and user_id = auth.uid()
    for update
  loop
    last_done := r.last_generated_month;
    m := case
      when r.last_generated_month is null then date_trunc('month', r.start_on)::date
      else (r.last_generated_month + interval '1 month')::date
    end;

    loop
      occurred := least(
        (m + (r.day_of_month - 1))::date,
        (m + interval '1 month' - interval '1 day')::date
      );
      exit when occurred > today;

      if occurred >= r.start_on then
        insert into public.transactions
          (user_id, category_id, type, description, amount_cents, occurred_on,
           payment_method, expense_kind, notes, recurring_id)
        values
          (r.user_id, r.category_id, r.type, r.description, r.amount_cents, occurred,
           r.payment_method, r.expense_kind, r.notes, r.id);
        total := total + 1;
      end if;

      last_done := m;
      m := (m + interval '1 month')::date;
    end loop;

    if last_done is distinct from r.last_generated_month then
      update public.recurring_transactions set last_generated_month = last_done where id = r.id;
    end if;
  end loop;

  return total;
end $$;

-- ---------- RLS ----------
alter table public.budgets                enable row level security;
alter table public.recurring_transactions enable row level security;

create policy "budgets_select_own" on public.budgets
  for select to authenticated using (user_id = (select auth.uid()));
create policy "budgets_insert_own" on public.budgets
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "budgets_update_own" on public.budgets
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "budgets_delete_own" on public.budgets
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "recurring_select_own" on public.recurring_transactions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "recurring_insert_own" on public.recurring_transactions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "recurring_update_own" on public.recurring_transactions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "recurring_delete_own" on public.recurring_transactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- permissões de tabela/função ----------
grant select, insert, update, delete on public.budgets, public.recurring_transactions to authenticated;
revoke all on public.budgets, public.recurring_transactions from anon;

revoke execute on function public.generate_recurring_transactions() from anon, public;
grant  execute on function public.generate_recurring_transactions() to authenticated;
