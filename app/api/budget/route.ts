import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { asString, jsonError, readJson } from '@/lib/server/http'

const CURRENCIES = new Set(['COP', 'MXN', 'USD', 'EUR', 'ARS', 'CLP', 'PEN'])

export async function POST(request: Request) {
  const me = await getCurrentUser()
  if (!me) return jsonError('Inicia sesión para continuar', 401)
  const body = await readJson(request)
  if (!body) return jsonError('Solicitud inválida', 400)

  const minimum = Number(body.minimum)
  const maximum = Number(body.maximum)
  const currency = asString(body.currency)
  if (!CURRENCIES.has(currency)) return jsonError('Moneda no válida', 400)
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum < 0 || maximum <= 0 || minimum > maximum || maximum > 1e12) {
    return jsonError('El máximo debe ser igual o mayor que el mínimo', 400)
  }

  const repo = db()
  if ((await repo.organizerId()) !== me.id) return jsonError('Solo quien organiza puede cambiar el presupuesto', 403)
  await repo.setBudget({ minimum, maximum, currency })
  return NextResponse.json({ ok: true })
}
