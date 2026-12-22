// Top bar: wordmark, inline links and a terracotta CTA pill on desktop; a Menu overlay on mobile.
// Driven by plain data so every lab page can supply its own links:
//   hidden: fades the bar out while a page covers it
//   links: [{ label, onClick, active, subs?: [{ label, onClick }] }], cta: { label, onClick }
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'
import { PAL, PROFILE, RESET, SERIF } from './scenes.js'
import { sound } from './sound.js'

const PICK_MS = 340 // how long a tapped row plays its answer before the menu closes

// The top-right corner button: a burger that turns into Close (x). Shared by the mobile menu and the project page, so
// both are always the same size in the same spot.
export function MenuButton({ x, className = '', ...rest }) {
	return (
		<button {...rest} data-x={!!x} className={`mbtn inline-flex items-center text-[13px] font-medium ${className}`}
			style={{ ...RESET, padding: '0.45rem 0.85rem', borderRadius: 6, background: PAL.ink, color: PAL.paper }}>
			<span className="bars" aria-hidden="true"><i /><i /></span>
			<span className="lbl" aria-hidden="true"><span>Menu</span><span>Close</span></span>
		</button>
	)
}

export function SiteNav({ links, cta, onHome, hidden = false }) {
	const [open, setOpen] = useState(false)
	const [picked, setPicked] = useState(-1) // the row just tapped
	const btn = useRef(null)
	const first = useRef(null)

	useEffect(() => {
		if (!open) return
		const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
		window.addEventListener('keydown', onKey)
		// the menu is for phones only: growing past the md breakpoint closes it (and frees the page scroll)
		const wide = window.matchMedia('(min-width: 48rem)')
		const onWide = () => { if (wide.matches) setOpen(false) }
		wide.addEventListener('change', onWide)
		document.body.style.overflow = 'hidden'
		first.current?.focus()
		return () => {
			window.removeEventListener('keydown', onKey)
			wide.removeEventListener('change', onWide)
			document.body.style.overflow = ''
		}
	}, [open])

	const run = (fn, k) => () => {
		if (picked >= 0) return // one tap at a time
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		setPicked(k)
		setTimeout(() => { setPicked(-1); setOpen(false); fn() }, calm ? 0 : PICK_MS)
	}
	// Home first, the call to action last
	const rows = [{ label: 'Home', note: 'Who I am', onClick: onHome }, ...links.filter((l) => l.label !== 'Home'), { ...cta, note: 'Send me a message', cta: true }]

	return (
		<>
			<button onClick={onHome} aria-label="Back to top"
				inert={hidden}
				className="fixed left-6 top-3 z-50 leading-none transition-opacity duration-500 md:left-10"
				style={{ ...RESET, fontFamily: SERIF, fontSize: 'clamp(34px, 2.6vw, 44px)', letterSpacing: '-0.03em', color: PAL.ink, opacity: hidden ? 0 : 1 }}>
				t<em style={{ color: PAL.accent }}>B</em>
			</button>

			{/* desktop links */}
			<div inert={hidden} className="fixed right-10 top-5 z-50 hidden items-center gap-7 transition-opacity duration-500 md:flex" style={{ opacity: hidden ? 0 : 1 }}>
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
			<MenuButton ref={btn} x={open} onClick={() => { sound.whoosh(0.6, open ? 'out' : 'in'); setOpen((o) => !o) }} aria-expanded={open} aria-controls="site-menu" aria-label={open ? 'Close menu' : 'Open menu'}
				className="fixed right-6 top-5 z-50 md:hidden" />
			<div className="mwipe fixed inset-0 z-40 md:hidden" aria-hidden="true" data-open={open} style={{ background: PAL.accent }} />
			<nav id="site-menu" aria-label="Main" inert={!open} data-open={open} data-picked={picked >= 0}
				className="mnav fixed inset-0 z-40 flex flex-col overflow-y-auto px-6 pb-20 pt-24 md:hidden" style={{ background: PAL.paper }}>
				<ul>
					{rows.map((it, k) => (
						<li key={it.label} className="mrow" style={{ '--i': k }} data-picked={picked === k}>
							<button ref={k === 0 ? first : null} onClick={run(it.onClick, k)} className="mlink flex w-full items-center justify-between gap-4 text-left"
								aria-current={it.active ? 'page' : undefined} style={{ ...RESET, padding: 'clamp(0.9rem, 2.8vh, 1.6rem) 0', color: it.cta ? PAL.accent : PAL.ink }}>
								<span>
									<span className="mmask"><span className="mt" style={{ fontFamily: SERIF, fontStyle: it.active ? 'italic' : 'normal' }}>{it.label}</span></span>
									{(it.note || it.active) && <span className="mnote text-[14px]" style={{ color: PAL.muted }}>{it.note || 'You are here'}</span>}
								</span>
								{it.active
									? <span className="mdot" aria-hidden="true" style={{ background: PAL.accent }} />
									: (
										<svg className="ma" viewBox="0 0 28 16" width="28" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
											<path pathLength="1" d="M0 8H27" /><path pathLength="1" d="M20 1L27 8L20 15" />
										</svg>
									)}
							</button>
						</li>
					))}
				</ul>
				<div className="mt-auto pt-10">
					<p className="mfade max-w-[16rem] text-[14px] leading-relaxed" style={{ '--i': rows.length, color: PAL.muted }}>{PROFILE.status}</p>
					<div className="mfade mt-4 flex flex-wrap gap-x-6 gap-y-3 text-[15px]" style={{ '--i': rows.length + 1 }}>
						{CONTACTS.map((c) => (
							<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} className="ulink" style={{ color: PAL.ink }}>{c.label} <span className="ext">↗</span></a>
						))}
					</div>
				</div>
			</nav>
		</>
	)
}
