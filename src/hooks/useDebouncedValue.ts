import { useEffect, useState } from 'react'

/** Atrasa a atualização de um valor (ex.: texto de busca) para não consultar o banco a cada tecla. */
export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(id)
  }, [value, delayMs])
  return debounced
}
