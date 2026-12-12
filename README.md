# Finanças — Gestão financeira pessoal

Aplicação web para controlar receitas e despesas, acompanhar o saldo, analisar gráficos e consultar relatórios mensais. Autenticação real e dados persistidos em PostgreSQL (Supabase), com isolamento por usuário via Row Level Security.

> **Screenshots:** _adicione aqui as imagens depois de rodar o projeto_
> `![Dashboard](docs/dashboard.png)` · `![Lançamentos](docs/lancamentos.png)` · `![Mobile](docs/mobile.png)`

## Funcionalidades

- **Cadastro, login, logout e recuperação de senha** (Supabase Auth); rotas privadas protegidas.
- **Receitas e despesas** com descrição, valor, categoria, data, forma de pagamento, observações e (nas despesas) classificação fixa/variável. Criar, editar e excluir.
- **Dashboard:** saldo atual, receitas, despesas, resultado e quantidade de lançamentos do mês, com comparação com o mês anterior.
- **Gráficos:** receitas × despesas, evolução do saldo, despesas e receitas por categoria, comparação entre meses.
- **Controle mensal:** navegação entre meses, saldo final de cada mês, maiores gastos e histórico de 12 meses.
- **Relatórios:** filtros por ano, mês, tipo e categoria, com exportação em **CSV** (padrão brasileiro, abre direto no Excel).
- **Mobile-first:** menu inferior no celular, lateral no desktop, botões com área de toque de 44 px.

## Tecnologias

React 18 · TypeScript · Vite · Tailwind CSS · Supabase (Auth + PostgreSQL) · Recharts · Lucide · React Router

## Decisões de segurança e dinheiro

- Valores guardados em **centavos (`bigint`)**; nenhum cálculo financeiro usa `float`.
- O frontend usa **apenas a chave pública (anon)**. A proteção real está nas políticas **RLS**: cada usuário só enxerga e altera os próprios dados.
- O banco garante a integridade: valor > 0, categoria do mesmo usuário **e** do mesmo tipo do lançamento, fixa/variável só em despesas.
- O CSV neutraliza injeção de fórmulas (`=`, `+`, `-`, `@`).
- Senhas são tratadas pelo Supabase Auth (hash), nunca pelo app.

## Estrutura de pastas

```
supabase/
  migrations/001_schema.sql   tabelas, índices, triggers, funções
  migrations/002_rls.sql      políticas de segurança
  setup.sql                   001 + 002 juntos (para colar no SQL Editor)
  tests/                      testes de RLS/constraints (rodam em PostgreSQL puro)
src/
  components/                 UI reutilizável (cards, formulário, listas, gráficos)
  contexts/                   AuthContext
  hooks/                      useAsync, useTransactionEditor
  lib/                        dinheiro, datas, estatísticas, CSV, cliente Supabase (+ testes)
  pages/                      Login, Cadastro, Dashboard, Lançamentos, Mensal, Relatórios
  services/                   acesso ao banco (único ponto que fala com o Supabase)
  types/
```

## Instalação e execução local

Requisitos: Node.js 18+ e uma conta gratuita no [Supabase](https://supabase.com).

### 1. Criar o projeto no Supabase

1. Em supabase.com, **New project**, escolha nome, senha do banco e região.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/setup.sql` e clique em **Run**. Isso cria as tabelas, o RLS e o trigger que gera o perfil e as categorias iniciais de cada novo usuário.
3. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable**.
   **Nunca** use a `service_role` no projeto.

### 2. Configurar autenticação

Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173` (em produção, o endereço do seu site).
- **Redirect URLs:** adicione `http://localhost:5173/redefinir-senha` (e a versão de produção).

Em **Authentication → Providers → Email**, mantenha "Confirm email" ligado (o app trata os dois casos). Para envio em volume, configure um SMTP próprio, pois o e-mail padrão do Supabase tem limite baixo.

### 3. Variáveis de ambiente

```bash
cp .env.example .env.local
```

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

### 4. Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes da lógica financeira
npm run build      # build de produção (inclui typecheck)
```

Para publicar (ex.: Vercel), configure as mesmas duas variáveis no painel e use `npm run build` com saída `dist`. Em hospedagem estática, configure o fallback de SPA (reescrever tudo para `index.html`).

## Testes

- `npm test` — conversão BRL ↔ centavos, datas, totais, saldo acumulado, categorias, CSV.
- `supabase/tests/` — rodam em um PostgreSQL comum: primeiro `00_supabase_stub.sql` (simula o schema `auth`), depois as migrations e `01_rls_and_constraints.sql`.

## Preparado para o futuro

A tabela `financial_goals` já existe com RLS, mas **sem interface ainda**. Metas, cartões, parcelamentos, contas, recorrências, notificações e PDF **não estão implementados**. A camada `services/` isola o acesso ao banco, e uma futura tabela de contas pode ser ligada às transações com uma coluna `account_id`.
