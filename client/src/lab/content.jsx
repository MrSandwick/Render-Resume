// Scene content, editorial style: Fraunces headlines with an italic terracotta accent, Geist body text,
// small "(01) — Section" labels and quiet pill buttons. Ink on warm paper, set beside the particle object.
import { SIGNAL } from './tower.js'
import { createElement, useEffect, useState } from 'react'
import { sendContact } from '../lib/api.js'
import { CONTACTS } from '../db/contactData.js'
import { PAL, PROFILE, RESET, SANS, SERIF, pad } from './scenes.js'

const serif = { fontFamily: SERIF, letterSpacing: '-0.028em', fontWeight: 400, color: PAL.ink }
const Accent = ({ children }) => <em style={{ fontStyle: 'italic', color: PAL.accent }}>{children}</em>

// Reveal wrapper: plays a staggered rise-and-focus once when its scene becomes the current one (CSS in scroll.jsx).
export const Rv = ({ i = 0, as = 'div', className = '', style, ...rest }) => (
	createElement(as, { className: `rv ${className}`, style: { ...style, '--i': i }, ...rest })
)

export const Label = ({ children, className = '', i = 0 }) => (
	<p className={`rv text-[12px] font-medium ${className}`} style={{ color: PAL.muted, letterSpacing: '0.01em', '--i': i }}>{children}</p>
)

export function Pill({ children, onClick, tone = 'ink', type = 'button', disabled, arrow = true, className = '' }) {
	const bg = tone === 'accent' ? PAL.accent : PAL.ink
	const fg = tone === 'accent' ? PAL.onAccent : PAL.paper
	const fill = tone === 'accent' ? PAL.ink : PAL.accent // the colour that wipes in on hover
	return (
		<button type={type} onClick={onClick} disabled={disabled}
			className={`btn-pill inline-flex items-center gap-3 text-[14px] font-medium ${className}`}
			style={{ ...RESET, padding: '0.62rem 1rem', borderRadius: 6, background: bg, color: fg, opacity: disabled ? 0.6 : 1, '--fill': fill }}>
			<span>{children}</span>
			{arrow && <span className="btn-arrow" aria-hidden="true"><i>→</i><i>→</i></span>}
		</button>
	)
}

const body = 'text-[15px] leading-relaxed'
// soft paper haze behind a text column so drifting particles fade out under the copy
const Haze = () => (
	<div aria-hidden="true" className="pointer-events-none absolute -inset-x-24 -inset-y-16 -z-10"
		style={{ background: 'radial-gradient(closest-side, rgba(250,248,242,0.95) 55%, rgba(250,248,242,0.6) 78%, rgba(250,248,242,0) 100%)' }} />
)
const link = 'ulink'

export function IntroPanel({ onWork }) {
	return (
		<div className="absolute inset-x-6 top-[13%] text-center md:top-[11%]">
			<Rv as="h1" i={0} className="text-[44px] leading-[1.02] md:text-[84px]" style={serif}>
				Baatyrbek <Accent>Turatov</Accent>
			</Rv>
			<Rv as="p" i={2} className={`mx-auto mt-4 max-w-md ${body}`} style={{ color: PAL.muted }}>
				Full-stack developer. Software where technical precision meets a bit of play. {PROFILE.status}
			</Rv>
			<Rv i={3} className="mt-6">
				<Pill onClick={onWork}>See my work</Pill>
			</Rv>
		</div>
	)
}

export function AboutPanel() {
	return (
		<div className="absolute bottom-16 left-6 right-6 md:bottom-auto md:left-[8%] md:right-auto md:top-1/2 md:w-[30rem] md:-translate-y-1/2">
			<Haze />
			<Label>(01) — About</Label>
			<Rv as="h2" i={1} className="mt-3 text-[32px] leading-[1.06] md:text-[48px]" style={serif}>
				Precise software, with <Accent>a bit of play.</Accent>
			</Rv>
			<div className={`mt-5 space-y-3 ${body}`} style={{ color: PAL.muted }}>
				{PROFILE.bio.map((p, k) => <Rv as="p" i={2 + k} key={p}>{p}</Rv>)}
			</div>
			<Rv as="dl" i={4} className="mt-6 hidden md:block">
				{PROFILE.facts.map(([k, v]) => (
					<div key={k} className="flex justify-between gap-6 py-2 text-[13px]" style={{ borderTop: `1px solid ${PAL.line}` }}>
						<dt style={{ color: PAL.muted }}>{k}</dt>
						<dd style={{ color: PAL.ink }}>{v}</dd>
					</div>
				))}
			</Rv>
		</div>
	)
}

