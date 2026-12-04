import type { PublicParticipant } from '@/lib/types'

/**
 * Las únicas personas de la ronda. Para cambiar la lista, edita este arreglo.
 * Ojo: el id sale del nombre, así que cambiar un nombre después del sorteo
 * obliga a reiniciarlo. La primera persona organiza la ronda.
 */
const NAMES = [
  'Mauricio Quintero',
  'Jacobo Quintero',
  'Mariana Quintero',
  'Santiago Quintero',
  'Luisa Alzate',
  'Julián Marín',
  'Carmenza Gómez',
  'Natalia Marín',
  'Adriana Vargas',
  'Carlos Arciniegas',
  'Elizabeth Cardona',
  'Juan Camilo Arciniegas',
  'Carlos Mario Arciniegas',
  'Luis Medardo',
  'Audrey Hanrryr',
  'Juanita',
]

const COLORS = ['rose', 'sage', 'butter', 'blue', 'lilac']

/** "Julián Marín" -> "julian marin": para buscar sin importar tildes ni mayúsculas. */
export function simplify(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

const toId = (name: string) => simplify(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')

export const PARTICIPANTS: PublicParticipant[] = NAMES.map((name, index) => ({
  id: toId(name),
  name,
  color: COLORS[index % COLORS.length],
  initials: initials(name),
  isOrganizer: index === 0,
}))

export const ORGANIZER = PARTICIPANTS[0]

export function findParticipant(id: string) {
  return PARTICIPANTS.find((person) => person.id === id) ?? null
}
