import { NextResponse } from 'next/server'

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

/**
 * Lee el cuerpo JSON. Exigir application/json evita que otro sitio envíe
 * formularios a nombre de la persona (un form HTML normal no puede mandar ese tipo).
 */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.includes('application/json')) return null
  try {
    const body = await request.json()
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export const asString = (value: unknown) => (typeof value === 'string' ? value : '')
