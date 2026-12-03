import { NextResponse } from 'next/server'
import { startSession } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { asString, jsonError, readJson } from '@/lib/server/http'
import { normalizeEmail, validateEmail, validateName } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body) return jsonError('Solicitud inválida', 400)

  const name = asString(body.name).trim()
  const email = normalizeEmail(asString(body.email))
  const problem = validateName(name) ?? validateEmail(email)
  if (problem) return jsonError(problem, 400)

  // Una cuenta por correo: la base rechaza correos repetidos.
  const result = await db().createUser(email, name)
  if (!result.ok) {
    return result.reason === 'draw-done'
      ? jsonError('El sorteo ya se hizo. Pídele a quien organiza que lo reinicie para poder entrar.', 409)
      : jsonError('Ya hay una cuenta con ese correo. Usa "Entrar" para ingresar.', 409)
  }

  await startSession(result.id)
  return NextResponse.json({ ok: true }, { status: 201 })
}
