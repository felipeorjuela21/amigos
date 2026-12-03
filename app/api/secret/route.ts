import { NextResponse } from 'next/server'
import { findParticipant, ORGANIZER, PARTICIPANTS } from '@/lib/participants'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { drawSecretSanta } from '@/lib/server/draw'
import { jsonError } from '@/lib/server/http'

/**
 * Devuelve SOLO el amigo secreto de quien tiene la sesión abierta.
 * La primera vez que alguien revela, se hace el sorteo para toda la lista.
 */
export async function GET() {
  const me = await getCurrentUser()
  if (!me) return jsonError('Inicia sesión para continuar', 401)

  const repo = db()
  let receiverId = await repo.receiverIdFor(me.id)
  if (!receiverId && !(await repo.isDrawDone())) {
    await repo.saveDrawIfMissing(drawSecretSanta(PARTICIPANTS.map((person) => person.id)))
    receiverId = await repo.receiverIdFor(me.id)
  }

  const receiver = receiverId ? findParticipant(receiverId) : null
  if (!receiver) return jsonError(`La lista cambió después del sorteo. Pídele a ${ORGANIZER.name} que lo reinicie.`, 409)
  return NextResponse.json({ receiver }, { headers: { 'Cache-Control': 'no-store' } })
}
