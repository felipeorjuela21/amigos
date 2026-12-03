import { NextResponse } from 'next/server'
import { findParticipant } from '@/lib/participants'
import { startSession } from '@/lib/server/auth'
import { asString, jsonError, readJson } from '@/lib/server/http'

/** Se entra escogiendo el nombre: solo sirven las personas de la lista fija. */
export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body) return jsonError('Solicitud inválida', 400)

  const person = findParticipant(asString(body.id))
  if (!person) return jsonError('Ese nombre no está en la ronda', 404)

  await startSession(person.id)
  return NextResponse.json({ ok: true })
}
