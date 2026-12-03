import { AuthScreen } from '@/components/auth-screen'
import { SecretSantaDashboard } from '@/components/secret-santa-dashboard'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'

// Depende de la sesión de cada persona: nunca se pre-renderiza.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const me = await getCurrentUser()
  if (!me) return <AuthScreen />

  const repo = db()
  const [participants, drawDone, budget] = await Promise.all([repo.listParticipants(), repo.isDrawDone(), repo.getBudget()])
  const current = participants.find((person) => person.id === me.id)
  if (!current) return <AuthScreen />

  return <SecretSantaDashboard me={current} participants={participants} drawDone={drawDone} budget={budget} />
}
