/**
 * Todo el SQL de la app vive aquí. Recibe una función `query` para poder usar
 * Neon en producción y otro Postgres (p. ej. PGlite) en pruebas.
 * Sin imports de valores: solo tipos, para que se pueda probar fuera de Next.
 *
 * Las personas NO están en la base: la lista fija vive en lib/participants.ts.
 * Aquí solo se guardan sesiones, el sorteo y el presupuesto, usando el id de cada persona.
 */
import type { GiftBudget } from '../types'

export type Row = Record<string, unknown>
export type Query = (text: string, params?: unknown[]) => Promise<Row[]>

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS member_sessions (
     token_hash text PRIMARY KEY,
     member_id text NOT NULL,
     expires_at timestamptz NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS draw_pairs (
     giver_id text PRIMARY KEY,
     receiver_id text NOT NULL UNIQUE,
     CHECK (giver_id <> receiver_id)
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     id int PRIMARY KEY CHECK (id = 1),
     budget_min numeric(14, 2) NOT NULL,
     budget_max numeric(14, 2) NOT NULL,
     currency text NOT NULL
   )`,
]

const isUniqueViolation = (error: unknown) => (error as { code?: string })?.code === '23505'

export function createRepo(rawQuery: Query) {
  // Las tablas se crean solas la primera vez (una vez por arranque del servidor).
  let ready: Promise<void> | null = null
  const ensureSchema = () => {
    ready ??= (async () => {
      for (const statement of SCHEMA) await rawQuery(statement)
    })().catch((error) => {
      ready = null
      throw error
    })
    return ready
  }
  const query: Query = async (text, params) => {
    await ensureSchema()
    return rawQuery(text, params)
  }

  return {
    async createSession(tokenHash: string, memberId: string, expiresAt: Date) {
      await query('DELETE FROM member_sessions WHERE expires_at < now()')
      await query('INSERT INTO member_sessions (token_hash, member_id, expires_at) VALUES ($1, $2, $3)', [tokenHash, memberId, expiresAt.toISOString()])
    },

    async deleteSession(tokenHash: string) {
      await query('DELETE FROM member_sessions WHERE token_hash = $1', [tokenHash])
    },

    async memberForSession(tokenHash: string): Promise<string | null> {
      const rows = await query('SELECT member_id FROM member_sessions WHERE token_hash = $1 AND expires_at > now()', [tokenHash])
      return rows[0] ? String(rows[0].member_id) : null
    },

    async isDrawDone() {
      const rows = await query('SELECT EXISTS (SELECT 1 FROM draw_pairs) AS done')
      return rows[0]?.done === true
    },

    /** Guarda el sorteo solo si no había uno. Si dos personas lo disparan a la vez, gana una sola. */
    async saveDrawIfMissing(pairs: Record<string, string>) {
      const givers = Object.keys(pairs)
      try {
        await query(
          `INSERT INTO draw_pairs (giver_id, receiver_id)
           SELECT g, r FROM unnest($1::text[], $2::text[]) AS t(g, r)
           WHERE NOT EXISTS (SELECT 1 FROM draw_pairs)`,
          [givers, givers.map((giver) => pairs[giver])],
        )
      } catch (error) {
        if (!isUniqueViolation(error)) throw error
      }
    },

    async resetDraw() {
      await query('DELETE FROM draw_pairs')
    },

    async receiverIdFor(giverId: string): Promise<string | null> {
      const rows = await query('SELECT receiver_id FROM draw_pairs WHERE giver_id = $1', [giverId])
      return rows[0] ? String(rows[0].receiver_id) : null
    },

    async getBudget(): Promise<GiftBudget | null> {
      const rows = await query('SELECT budget_min::float8 AS minimum, budget_max::float8 AS maximum, currency FROM settings WHERE id = 1')
      return rows[0] ? { minimum: Number(rows[0].minimum), maximum: Number(rows[0].maximum), currency: String(rows[0].currency) } : null
    },

    async setBudget(budget: GiftBudget) {
      await query(
        `INSERT INTO settings (id, budget_min, budget_max, currency) VALUES (1, $1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET budget_min = EXCLUDED.budget_min, budget_max = EXCLUDED.budget_max, currency = EXCLUDED.currency`,
        [budget.minimum, budget.maximum, budget.currency],
      )
    },
  }
}

export type Repo = ReturnType<typeof createRepo>
