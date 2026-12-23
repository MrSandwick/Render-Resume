// The site: one persistent particle canvas shared by home (/) and the projects page (/projects).
// It is mounted once by a layout route, so the canvas never reloads between them: the Work window's fly-through
// lands on the projects carousel in one continuous move. Each page is a layer that drives the shared stage.
// Home: scroll picks the scene (intro, about, work, contact); the object morphs to it on a timer.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { AppWindow } from './appwindow.jsx'
import { Emblem } from './emblem.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { SoundButton } from './soundbutton.jsx'
import { sound } from './sound.js'
import { PaperBackdrop } from './backdrop.jsx'
import { AboutPanel, ContactPanel, IntroPanel, WorkPanel } from './content.jsx'
import { ProjectsLayer } from './projects.jsx'
import { COUNT, MODES, PRESETS, buildShapes } from './shapes.js'
import { towerAnimator } from './tower.js'
import { Island } from './island.jsx'
import { initialsOf, sampleShard } from './crystal.js'
import { WINDOW, createStage, featuredFirst, keyOf, morphTo, stepStage, weightOf } from './stage.js'
import { PAL, SANS, buildScenes, pad } from './scenes.js'
import { CSS, EMBLEM, FX } from './theme.js'
import { useProjects } from '../lib/useProjects.jsx'
import { PHONE } from './device.js'
import { QUALITY, isLive } from './quality.js'
import { FrameDriver } from './driver.jsx'

// One scene per page of scroll. A page is the height of a .snap-page block (the small viewport height on phones), not
// innerHeight: that changes whenever a phone's address bar slides in or out, which moved scenes under a still finger.
const pageH = () => document.querySelector('.snap-page')?.offsetHeight || window.innerHeight
const goTo = (i, behavior = 'smooth') => window.scrollTo({ top: i * pageH(), behavior })
const CYCLE = 5.5 // seconds each project crystal shows in the Work window

export default function Site() {
	const { pathname } = useLocation()
	const mode = pathname.startsWith('/projects') ? 'projects' : 'home'
	const base = useMemo(buildShapes, [])
	const { data, loading, error, retry } = useProjects()
	const list = useMemo(() => featuredFirst(data), [data])
	if (!base.workshard) base.workshard = sampleShard('work') // shown before the projects load
	for (const p of list) if (!base[`p:${p.id}`]) base[`p:${p.id}`] = sampleShard(p.id) // one crystal per project, built once
	const stage = useRef(null)
	if (!stage.current) stage.current = createStage()
	const st = stage.current
	if (import.meta.env.DEV) window.__stage = st

	const [fx, setFx] = useState({ ...FX })
	const [showFx, setShowFx] = useState(false)
	const fxRef = useRef(fx)
	fxRef.current = fx
	const devFx = useMemo(() => new URLSearchParams(window.location.search).has('fx'), [])

	// every frame: step the morph, then let the tower animate its rings while it is on screen
	const fade = useMemo(() => new Float32Array(COUNT), [])
	const towerStep = useMemo(() => towerAnimator(base.tower, fade, st.cam, isLive), [base, fade, st])
	const onFrame = useCallback((dt) => {
		stepStage(st, dt)
		towerStep(dt, weightOf(st, 'tower'), window.innerHeight > window.innerWidth)
	}, [st, towerStep])
	const shapeA = useCallback(() => st.a, [st])
	const shapeB = useCallback(() => st.b, [st])

	const ids = list.map((p) => p.id).join()
	const canvas = useMemo(() => (
		// frames come from FrameDriver, which can cap them at 30 a second; the pixel ratio comes from the quality level.
		// Phones skip antialiasing: soft round dots do not need it, and it costs memory bandwidth on a small graphics chip
		<Canvas camera={{ position: [0, 0, 9], fov: 45 }} frameloop="never" dpr={QUALITY.dpr} gl={{ antialias: !PHONE, powerPreference: 'high-performance' }} className="!absolute inset-0">
			<FrameDriver />
			<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={st.mix} paramsRef={st.params} fxRef={fxRef} focusRef={{ current: st.focus }} onFrame={onFrame} fade={fade} camRef={{ current: st.cam }}>
				{list.map((p) => (
					<Emblem key={p.id} text={initialsOf(p.title)} colors={EMBLEM} ease getW={() => weightOf(st, `p:${p.id}`)} />
				))}
				<Island getW={() => weightOf(st, 'tower')} />
			</Particles>
		</Canvas>
		// eslint-disable-next-line react-hooks/exhaustive-deps
	), [base, shapeA, shapeB, onFrame, fade, st, ids])

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			{/* the window sits behind the particles, so they always fly into it from the front */}
			<PaperBackdrop><AppWindow stage={st} list={list} />{canvas}</PaperBackdrop>
			{mode === 'home'
				? <HomeLayer st={st} list={list} loading={loading} failed={!!error && !list.length} retry={retry} />
				: <ProjectsLayer st={st} list={list} failed={!!error && !list.length} retry={retry} />}
			<SoundButton />
			{devFx && (
				<div className="fixed bottom-12 right-4 z-20 flex max-h-[70vh] flex-col gap-2 overflow-y-auto rounded-lg bg-black/30 p-3 text-xs text-white backdrop-blur">
					<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
					{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
				</div>
			)}
		</div>
	)
}

