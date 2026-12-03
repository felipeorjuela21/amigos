'use client'

import { GiftScene } from '@/components/gift-scene'
import type { GiftBudget, PublicParticipant } from '@/lib/types'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Crown,
  Gift,
  Heart,
  LockKeyhole,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const budgetCurrencies = [
  { code: 'COP', label: 'COP — peso colombiano' },
  { code: 'MXN', label: 'MXN — peso mexicano' },
  { code: 'USD', label: 'USD — dólar estadounidense' },
  { code: 'EUR', label: 'EUR — euro' },
  { code: 'ARS', label: 'ARS — peso argentino' },
  { code: 'CLP', label: 'CLP — peso chileno' },
  { code: 'PEN', label: 'PEN — sol peruano' },
]

function formatBudget(amount: number, currency: string) {
  const formatted = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(amount)
  return `${formatted} ${currency}`
}

async function postJson(url: string, body: unknown = {}) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? 'Algo salió mal. Intenta de nuevo.')
  return data
}

function Avatar({ participant, size = 'normal' }: { participant: PublicParticipant; size?: 'normal' | 'small' }) {
  return <span className={`avatar avatar-${participant.color} ${size === 'small' ? 'avatar-small' : ''}`} aria-hidden="true">{participant.initials}</span>
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{action}</div>
}

type Props = {
  me: PublicParticipant
  participants: PublicParticipant[]
  drawDone: boolean
  budget: GiftBudget | null
}

