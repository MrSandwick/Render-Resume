// Scene content in the HUD style: mono caps tags with leader lines, small readouts, nothing boxed.
// Percent positions are of the viewport; on small screens the leader lines and readouts are dropped.
import { useEffect, useState } from 'react'
import { sendContact } from '../lib/api.js'
import { CONTACTS } from '../db/contactData.js'
import { GLOW, MONO, PROFILE, RESET, dotDate, pad } from './scenes.js'

const T = `${MONO} text-[13px] md:text-[15px] leading-tight text-white`

// leader lines + end dots, coordinates in % of the viewport
function Segs({ segs, dots = [] }) {
	return (
		<svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full md:block" style={{ overflow: 'visible' }}>
			{segs.map(([a, b, c, d], i) => (
				<line key={i} x1={`${a}%`} y1={`${b}%`} x2={`${c}%`} y2={`${d}%`} stroke="rgba(255,255,255,0.9)" strokeWidth="1" />
			))}
			{dots.map(([x, y], i) => <circle key={i} cx={`${x}%`} cy={`${y}%`} r="2.5" fill="#fff" />)}
		</svg>
	)
}

const Tag = ({ code, title, className }) => (
	<div className={`absolute ${className}`} style={GLOW}>
		<p className={T}>{code}</p>
		<p className={T}>{title}</p>
	</div>
)

const Readout = ({ rows, className }) => (
	<dl className={`absolute hidden md:block ${MONO} text-[12px] md:text-[13px] text-white ${className}`} style={GLOW}>
		{rows.map(([k, v]) => (
			<div key={k} className="flex justify-end gap-5">
				<dt className="text-white/70">{k}</dt>
				<dd>{v}</dd>
			</div>
		))}
	</dl>
)

export function IntroPanel() {
	return (
		<>
			<Segs segs={[[12, 22.5, 30, 22.5], [30, 22.5, 40, 32], [56, 77, 88, 77], [56, 77, 52, 69]]} dots={[[40, 32], [52, 69]]} />
			<Tag code="PORTFOLIO_00" title={PROFILE.name} className="left-6 top-20 md:left-[12%] md:top-[15%]" />
			<Readout rows={[['ROLE', 'FULL-STACK DEV'], ['STATUS', 'OPEN TO WORK']]} className="right-[12%] top-[30%]" />
			<p className={`absolute bottom-16 left-6 right-6 text-[12px] text-white md:bottom-[24%] md:left-auto md:right-[12%] md:text-[13px] ${MONO}`} style={GLOW}>
				<span className="md:hidden">{PROFILE.status}</span>
				<span className="hidden md:inline">Scroll to explore</span>
			</p>
		</>
	)
}

export function AboutPanel() {
	return (
		<>
			<Segs segs={[[12, 22.5, 28, 22.5], [28, 22.5, 36, 31]]} dots={[[36, 31]]} />
			<Tag code="ABOUT_01" title="WHO I AM" className="left-6 top-20 md:left-[12%] md:top-[15%]" />
			<Readout rows={PROFILE.facts} className="bottom-[13%] right-[12%]" />
			<div className="absolute bottom-16 left-6 right-6 space-y-3 font-mono text-[12px] font-medium leading-relaxed text-white md:bottom-[13%] md:left-[12%] md:right-auto md:w-[26rem] md:text-[13px]" style={GLOW}>
				{PROFILE.bio.map((p) => <p key={p}>{p}</p>)}
			</div>
		</>
	)
}

export function ProjectHud({ project: p, n, onOpen }) {
	const start = p.date?.start
	return (
		<>
			<Segs segs={[[12, 22.5, 32, 22.5], [32, 22.5, 43, 31], [56, 77, 88, 77], [56, 77, 51, 69]]} dots={[[43, 31], [51, 69]]} />
			<Tag code={`PORTFOLIO_CO_${pad(n + 1)}`} title={p.title.split(/\s[—–]\s|:\s/)[0]} className="left-6 top-20 max-w-[16rem] md:left-[12%] md:top-[15%] md:max-w-[22rem]" />
			<Readout rows={[['YEAR', (start || p.dateLabel || '').slice(0, 4)], ['STACK', pad(p.skills?.length || 0)]]} className="right-[12%] top-[30%]" />
			<div className={`absolute bottom-16 left-6 md:bottom-[24%] md:left-auto md:right-[12%] md:text-right ${T}`} style={GLOW}>
				{start && <p className="hidden text-white/80 md:block">D {dotDate(start)}</p>}
				<button onClick={onOpen} style={RESET} className="uppercase underline decoration-white/50 underline-offset-4 hover:decoration-white md:no-underline">
					Click to explore
				</button>
			</div>
		</>
	)
}

