\set ON_ERROR_STOP off
-- Nenhum GRANT manual aqui: só vale o que as migrations concedem (como no Supabase).

insert into auth.users (id, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','{"full_name":"Ana"}'),
 ('22222222-2222-2222-2222-222222222222','{"full_name":"Bruno"}');

\echo '== 1. trigger: perfil + categorias criados (esperado 2 perfis, 14 categorias por usuário)'
select (select count(*) from profiles) profiles, (select count(*) from categories where user_id='11111111-1111-1111-1111-111111111111') cats_ana;

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

\echo '== 2. Ana vê só as próprias categorias (esperado 14)'
select count(*) from categories;

\echo '== 3. Ana cria receita e despesa válidas'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '11111111-1111-1111-1111-111111111111', id,'income','Salário',500000,'2026-11-05' from categories where type='income' and name='Salário';
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on,expense_kind)
 select '11111111-1111-1111-1111-111111111111', id,'expense','Mercado',12345,'2026-11-06','variable' from categories where type='expense' and name='Alimentação';
select current_balance_cents() as saldo_ana_esperado_487655;

\echo '== 4. REJEITA valor zero/negativo (esperado erro)'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '11111111-1111-1111-1111-111111111111', id,'expense','x',0,'2026-11-06' from categories where type='expense' limit 1;

\echo '== 5. REJEITA categoria de tipo errado (despesa numa categoria de receita) (esperado erro FK)'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '11111111-1111-1111-1111-111111111111', id,'expense','x',100,'2026-11-06' from categories where type='income' limit 1;

\echo '== 6. REJEITA expense_kind em receita (esperado erro)'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on,expense_kind)
 select '11111111-1111-1111-1111-111111111111', id,'income','x',100,'2026-11-06','fixed' from categories where type='income' limit 1;

\echo '== 7. REJEITA lançar em nome de outro usuário (esperado erro RLS)'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '22222222-2222-2222-2222-222222222222', id,'income','invasão',100,'2026-11-06' from categories where user_id='22222222-2222-2222-2222-222222222222' and type='income' limit 1;

\echo '== 8. REJEITA usar categoria de outro usuário (esperado erro FK)'
reset role; create temp table bcat as select id from categories where user_id='22222222-2222-2222-2222-222222222222' and type='income' limit 1; grant select on bcat to authenticated;
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '11111111-1111-1111-1111-111111111111', id,'income','x',100,'2026-11-06' from bcat;

reset role;
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '22222222-2222-2222-2222-222222222222', id,'income','Freela do Bruno',99900,'2026-11-10' from categories where user_id='22222222-2222-2222-2222-222222222222' and name='Freelance';

set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo '== 9. Isolamento: Ana vê 2 lançamentos (nunca o do Bruno); saldo dela segue 487655'
select count(*) as lancamentos_ana, (select current_balance_cents()) as saldo from transactions;
\echo '== 10. Ana não consegue editar/excluir lançamento do Bruno (esperado UPDATE 0 / DELETE 0)'
update transactions set description='hack' where description='Freela do Bruno';
delete from transactions where description='Freela do Bruno';

\echo '== 11. Anônimo não lê nada (esperado permission denied)'
reset role; set role anon; select count(*) from transactions;
reset role;
\echo '== 12. Bruno ainda tem o lançamento intacto (esperado 1, descrição original)'
select count(*), min(description) from transactions where user_id='22222222-2222-2222-2222-222222222222';
\echo '== 13. Categoria com lançamentos não pode ser apagada (on delete restrict) (esperado erro)'
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
delete from categories where name='Salário' and type='income';

-- 7 (versão conclusiva): usa o id de uma categoria real do Bruno (tabela temporária bcat, criada no teste 8)
reset role;
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo '== 7b. Ana insere com user_id do Bruno e categoria do Bruno (esperado: violação de RLS)'
insert into transactions (user_id,category_id,type,description,amount_cents,occurred_on)
 select '22222222-2222-2222-2222-222222222222', id,'income','invasão',100,'2026-11-06' from bcat;
\echo '== 7c. Ana move um lançamento seu para o Bruno (esperado: violação de RLS)'
update transactions set user_id='22222222-2222-2222-2222-222222222222' where description='Mercado';
\echo '== 7d. Ana tenta ler e alterar o perfil do Bruno (esperado: 0 linhas / UPDATE 0)'
select count(*) from profiles where id='22222222-2222-2222-2222-222222222222';
update profiles set full_name='hack' where id='22222222-2222-2222-2222-222222222222';
