import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { findParticipant } from '@/lib/participants'
import { db } from '@/lib/server/db'
import type { PublicParticipant } from '@/lib/types'

const SESSION_COOKIE = 'amigos_session'
const SESSION_DAYS = 30

// En la base solo se guarda el hash del token: si alguien lee la tabla no puede usar las sesiones.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function startSession(memberId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await db().createSession(hashToken(token), memberId, expiresAt)
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export async function endSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) await db().deleteSession(hashToken(token))
  store.delete(SESSION_COOKIE)
}

/** La persona con sesión abierta, o null. Si ya no está en la lista, cuenta como sin sesión. */
export async function getCurrentUser(): Promise<PublicParticipant | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const memberId = await db().memberForSession(hashToken(token))
  return memberId ? findParticipant(memberId) : null
}