const input = 'mt-1 w-full border-0 border-b border-white/70 bg-transparent px-0 py-2 font-mono text-[13px] font-medium normal-case text-white outline-none transition-colors focus:border-white'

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
		<>
			<Segs segs={[[12, 22.5, 28, 22.5], [28, 22.5, 36, 30]]} dots={[[36, 30]]} />
			<Tag code="CONTACT_01" title="SAY HELLO" className="left-6 top-20 md:left-[12%] md:top-[15%]" />
			<div className="absolute bottom-14 left-6 right-6 md:bottom-[11%] md:left-[12%] md:right-auto md:w-[24rem]" style={GLOW}>
				<form onSubmit={submit} className="space-y-2">
					<label className={`block text-[11px] text-white/80 ${MONO}`}>Name
						<input className={input} value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} />
					</label>
					<label className={`block text-[11px] text-white/80 ${MONO}`}>Email
						<input className={input} type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
					</label>
					<label className={`block text-[11px] text-white/80 ${MONO}`}>Message
						<textarea className={`${input} min-h-12 resize-none`} rows={2} required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} />
					</label>
					{/* honeypot, the API ignores submissions that fill it */}
					<input value={form.company} onChange={set('company')} tabIndex={-1} autoComplete="off" aria-hidden="true"
						style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
					<div className="flex items-center gap-5 pt-2">
						<button type="submit" disabled={state === 'sending'} className={`${T} underline decoration-white/50 underline-offset-4 hover:decoration-white`} style={RESET}>
							{state === 'sending' ? 'Sending…' : '[ Send ] →'}
						</button>
						<span role="status" className="font-mono text-[12px] font-medium text-white">
							{state === 'sent' && 'Thanks, message sent.'}
							{state === 'error' && err}
						</span>
					</div>
				</form>
				<p className={`mt-4 flex gap-6 text-[12px] ${MONO}`}>
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria}
							className="underline decoration-white/50 underline-offset-4 hover:decoration-white" style={{ color: '#fff' }}>[{c.label}] ↗</a>
					))}
				</p>
			</div>
		</>
	)
}

// The project "page": dark fog over the scene, mono columns like a document. Esc or Close returns to the shard.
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

	const sec = 'mt-8 font-mono text-[12px] font-bold uppercase tracking-[0.05em] text-white/55'
	return (
		<div role="dialog" aria-modal="true" aria-label={p.title}
			className="fixed inset-0 z-[60] overflow-y-auto bg-[#232731]/95 text-white backdrop-blur-xl transition-opacity duration-500"
			style={{ opacity: shown ? 1 : 0 }}>
			<button onClick={onClose} aria-label="Close project"
				className={`fixed right-6 top-6 z-10 px-4 py-2 md:right-14 ${T} border border-white/0`} style={RESET}>
				<span className="relative block px-3 py-1">
					Close
					<span className="absolute left-0 top-0 h-2 w-2 border-l border-t border-white" />
					<span className="absolute right-0 top-0 h-2 w-2 border-r border-t border-white" />
					<span className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-white" />
					<span className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-white" />
				</span>
			</button>

			<div className="mx-auto max-w-[34rem] px-6 pb-28 pt-28 md:ml-[22%] md:mr-auto md:px-0 md:pt-32"
				style={{ transform: shown ? 'none' : 'translateY(14px)', transition: 'transform 0.6s ease' }}>
				<p className="font-mono text-[12px] font-bold uppercase tracking-[0.05em] text-white/55">
					PORTFOLIO_CO_{pad(n + 1)}{p.dateLabel ? ` — ${p.dateLabel}` : ''}
				</p>
				<h2 className={`mt-3 text-2xl md:text-3xl ${MONO}`}>{p.title}</h2>
				<p className="mt-6 font-mono text-[14px] font-medium leading-relaxed text-white/90">{p.description}</p>

				{!!p.features?.length && (
					<>
						<p className={sec}>/// Features</p>
						<ul className="mt-3 space-y-2 font-mono text-[14px] font-medium leading-relaxed text-white/90">
							{p.features.map((f) => <li key={f}>— {f}</li>)}
						</ul>
					</>
				)}
				{!!p.skills?.length && (
					<>
						<p className={sec}>/// Stack</p>
						<p className="mt-3 font-mono text-[14px] font-medium leading-relaxed text-white/90">{p.skills.join(' · ')}</p>
					</>
				)}
				{!!p.links?.length && (
					<>
						<p className={sec}>/// Visit</p>
						<ul className="mt-3 space-y-2 font-mono text-[14px] font-medium">
							{p.links.map((l) => (
								<li key={l.href}>
									<a href={l.href} target="_blank" rel="noreferrer" style={{ color: '#fff' }}
										className="underline decoration-white/40 underline-offset-4 hover:decoration-white">[{l.label}] ↗</a>
								</li>
							))}
						</ul>
					</>
				)}

				<div className={`mt-14 flex justify-between text-[12px] ${MONO}`}>
					<button onClick={() => onStep(-1)} disabled={n === 0} style={{ ...RESET, opacity: n === 0 ? 0.3 : 1 }}>← Prev</button>
					<span className="text-white/55">{pad(n + 1)} / {pad(total)}</span>
					<button onClick={() => onStep(1)} disabled={n === total - 1} style={{ ...RESET, opacity: n === total - 1 ? 0.3 : 1 }}>Next →</button>
				</div>
			</div>
		</div>
	)
}
