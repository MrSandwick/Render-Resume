// Top bar: wordmark, inline links and a terracotta CTA pill on desktop; a Menu overlay on mobile.
// Driven by plain data so every lab page can supply its own links:
//   links: [{ label, onClick, active, subs?: [{ label, onClick }] }], cta: { label, onClick }
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'
import { PAL, RESET, SERIF, pad } from './scenes.js'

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
			<button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="site-menu"
				className="fixed right-6 top-5 z-50 rounded-md px-3 py-1.5 text-[13px] font-medium md:hidden"
				style={{ ...RESET, padding: '0.4rem 0.8rem', borderRadius: 6, background: PAL.ink, color: PAL.paper }}>
				{open ? 'Close' : 'Menu'}
			</button>
			<nav id="site-menu" aria-label="Main" inert={!open}
				className="fixed inset-0 z-40 flex flex-col justify-center px-6 transition-opacity duration-500 md:hidden"
				style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', background: 'rgba(250,248,242,0.97)' }}>
				<ul>
					{links.map((it, k) => (
						<li key={it.label} style={{ borderTop: `1px solid ${PAL.line}` }}>
							<button ref={k === 0 ? first : null} onClick={run(it.onClick)} className="mlink flex w-full items-baseline gap-4 py-3 text-left"
								style={{ ...RESET, color: it.active ? PAL.ink : PAL.muted }}>
								<span className="text-[12px]">{pad(k + 1)}</span>
								<span className="text-[40px] leading-none" style={{ fontFamily: SERIF, letterSpacing: '-0.028em' }}>{it.label}</span>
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
					<li style={{ borderTop: `1px solid ${PAL.line}` }}>
						<button onClick={run(cta.onClick)} className="mlink flex w-full items-baseline gap-4 py-3 text-left" style={{ ...RESET, color: PAL.accent }}>
							<span className="text-[12px]">{pad(links.length + 1)}</span>
							<span className="text-[40px] leading-none" style={{ fontFamily: SERIF, letterSpacing: '-0.028em' }}>{cta.label}</span>
						</button>
					</li>
				</ul>
				<div className="mt-8 flex gap-6 text-[14px]">
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} style={{ color: PAL.ink }}>{c.label} ↗</a>
					))}
				</div>
			</nav>
		</>
	)
}
