import test from 'node:test'
import assert from 'node:assert/strict'
import { formatBRL, parseBRLToCents, centsToInput } from './money.ts'
import { addMonths, monthRange, lastMonths, formatDateBR } from './dates.ts'
import { summarize, monthlySeries, byCategory, percentChange } from './stats.ts'
import { transactionsToCSV } from './csv.ts'
import type { Transaction } from '../types/index.ts'

const tx = (o: Partial<Transaction>): Transaction => ({
  id: 'x', type: 'expense', description: 'd', amount_cents: 100, occurred_on: '2026-03-10',
  category_id: 'c', payment_method: null, expense_kind: null, notes: null, category: { name: 'Lazer' }, ...o,
})

test('formatBRL', () => {
  assert.equal(formatBRL(123456), 'R$ 1.234,56')
  assert.equal(formatBRL(5), 'R$ 0,05')
})

test('parseBRLToCents aceita formatos válidos', () => {
  assert.equal(parseBRLToCents('1.234,56'), 123456)
  assert.equal(parseBRLToCents('R$ 10'), 1000)
  assert.equal(parseBRLToCents('0,5'), 50)
  assert.equal(parseBRLToCents('1234'), 123400)
  assert.equal(parseBRLToCents('19,90'), 1990)
})

test('parseBRLToCents rejeita entradas inválidas', () => {
  for (const bad of ['', 'abc', '1,234,56', '1.23', '-5', '10,999', '1..000']) {
    assert.equal(parseBRLToCents(bad), null, bad)
  }
})

test('sem erro de ponto flutuante (0,1 + 0,2)', () => {
  const a = parseBRLToCents('0,10')!
  const b = parseBRLToCents('0,20')!
  assert.equal(a + b, 30)
})

test('centsToInput', () => assert.equal(centsToInput(123405), '1234,05'))

test('datas', () => {
  assert.equal(addMonths('2026-01', -1), '2025-12')
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.deepEqual(monthRange('2024-02'), { from: '2024-02-01', to: '2024-02-29' })
  assert.deepEqual(lastMonths('2026-02', 3), ['2025-12', '2026-01', '2026-02'])
  assert.equal(formatDateBR('2026-03-09'), '09/03/2026')
})

test('summarize e percentChange', () => {
  const s = summarize([tx({ type: 'income', amount_cents: 1000 }), tx({ amount_cents: 400 })])
  assert.deepEqual(s, { income: 1000, expense: 400, result: 600, count: 2 })
  assert.equal(percentChange(150, 100), 50)
  assert.equal(percentChange(10, 0), null)
})

test('monthlySeries acumula saldo', () => {
  const txs = [
    tx({ type: 'income', amount_cents: 1000, occurred_on: '2026-01-05' }),
    tx({ amount_cents: 300, occurred_on: '2026-02-05' }),
  ]
  const s = monthlySeries(txs, ['2026-01', '2026-02', '2026-03'], 500)
  assert.deepEqual(s.map((p) => p.balance), [1500, 1200, 1200])
})

test('byCategory ordena e calcula participação', () => {
  const r = byCategory([tx({ amount_cents: 300 }), tx({ amount_cents: 100, category: { name: 'Saúde' } })], 'expense')
  assert.equal(r[0].name, 'Lazer')
  assert.equal(r[0].share, 0.75)
})

test('CSV: separador, BOM, escape e proteção contra fórmulas', () => {
  const csv = transactionsToCSV([tx({ description: '=HYPERLINK("x")', notes: 'a;b', amount_cents: 1050 })])
  assert.ok(csv.startsWith('﻿Data;Tipo'))
  assert.ok(csv.includes("\"'=HYPERLINK(\"\"x\"\")\""))
  assert.ok(csv.includes('"a;b"'))
  assert.ok(csv.includes('-10,50'))
})
