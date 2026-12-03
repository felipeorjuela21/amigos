import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { jsonError } from '@/lib/server/http'

/** Devuelve SOLO el amigo secreto de quien tiene la sesión abierta. */
export async function GET() {
  const me = await getCurrentUser()
  if (!me) return jsonError('Inicia sesión para continuar', 401)
  const repo = db()
  if (!(await repo.isDrawDone())) return jsonError('Todavía no se ha hecho el sorteo', 409)
  const receiver = await repo.receiverFor(me.id)
  if (!receiver) return jsonError('No encontramos tu asignación. Pídele a quien organiza que repita el sorteo.', 404)
  return NextResponse.json({ receiver }, { headers: { 'Cache-Control': 'no-store' } })
}
