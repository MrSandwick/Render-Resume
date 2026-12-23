// Scene content, editorial style: Fraunces headlines with an italic terracotta accent, Geist body text,
// small "(01) — Section" labels and quiet pill buttons. Ink on warm paper, set beside the particle object.
import { SIGNAL } from './tower.js'
import { sound } from './sound.js'
import { PHONE } from './device.js'
import { createElement, useEffect, useState } from 'react'
import { MenuButton } from './nav.jsx'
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
		<div className="absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-6 right-6 md:bottom-auto md:left-[max(5%,calc(30%-15rem))] md:right-auto md:top-1/2 md:w-[30rem] md:-translate-y-1/2">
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

// laid out like the intro: centred copy on top, the window (drawn on the canvas) below it
export function WorkPanel({ count, failed, retry }) {
	return (
		<div className="absolute inset-x-6 top-[10%] text-center md:top-[8.5%]">
			<Label>(02) — Work</Label>
			<Rv as="h2" i={1} className="mt-3 text-[36px] leading-[1.04] md:text-[64px]" style={serif}>
				Built across <Accent>the stack.</Accent>
			</Rv>
			<Rv as="p" i={2} className={`mx-auto mt-3 max-w-md ${body}`} style={{ color: PAL.muted }}>{PROFILE.areas.join(' · ')}</Rv>
			<Rv as="p" i={3} className="mt-4 text-[13px]" style={{ color: PAL.accent, fontFamily: '"Cascadia Mono", Consolas, ui-monospace, monospace' }}>
					{count ? `↓ ${PHONE ? 'tap' : 'click'} the window to open ${count === 1 ? 'the project' : `all ${count} projects`}` : failed ? 'Projects could not load. ' : 'Projects are loading…'}
					{!count && failed && <button onClick={retry} className="ulink pointer-events-auto" style={{ ...RESET, color: PAL.accent, font: 'inherit' }}>Try again</button>}
				</Rv>
		</div>
	)
}

// 16px on phones: a smaller field makes iPhones zoom the whole page in when it is tapped
const input = 'block w-full border-0 bg-transparent px-0 py-1.5 text-[16px] outline-none md:py-2 md:text-[15px]'

export function ContactPanel() {
	const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
	const [state, setState] = useState('idle') // idle | sending | sent | error
	const [err, setErr] = useState('')
	const [bad, setBad] = useState({}) // field -> message, our own styled hints instead of the browser bubbles
	const set = (k) => (e) => {
		SIGNAL.boost = 1; sound.key() // typing pulses the tower
		setForm((f) => ({ ...f, [k]: e.target.value }))
		if (bad[k]) setBad((b) => ({ ...b, [k]: '' }))
		if (state === 'sent' || state === 'error') setState('idle')
	}
	const inputStyle = { color: PAL.ink, fontFamily: SANS }
	// a wrong field shows only its terracotta underline and a shake; the reason is read out to screen readers only
	const check = () => {
		const b = {}
		const email = form.email.trim(), msg = form.message.trim()
		if (!email) b.email = 'Needed to reply'
		else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) b.email = 'Check the address'
		if (!msg) b.message = 'Say a little something'
		else if (msg.length < 10) b.message = `${10 - msg.length} more character${10 - msg.length === 1 ? '' : 's'}`
		return b
	}
	const field = (k, label, control, optional = false) => (
		<label className="ffield block" data-bad={!!bad[k]}>
			<span className="flex items-baseline justify-between gap-3 text-[12px] font-medium">
				<span style={{ color: PAL.muted }}>
					{label}
					{optional && <span className="font-normal" style={{ opacity: 0.6 }}> · optional</span>}
				</span>
				{bad[k] && <span id={`${k}-hint`} role="alert" className="sr-only">{bad[k]}</span>}
			</span>
			<span className="fline relative block">{control}</span>
		</label>
	)

	const submit = async (e) => {
		e.preventDefault()
		const b = check()
		setBad(b)
		if (Object.keys(b).length) { e.currentTarget.querySelector(`[name="${Object.keys(b)[0]}"]`)?.focus(); return }
		setState('sending'); setErr('')
		try {
			await sendContact(form)
			setState('sent')
			SIGNAL.beam = 0 // the tower fires the message off
			sound.send()
			setForm({ name: '', email: '', message: '', company: '' })
		} catch (x) {
			setErr(x.message || 'Failed to send')
			setState('error')
		}
	}

	return (
		<>
			{/* left: who and how, the object sits between the two columns like on the project scenes */}
			<div className="absolute left-6 right-6 top-[9%] md:left-[max(5%,calc(30%-12rem))] md:right-auto md:top-1/2 md:w-[24rem] md:-translate-y-1/2">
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
			<div className="absolute bottom-[calc(3.5rem+env(safe-area-inset-bottom))] left-6 right-6 md:bottom-auto md:left-auto md:right-[max(5%,calc(30%-11rem))] md:top-1/2 md:w-[22rem] md:-translate-y-1/2">
				<Haze />
				<Rv as="form" i={3} onSubmit={submit} noValidate className="space-y-2.5 md:space-y-4">
					{field('name', 'Name',
						<input className={input} style={inputStyle} name="name" value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} placeholder="Your name" />, true)}
					{field('email', 'Email',
						<input className={input} style={inputStyle} name="email" type="email" inputMode="email" required aria-invalid={!!bad.email} aria-describedby={bad.email ? 'email-hint' : undefined} value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" />)}
					{field('message', 'Message',
						<textarea className={`${input} min-h-[2.75rem] resize-none md:min-h-24`} style={inputStyle} name="message" rows={2} required minLength={10} maxLength={5000} aria-invalid={!!bad.message} aria-describedby={bad.message ? 'message-hint' : undefined} value={form.message} onChange={set('message')} placeholder="A project, a role, or just hello" />)}
					{/* honeypot, the API ignores submissions that fill it */}
					<input value={form.company} onChange={set('company')} tabIndex={-1} autoComplete="off" aria-hidden="true"
						style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
					<div className="flex flex-wrap items-center gap-4 pt-2">
						<Pill type="submit" tone="accent" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</Pill>
						<span role="status" className="fstatus text-[13px]" key={state} style={{ color: state === 'error' ? PAL.accent : PAL.ink }}>
							{state === 'sent' && <><span style={{ color: PAL.accent }}>✓</span> Sent. I will write back soon.</>}
							{state === 'error' && err}
						</span>
					</div>
				</Rv>
			</div>
		</>
	)}

// The project page: a see-through paper sheet over the live scene (.pveil in theme.js). Esc or Close returns to the crystal.
export function ProjectPage({ settled = false, project: p, n, total, onClose, onStep }) {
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
		<div role="dialog" aria-modal="true" aria-label={p.title} data-settled={settled}
			className="pveil fixed inset-0 z-[60] transition-opacity duration-500"
			style={{ opacity: shown ? 1 : 0, fontFamily: SANS }}>
			{/* takes over the Menu button's spot: on phones Menu turns into Close, wider screens have no Menu to turn from */}
			<MenuButton x={shown || window.matchMedia('(min-width: 48rem)').matches} onClick={onClose} aria-label="Close project" className="absolute right-6 top-5 z-10 md:right-10" />

			{/* the text scrolls in here, so the button above stays put */}
			<div className="h-full overflow-y-auto">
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
		</div>
	)
}