function HomeLayer({ st, list, loading, failed, retry }) {
	const navigate = useNavigate()
	const scenes = useMemo(() => buildScenes(list.length), [list.length])
	const scenesRef = useRef(scenes)
	scenesRef.current = scenes
	const listRef = useRef(list)
	listRef.current = list
	const last = scenes.length - 1
	const posRef = useRef(0) // scroll position in scene units, smoothed
	const [cur, setCur] = useState(0) // the scene on screen: React only re-renders when it changes, not every frame
	const [zoomed, setZoomed] = useState(false) // flying through the Work window
	const zoomedRef = useRef(false)
	const timer = useRef(0)

	useEffect(() => {
		const html = document.documentElement.style
		html.scrollbarWidth = 'none'
		// phones stop on exactly one scene per swipe; a mouse wheel or trackpad keeps scrolling freely
		if (PHONE) html.scrollSnapType = 'y mandatory'
		return () => { html.scrollbarWidth = ''; html.scrollSnapType = '' }
	}, [])

	// Scroll picks the current scene (the nearest one); the object then morphs there on a timer and always finishes.
	// On the Work scene the window's crystal cycles through the projects.
	useEffect(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		let raf = 0, prev = performance.now(), shown = -1, cycle = 0
		let page = pageH()
		const onResize = () => { page = pageH() } // read once per resize, not every frame
		window.addEventListener('resize', onResize)
		let s = window.scrollY / page
		const tick = (now) => {
			const dt = Math.min(0.05, (now - prev) / 1000)
			prev = now
			const sc = scenesRef.current
			const max = sc.length - 1
			const target = Math.min(max, Math.max(0, window.scrollY / page))
			s = reduce ? target : s + (target - s) * (1 - Math.exp(-dt * 6))
			if (Math.abs(target - s) < 0.0004) s = target
			posRef.current = s
			const scene = sc[Math.min(max, Math.max(0, Math.round(s)))]
			if (!zoomedRef.current) {
				const isWork = scene.type === 'work'
				st.win.target = isWork ? 1 : 0
				if (isWork) {
					const n = listRef.current.length
					cycle += dt
					if (n > 1 && cycle > CYCLE && st.prog >= 1) { cycle = 0; st.car = (st.car + 1) % n }
					morphTo(st, keyOf(listRef.current, st.car), 'work', st.preset === 'work' ? { dur: 1.3, scatter: 0.9 } : {})
				} else {
					cycle = 0
					morphTo(st, scene.shape, scene.preset)
				}
			}
			const c = Math.min(max, Math.max(0, Math.round(s)))
			if (c !== shown) { shown = c; setCur(c) }
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize) }
	}, [st])

	// links from other pages arrive as #scene-id: jump straight there once the scenes exist
	const jumped = useRef(false)
	useEffect(() => {
		if (jumped.current || loading) return
		jumped.current = true
		const i = scenes.findIndex((x) => x.id === window.location.hash.slice(1))
		if (i > 0) requestAnimationFrame(() => goTo(i, 'auto'))
	}, [loading, scenes])

	// fly through the window: the frame rushes past the camera while the crystal grows into the carousel's, then
	// the route changes underneath without touching the canvas
	const flyIn = useCallback(() => {
		if (zoomedRef.current || !listRef.current.length) return // nothing to open yet (loading, or no projects)
		zoomedRef.current = true
		setZoomed(true)
		st.win.flying = true
		sound.whoosh(1.2, 'in')
		morphTo(st, keyOf(listRef.current, st.car), 'carousel', { dur: 1.25 })
		clearTimeout(timer.current)
		timer.current = setTimeout(() => { st.win.target = 0; navigate('/projects') }, 1000)
	}, [st, navigate])
	const flyRef = useRef(flyIn)
	flyRef.current = flyIn
	useEffect(() => () => clearTimeout(timer.current), [])
	useEffect(() => {
		if (!zoomed) return
		document.body.style.overflow = 'hidden'
		return () => { document.body.style.overflow = '' }
	}, [zoomed])

	// the window is a click target: pointer cursor over it, click flies through
	useEffect(() => {
		const inWindow = (x, y, touch = false) => {
			const cur = Math.round(posRef.current)
			const L = st.lay
			// clickable whenever the window is on screen: the same rounding that decides which scene shows
			if (!L || scenesRef.current[cur]?.type !== 'work' || st.win.w < 0.3) return false
			// a finger: only the middle of the content area, around the crystal. The window fills most of a phone screen,
			// so taps across all of it caught fingers that only meant to scroll past.
			if (touch) return Math.abs(x - L.cx) < WINDOW.hw * 0.5 * L.P && Math.abs(y - L.cy) < (L.hh / 2) * 0.55 * L.P
			const m = 24 // forgiving margin around the card
			return Math.abs(x - L.cx) < WINDOW.card * L.P + m && y > L.cy - (L.hh / 2 + WINDOW.top) * L.P - m && y < L.cy + (L.hh / 2 + WINDOW.bottom) * L.P + m
		}
		const blocked = (t) => !!t.closest?.('button,a,input,textarea,label,nav,[role=dialog]')
		const move = (e) => { document.body.style.cursor = !blocked(e.target) && inWindow(e.clientX, e.clientY) ? 'pointer' : '' }
		// a tap = pointer down and up close together (a drag or scroll gesture is not a click)
		let down = null
		const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp } }
		const onUp = (e) => {
			const d = down; down = null
			if (!d || e.button > 0 || blocked(e.target)) return
			const touch = e.pointerType === 'touch'
			if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > (touch ? 8 : 14) || e.timeStamp - d.t > 1200) return // input times, so a busy page does not turn a quick tap into a long one
			if (inWindow(e.clientX, e.clientY, touch)) flyRef.current()
		}
		window.addEventListener('pointermove', move)
		window.addEventListener('pointerdown', onDown)
		window.addEventListener('pointerup', onUp)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('pointerdown', onDown)
			window.removeEventListener('pointerup', onUp)
			document.body.style.cursor = ''
		}
	}, [st])

	const curScene = scenes[Math.min(cur, last)]
	const heard = useRef(cur) // a soft whoosh as the object morphs to another scene
	useEffect(() => {
		if (heard.current !== cur) sound.whoosh(0.45, cur > heard.current ? 'in' : 'out')
		heard.current = cur
	}, [cur])
	const at = (t) => scenes.findIndex((x) => x.type === t)
	const workAt = at('work')
	const links = list.length ? [{ label: 'Work', note: list.length === 1 ? 'One project' : `All ${list.length} projects`, active: curScene.type === 'work', onClick: () => (cur === workAt ? flyIn() : navigate('/projects')) }] : []
	const panel = (sc) => {
		if (sc.type === 'intro') return <IntroPanel onWork={() => goTo(workAt)} />
		if (sc.type === 'about') return <AboutPanel />
		if (sc.type === 'work') return <WorkPanel count={sc.count} failed={failed} retry={retry} />
		return <ContactPanel />
	}

	return (
		<>
			<SiteNav links={links} cta={{ label: 'Say hello', onClick: () => goTo(at('contact')) }} onHome={() => goTo(0)} />
			<div className="pointer-events-none fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-[10.25rem] right-6 z-20 flex items-center justify-between text-[12px] transition-opacity duration-500 md:left-[11.25rem] md:right-10" style={{ color: PAL.muted, opacity: zoomed ? 0 : 1 }}>
				<span className="max-w-[70%] truncate">{pad(cur + 1)} / {pad(scenes.length)} · {curScene.label}</span>
				<span className="hidden md:block">{cur < last ? 'Scroll' : 'Thanks for stopping by'}</span>
			</div>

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

			{/* scroll space: one page per scene, each a snap point on phones */}
			{scenes.map((sc) => <div key={sc.id} className="snap-page" aria-hidden="true" />)}
		</>
	)
}