export function ProjectHud({ project: p, n, total, onOpen, onAll, allCount }) {
	const year = (p.date?.start || p.dateLabel || '').slice(0, 4)
	return (
		<>
			{/* left: the project number and title; the object sits between the two columns */}
			<div className="absolute left-6 top-[11%] max-w-[18rem] md:left-[5%] md:top-auto md:bottom-[12%] md:max-w-[23rem]">
				<Haze />
				<Label>(02) — Selected work</Label>
				<Rv i={1} className="mt-1 text-[56px] leading-none md:text-[150px]" style={{ ...serif, color: 'rgba(34,37,30,0.13)' }}>{pad(n + 1)}</Rv>
				<Rv as="h2" i={2} className="mt-2 text-[28px] leading-[1.05] md:-mt-2 md:text-[50px]" style={serif}>{p.title}</Rv>
			</div>
			{/* right: what it is, the stack, and the way in */}
			<div className="absolute bottom-16 left-6 right-6 md:bottom-[12%] md:left-auto md:right-[5%] md:w-[19rem]">
				<Haze />
				<Rv as="p" i={3} className={`line-clamp-2 md:line-clamp-5 ${body}`} style={{ color: PAL.muted }}>{p.description}</Rv>
				<Rv as="p" i={4} className="mt-3 hidden text-[13px] md:block" style={{ color: PAL.muted }}>
					{[year, ...(p.skills || []).slice(0, 4)].filter(Boolean).join(' · ')}
				</Rv>
				<Rv i={5} className="mt-5 flex items-center gap-4">
					<Pill onClick={onOpen}>Open project</Pill>
					<span className="text-[12px]" style={{ color: PAL.muted }}>{pad(n + 1)} / {pad(total)}</span>
					</Rv>
					{allCount > total && (
						<Rv as="button" i={6} onClick={onAll} className="ulink mt-4 text-[13px]" style={{ ...RESET, color: PAL.muted }}>
							All {allCount} projects →
						</Rv>
					)}
			</div>
		</>
	)
}

export function MorePanel({ count, onAll }) {
	return (
		<div className="absolute bottom-16 left-6 right-6 md:bottom-auto md:left-[8%] md:right-auto md:top-1/2 md:w-[30rem] md:-translate-y-1/2">
			<Haze />
			<Label>(02) — More work</Label>
			<Rv as="h2" i={1} className="mt-3 text-[34px] leading-[1.04] md:text-[56px]" style={serif}>
				{count} more <Accent>projects</Accent> in the archive.
			</Rv>
			<Rv as="p" i={2} className={`mt-4 ${body}`} style={{ color: PAL.muted }}>
				Web, mobile, infrastructure, networking and machine learning. The full list has its own page.
			</Rv>
			<Rv i={3} className="mt-6"><Pill onClick={onAll}>See all projects</Pill></Rv>
		</div>
	)
}

const input = 'mt-1 w-full border-0 bg-transparent px-0 py-2 text-[15px] outline-none transition-colors'

export function ContactPanel() {
	const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
	const [state, setState] = useState('idle') // idle | sending | sent | error
	const [err, setErr] = useState('')
	const set = (k) => (e) => { SIGNAL.boost = 1; setForm((f) => ({ ...f, [k]: e.target.value })) } // typing pulses the tower
	const inputStyle = { color: PAL.ink, borderBottom: `1px solid ${PAL.line}`, fontFamily: SANS }

	const submit = async (e) => {
		e.preventDefault()
		setState('sending'); setErr('')
		try {
			await sendContact(form)
			setState('sent')
			SIGNAL.beam = 0 // the tower fires the message off
			setForm({ name: '', email: '', message: '', company: '' })
		} catch (x) {
			setErr(x.message || 'Failed to send')
			setState('error')
		}
	}

	return (
		<>
			{/* left: who and how, the object sits between the two columns like on the project scenes */}
			<div className="absolute left-6 right-6 top-[11%] md:left-[5%] md:right-auto md:top-1/2 md:w-[24rem] md:-translate-y-1/2">
				<Haze />
				<Label>(03) — Contact</Label>
				<Rv as="h2" i={1} className="mt-3 text-[44px] leading-[1.0] md:text-[88px]" style={serif}>
					Say <Accent>hello.</Accent>
				</Rv>
				<Rv as="p" i={2} className={`mt-4 max-w-[22rem] ${body}`} style={{ color: PAL.muted }}>{PROFILE.status} Have an idea worth building? Write to me.</Rv>
				<Rv as="p" i={3} className="mt-6 hidden gap-6 text-[13px] md:flex">
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} className={link}
							style={{ color: PAL.ink }}>{c.label} <span className="ext">↗</span></a>
					))}
				</Rv>
			</div>
			{/* right: the form */}
			<div className="absolute bottom-14 left-6 right-6 md:bottom-auto md:left-auto md:right-[5%] md:top-1/2 md:w-[22rem] md:-translate-y-1/2">
				<Haze />
				<Rv as="form" i={3} onSubmit={submit} className="space-y-3">
					<label className="block text-[12px] font-medium" style={{ color: PAL.muted }}>Name
						<input className={input} style={inputStyle} value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} />
					</label>
					<label className="block text-[12px] font-medium" style={{ color: PAL.muted }}>Email
						<input className={input} style={inputStyle} type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
					</label>
					<label className="block text-[12px] font-medium" style={{ color: PAL.muted }}>Message
						<textarea className={`${input} min-h-14 resize-none md:min-h-24`} style={inputStyle} rows={2} required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} />
					</label>
					{/* honeypot, the API ignores submissions that fill it */}
					<input value={form.company} onChange={set('company')} tabIndex={-1} autoComplete="off" aria-hidden="true"
						style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
					<div className="flex flex-wrap items-center gap-4 pt-2">
						<Pill type="submit" tone="accent" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</Pill>
						<span role="status" className="text-[13px]" style={{ color: state === 'error' ? PAL.accent : PAL.muted }}>
							{state === 'sent' && 'Thanks, message sent.'}
							{state === 'error' && err}
						</span>
					</div>
				</Rv>
				<Rv as="p" i={4} className="mt-5 flex gap-5 text-[13px] md:hidden">
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} className={link}
							style={{ color: PAL.ink }}>{c.label} <span className="ext">↗</span></a>
					))}
				</Rv>
			</div>
		</>
	)}

