// Top bar: wordmark, inline links and a terracotta CTA pill on desktop; a Menu overlay on mobile.
// Driven by plain data so every lab page can supply its own links:
//   links: [{ label, onClick, active, subs?: [{ label, onClick }] }], cta: { label, onClick }
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'
import { PAL, PROFILE, RESET, SERIF, pad } from './scenes.js'

export function SiteNav({ links, cta, onHome }) {
	const [open, setOpen] = useState(false)
	const btn = useRef(null)
	const first = useRef(null)

	useEffect(() => {
		if (!open) return
		const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
		window.addEventListener('keydown', onKey)
		document.body.style.overflow = 'hidden'
		first.current?.focus()
		return () => {
			window.removeEventListener('keydown', onKey)
			document.body.style.overflow = ''
		}
	}, [open])

	const run = (fn) => () => { setOpen(false); fn() }
	const rows = [{ label: 'Home', onClick: onHome }, ...links, { ...cta, cta: true }] // Home first, the call to action last

	return (
		<>
			<button onClick={onHome} aria-label="Back to top"
				className="fixed left-6 top-3 z-50 leading-none md:left-10"
				style={{ ...RESET, fontFamily: SERIF, fontSize: 'clamp(34px, 2.6vw, 44px)', letterSpacing: '-0.03em', color: PAL.ink }}>
				t<em style={{ color: PAL.accent }}>B</em>
			</button>

			{/* desktop links */}
			<div className="fixed right-10 top-5 z-50 hidden items-center gap-7 md:flex">
				{links.map((it) => (
					<button key={it.label} onClick={it.onClick} className="nlink text-[13px] font-medium" aria-current={!!it.active}
						style={{ ...RESET, color: it.active ? PAL.ink : PAL.muted }}>
						{it.label}
					</button>
				))}
				<button onClick={cta.onClick} className="btn-pill text-[13px] font-medium"
					style={{ ...RESET, padding: '0.5rem 0.9rem', borderRadius: 6, background: PAL.accent, color: PAL.onAccent, '--fill': PAL.ink }}>
					<span>{cta.label} ✉</span>
				</button>
			</div>

			{/* mobile menu */}
			<button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="site-menu" aria-label={open ? 'Close menu' : 'Open menu'}
				className="mbtn fixed right-6 top-5 z-50 text-[13px] font-medium md:hidden"
				style={{ ...RESET, padding: '0.45rem 0.85rem', borderRadius: 6, background: PAL.ink, color: PAL.paper }}>
				<span className="bars" aria-hidden="true"><i /><i /></span>
				<span className="lbl" aria-hidden="true"><span>Menu</span><span>Close</span></span>
			</button>
			<nav id="site-menu" aria-label="Main" inert={!open} data-open={open}
				className="mnav fixed inset-0 z-40 flex flex-col px-6 pb-8 pt-32 md:hidden"
				style={{ '--ox': 'calc(100% - 3.6rem)', '--oy': '2.1rem', background: PAL.paper }}>
								<ul>
					{rows.map((it, k) => (
						<li key={it.label} className="mrow" style={{ '--i': k }}>
							<button ref={k === 0 ? first : null} onClick={run(it.onClick)} className="mlink flex w-full items-baseline gap-4 py-5 text-left"
								aria-current={it.active ? 'page' : undefined}
								style={{ ...RESET, color: it.cta ? PAL.accent : it.active ? PAL.ink : PAL.muted }}>
								<span className="mn text-[12px] tabular-nums">{pad(k + 1)}</span>
								<span className="mt text-[56px] leading-[1.14]" style={{ fontFamily: SERIF, letterSpacing: '-0.03em', fontStyle: it.active ? 'italic' : 'normal' }}>{it.label}</span>
								<span className="ma text-[22px]" aria-hidden="true">{it.active ? '●' : '→'}</span>
							</button>
							{it.subs?.length > 0 && (
								<ul className="mb-3 ml-9 space-y-1">
									{it.subs.map((sub) => (
										<li key={sub.label}>
											<button onClick={run(sub.onClick)} className="text-[14px]" style={{ ...RESET, color: PAL.muted }}>{sub.label}</button>
										</li>
									))}
								</ul>
							)}
						</li>
					))}
				</ul>
				<div className="mfade mt-auto flex gap-6 text-[14px]" style={{ '--i': rows.length }}>
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} className="ulink" style={{ color: PAL.ink }}>{c.label} <span className="ext">↗</span></a>
					))}
				</div>
				<p className="mfade mt-6 max-w-[16rem] text-[12px] leading-relaxed" style={{ '--i': rows.length + 1, color: PAL.muted }}>{PROFILE.status}</p>
			</nav>
		</>
	)
}
