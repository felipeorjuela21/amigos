'use client'

import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Gift, Mail, Sparkles } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { EMAIL_MAX, NAME_MAX, normalizeEmail, validateEmail, validateName } from '@/lib/validation'

type Mode = 'login' | 'register'

export function AuthScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const problem = mode === 'register' ? validateName(name) ?? validateEmail(email) : validateEmail(email)
    if (problem) {
      setError(problem)
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email: normalizeEmail(email) }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error ?? 'Algo salió mal. Intenta de nuevo.')
        return
      }
      router.refresh()
    } catch {
      setError('No pudimos conectarnos. Revisa tu internet e intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const isRegister = mode === 'register'

  return (
    <main className="auth-shell">
      <section className="auth-aside" aria-hidden="true">
        <span className="brand auth-brand"><span className="brand-mark"><Gift size={19} strokeWidth={1.8} /></span><span>amigos<span className="brand-period">.</span></span></span>
        <div className="auth-aside-copy">
          <span className="auth-chip"><Sparkles size={14} /> La ronda bonita · 24 de diciembre</span>
          <h1>Un detalle secreto,<br /><em>hecho con cariño.</em></h1>
          <p>Cada persona entra con su correo y solo ella puede ver a quién le toca consentir.</p>
        </div>
        <div className="auth-floaters"><span>🎁</span><span>✨</span><span>🎄</span></div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="brand auth-brand-mobile"><span className="brand-mark"><Gift size={17} strokeWidth={1.8} /></span><span>amigos<span className="brand-period">.</span></span></span>
          <div className="auth-tabs" role="tablist" aria-label="Acceso">
            <button role="tab" aria-selected={!isRegister} className={!isRegister ? 'auth-tab-active' : ''} onClick={() => switchMode('login')}>Entrar</button>
            <button role="tab" aria-selected={isRegister} className={isRegister ? 'auth-tab-active' : ''} onClick={() => switchMode('register')}>Crear cuenta</button>
          </div>

          <p className="eyebrow">{isRegister ? 'ÚNETE A LA RONDA' : 'QUÉ BUENO VERTE'}</p>
          <h2>{isRegister ? 'Crea tu cuenta' : 'Bienvenido de vuelta'}</h2>
          <p className="auth-description">{isRegister ? 'Una cuenta por correo. Con ese mismo correo entrarás a ver tu amigo secreto.' : 'Escribe tu correo para ver tu sorpresa.'}</p>

          <form className="add-form auth-form" onSubmit={submit} noValidate>
            <AnimatePresence initial={false}>
              {isRegister && <motion.div className="auth-field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <label htmlFor="auth-name">Tu nombre</label>
                <input id="auth-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Como te conocen en el grupo" autoComplete="name" maxLength={NAME_MAX} />
              </motion.div>}
            </AnimatePresence>

            <div className="auth-field">
              <label htmlFor="auth-email">Correo electrónico</label>
              <div className="email-input-wrap"><Mail size={16} /><input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="camila@correo.com" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={EMAIL_MAX} /></div>
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <button className="primary-action modal-submit" type="submit" disabled={loading}>
              {loading ? 'Un momento…' : isRegister ? 'Crear mi cuenta' : 'Entrar'} {!loading && <ArrowRight size={15} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'}{' '}
            <button className="text-link" onClick={() => switchMode(isRegister ? 'login' : 'register')}>{isRegister ? 'Entra aquí' : 'Créala aquí'}</button>
          </p>
        </div>
      </section>
    </main>
  )
}
