import { neon } from '@neondatabase/serverless'
import { createRepo, type Repo, type Row } from '@/lib/server/repo'

let repo: Repo | null = null

/** Conexión a Neon (Postgres). Necesita DATABASE_URL en .env.local o en Vercel. */
export function db(): Repo {
  if (repo) return repo
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('Falta DATABASE_URL: copia la cadena de conexión de Neon en .env.local')
  const sql = neon(url)
  repo = createRepo((text, params) => sql.query(text, params) as Promise<Row[]>)
  return repo
}
