// Menu: a small text trigger plus a full-screen type-only overlay that sits on the scene.
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'
import { Label } from './content.jsx'
import { RESET } from './scenes.js'

export function SiteNav({ scenes, active, onGo }) {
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

	const go = (i) => { setOpen(false); onGo(i) }

	return (
		<>
			<button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="site-menu"
				className="fixed right-6 top-6 z-50 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-white md:right-14"
				style={{ ...RESET, cursor: 'pointer' }}>
				<span>{open ? 'Close' : 'Menu'}</span>
				<span className="relative block h-2 w-6">
					<span className="absolute left-0 right-0 h-px bg-white transition-all" style={{ top: open ? 4 : 0, transform: open ? 'rotate(20deg)' : 'none' }} />
					<span className="absolute left-0 right-0 h-px bg-white transition-all" style={{ top: open ? 4 : 8, transform: open ? 'rotate(-20deg)' : 'none' }} />
				</span>
			</button>

			<nav id="site-menu" aria-label="Main" inert={!open}
				className="fixed inset-0 z-40 flex flex-col justify-center bg-[#2c313c]/90 px-6 backdrop-blur-xl transition-opacity duration-500 md:px-14"
				style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}>
				<ul className="max-w-3xl">
					{scenes.map((s, i) => (
						<li key={s.id} className="border-t border-white/20 last:border-b">
							<button ref={i === 0 ? first : null} onClick={() => go(i)}
								className="group flex w-full items-baseline gap-6 py-4 text-left text-white transition-opacity"
								style={{ ...RESET, cursor: 'pointer', opacity: i === active ? 1 : 0.5 }}>
								<span className="font-mono text-[11px] tracking-[0.2em] text-white/60">{String(i + 1).padStart(2, '0')}</span>
								<span className="text-4xl font-light tracking-tight transition-transform duration-300 group-hover:translate-x-3 md:text-6xl">{s.label}</span>
							</button>
						</li>
					))}
				</ul>
				<div className="mt-10 flex gap-8">
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria} style={{ color: '#fff' }}>
							<Label className="text-white/80 hover:text-white">{c.label} ↗</Label>
						</a>
					))}
				</div>
			</nav>
		</>
	)
}
