\set ON_ERROR_STOP off
\pset pager off
insert into auth.users (id, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','{"full_name":"Ana"}'),
 ('22222222-2222-2222-2222-222222222222','{"full_name":"Bruno"}');
create table ids as select
  (select id from categories where user_id='11111111-1111-1111-1111-111111111111' and type='expense' and name='Alimentação') ana_food,
  (select id from categories where user_id='11111111-1111-1111-1111-111111111111' and type='expense' and name='Moradia')     ana_home,
  (select id from categories where user_id='11111111-1111-1111-1111-111111111111' and type='income'  and name='Salário')     ana_salary,
  (select id from categories where user_id='11111111-1111-1111-1111-111111111111' and type='expense' and name='Lazer')       ana_fun,
  (select id from categories where user_id='22222222-2222-2222-2222-222222222222' and type='expense' and name='Moradia')     bruno_home;
grant select on ids to authenticated;

set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

\echo '== B1 orçamento válido (esperado INSERT 0 1)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_food, 80000 from ids;
\echo '== B2 orçamento duplicado na mesma categoria (esperado erro unique)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_food, 1000 from ids;
\echo '== B3 orçamento em categoria de RECEITA (esperado erro FK)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_salary, 1000 from ids;
\echo '== B4 orçamento em categoria do Bruno (esperado erro FK)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', bruno_home, 1000 from ids;
\echo '== B5 orçamento com valor 0 (esperado erro check)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_fun, 0 from ids;
\echo '== B6 upsert atualiza valor (esperado 1 linha com 90000)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_food, 90000 from ids
  on conflict (user_id, category_id) do update set amount_cents = excluded.amount_cents;
select count(*) n, min(amount_cents) valor from budgets;

\echo '== R1 recorrência inválida: dia 32 (esperado erro check)'
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on)
 select '11111111-1111-1111-1111-111111111111', ana_home,'expense','x',1000,32,'2026-01-01' from ids;
\echo '== R2 recorrência com categoria do Bruno (esperado erro FK)'
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on)
 select '11111111-1111-1111-1111-111111111111', bruno_home,'expense','x',1000,5,'2026-01-01' from ids;
\echo '== R3 expense_kind em receita (esperado erro check)'
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on, expense_kind)
 select '11111111-1111-1111-1111-111111111111', ana_salary,'income','x',1000,5,'2026-01-01','fixed' from ids;

\echo '== R4 cria aluguel dia 31 desde 2026-01-15 e salário dia 5 desde 2026-03-01'
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on, expense_kind)
 select '11111111-1111-1111-1111-111111111111', ana_home,'expense','Aluguel',150000,31,'2026-01-15','fixed' from ids;
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on)
 select '11111111-1111-1111-1111-111111111111', ana_salary,'income','Salário',500000,5,'2026-03-01' from ids;

\echo '== G1 gerar (hoje no fuso BR:' 
select (now() at time zone 'America/Sao_Paulo')::date as hoje;
select generate_recurring_transactions() as criados;
\echo '-- aluguel: datas geradas (dia 31 deve virar 28/fev, 30/abr, 30/jun, 30/set, 30/nov; nada antes de 15/jan; nada no futuro)'
select to_char(occurred_on,'YYYY-MM-DD') data from transactions where description='Aluguel' order by 1;
\echo '-- salário dia 5 desde março: contagem e primeira data'
select count(*), min(occurred_on) from transactions where description='Salário';
\echo '== G2 idempotência: gerar de novo (esperado 0)'
select generate_recurring_transactions() as criados;
\echo '== G3 apagar lançamento gerado de fevereiro e gerar de novo (esperado 0: não recria o que o usuário apagou)'
delete from transactions where description='Aluguel' and occurred_on='2026-02-28';
select generate_recurring_transactions() as criados;
select count(*) as alugueis_restantes from transactions where description='Aluguel';
\echo '== G4 pausar: recorrência pausada não gera (esperado 0)'
update recurring_transactions set active=false where description='Aluguel';
select generate_recurring_transactions() as criados;
update recurring_transactions set active=true where description='Aluguel';

\echo '== S1 Ana tenta apontar lançamento para recorrência de outro usuário (esperado erro FK)'
reset role;
insert into recurring_transactions (user_id, category_id, type, description, amount_cents, day_of_month, start_on)
 select '22222222-2222-2222-2222-222222222222', bruno_home,'expense','Aluguel do Bruno',70000,10,'2026-12-01' from ids;
create table brule as select id from recurring_transactions where description='Aluguel do Bruno'; grant select on brule to authenticated;
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update transactions set recurring_id=(select id from brule) where description='Salário' and occurred_on=(select min(occurred_on) from transactions where description='Salário');
\echo '== S2 Ana só vê as próprias recorrências e orçamentos (esperado 2 e 1)'
select (select count(*) from recurring_transactions) recorrencias, (select count(*) from budgets) orcamentos;
\echo '== S3 Bruno gera as dele: não toca nos lançamentos da Ana (esperado Bruno com 1 lançamento em dez/2026 se dia 10 <= hoje; Ana intacta)'
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select generate_recurring_transactions() as criados_bruno;
select count(*) as lancamentos_vistos_pelo_bruno from transactions;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select count(*) as lancamentos_vistos_pela_ana from transactions;

\echo '== S4 anônimo não executa a função (esperado permission denied)'
reset role; set role anon; select generate_recurring_transactions();
\echo '== S5 anônimo não lê orçamentos (esperado permission denied)'
select count(*) from budgets;
reset role;

set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo '== D1 categoria usada por recorrência não pode ser apagada (esperado erro FK)'
delete from categories where name='Moradia' and type='expense';
\echo '== D2 apagar a recorrência mantém os lançamentos já gerados, com recurring_id nulo'
select count(*) as com_vinculo_antes from transactions where recurring_id is not null;
delete from recurring_transactions where description='Aluguel';
select count(*) as alugueis_mantidos, count(recurring_id) as ainda_vinculados from transactions where description='Aluguel';
\echo '== D3 apagar categoria com orçamento e sem lançamentos remove o orçamento (Lazer ainda sem uso; cria orçamento e apaga a categoria)'
insert into budgets (user_id, category_id, amount_cents) select '11111111-1111-1111-1111-111111111111', ana_fun, 5000 from ids;
delete from categories where id=(select ana_fun from ids);
select count(*) as orcamentos_restantes from budgets;
