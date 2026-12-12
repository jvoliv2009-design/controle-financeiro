export interface DbError {
  message: string
  code?: string
}

/** Traduz erros comuns do PostgreSQL/PostgREST para mensagens que o usuário entende. */
export function friendlyMessage(e: DbError): string {
  switch (e.code) {
    case '23505':
      return 'Já existe um registro com esse nome.'
    case '23503':
      return 'Este item está em uso (há lançamentos ou recorrências vinculados) e não pode ser removido.'
    case '23514':
      return 'Algum valor informado é inválido.'
    case '42501':
      return 'Sem permissão para esta operação. Confira se o setup.sql foi aplicado por completo.'
    case 'PGRST205':
    case '42P01':
    case 'PGRST202':
    case '42883':
      return 'Falta aplicar a migração 003 no Supabase (veja o README).'
    default:
      return e.message
  }
}

export function fail(error: DbError | null): asserts error is null {
  if (error) throw new Error(friendlyMessage(error))
}
