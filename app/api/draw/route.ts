import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { drawSecretSanta } from '@/lib/server/draw'
import { jsonError, readJson } from '@/lib/server/http'

const DRAW_ERRORS = {
  'already-drawn': ['El sorteo ya está hecho', 409],
  'too-few': ['Se necesitan al menos dos personas para sortear', 400],
  changed: ['Alguien se acaba de unir. Intenta el sorteo de nuevo.', 409],
} as const

/** Solo quien organiza puede hacer o reiniciar el sorteo. */
export async function POST(request: Request) {
  const me = await getCurrentUser()
  if (!me) return jsonError('Inicia sesión para continuar', 401)
  const body = await readJson(request)
  const action = body?.action
  if (action !== 'draw' && action !== 'reset') return jsonError('Solicitud inválida', 400)

  const repo = db()
  if ((await repo.organizerId()) !== me.id) return jsonError('Solo quien organiza la ronda puede hacer el sorteo', 403)

  if (action === 'reset') {
    await repo.resetDraw()
    return NextResponse.json({ ok: true })
  }

  const participants = await repo.listParticipants()
  if (participants.length < 2) return jsonError(DRAW_ERRORS['too-few'][0], DRAW_ERRORS['too-few'][1])
  const result = await repo.saveDraw(drawSecretSanta(participants.map((person) => person.id)))
  if (!result.ok) {
    const [message, status] = DRAW_ERRORS[result.reason]
    return jsonError(message, status)
  }
  return NextResponse.json({ ok: true })
}
