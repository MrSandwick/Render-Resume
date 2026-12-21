// Scene content, set directly on the scene (no cards): small mono labels, light type, hairline rules.
import { useState } from 'react'
import { sendContact } from '../lib/api.js'
import { CONTACTS } from '../db/contactData.js'
import { PROFILE, RESET } from './scenes.js'

const SHADOW = { textShadow: '0 1px 18px rgba(30,34,44,0.45)' }

export const Label = ({ children, className = '' }) => (
	<p className={`font-mono text-[11px] uppercase tracking-[0.22em] text-white/60 ${className}`}>{children}</p>
)

const linkCls = 'underline decoration-white/35 underline-offset-4 transition-colors hover:decoration-white'

export function IntroPanel() {
	return (
		<div className="absolute inset-x-6 bottom-16 flex flex-wrap items-end justify-between gap-6 md:inset-x-14 md:bottom-20" style={SHADOW}>
			<div>
				<Label>{PROFILE.role}</Label>
				<h1 className="mt-2 text-2xl font-light tracking-tight md:text-3xl">{PROFILE.name}</h1>
			</div>
			<p className="max-w-[15rem] text-sm font-light leading-relaxed text-white/75 md:text-right">{PROFILE.status}</p>
		</div>
	)
}

export function AboutPanel() {
	return (
		<>
			<div className="absolute bottom-16 left-6 max-w-[22rem] md:bottom-20 md:left-14" style={SHADOW}>
				<Label>About</Label>
				<div className="mt-4 space-y-4 text-[15px] font-light leading-relaxed text-white/90">
					{PROFILE.bio.map((p) => <p key={p}>{p}</p>)}
				</div>
			</div>
			<dl className="absolute bottom-16 right-6 hidden w-[19rem] md:bottom-20 md:right-14 md:block" style={SHADOW}>
				{PROFILE.facts.map(([k, v]) => (
					<div key={k} className="flex justify-between gap-6 border-t border-white/25 py-2 text-sm font-light">
						<dt className="font-mono text-[11px] uppercase tracking-[0.22em] text-white/60">{k}</dt>
						<dd className="text-right text-white/90">{v}</dd>
					</div>
				))}
			</dl>
		</>
	)
}

export function ProjectsPanel({ projects }) {
	const { data, loading, error } = projects
	const [open, setOpen] = useState(null)
	const sel = open ?? data[0]?.id
	const year = (p) => (p.date?.start || p.dateLabel || '').slice(0, 4)

	return (
		<div className="pointer-events-auto absolute bottom-16 left-6 right-6 max-h-[42vh] overflow-y-auto md:bottom-20 md:left-auto md:right-14 md:w-[28rem]" style={SHADOW}>
			<Label className="mb-3">Selected work</Label>
			{(loading || error || !data.length) && (
				<p className="border-t border-white/25 py-3 text-sm font-light text-white/70">
					{loading ? 'Loading…' : error ? 'Could not load projects right now.' : 'Nothing here yet.'}
				</p>
			)}
			<ul>
				{data.map((p, i) => {
					const isOpen = p.id === sel
					return (
						<li key={p.id} className="border-t border-white/25">
							<button onClick={() => setOpen(p.id)} aria-expanded={isOpen}
								className="flex w-full items-baseline gap-4 py-3 text-left transition-opacity" style={{ ...RESET, opacity: isOpen ? 1 : 0.6 }}>
								<span className="font-mono text-[11px] tracking-[0.2em] text-white/60">{String(i + 1).padStart(2, '0')}</span>
								<span className="flex-1 text-lg font-light leading-snug">{p.title}</span>
								<span className="font-mono text-[11px] tracking-[0.2em] text-white/60">{year(p)}</span>
							</button>
							{isOpen && (
								<div className="space-y-3 pb-4 pl-9 text-sm font-light leading-relaxed text-white/85">
									<p>{p.description}</p>
									{!!p.skills?.length && <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/55">{p.skills.join(' · ')}</p>}
									{!!p.links?.length && (
										<p className="flex flex-wrap gap-5">
											{p.links.map((l) => (
												<a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={linkCls} style={{ color: '#fff' }}>{l.label} ↗</a>
											))}
										</p>
									)}
								</div>
							)}
						</li>
					)
				})}
			</ul>
		</div>
	)
}

const input = 'mt-1 w-full border-0 border-b border-white/35 bg-transparent px-0 py-2 text-[15px] font-light text-white outline-none transition-colors placeholder:text-white/40 focus:border-white'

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
		<div className="absolute bottom-16 left-6 right-6 md:bottom-20 md:left-14 md:right-auto md:w-[24rem]" style={SHADOW}>
			<Label>Contact</Label>
			<h2 className="mt-2 text-4xl font-light tracking-tight md:text-5xl">Say hello.</h2>
			<form onSubmit={submit} className="mt-5 space-y-3">
				<label className="block font-mono text-[11px] uppercase tracking-[0.22em] text-white/60">Name
					<input className={input} value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} />
				</label>
				<label className="block font-mono text-[11px] uppercase tracking-[0.22em] text-white/60">Email
					<input className={input} type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
				</label>
				<label className="block font-mono text-[11px] uppercase tracking-[0.22em] text-white/60">Message
					<textarea className={`${input} min-h-16 resize-none`} rows={2} required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} />
				</label>
				{/* honeypot, the API ignores submissions that fill it */}
				<input value={form.company} onChange={set('company')} tabIndex={-1} autoComplete="off" aria-hidden="true"
					style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
				<div className="flex items-center gap-5 pt-1">
					<button type="submit" disabled={state === 'sending'} className={linkCls} style={{ ...RESET, fontSize: 15, cursor: 'pointer' }}>
						{state === 'sending' ? 'Sending…' : 'Send →'}
					</button>
					<span role="status" className="text-sm font-light text-white/85">
						{state === 'sent' && 'Thanks, message sent.'}
						{state === 'error' && err}
					</span>
				</div>
			</form>
			<p className="mt-6 flex gap-6 text-sm font-light">
				{CONTACTS.map((c) => (
					<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} className={linkCls} style={{ color: '#fff' }}>{c.label} ↗</a>
				))}
			</p>
		</div>
	)
}
