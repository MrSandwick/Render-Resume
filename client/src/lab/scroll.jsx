// Home page: one persistent canvas; scroll picks the shape pair, the morph amount and the physics preset.
// Scenes are intro, about, work (a crystal cluster: click it to fly in and land on the projects page), and contact. Warm paper and ink; particles drawn as ink with a terracotta glow.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { PaperBackdrop } from './backdrop.jsx'
import { AboutPanel, ContactPanel, IntroPanel, WorkPanel } from './content.jsx'
import { COUNT, MODES, PRESETS, buildShapes } from './shapes.js'
import { towerAnimator } from './tower.js'
import { orbitAnimator, sampleOrbit } from './orbit.js'
import { OrbitLabels } from './labels.jsx'
import { PAL, PROFILE, SANS, buildScenes, pad } from './scenes.js'
import { CSS, FX } from './theme.js'
import { useProjects } from '../lib/useProjects.jsx'

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const goTo = (i, behavior = 'smooth') => window.scrollTo({ top: i * window.innerHeight, behavior })

export default function ScrollLab() {
	const base = useMemo(buildShapes, [])
	const navigate = useNavigate()
	const projects = useProjects()
	const all = projects.data
	if (!base.orbit) base.orbit = sampleOrbit(COUNT, PROFILE.areas.length) // built once, kept on the shared shape table
	const scenes = useMemo(() => buildScenes(all.length), [all.length])
	const scenesRef = useRef(scenes)
	scenesRef.current = scenes
	const last = scenes.length - 1

	const mixRef = useRef(0)
	const fromRef = useRef(0) // scene the object is morphing from
	const toRef = useRef(0) // scene it is morphing to
	const posRef = useRef(0)
	const paramsRef = useRef({ ...PRESETS.calm })
	const [pos, setPos] = useState(0) // scroll position in scene units
	const [zoomed, setZoomed] = useState(false) // camera is flying into the crystals on the way to the projects page
	const timer = useRef(0)
	const flyRef = useRef(null)
	const focusRef = useRef({ amt: 0, target: 0 }) // click-to-zoom camera state, eased inside Particles
	const [fx, setFx] = useState({ ...FX })
	const [showFx, setShowFx] = useState(false)
	const fxRef = useRef(fx)
	fxRef.current = fx
	// the experimental effects panel is hidden unless the URL has ?fx
	const devFx = useMemo(() => new URLSearchParams(window.location.search).has('fx'), [])

	useEffect(() => {
		document.documentElement.style.scrollbarWidth = 'none'
		return () => { document.documentElement.style.scrollbarWidth = '' }
	}, [])

	// Scroll picks the current scene (the nearest one, switching at the halfway point), with a smoothed position for
	// the overlay. The object then morphs to that scene on a timer and always finishes, like the text reveals: it
	// never waits on the scroll position. Physics presets blend from where they were when the move started.
	useEffect(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const MORPH = 1.1 // seconds
		let raf = 0, last = performance.now(), shown = -1, prog = 1, started = false
		let from = 0, to = 0
		let startParams = { ...paramsRef.current }
		let s = window.scrollY / window.innerHeight
		const tick = (now) => {
			const dt = Math.min(0.05, (now - last) / 1000)
			last = now
			const sc = scenesRef.current
			const max = sc.length - 1
			const target = Math.min(max, Math.max(0, window.scrollY / window.innerHeight))
			s = reduce ? target : s + (target - s) * (1 - Math.exp(-dt * 6))
			if (Math.abs(target - s) < 0.0004) s = target
			posRef.current = s
			const want = Math.min(max, Math.max(0, Math.round(s)))
			if (!started) { started = true; from = to = want; prog = 1; Object.assign(paramsRef.current, PRESETS[sc[want].preset]) }
			else if (want !== to) {
				// retarget: continue from whichever side the morph had reached, keeping the current physics as the start
				from = Math.min(max, prog >= 0.5 ? to : from)
				to = want
				prog = reduce ? 1 : 0
				startParams = { ...paramsRef.current }
			}
			from = Math.min(from, max); to = Math.min(to, max)
			prog = Math.min(1, prog + dt / MORPH)
			const m = smooth(0, 1, prog)
			fromRef.current = from
			toRef.current = to
			mixRef.current = m
			const b = PRESETS[sc[to].preset]
			for (const k in b) paramsRef.current[k] = lerp(startParams[k] ?? b[k], b[k], m)
			// re-render the overlay only when the position visibly changed
			if (Math.abs(s - shown) > 0.001) { shown = s; setPos(s) }
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [])

	// links from other pages arrive as #scene-id: jump straight there once the scenes exist
	const jumped = useRef(false)
	useEffect(() => {
		if (jumped.current || projects.loading) return
		jumped.current = true
		const i = scenes.findIndex((x) => x.id === window.location.hash.slice(1))
		if (i > 0) requestAnimationFrame(() => goTo(i, 'auto'))
	}, [projects.loading, scenes])

	// the crystal cluster is a click target: pointer cursor on hover, click flies in and opens the projects page
	useEffect(() => {
		const inCluster = (x, y) => {
			const cur = Math.round(posRef.current)
			if (Math.abs(posRef.current - cur) > 0.2 || scenesRef.current[cur]?.type !== 'work') return false
			const vw = window.innerWidth, vh = window.innerHeight, portrait = vh > vw
			const H = 2 * 9 * Math.tan((22.5 * Math.PI) / 180), W = (H * vw) / vh // world size visible at z = 0
			const vfit = Math.min(1, W / (portrait ? 6.2 : 9))
			const p = PRESETS.work
			const cx = vw * (0.5 + (portrait ? 0 : p.offsetX / 9)), cy = vh * (0.5 - p.offsetY / H)
			return Math.hypot(x - cx, y - cy) < (2.6 * vfit * p.scale * vh) / H
		}
		const blocked = (t) => !!t.closest?.('button,a,input,textarea,label,nav,[role=dialog]')
		const move = (e) => { document.body.style.cursor = !blocked(e.target) && inCluster(e.clientX, e.clientY) ? 'pointer' : '' }
		const click = (e) => { if (!blocked(e.target) && inCluster(e.clientX, e.clientY)) flyRef.current() }
		window.addEventListener('pointermove', move)
		window.addEventListener('click', click)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('click', click)
			document.body.style.cursor = ''
		}
	}, [])

	// fly the camera into the crystals, then hand over to the projects page
	const flyToAll = useCallback(() => {
		clearTimeout(timer.current)
		focusRef.current.target = 1
		setZoomed(true)
		timer.current = setTimeout(() => navigate('/lab/projects'), 750)
	}, [navigate])
	flyRef.current = flyToAll

	useEffect(() => () => clearTimeout(timer.current), [])
	// no scrolling away while the camera is flying in or a page is open
	useEffect(() => {
		if (!zoomed) return
		document.body.style.overflow = 'hidden'
		return () => { document.body.style.overflow = '' }
	}, [zoomed])

	// work and contact animate their own targets every frame while they are on screen
	const fade = useMemo(() => new Float32Array(COUNT), [])
	const camRef = useRef({ y: 0, zoom: 0, anchor: 0 })
	const towerStep = useMemo(() => towerAnimator(base.tower, fade, camRef.current), [base, fade])
	const orbitStep = useMemo(() => orbitAnimator(base.orbit, fade), [base, fade])
	const onFrame = useCallback((dt) => {
		const sc = scenesRef.current, m = mixRef.current
		const on = (shape) => (sc[fromRef.current]?.shape === shape ? 1 - m : 0) + (sc[toRef.current]?.shape === shape ? m : 0)
		orbitStep(dt, on('orbit'))
		towerStep(dt, on('tower'), window.innerHeight > window.innerWidth)
	}, [orbitStep, towerStep])

	const shapeA = useCallback(() => scenesRef.current[fromRef.current]?.shape ?? 'mark', [])
	const shapeB = useCallback(() => scenesRef.current[toRef.current]?.shape ?? 'mark', [])

	const canvas = useMemo(() => (
		<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
			<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} focusRef={focusRef} onFrame={onFrame} fade={fade} camRef={camRef}>
				<OrbitLabels names={PROFILE.areas} />
			</Particles>
		</Canvas>
	), [base, shapeA, shapeB, onFrame, fade])

	const cur = Math.round(pos)
	const curScene = scenes[cur]
	const toAll = () => navigate('/lab/projects')
	const at = (t) => scenes.findIndex((x) => x.type === t)
	const links = [
		{ label: 'About', active: curScene.type === 'about', onClick: () => goTo(at('about')) },
		...(all.length ? [{ label: 'Work', active: curScene.type === 'work', onClick: toAll }] : []),
	]
	const panel = (sc) => {
		if (sc.type === 'intro') return <IntroPanel onWork={() => goTo(at('work'))} />
		if (sc.type === 'about') return <AboutPanel />
		if (sc.type === 'work') return <WorkPanel count={sc.count} onAll={flyToAll} />
		return <ContactPanel />
	}

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			<PaperBackdrop>{canvas}</PaperBackdrop>

			<SiteNav links={links} cta={{ label: 'Say hello', onClick: () => goTo(at('contact')) }} onHome={() => goTo(0)} />
			<div className="pointer-events-none fixed bottom-5 left-6 right-6 z-20 flex items-center justify-between text-[12px] md:left-10 md:right-10" style={{ color: PAL.muted }}>
				<span className="max-w-[70%] truncate">{pad(cur + 1)} / {pad(scenes.length)} · {curScene.label}</span>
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

			{/* scroll space */}
			<div style={{ height: `${scenes.length * 100}vh`, width: '100%' }} />
		</div>
	)
}
