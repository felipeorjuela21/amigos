import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { jsonError, readJson } from '@/lib/server/http'

/** Solo quien organiza puede reiniciar el sorteo. El siguiente en revelar dispara uno nuevo. */
export async function POST(request: Request) {
  const me = await getCurrentUser()
  if (!me) return jsonError('Inicia sesión para continuar', 401)
  const body = await readJson(request)
  if (body?.action !== 'reset') return jsonError('Solicitud inválida', 400)
  if (!me.isOrganizer) return jsonError('Solo quien organiza la ronda puede reiniciar el sorteo', 403)

  await db().resetDraw()
  return NextResponse.json({ ok: true })
}
