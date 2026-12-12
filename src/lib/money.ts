const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 123456 -> "R$ 1.234,56" */
export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/ /g, ' ')
}

/**
 * Converte texto digitado ("1.234,56", "1234,5", "R$ 10") em centavos inteiros.
 * Retorna null se o texto for inválido. Nunca usa float para o resultado.
 */
export function parseBRLToCents(input: string): number | null {
  const cleaned = input.replace(/R\$|\s/g, '')
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(cleaned)) return null
  const [intPart, decPart = ''] = cleaned.replace(/\./g, '').split(',')
  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}

/** 123456 -> "1234,56" (para preencher campos de edição) */
export function centsToInput(cents: number): string {
  const abs = Math.abs(cents)
  return `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`
}
