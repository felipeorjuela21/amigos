import { NextResponse } from 'next/server'
import { startSession } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { asString, jsonError, readJson } from '@/lib/server/http'
import { normalizeEmail, validateEmail } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body) return jsonError('Solicitud inválida', 400)

  const email = normalizeEmail(asString(body.email))
  const problem = validateEmail(email)
  if (problem) return jsonError(problem, 400)

  const user = await db().findUserByEmail(email)
  if (!user) return jsonError('No encontramos una cuenta con ese correo. Créala primero.', 404)

  await startSession(user.id)
  return NextResponse.json({ ok: true })
}
