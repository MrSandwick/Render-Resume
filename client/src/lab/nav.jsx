// Hamburger menu: full-screen overlay with the scene list and social links.
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'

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
				aria-label={open ? 'Close menu' : 'Open menu'}
				className="fixed right-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-full bg-black/30 backdrop-blur"
				style={{ padding: 0, border: '1px solid rgba(255,255,255,0.35)' }}>
				<span className="relative block h-3 w-5">
					<span className="absolute left-0 right-0 h-px bg-white transition-all"
						style={{ top: open ? 6 : 0, transform: open ? 'rotate(45deg)' : 'none' }} />
					<span className="absolute left-0 right-0 top-1.5 h-px bg-white transition-opacity" style={{ opacity: open ? 0 : 1 }} />
					<span className="absolute left-0 right-0 h-px bg-white transition-all"
						style={{ top: open ? 6 : 12, transform: open ? 'rotate(-45deg)' : 'none' }} />
				</span>
			</button>

			<nav id="site-menu" aria-label="Main" inert={!open}
				className="fixed inset-0 z-40 flex flex-col justify-center bg-[#4d5360]/80 px-8 backdrop-blur-xl transition-opacity duration-300 md:px-20"
				style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}>
				<ul className="space-y-1">
					{scenes.map((s, i) => (
						<li key={s.id}>
							<button ref={i === 0 ? first : null} onClick={() => go(i)}
								className="group flex items-baseline gap-4 text-left text-white"
								style={{ padding: '0.1em 0', background: 'none', border: 'none', opacity: i === active ? 1 : 0.55 }}>
								<span className="w-6 text-sm tabular-nums text-white/70">{String(i + 1).padStart(2, '0')}</span>
								<span className="text-5xl font-bold tracking-tight transition-transform group-hover:translate-x-2 md:text-7xl">{s.label}</span>
							</button>
						</li>
					))}
				</ul>
				<div className="mt-10 flex gap-6 text-sm text-white/80">
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria}
							className="underline decoration-white/40 underline-offset-4 hover:decoration-white" style={{ color: '#fff' }}>
							{c.label}
						</a>
					))}
				</div>
			</nav>
		</>
	)
}
