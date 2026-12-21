// Scene content panels, drawn over the canvas. Data comes in as props (fetched once by the page).
import { useMemo, useState } from 'react'
import { sendContact } from '../lib/api.js'
import { CONTACTS } from '../db/contactData.js'
import { PROFILE } from './scenes.js'

export function Card({ children, className = '' }) {
	return (
		<div className={`rounded-2xl bg-black/25 p-5 text-white backdrop-blur-md ${className}`}>
			{children}
		</div>
	)
}

function Status({ loading, error, empty }) {
	if (loading) return <p className="text-sm text-white/70">Loading…</p>
	if (error) return <p className="text-sm text-white/70">Could not load this right now.</p>
	if (empty) return <p className="text-sm text-white/70">Nothing here yet.</p>
	return null
}

const Chip = ({ children }) => (
	<span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs">{children}</span>
)

export function IntroPanel() {
	return (
		<div className="text-white" style={{ textShadow: '0 1px 14px rgba(40,46,58,0.35)' }}>
			<p className="text-sm uppercase tracking-[0.25em] text-white/80">{PROFILE.role}</p>
			<h1 className="mt-2 text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">{PROFILE.name}</h1>
			<p className="mt-4 max-w-md text-white/90">{PROFILE.status}</p>
			<p className="mt-8 text-xs uppercase tracking-[0.25em] text-white/70">Scroll ↓</p>
		</div>
	)
}

export function AboutPanel() {
	return (
		<Card className="max-h-[62vh] overflow-y-auto">
			<h2 className="text-3xl font-bold tracking-tight md:text-4xl">About</h2>
			<div className="mt-3 space-y-3 text-sm leading-relaxed text-white/90">
				{PROFILE.bio.map((p) => <p key={p}>{p}</p>)}
			</div>
			<ul className="mt-4 flex flex-wrap gap-2">
				{PROFILE.facts.map((f) => <li key={f}><Chip>{f}</Chip></li>)}
			</ul>
		</Card>
	)
}

export function TechPanel({ skills }) {
	const { data, loading, error } = skills
	const groups = useMemo(() => {
		const m = new Map()
		for (const s of data) {
			if (!m.has(s.category)) m.set(s.category, [])
			m.get(s.category).push(s)
		}
		return [...m.entries()]
	}, [data])
	const [picked, setPicked] = useState(null)
	const cat = groups.find(([c]) => c === picked) ?? groups[0]

	return (
		<Card className="max-h-[62vh] overflow-y-auto">
			<h2 className="text-3xl font-bold tracking-tight md:text-4xl">Tech</h2>
			<Status loading={loading} error={error} empty={!loading && !error && !groups.length} />
			{cat && (
				<>
					<div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Skill categories">
						{groups.map(([c, list]) => (
							<button key={c} role="tab" aria-selected={c === cat[0]} onClick={() => setPicked(c)}
								className="rounded-full text-xs"
								style={{
									padding: '0.35em 0.9em', background: c === cat[0] ? '#fff' : 'rgba(255,255,255,0.1)',
									color: c === cat[0] ? '#3a404c' : '#fff', border: '1px solid rgba(255,255,255,0.25)',
								}}>
								{c} · {list.length}
							</button>
						))}
					</div>
					<ul className="mt-4 flex flex-wrap gap-2" role="tabpanel">
						{cat[1].map((s) => <li key={s.name} title={s.desc || undefined}><Chip>{s.name}</Chip></li>)}
					</ul>
				</>
			)}
		</Card>
	)
}

export function ProjectsPanel({ projects }) {
	const { data, loading, error } = projects
	const [open, setOpen] = useState(null)
	const sel = open ?? data[0]?.id

	return (
		<Card className="max-h-[62vh] overflow-y-auto">
			<h2 className="text-3xl font-bold tracking-tight md:text-4xl">Projects</h2>
			<Status loading={loading} error={error} empty={!loading && !error && !data.length} />
			<ul className="mt-3 divide-y divide-white/15">
				{data.map((p) => {
					const isOpen = p.id === sel
					return (
						<li key={p.id} className="py-2">
							<button onClick={() => setOpen(p.id)} aria-expanded={isOpen}
								className="flex w-full items-baseline justify-between gap-3 text-left text-white"
								style={{ background: 'none', border: 'none', padding: '0.2em 0' }}>
								<span className="font-semibold">{p.title}</span>
								<span className="shrink-0 text-xs text-white/70">{p.dateLabel}</span>
							</button>
							{isOpen && (
								<div className="mt-2 space-y-3 text-sm text-white/90">
									<p className="leading-relaxed">{p.description}</p>
									{!!p.skills?.length && (
										<ul className="flex flex-wrap gap-1.5">
											{p.skills.map((s) => <li key={s}><Chip>{s}</Chip></li>)}
										</ul>
									)}
									{!!p.links?.length && (
										<div className="flex flex-wrap gap-4">
											{p.links.map((l) => (
												<a key={l.href} href={l.href} target="_blank" rel="noreferrer"
													className="underline decoration-white/40 underline-offset-4 hover:decoration-white" style={{ color: '#fff' }}>
													{l.label} ↗
												</a>
											))}
										</div>
									)}
								</div>
							)}
						</li>
					)
				})}
			</ul>
		</Card>
	)
}

const field = 'w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50 outline-none focus:border-white'

export function ContactPanel() {
	const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
	const [state, setState] = useState('idle') // idle | sending | sent | error
	const [err, setErr] = useState('')
	const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

	const submit = async (e) => {
		e.preventDefault()
		setState('sending'); setErr('')
		try {
			await sendContact(form)
			setState('sent')
			setForm({ name: '', email: '', message: '', company: '' })
		} catch (x) {
			setErr(x.message || 'Failed to send')
			setState('error')
		}
	}

	return (
		<Card className="max-h-[70vh] overflow-y-auto">
			<h2 className="text-3xl font-bold tracking-tight md:text-4xl">Contact</h2>
			<p className="mt-2 text-sm text-white/90">Have an idea worth building? Say hello.</p>
			<form onSubmit={submit} className="mt-4 space-y-3">
				<label className="block text-xs text-white/80">Name
					<input className={`${field} mt-1`} value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} />
				</label>
				<label className="block text-xs text-white/80">Email
					<input className={`${field} mt-1`} type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
				</label>
				<label className="block text-xs text-white/80">Message
					<textarea className={`${field} mt-1 min-h-24`} required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} />
				</label>
				{/* honeypot, the API ignores submissions that fill it */}
				<input value={form.company} onChange={set('company')} tabIndex={-1} autoComplete="off" aria-hidden="true"
					style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
				<div className="flex items-center gap-4">
					<button type="submit" disabled={state === 'sending'}
						style={{ padding: '0.5em 1.3em', background: '#fff', color: '#3a404c', border: 'none', borderRadius: 999, fontWeight: 600 }}>
						{state === 'sending' ? 'Sending…' : 'Send'}
					</button>
					<span role="status" className="text-sm text-white/90">
						{state === 'sent' && 'Thanks, message sent.'}
						{state === 'error' && err}
					</span>
				</div>
			</form>
			<div className="mt-5 flex gap-6 border-t border-white/15 pt-4 text-sm">
				{CONTACTS.map((c) => (
					<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria}
						className="underline decoration-white/40 underline-offset-4 hover:decoration-white" style={{ color: '#fff' }}>
						{c.label} ↗
					</a>
				))}
			</div>
		</Card>
	)
}
