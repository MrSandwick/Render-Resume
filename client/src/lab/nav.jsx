// Menu: a small mono trigger plus a full-screen overlay of the scenes (projects listed under Work).
import { useEffect, useRef, useState } from 'react'
import { CONTACTS } from '../db/contactData.js'
import { GLOW, MONO, RESET, pad } from './scenes.js'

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
	const projects = scenes.map((s, i) => ({ s, i })).filter((x) => x.s.type === 'project')
	const items = [
		{ label: 'Home', i: scenes.findIndex((s) => s.type === 'intro') },
		{ label: 'About', i: scenes.findIndex((s) => s.type === 'about') },
		...(projects.length ? [{ label: 'Work', i: projects[0].i, subs: projects }] : []),
		{ label: 'Contact', i: scenes.findIndex((s) => s.type === 'contact') },
	]
	const isActive = (it) => (it.subs ? scenes[active]?.type === 'project' : it.i === active)

	return (
		<>
			<button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="site-menu"
				className={`fixed right-6 top-6 z-50 flex items-center gap-3 text-[12px] text-white md:right-14 md:text-[13px] ${MONO}`}
				style={{ ...RESET, ...GLOW }}>
				<span>{open ? 'Close' : 'Menu'}</span>
				<span className="relative block h-2 w-6">
					<span className="absolute left-0 right-0 h-px bg-white transition-all" style={{ top: open ? 4 : 0, transform: open ? 'rotate(20deg)' : 'none' }} />
					<span className="absolute left-0 right-0 h-px bg-white transition-all" style={{ top: open ? 4 : 8, transform: open ? 'rotate(-20deg)' : 'none' }} />
				</span>
			</button>

			<nav id="site-menu" aria-label="Main" inert={!open}
				className="fixed inset-0 z-40 flex flex-col justify-center bg-[#232731]/90 px-6 backdrop-blur-xl transition-opacity duration-500 md:px-[12%]"
				style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}>
				<ul className="max-w-3xl">
					{items.map((it, k) => (
						<li key={it.label} className="border-t border-white/20 last:border-b">
							<button ref={k === 0 ? first : null} onClick={() => go(it.i)}
								className={`group flex w-full items-baseline gap-6 py-3 text-left text-white transition-opacity ${MONO}`}
								style={{ ...RESET, opacity: isActive(it) ? 1 : 0.55 }}>
								<span className="text-[12px] text-white/60">{pad(k + 1)}</span>
								<span className="text-3xl transition-transform duration-300 group-hover:translate-x-3 md:text-5xl">{it.label}</span>
							</button>
							{it.subs && (
								<ul className="mb-3 ml-12 space-y-1">
									{it.subs.map(({ s, i }) => (
										<li key={s.id}>
											<button onClick={() => go(i)} className={`text-[12px] text-white transition-opacity ${MONO}`}
												style={{ ...RESET, opacity: i === active ? 1 : 0.5 }}>
												{pad(s.n + 1)} — {s.label.split(/\s[—–]\s|:\s/)[0]}
											</button>
										</li>
									))}
								</ul>
							)}
						</li>
					))}
				</ul>
				<div className={`mt-10 flex gap-8 text-[12px] ${MONO}`}>
					{CONTACTS.map((c) => (
						<a key={c.label} href={c.href} target="_blank" rel="noreferrer" aria-label={c.aria}
							className="text-white/80 hover:text-white" style={{ color: 'inherit' }}>[{c.label}] ↗</a>
					))}
				</div>
			</nav>
		</>
	)
}
