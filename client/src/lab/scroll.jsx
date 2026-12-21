// Scroll page: one persistent canvas; scroll picks the shape pair, the morph amount and the physics preset.
// Scenes are intro, about, one ice-shard per project (click it to open the project page), and contact.
// Warm paper and ink, Fraunces + Geist (self-hosted via @fontsource), particles drawn as ink with a terracotta glow.
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/geist'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { AboutPanel, ContactPanel, IntroPanel, ProjectHud, ProjectPage } from './content.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'
import { sampleShard } from './crystal.js'
import { Emblems } from './emblem.jsx'
import { PAL, SANS, buildScenes, pad } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const goTo = (i, behavior = 'smooth') => window.scrollTo({ top: i * window.innerHeight, behavior })

const CSS = `
@keyframes hazeA { from { transform: translate(-6%, -2%) scale(1) } to { transform: translate(8%, 4%) scale(1.12) } }
@keyframes hazeB { from { transform: translate(5%, 3%) scale(1.08) } to { transform: translate(-8%, -3%) scale(0.96) } }
/* scene text is time-based, never scrubbed by scroll: the current scene plays a full staggered reveal, the old one fades fast */
.scene { opacity: 0; visibility: hidden; transition: opacity .28s ease, visibility 0s linear .28s; }
.scene[data-live='true'] { opacity: 1; visibility: visible; transition: opacity .12s ease, visibility 0s; }
@keyframes rv { from { opacity: 0; transform: translateY(28px); filter: blur(8px) } to { opacity: 1; transform: none; filter: blur(0) } }
.scene[data-live='true'] .rv { animation: rv 1s cubic-bezier(.16,.84,.24,1) both; animation-delay: calc(160ms + var(--i, 0) * 100ms); }
@media (prefers-reduced-motion: reduce) { .scene, .scene .rv { transition: none !important; animation: none !important } }
/* pill buttons: lift, a colour wipe from below, arrow that slides out and back in */
.btn-pill { position: relative; overflow: hidden; isolation: isolate; transition: transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .45s cubic-bezier(.2,.8,.2,1); }
.btn-pill::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--fill); transform: translateY(102%); border-radius: inherit; transition: transform .5s cubic-bezier(.7,0,.2,1); }
.btn-pill:hover { transform: translateY(-2px); box-shadow: 0 10px 24px -12px rgba(34,37,30,.55); }
.btn-pill:hover::before { transform: translateY(0); }
.btn-pill:active { transform: translateY(0) scale(.97); transition-duration: .12s; }
.btn-arrow { display: inline-grid; place-items: center; overflow: hidden; line-height: 1; }
.btn-arrow i { grid-area: 1 / 1; font-style: normal; transition: transform .45s cubic-bezier(.7,0,.2,1); }
.btn-arrow i + i { transform: translateX(-120%); }
.btn-pill:hover .btn-arrow i:first-child { transform: translateX(120%); }
.btn-pill:hover .btn-arrow i + i { transform: translateX(0); }
/* text links: a hairline that draws in from the left */
.ulink { text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat, linear-gradient(rgba(34,37,30,.18), rgba(34,37,30,.18)) 0 100% / 100% 1px no-repeat; padding-bottom: 2px; transition: background-size .5s cubic-bezier(.7,0,.2,1), color .3s; }
.ulink:hover { background-size: 100% 1px, 100% 1px; }
.ulink .ext { display: inline-block; transition: transform .35s cubic-bezier(.2,.8,.2,1); }
.ulink:hover .ext { transform: translate(2px, -2px); }
/* nav links: underline grows from the centre; the active one keeps it */
.nlink { position: relative; transition: color .3s; }
.nlink::after { content: ''; position: absolute; left: 0; right: 0; bottom: -4px; height: 1px; background: currentColor; transform: scaleX(0); transition: transform .45s cubic-bezier(.7,0,.2,1); }
.nlink:hover::after, .nlink[aria-current='true']::after { transform: scaleX(1); }
.tag { transition: border-color .3s, color .3s, transform .3s; }
.tag:hover { border-color: #b8431f !important; color: #b8431f !important; transform: translateY(-1px); }
.mlink { transition: transform .4s cubic-bezier(.2,.8,.2,1), color .3s; }
.mlink:hover { transform: translateX(8px); }
:is(button, a, input, textarea):focus-visible { outline: 2px solid #b8431f; outline-offset: 3px; border-radius: 4px; }
@media (prefers-reduced-motion: reduce) { .btn-pill, .btn-pill::before, .btn-arrow i, .ulink, .ulink .ext, .nlink::after, .tag, .mlink { transition: none !important; } }
`
// paper grain: inline SVG noise, no external asset
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.13 0 0 0 0 0.14 0 0 0 0 0.12 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
const EMBLEM = { front: PAL.accent, back: '#5e2412', frost: PAL.paper }
const shortTitle = (t) => t.split(/\s[—–]\s|:\s/)[0]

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
	const [zoomed, setZoomed] = useState(false) // camera is flying into (or sitting inside) a project
	const [page, setPage] = useState({ n: null, open: false }) // index into projScenes; stays mounted while it fades out
	const pageRef = useRef(page)
	pageRef.current = page
	const timer = useRef(0)
	const openAtRef = useRef(null)
	const focusRef = useRef({ amt: 0, target: 0 }) // click-to-zoom camera state, eased inside Particles
	const [fx, setFx] = useState({ ...FX_DEFAULT, size: 0.085, shade: 0.75, base: PAL.ink, hot: PAL.accent, fog: PAL.paper })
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
			const hw = portrait ? window.innerWidth * 0.24 : window.innerHeight * 0.2
			const hh = window.innerHeight * (portrait ? 0.17 : 0.29)
			return Math.abs(x - window.innerWidth / 2) < hw && Math.abs(y - window.innerHeight * 0.5) < hh
		}
		const blocked = (t) => !!t.closest?.('button,a,input,textarea,label,nav,[role=dialog]')
		const move = (e) => { document.body.style.cursor = !blocked(e.target) && inShard(e.clientX, e.clientY) ? 'pointer' : '' }
		const click = (e) => {
			if (blocked(e.target) || !inShard(e.clientX, e.clientY)) return
			openAtRef.current(scenesRef.current[Math.round(posRef.current)].n)
		}
		window.addEventListener('pointermove', move)
		window.addEventListener('click', click)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('click', click)
			document.body.style.cursor = ''
		}
	}, [])

	// fly the camera into the object, then fade the project page in over it
	const openAt = useCallback((n) => {
		clearTimeout(timer.current)
		focusRef.current.target = 1
		setZoomed(true)
		timer.current = setTimeout(() => setPage({ n, open: true }), 700)
	}, [])
	openAtRef.current = openAt

	const closePage = useCallback(() => {
		clearTimeout(timer.current)
		focusRef.current.target = 0
		setZoomed(false)
		setPage((pg) => ({ ...pg, open: false }))
		timer.current = setTimeout(() => setPage({ n: null, open: false }), 480)
	}, [])

	const stepPage = useCallback((d) => {
		const n = pageRef.current.n
		if (n == null) return
		const k = Math.min(projScenes.length - 1, Math.max(0, n + d))
		if (k === n) return
		goTo(projScenes[k].i, 'auto') // keep the scene behind the page in step
		setPage({ n: k, open: true })
	}, [projScenes])

	useEffect(() => () => clearTimeout(timer.current), [])
	// no scrolling away while the camera is flying in or a page is open
	useEffect(() => {
		if (!zoomed) return
		document.body.style.overflow = 'hidden'
		return () => { document.body.style.overflow = '' }
	}, [zoomed])

	const shapeA = useCallback(() => scenesRef.current[idxRef.current].shape, [])
	const shapeB = useCallback(() => scenesRef.current[Math.min(idxRef.current + 1, scenesRef.current.length - 1)].shape, [])

	const canvas = useMemo(() => (
		<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
			<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} focusRef={focusRef}>
				<Emblems scenes={scenes} idxRef={idxRef} mixRef={mixRef} colors={EMBLEM} />
			</Particles>
		</Canvas>
	), [base, scenes, shapeA, shapeB])

	const cur = Math.round(pos)
	const curScene = scenes[cur]
	const panel = (sc) => {
		if (sc.type === 'intro') return <IntroPanel onWork={() => goTo(projScenes[0]?.i ?? 1)} />
		if (sc.type === 'about') return <AboutPanel />
		if (sc.type === 'project') return <ProjectHud project={sc.project} n={sc.n} total={projScenes.length} onOpen={() => openAt(sc.n)} />
		return <ContactPanel />
	}

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			{/* the scene: warm paper with soft drifting haze and grain, then the particles */}
			<div className="fixed inset-0 overflow-hidden"
				style={{ background: `linear-gradient(180deg, #eef0ea 0%, ${PAL.paper} 42%, #f5f1e6 100%)` }}>
				<div className="pointer-events-none absolute -left-[10%] top-[-5%] h-[60vh] w-[60vw] rounded-full"
					style={{ background: 'rgba(255,255,255,0.75)', filter: 'blur(80px)', animation: 'hazeA 30s ease-in-out infinite alternate' }} />
				<div className="pointer-events-none absolute -right-[12%] bottom-[-8%] h-[55vh] w-[55vw] rounded-full"
					style={{ background: 'rgba(233,220,196,0.45)', filter: 'blur(90px)', animation: 'hazeB 36s ease-in-out infinite alternate' }} />
				{canvas}
				<div className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
			</div>

			<SiteNav scenes={scenes} active={cur} onGo={goTo} />
			<div className="pointer-events-none fixed bottom-5 left-6 right-6 z-20 flex items-center justify-between text-[12px] md:left-10 md:right-10" style={{ color: PAL.muted }}>
				<span className="max-w-[70%] truncate">{pad(cur + 1)} / {pad(scenes.length)} · {curScene.type === 'project' ? shortTitle(curScene.label) : curScene.label}</span>
				<span className="hidden md:block">{cur < last ? 'Scroll' : 'Thanks for stopping by'}</span>
			</div>

			{devFx && (
				<div className="fixed bottom-12 right-4 z-20 flex max-h-[70vh] flex-col gap-2 overflow-y-auto rounded-lg bg-black/30 p-3 text-xs text-white backdrop-blur">
					<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
					{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
				</div>
			)}

			{/* scene content: the nearest scene is shown and reveals itself in full; click-through so the canvas keeps the cursor */}
			<div className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-500" style={{ opacity: zoomed ? 0 : 1 }}>
				{scenes.map((sc, i) => {
					const live = i === cur
					return (
						<section key={sc.id} id={sc.id} aria-label={sc.label} aria-hidden={!live} inert={!live} data-live={live}
							className="scene absolute inset-0">
							<div className={`absolute inset-0 ${live ? '[&_:is(a,button,input,textarea,label)]:pointer-events-auto' : ''}`}>{panel(sc)}</div>
						</section>
					)
				})}
			</div>

			{page.n != null && projScenes[page.n] && (
				<div className="transition-opacity duration-[450ms]" style={{ opacity: page.open ? 1 : 0, pointerEvents: page.open ? 'auto' : 'none' }}>
					<ProjectPage project={projScenes[page.n].s.project} n={page.n} total={projScenes.length} onClose={closePage} onStep={stepPage} />
				</div>
			)}

			{/* scroll space */}
			<div style={{ height: `${scenes.length * 100}vh`, width: '100%' }} />
		</div>
	)
}