export function SecretSantaDashboard({ me, participants, drawDone, budget }: Props) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('Mi sorpresa')
  const [secret, setSecret] = useState<PublicParticipant | null>(null)
  const [busy, setBusy] = useState(false)
  const [showBudget, setShowBudget] = useState(false)
  const [budgetMinimum, setBudgetMinimum] = useState('')
  const [budgetMaximum, setBudgetMaximum] = useState('')
  const [budgetCurrency, setBudgetCurrency] = useState('COP')
  const [toast, setToast] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const isOrganizer = me.isOrganizer
  const organizer = participants.find((person) => person.isOrganizer)
  const firstName = (person: PublicParticipant) => person.name.split(' ')[0]

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3200)
  }

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Algo salió mal. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const logout = () => run(async () => {
    await postJson('/api/auth/logout')
    router.refresh()
  })

  const copyInvite = () => {
    if (drawDone) {
      notify('El sorteo ya se hizo: para sumar a alguien hay que reiniciarlo')
      return
    }
    navigator.clipboard?.writeText(window.location.origin).catch(() => undefined)
    notify('Enlace copiado: compártelo para que cada quien cree su cuenta')
  }

  const makeDraw = () => run(async () => {
    await postJson('/api/draw', { action: 'draw' })
    notify('¡Sorteo hecho! Ya cada quien puede ver su amigo secreto')
    router.refresh()
  })

  const resetDraw = () => {
    if (!window.confirm('¿Reiniciar el sorteo? Los resultados actuales se borrarán y habrá que sortear de nuevo.')) return
    run(async () => {
      await postJson('/api/draw', { action: 'reset' })
      setSecret(null)
      notify('Sorteo reiniciado. Ya pueden entrar personas nuevas')
      router.refresh()
    })
  }

  const revealSecret = () => run(async () => {
    const response = await fetch('/api/secret', { cache: 'no-store' })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error ?? 'No pudimos ver tu resultado')
    setSecret(data.receiver)
  })

  const openBudgetForm = () => {
    setBudgetMinimum(budget?.minimum.toString() ?? '')
    setBudgetMaximum(budget?.maximum.toString() ?? '')
    setBudgetCurrency(budget?.currency ?? 'COP')
    setShowBudget(true)
  }

  const saveBudget = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const minimum = Number(budgetMinimum)
    const maximum = Number(budgetMaximum)
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum < 0 || maximum <= 0 || minimum > maximum) {
      notify('El máximo debe ser igual o mayor que el mínimo')
      return
    }
    run(async () => {
      await postJson('/api/budget', { minimum, maximum, currency: budgetCurrency })
      setShowBudget(false)
      notify('Presupuesto actualizado para cada regalo')
      router.refresh()
    })
  }

  const navItems = [
    { label: 'Mi sorpresa', icon: Gift },
    { label: 'Participantes', icon: UsersRound },
    { label: 'Calendario', icon: CalendarDays },
  ]

  const hero = drawDone
    ? { kicker: 'TU SORPRESA TE ESPERA', text: <>Tu persona especial ya fue elegida.<br />¿Lista para descubrirla?</> }
    : isOrganizer
      ? { kicker: 'TODO LISTO PARA SORTEAR', text: <>Cuando estén todos, haz el sorteo.<br />Cada quien verá solo su resultado.</> }
      : { kicker: 'ESPERANDO EL SORTEO', text: <>Ya estás en la ronda.<br />{organizer ? `${firstName(organizer)} hará el sorteo muy pronto.` : 'El sorteo se hará muy pronto.'}</> }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#inicio" aria-label="Amigos, inicio">
          <span className="brand-mark"><Gift size={19} strokeWidth={1.8} /></span>
          <span>amigos<span className="brand-period">.</span></span>
        </a>
        <div className="event-switcher">
          <span className="event-icon"><Sparkles size={15} /></span>
          <span className="event-switcher-copy"><strong>La ronda bonita</strong><small>Regalo del 24 de diciembre</small></span>
          <ChevronDown size={15} className="event-chevron" />
        </div>
        <p className="sidebar-label">TU ESPACIO</p>
        <nav className="side-nav" aria-label="Navegación principal">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${activeTab === label ? 'nav-active' : ''}`} onClick={() => { setActiveTab(label); setMobileNavOpen(false) }} aria-current={activeTab === label ? 'page' : undefined}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {label === 'Participantes' && <span className="nav-count">{participants.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="note-sparkle"><Sparkles size={15} /></span>
          <p>El mejor regalo<br />es pensar en alguien.</p>
          <span className="note-small">Hecho para compartir</span>
        </div>
        <div className="sidebar-bottom">
          <div className="profile-row">
            <Avatar participant={me} size="small" />
            <span className="profile-copy"><strong>{me.name}</strong><small>{me.email}</small></span>
            <button className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={logout} disabled={busy}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      {mobileNavOpen && <button className="sidebar-scrim" aria-label="Cerrar menú" onClick={() => setMobileNavOpen(false)} />}

      <div className="main-panel" id="inicio">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Abrir menú" onClick={() => setMobileNavOpen((open) => !open)}><Menu size={19} /></button>
          <div className="breadcrumb"><span>Mis rondas</span><ChevronRight size={14} /><strong>La ronda bonita</strong></div>
          <div className="top-actions">
            {isOrganizer && <span className="demo-status"><Crown size={13} /> Organizas la ronda</span>}
            <button className="icon-button notification-button" aria-label="Notificaciones" onClick={() => notify(drawDone ? 'El sorteo ya está hecho' : 'Aún no se ha hecho el sorteo')}><Bell size={18} />{drawDone && <i />}</button>
            <button className="logout-button" onClick={logout} disabled={busy}><LogOut size={15} /> <span>Salir</span></button>
          </div>
        </header>

        <div className="page-content">
          {activeTab === 'Mi sorpresa' && <>
            <section className="welcome-row">
              <div><p className="eyebrow welcome-eyebrow">UNA TRADICIÓN, MUCHAS SONRISAS</p><h1>Hola, {firstName(me)}<span className="wave-mark">.</span></h1><p className="welcome-subtitle">Tu ronda de cariño ya está tomando forma.</p></div>
              <button className="soft-action" onClick={copyInvite}><Send size={15} /> Invitar amigos</button>
            </section>

            <section className="hero-card" aria-labelledby="gift-heading">
              <div className="hero-copy">
                <div className="hero-kicker"><span className="live-dot" /> {hero.kicker}</div>
                <h2 id="gift-heading">Un detalle secreto,<br /><span>hecho con cariño.</span></h2>
                <p>{hero.text}</p>
                {drawDone && <button className="reveal-button" onClick={revealSecret} disabled={busy}>{secret ? 'Ver mi amigo secreto' : 'Revelar mi amigo secreto'}<ArrowRight size={16} /></button>}
                {!drawDone && isOrganizer && <button className="reveal-button" onClick={makeDraw} disabled={busy || participants.length < 2}><Shuffle size={16} /> Hacer el sorteo ({participants.length})</button>}
                {!drawDone && !isOrganizer && <button className="reveal-button" disabled>Aún no hay sorteo</button>}
                <div className="private-note">
                  <LockKeyhole size={13} />
                  {!drawDone && isOrganizer && participants.length < 2 ? 'Se necesitan al menos dos personas para sortear' : 'Solo tú puedes ver tu resultado'}
                </div>
                {drawDone && isOrganizer && <button className="text-link reset-link" onClick={resetDraw} disabled={busy}><RotateCcw size={13} /> Reiniciar sorteo</button>}
              </div>
              <div className="hero-visual"><GiftScene /><div className="gift-tag"><span>con cariño</span><Heart size={12} fill="currentColor" /></div></div>
            </section>

            <AnimatePresence>
              {secret && <motion.section className="secret-result" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }} aria-live="polite">
                <span className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--i': index } as React.CSSProperties} />)}</span>
                <div className="result-avatar"><Avatar participant={secret} /><span className="result-badge"><Gift size={13} /></span></div><div className="result-copy"><span>TE TOCÓ CONSENTIR A</span><strong>{secret.name}</strong><small>Que no se te escape el secreto.</small></div><button className="result-close" aria-label="Ocultar resultado" onClick={() => setSecret(null)}><X size={17} /></button>
              </motion.section>}
            </AnimatePresence>

            <section className="details-grid">
              <article className="detail-card date-card">
                <div className="detail-card-top"><span className="detail-icon date-icon"><CalendarDays size={17} /></span><span className="detail-tag">FALTA POQUITO</span></div>
                <p className="eyebrow">DÍA DEL REGALO</p><h3>24 <span>dic</span></h3><p className="detail-sub">6:00 p. m. · Intercambio de regalos</p>
                <div className="card-divider" /><div className="mini-avatars">{participants.slice(0, 4).map((person) => <Avatar key={person.id} participant={person} size="small" />)}{participants.length > 4 && <span className="avatar-extra">+{participants.length - 4}</span>}<span className="attending-label">{participants.length} {participants.length === 1 ? 'se apuntó' : 'se apuntaron'}</span></div>
              </article>
              <article className="detail-card gift-day-card">
                <div className="detail-card-top"><span className="detail-icon event-gift-icon"><Gift size={17} /></span><span className="detail-tag tag-sweets">UNA SOLA FECHA</span></div>
                <p className="eyebrow">EL 24 DE DICIEMBRE</p><h3>Un regalo</h3><p className="detail-sub">Una sorpresa para compartir en nuestra ronda.</p>
                <button className="text-link" onClick={() => setActiveTab('Calendario')}>Ver la fecha <ArrowRight size={14} /></button>
              </article>
              <article className="detail-card budget-card">
                <div className="detail-card-top"><span className="detail-icon budget-icon"><Wallet size={17} /></span><span className={`detail-tag ${budget ? 'tag-sweets' : ''}`}>{budget ? 'RANGO ACORDADO' : 'POR DEFINIR'}</span></div>
                <p className="eyebrow">PRESUPUESTO POR PERSONA</p>
                <h3>{budget ? formatBudget(budget.maximum, budget.currency) : 'Aún sin definir'}</h3>
                <p className="detail-sub">{budget ? `Desde ${formatBudget(budget.minimum, budget.currency)} por regalo` : isOrganizer ? 'Acuerden un rango cómodo para toda la ronda.' : 'Quien organiza definirá el rango.'}</p>
                {isOrganizer && <button className="text-link" onClick={openBudgetForm}>{budget ? 'Editar presupuesto' : 'Definir presupuesto'} <ArrowRight size={14} /></button>}
              </article>
            </section>

            <section className="people-section">
              <SectionHeading eyebrow="EL CÍRCULO" title="La pandilla" action={<button className="text-link people-link" onClick={() => setActiveTab('Participantes')}>Ver a todos <ArrowRight size={14} /></button>} />
              <div className="people-strip">
                {participants.slice(0, 4).map((person) => <motion.div layout key={person.id} className="person-chip"><Avatar participant={person} /><span><strong>{firstName(person)}</strong><small>{person.id === me.id ? 'Eres tú' : person.isOrganizer ? 'Organiza' : 'Ya se apuntó'}</small></span><Check className="person-check" size={15} /></motion.div>)}
                <button className="add-person-chip" onClick={copyInvite}><span><Plus size={18} /></span><strong>Invitar a alguien</strong></button>
              </div>
            </section>

            <footer className="page-footer"><span>Una ronda hecha de cariño.</span><span>Los secretos se cuidan entre amigos <Heart size={12} fill="currentColor" /></span></footer>
          </>}

          {activeTab === 'Participantes' && <section className="inner-page">
            <SectionHeading eyebrow="TU CÍRCULO" title="Participantes" action={<button className="primary-action" onClick={copyInvite}><Send size={16} /> Invitar</button>} />
            <p className="inner-intro">Cada persona entra con su propia cuenta. El sorteo es privado para cada quien.</p>
            <div className="participants-list">
              {participants.map((person) => <div className="participant-row" key={person.id}>
                <Avatar participant={person} />
                <div className="participant-info"><strong>{person.name}{person.id === me.id && <em className="you-tag"> · tú</em>}</strong><span>{person.email}</span></div>
                {person.isOrganizer ? <span className="joined-pill organizer-pill"><Crown size={13} /> Organiza</span> : <span className="joined-pill"><Check size={13} /> En la ronda</span>}
              </div>)}
            </div>
            <div className="info-banner"><LockKeyhole size={17} /><span>Tu asignación es privada. Cada participante verá solo su propia persona secreta.</span></div>
          </section>}

          {activeTab === 'Calendario' && <section className="inner-page">
            <SectionHeading eyebrow="GUARDEN LA FECHA" title="Nuestro calendario" />
            <p className="inner-intro">Una sola fecha para compartir el regalo secreto: 24 de diciembre.</p>
            <div className="timeline"><article className="timeline-item"><div className="timeline-date"><strong>24</strong><span>DIC</span></div><div className="timeline-line"><span className="timeline-dot final-dot"><Gift size={15} /></span></div><div className="timeline-copy"><span className="timeline-label">EL DÍA DEL REGALO</span><h3>Intercambio de regalos</h3><p>Nos encontramos a las 6:00 p. m. para compartir la sorpresa.</p></div></article></div>
          </section>}
        </div>
      </div>

      <AnimatePresence>{showBudget && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowBudget(false) }}>
        <motion.section className="add-modal budget-modal" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title" initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}>
          <button className="modal-close icon-button" aria-label="Cerrar" onClick={() => setShowBudget(false)}><X size={18} /></button>
          <span className="modal-icon"><Wallet size={20} /></span>
          <p className="eyebrow">UN ACUERDO PARA TODA LA RONDA</p>
          <h2 id="budget-modal-title">Un detalle bonito,<br />sin salirse del rango.</h2>
          <p className="modal-description">Define cuánto gastar por regalo para que todas las personas tengan la misma referencia.</p>
          <form onSubmit={saveBudget} className="add-form budget-form">
            <label htmlFor="budget-currency">Moneda</label>
            <select id="budget-currency" value={budgetCurrency} onChange={(event) => setBudgetCurrency(event.target.value)}>
              {budgetCurrencies.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
            </select>
            <div className="budget-input-row">
              <div className="budget-field"><label htmlFor="budget-minimum">Mínimo por regalo</label><input id="budget-minimum" type="number" min="0" step="1" value={budgetMinimum} onChange={(event) => setBudgetMinimum(event.target.value)} placeholder="0" required /></div>
              <div className="budget-field"><label htmlFor="budget-maximum">Máximo por regalo</label><input id="budget-maximum" type="number" min="1" step="1" value={budgetMaximum} onChange={(event) => setBudgetMaximum(event.target.value)} placeholder="30000" required /></div>
            </div>
            <button className="primary-action modal-submit" type="submit" disabled={busy}>Guardar presupuesto <ArrowRight size={15} /></button>
          </form>
        </motion.section>
      </motion.div>}</AnimatePresence>
      <AnimatePresence>{toast && <motion.div className="toast-message" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><Check size={16} />{toast}</motion.div>}</AnimatePresence>
    </main>
  )
}
