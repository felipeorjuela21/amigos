'use client'

import { ArrowRight, Check, Gift, Search, Sparkles } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { simplify } from '@/lib/participants'
import type { PublicParticipant } from '@/lib/types'

export function AuthScreen({ participants }: { participants: PublicParticipant[] }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<PublicParticipant | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const visible = useMemo(() => {
    const term = simplify(search)
    return term ? participants.filter((person) => simplify(person.name).includes(term)) : participants
  }, [participants, search])

  const enter = async () => {
    if (!selected) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selected.id }),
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

  return (
    <main className="auth-shell">
      <section className="auth-aside" aria-hidden="true">
        <span className="brand auth-brand"><span className="brand-mark"><Gift size={19} strokeWidth={1.8} /></span><span>amigos<span className="brand-period">.</span></span></span>
        <div className="auth-aside-copy">
          <span className="auth-chip"><Sparkles size={14} /> La ronda bonita · 24 de diciembre</span>
          <h1>Un detalle secreto,<br /><em>hecho con cariño.</em></h1>
          <p>Busca tu nombre, entra y descubre a quién te toca consentir. Solo tú verás tu resultado.</p>
        </div>
        <div className="auth-floaters"><span>🎁</span><span>✨</span><span>🎄</span></div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="brand auth-brand-mobile"><span className="brand-mark"><Gift size={17} strokeWidth={1.8} /></span><span>amigos<span className="brand-period">.</span></span></span>
          <p className="eyebrow">QUÉ BUENO VERTE</p>
          <h2>¿Quién eres?</h2>
          <p className="auth-description">Toca tu nombre para entrar. Somos {participants.length} en la ronda.</p>

          <label className="email-input-wrap name-search" htmlFor="name-search">
            <Search size={16} />
            <input id="name-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Busca tu nombre" autoComplete="off" spellCheck={false} />
          </label>

          <div className="name-list" role="listbox" aria-label="Participantes">
            {visible.map((person) => {
              const isSelected = selected?.id === person.id
              return (
                <button key={person.id} type="button" role="option" aria-selected={isSelected} className={`name-option ${isSelected ? 'name-option-selected' : ''}`} onClick={() => { setSelected(person); setError('') }}>
                  <span className={`avatar avatar-small avatar-${person.color}`} aria-hidden="true">{person.initials}</span>
                  <span className="name-option-label">{person.name}</span>
                  {isSelected && <Check size={16} className="name-option-check" />}
                </button>
              )
            })}
            {visible.length === 0 && <p className="name-empty">No encontramos ese nombre. Revisa cómo lo escribiste.</p>}
          </div>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="primary-action modal-submit auth-enter" type="button" onClick={enter} disabled={!selected || loading}>
            {loading ? 'Entrando…' : selected ? <>Soy {selected.name.split(' ')[0]}, entrar <ArrowRight size={15} /></> : 'Escoge tu nombre'}
          </button>
        </div>
      </section>
    </main>
  )
}
