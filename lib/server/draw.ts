import { randomInt } from 'node:crypto'

/**
 * Sortea el amigo secreto para TODOS a la vez.
 * Baraja (Fisher-Yates) y cada persona le regala a la siguiente; la última a la primera.
 * Ese círculo garantiza que nadie se saque a sí mismo y que nadie se repita.
 * Devuelve: id de quien regala -> id de quien recibe.
 */
export function drawSecretSanta(ids: string[]): Record<string, string> {
  if (ids.length < 2) throw new Error('Se necesitan al menos dos personas')
  const order = [...ids]
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1)
    ;[order[index], order[swapIndex]] = [order[swapIndex], order[index]]
  }
  const assignments: Record<string, string> = {}
  order.forEach((giverId, index) => {
    assignments[giverId] = order[(index + 1) % order.length]
  })
  return assignments
}
