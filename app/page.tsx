import { AuthScreen } from '@/components/auth-screen'
import { SecretSantaDashboard } from '@/components/secret-santa-dashboard'
import { PARTICIPANTS } from '@/lib/participants'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'

// Depende de la sesión de cada persona: nunca se pre-renderiza.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const me = await getCurrentUser()
  if (!me) return <AuthScreen participants={PARTICIPANTS} />

  const repo = db()
  const [drawDone, budget] = await Promise.all([repo.isDrawDone(), repo.getBudget()])
  return <SecretSantaDashboard me={me} participants={PARTICIPANTS} drawDone={drawDone} budget={budget} />
}