// The project page: a paper article over the scene. Esc or Close returns to the crystal.
export function ProjectPage({ project: p, n, total, onClose, onStep }) {
	const [shown, setShown] = useState(false)
	useEffect(() => {
		const raf = requestAnimationFrame(() => setShown(true))
		const onKey = (e) => {
			if (e.key === 'Escape') onClose()
			else if (e.key === 'ArrowRight') onStep(1)
			else if (e.key === 'ArrowLeft') onStep(-1)
		}
		window.addEventListener('keydown', onKey)
		document.body.style.overflow = 'hidden'
		return () => {
			cancelAnimationFrame(raf)
			window.removeEventListener('keydown', onKey)
			document.body.style.overflow = ''
		}
	}, [onClose, onStep])

	const h3 = 'mt-10 text-[22px]'
	return (
		<div role="dialog" aria-modal="true" aria-label={p.title}
			className="fixed inset-0 z-[60] overflow-y-auto backdrop-blur-md transition-opacity duration-500"
			style={{ opacity: shown ? 1 : 0, background: 'rgba(250,248,242,0.94)', fontFamily: SANS }}>
			<div className="fixed right-6 top-5 z-10 md:right-10">
				<Pill onClick={onClose} arrow={false}>Close ✕</Pill>
			</div>

			<article className="mx-auto max-w-[40rem] px-6 pb-24 pt-28 md:pt-32"
				style={{ transform: shown ? 'none' : 'translateY(14px)', transition: 'transform 0.6s ease' }}>
				<Label>(02) — Selected work · {pad(n + 1)} / {pad(total)}{p.dateLabel ? ` · ${p.dateLabel}` : ''}</Label>
				<h2 className="mt-4 text-[40px] leading-[1.02] md:text-[64px]" style={serif}>{p.title}</h2>
				<p className="mt-6 text-[18px] leading-relaxed" style={{ color: PAL.ink }}>{p.description}</p>

				{!!p.features?.length && (
					<>
						<h3 className={h3} style={serif}>What it does</h3>
						<ul className={`mt-3 space-y-2 ${body}`} style={{ color: PAL.muted }}>
							{p.features.map((f) => <li key={f} className="pl-4" style={{ borderLeft: `2px solid ${PAL.accent}` }}>{f}</li>)}
						</ul>
					</>
				)}
				{!!p.skills?.length && (
					<>
						<h3 className={h3} style={serif}>Built with</h3>
						<ul className="mt-3 flex flex-wrap gap-2">
							{p.skills.map((s) => (
								<li key={s} className="tag rounded-md px-2.5 py-1 text-[13px]" style={{ border: `1px solid ${PAL.line}`, color: PAL.ink }}>{s}</li>
							))}
						</ul>
					</>
				)}
				{!!p.links?.length && (
					<>
						<h3 className={h3} style={serif}>Links</h3>
						<ul className={`mt-3 space-y-2 ${body}`}>
							{p.links.map((l) => (
								<li key={l.href}>
									<a href={l.href} target="_blank" rel="noreferrer" className={link}
										style={{ color: PAL.accent }}>{l.label} <span className="ext">↗</span></a>
								</li>
							))}
						</ul>
					</>
				)}

				<div className="mt-14 flex items-center justify-between pt-5 text-[14px]" style={{ borderTop: `1px solid ${PAL.line}`, color: PAL.ink }}>
					<button onClick={() => onStep(-1)} disabled={n === 0} className="nlink" style={{ ...RESET, opacity: n === 0 ? 0.3 : 1 }}>← Previous</button>
					<span style={{ color: PAL.muted }}>{pad(n + 1)} / {pad(total)}</span>
					<button onClick={() => onStep(1)} disabled={n === total - 1} className="nlink" style={{ ...RESET, opacity: n === total - 1 ? 0.3 : 1 }}>Next →</button>
				</div>
			</article>
		</div>
	)
}
