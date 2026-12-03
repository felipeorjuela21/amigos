/**
 * Todo el SQL de la app vive aquí. Recibe una función `query` para poder usar
 * Neon en producción y otro Postgres (p. ej. PGlite) en pruebas.
 * Sin imports de valores: solo tipos, para que se pueda probar fuera de Next.
 */
import type { GiftBudget, PublicParticipant } from '../types'

export type Row = Record<string, unknown>
export type Query = (text: string, params?: unknown[]) => Promise<Row[]>

export type StoredUser = { id: string; email: string; name: string }

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     email text NOT NULL UNIQUE,
     name text NOT NULL,
     color text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT clock_timestamp()
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash text PRIMARY KEY,
     user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at timestamptz NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS assignments (
     giver_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     receiver_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
     CHECK (giver_id <> receiver_id)
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     id int PRIMARY KEY CHECK (id = 1),
     budget_min numeric(14, 2) NOT NULL,
     budget_max numeric(14, 2) NOT NULL,
     currency text NOT NULL
   )`,
]

const COLORS = ['rose', 'sage', 'butter', 'blue', 'lilac']

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')
}

function toParticipant(row: Row, organizerId: string | null): PublicParticipant {
  const name = String(row.name)
  return { id: String(row.id), name, email: String(row.email), color: String(row.color), initials: initials(name), isOrganizer: row.id === organizerId }
}

const isUniqueViolation = (error: unknown) => (error as { code?: string })?.code === '23505'

export type RegisterResult = { ok: true; id: string } | { ok: false; reason: 'email-taken' | 'draw-done' }
export type DrawResult = { ok: true } | { ok: false; reason: 'already-drawn' | 'too-few' | 'changed' }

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

  /** La primera persona que se registró organiza la ronda. */
  async function organizerId(): Promise<string | null> {
    const rows = await query('SELECT id FROM users ORDER BY created_at, id LIMIT 1')
    return rows[0] ? String(rows[0].id) : null
  }

  return {
    organizerId,

    async listParticipants(): Promise<PublicParticipant[]> {
      const rows = await query('SELECT id, email, name, color FROM users ORDER BY created_at, id')
      const organizer = rows[0] ? String(rows[0].id) : null
      return rows.map((row) => toParticipant(row, organizer))
    },

    async findUserByEmail(email: string): Promise<StoredUser | null> {
      const rows = await query('SELECT id, email, name FROM users WHERE email = $1', [email])
      return rows[0] ? { id: String(rows[0].id), email: String(rows[0].email), name: String(rows[0].name) } : null
    },

    /** Crea la cuenta solo si el correo no existe y aún no se ha hecho el sorteo. */
    async createUser(email: string, name: string): Promise<RegisterResult> {
      try {
        const rows = await query(
          `INSERT INTO users (email, name, color)
           SELECT $1, $2, (ARRAY[${COLORS.map((color) => `'${color}'`).join(',')}])[(SELECT count(*) FROM users) % ${COLORS.length} + 1]
           WHERE NOT EXISTS (SELECT 1 FROM assignments)
           ON CONFLICT (email) DO NOTHING
           RETURNING id`,
          [email, name],
        )
        if (rows[0]) return { ok: true, id: String(rows[0].id) }
      } catch (error) {
        if (!isUniqueViolation(error)) throw error
        return { ok: false, reason: 'email-taken' }
      }
      return (await this.isDrawDone()) ? { ok: false, reason: 'draw-done' } : { ok: false, reason: 'email-taken' }
    },

    async createSession(tokenHash: string, userId: string, expiresAt: Date) {
      await query('DELETE FROM sessions WHERE expires_at < now()')
      await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [tokenHash, userId, expiresAt.toISOString()])
    },

    async deleteSession(tokenHash: string) {
      await query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash])
    },

    async userForSession(tokenHash: string): Promise<StoredUser | null> {
      const rows = await query(
        `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > now()`,
        [tokenHash],
      )
      return rows[0] ? { id: String(rows[0].id), email: String(rows[0].email), name: String(rows[0].name) } : null
    },

    async isDrawDone() {
      const rows = await query('SELECT EXISTS (SELECT 1 FROM assignments) AS done')
      return rows[0]?.done === true
    },

    /**
     * Guarda el sorteo en una sola sentencia: solo si no había uno y si nadie
     * se registró mientras tanto (la cantidad de personas debe coincidir).
     */
    async saveDraw(pairs: Record<string, string>): Promise<DrawResult> {
      const givers = Object.keys(pairs)
      if (givers.length < 2) return { ok: false, reason: 'too-few' }
      try {
        const rows = await query(
          `INSERT INTO assignments (giver_id, receiver_id)
           SELECT g, r FROM unnest($1::uuid[], $2::uuid[]) AS t(g, r)
           WHERE NOT EXISTS (SELECT 1 FROM assignments)
             AND (SELECT count(*) FROM users) = cardinality($1::uuid[])
           RETURNING giver_id`,
          [givers, givers.map((giver) => pairs[giver])],
        )
        if (rows.length === givers.length) return { ok: true }
      } catch (error) {
        if (!isUniqueViolation(error)) throw error
        return { ok: false, reason: 'already-drawn' }
      }
      return (await this.isDrawDone()) ? { ok: false, reason: 'already-drawn' } : { ok: false, reason: 'changed' }
    },

    async resetDraw() {
      await query('DELETE FROM assignments')
    },

    async receiverFor(giverId: string): Promise<PublicParticipant | null> {
      const rows = await query(
        `SELECT u.id, u.email, u.name, u.color FROM assignments a JOIN users u ON u.id = a.receiver_id WHERE a.giver_id = $1`,
        [giverId],
      )
      return rows[0] ? toParticipant(rows[0], await organizerId()) : null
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
