/** Tipos compartidos entre el servidor y el navegador. */

export type GiftBudget = { minimum: number; maximum: number; currency: string }

export type PublicParticipant = {
  id: string
  name: string
  email: string
  color: string
  initials: string
  isOrganizer: boolean
}
