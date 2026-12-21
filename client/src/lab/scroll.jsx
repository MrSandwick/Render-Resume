// Scroll page: one persistent canvas; scroll picks the shape pair, the morph amount and the physics preset.
// Scenes are intro, about, one ice-shard per project (click it to open the project page), and contact.
// Set in a foggy, dotted-grid atmosphere with mono HUD annotations instead of UI chrome.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { AboutPanel, ContactPanel, IntroPanel, ProjectHud, ProjectPage } from './content.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'
import { sampleShard } from './crystal.js'
import { Emblems } from './emblem.jsx'
import { GLOW, MONO, RESET, buildScenes, pad } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const goTo = (i, behavior = 'smooth') => window.scrollTo({ top: i * window.innerHeight, behavior })

const CSS = `
@keyframes fogA { from { transform: translate(-8%, -2%) scale(1) } to { transform: translate(10%, 5%) scale(1.15) } }
@keyframes fogB { from { transform: translate(6%, 4%) scale(1.1) } to { transform: translate(-10%, -4%) scale(0.95) } }
`

export default function ScrollLab() {
	const base = useMemo(buildShapes, [])
	const projects = useProjects()
	// one shard shape per project; added to the shared shape table (idempotent) before the scenes refer to them
	useMemo(() => {
		for (const p of projects.data) {
			const k = `proj-${p.id}`
			if (!base[k]) base[k] = sampleShard(p.id)
		}
	}, [base, projects.data])
	const scenes = useMemo(() => buildScenes(projects.data), [projects.data])
	const scenesRef = useRef(scenes)
	scenesRef.current = scenes
	const last = scenes.length - 1
	const projScenes = useMemo(() => scenes.map((s, i) => ({ s, i })).filter((x) => x.s.type === 'project'), [scenes])

	const mixRef = useRef(0)
	const idxRef = useRef(0)
	const posRef = useRef(0)
	const paramsRef = useRef({ ...PRESETS.calm })
	const [pos, setPos] = useState(0) // scroll position in scene units
	const [openN, setOpenN] = useState(null) // index into projScenes of the open project page
	const [fx, setFx] = useState({ ...FX_DEFAULT, size: 0.1, shade: 0.3, base: '#ffffff', hot: '#bfe3ff' })
	const [showFx, setShowFx] = useState(false)
	const fxRef = useRef(fx)
	fxRef.current = fx
	// the experimental effects panel is hidden unless the URL has ?fx
	const devFx = useMemo(() => new URLSearchParams(window.location.search).has('fx'), [])

	useEffect(() => {
		document.documentElement.style.scrollbarWidth = 'none'
		return () => { document.documentElement.style.scrollbarWidth = '' }
	}, [])

	// Scroll drives a smoothed scene position: each frame it eases toward the native scroll position, so wheel
	// steps, keyboard jumps and touch flicks all glide. The native scroll itself is untouched (no wheel hijack).
	useEffect(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		let raf = 0, last = performance.now(), shown = -1
		let s = window.scrollY / window.innerHeight
		const tick = (now) => {
			const dt = Math.min(0.05, (now - last) / 1000)
			last = now
			const sc = scenesRef.current
			const max = sc.length - 1
			const target = Math.min(max, Math.max(0, window.scrollY / window.innerHeight))
			s = reduce ? target : s + (target - s) * (1 - Math.exp(-dt * 6))
			if (Math.abs(target - s) < 0.0004) s = target
			const i = Math.min(max - 1, Math.floor(s))
			const f = s - i
			// hold each scene for the first 30% of its span, morph during 30-70%
			const m = smooth(0.3, 0.7, f)
			idxRef.current = i
			mixRef.current = m
			posRef.current = s
			const a = PRESETS[sc[i].preset], b = PRESETS[sc[i + 1].preset]
			for (const k in a) paramsRef.current[k] = lerp(a[k], b[k], m)
			// re-render the overlay only when the position visibly changed
			if (Math.abs(s - shown) > 0.001) { shown = s; setPos(s) }
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [])

	// the shard under the cursor is a click target: pointer cursor on hover, click opens its page
	useEffect(() => {
		const inShard = (x, y) => {
			const sc = scenesRef.current
			const cur = Math.round(posRef.current)
			if (Math.abs(posRef.current - cur) > 0.2 || sc[cur]?.type !== 'project') return false
			const portrait = window.innerHeight > window.innerWidth
			const hw = portrait ? window.innerWidth * 0.32 : window.innerHeight * 0.18
			const hh = Math.min(window.innerHeight * 0.3, portrait ? window.innerHeight * 0.26 : 1e9)
			return Math.abs(x - window.innerWidth / 2) < hw && Math.abs(y - window.innerHeight * 0.45) < hh
		}
		const blocked = (t) => !!t.closest?.('button,a,input,textarea,label,nav,[role=dialog]')
		const move = (e) => { document.body.style.cursor = !blocked(e.target) && inShard(e.clientX, e.clientY) ? 'pointer' : '' }
		const click = (e) => {
			if (blocked(e.target) || !inShard(e.clientX, e.clientY)) return
			const i = Math.round(posRef.current)
			setOpenN(scenesRef.current[i].n)
		}
		window.addEventListener('pointermove', move)
		window.addEventListener('click', click)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('click', click)
			document.body.style.cursor = ''
		}
	}, [])

	const closePage = useCallback(() => setOpenN(null), [])
	const stepPage = useCallback((d) => setOpenN((n) => {
		if (n == null) return n
		const k = Math.min(projScenes.length - 1, Math.max(0, n + d))
		goTo(projScenes[k].i, 'auto') // keep the scene behind the page in step
		return k
	}), [projScenes])
	const openAt = (n) => { goTo(projScenes[n].i, 'auto'); setOpenN(n) }

	const shapeA = useCallback(() => scenesRef.current[idxRef.current].shape, [])
	const shapeB = useCallback(() => scenesRef.current[Math.min(idxRef.current + 1, scenesRef.current.length - 1)].shape, [])

	const canvas = useMemo(() => (
		<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
			<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef}>
				<Emblems scenes={scenes} idxRef={idxRef} mixRef={mixRef} />
			</Particles>
		</Canvas>
	), [base, scenes, shapeA, shapeB])

	const cur = Math.round(pos)
	const curScene = scenes[cur]
	const panel = (sc) => {
		if (sc.type === 'intro') return <IntroPanel />
		if (sc.type === 'about') return <AboutPanel />
		if (sc.type === 'project') return <ProjectHud project={sc.project} n={sc.n} onOpen={() => openAt(sc.n)} />
		return <ContactPanel />
	}

	return (
		<div className="text-white" style={{ fontFamily: 'ui-monospace, "Cascadia Mono", Consolas, "SF Mono", monospace' }}>
			<style>{CSS}</style>
			{/* the scene: foggy atmosphere + faint dot grid, then the particles on top */}
			<div className="fixed inset-0 overflow-hidden"
				style={{ background: 'radial-gradient(ellipse 85% 75% at 50% 42%, #9aa0ae 0%, #7f8695 55%, #6b7280 100%)' }}>
				<div className="pointer-events-none absolute -left-[10%] top-[5%] h-[70vh] w-[60vw] rounded-full"
					style={{ background: 'rgba(255,255,255,0.20)', filter: 'blur(70px)', animation: 'fogA 28s ease-in-out infinite alternate' }} />
				<div className="pointer-events-none absolute -right-[10%] bottom-[0%] h-[60vh] w-[55vw] rounded-full"
					style={{ background: 'rgba(235,240,250,0.18)', filter: 'blur(80px)', animation: 'fogB 34s ease-in-out infinite alternate' }} />
				<div className="pointer-events-none absolute inset-0 opacity-70"
					style={{
						backgroundImage: 'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1.6px)', backgroundSize: '98px 98px', backgroundPosition: '49px 49px',
						WebkitMaskImage: 'radial-gradient(ellipse 80% 75% at 50% 50%, #000 40%, transparent 100%)',
						maskImage: 'radial-gradient(ellipse 80% 75% at 50% 50%, #000 40%, transparent 100%)',
					}} />
				{canvas}
				<div className="pointer-events-none absolute inset-0"
					style={{ background: 'radial-gradient(ellipse 95% 85% at 50% 50%, rgba(0,0,0,0) 60%, rgba(30,34,44,0.28) 100%)' }} />
			</div>

			{/* HUD */}
			<button onClick={() => goTo(0)} aria-label="Back to top"
				className="fixed left-6 top-6 z-30 text-xl font-bold tracking-tight text-white md:left-14" style={{ ...RESET, ...GLOW }}>
				tB
			</button>
			<SiteNav scenes={scenes} active={cur} onGo={goTo} />
			<div className={`pointer-events-none fixed bottom-5 left-6 right-6 z-20 flex items-center justify-between text-[11px] text-white md:left-14 md:right-14 ${MONO}`} style={GLOW}>
				<span className="max-w-[70%] truncate">{pad(cur + 1)} / {pad(scenes.length)} — {curScene.type === 'project' ? curScene.label.split(/\s[—–]\s|:\s/)[0] : curScene.label}</span>
				<span className="hidden md:block">{cur < last ? 'Scroll ↓' : 'Thanks for stopping by'}</span>
			</div>

			{devFx && (
				<div className="fixed bottom-12 right-4 z-20 flex max-h-[70vh] flex-col gap-2 overflow-y-auto rounded-lg bg-black/30 p-3 text-xs text-white backdrop-blur">
					<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
					{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
				</div>
			)}

			{/* scene content: fades by distance to its scroll position; click-through so the canvas keeps the cursor */}
			<div className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-500" style={{ opacity: openN != null ? 0 : 1 }}>
				{scenes.map((sc, i) => {
					const o = Math.max(0, 1 - Math.abs(pos - i) * 2.2)
					if (o <= 0) return null
					const live = o > 0.5
					return (
						<section key={sc.id} id={sc.id} aria-label={sc.label} aria-hidden={!live} inert={!live}
							className="absolute inset-0" style={{ opacity: o, transform: `translateY(${(1 - o) * 14}px)` }}>
							<div className={`absolute inset-0 ${live ? '[&_:is(a,button,input,textarea,label)]:pointer-events-auto' : ''}`}>{panel(sc)}</div>
						</section>
					)
				})}
			</div>

			{openN != null && projScenes[openN] && (
				<ProjectPage project={projScenes[openN].s.project} n={openN} total={projScenes.length} onClose={closePage} onStep={stepPage} />
			)}

			{/* scroll space */}
			<div style={{ height: `${scenes.length * 100}vh`, width: '100%' }} />
		</div>
	)
}
