// Home page: one persistent canvas; scroll picks the shape pair, the morph amount and the physics preset.
// Scenes are intro, about, three featured projects (click the shard to fly in and open its page), a pointer to the
// full projects page, and contact. Warm paper and ink; particles drawn as ink with a terracotta glow.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { PaperBackdrop } from './backdrop.jsx'
import { AboutPanel, ContactPanel, IntroPanel, MorePanel, ProjectHud, ProjectPage } from './content.jsx'
import { COUNT, MODES, PRESETS, buildShapes } from './shapes.js'
import { towerAnimator } from './tower.js'
import { sampleShard } from './crystal.js'
import { Emblems } from './emblem.jsx'
import { PAL, SANS, buildScenes, pad } from './scenes.js'
import { CSS, EMBLEM, FX, featuredOf, shortTitle } from './theme.js'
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
	const featured = useMemo(() => featuredOf(all), [all])
	// one shard shape per featured project; added to the shared shape table (idempotent) before the scenes refer to them
	useMemo(() => {
		for (const p of featured) {
			const k = `proj-${p.id}`
			if (!base[k]) base[k] = sampleShard(p.id)
		}
	}, [base, featured])
	const scenes = useMemo(() => buildScenes(featured, all.length - featured.length), [featured, all.length])
	const scenesRef = useRef(scenes)
	scenesRef.current = scenes
	const last = scenes.length - 1
	const projScenes = useMemo(() => scenes.map((s, i) => ({ s, i })).filter((x) => x.s.type === 'project'), [scenes])

	const mixRef = useRef(0)
	const fromRef = useRef(0) // scene the object is morphing from
	const toRef = useRef(0) // scene it is morphing to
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

	// contact: the signal tower's rings move every frame while the tower is on screen
	const fade = useMemo(() => new Float32Array(COUNT), [])
	const camRef = useRef({ y: 0, zoom: 0, anchor: 0 })
	const towerStep = useMemo(() => towerAnimator(base.tower, fade, camRef.current), [base, fade])
	const onFrame = useCallback((dt) => {
		const sc = scenesRef.current, m = mixRef.current
		const w = (sc[fromRef.current]?.shape === 'tower' ? 1 - m : 0) + (sc[toRef.current]?.shape === 'tower' ? m : 0)
		towerStep(dt, w, window.innerHeight > window.innerWidth)
	}, [towerStep])

	const shapeA = useCallback(() => scenesRef.current[fromRef.current]?.shape ?? 'mark', [])
	const shapeB = useCallback(() => scenesRef.current[toRef.current]?.shape ?? 'mark', [])

	const canvas = useMemo(() => (
		<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
			<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} focusRef={focusRef} onFrame={onFrame} fade={fade} camRef={camRef}>
				<Emblems scenes={scenes} fromRef={fromRef} toRef={toRef} mixRef={mixRef} colors={EMBLEM} />
			</Particles>
		</Canvas>
	), [base, scenes, shapeA, shapeB, onFrame, fade])

	const cur = Math.round(pos)
	const curScene = scenes[cur]
	const toAll = () => navigate('/lab/projects')
	const at = (t) => scenes.findIndex((x) => x.type === t)
	const links = [
		{ label: 'About', active: curScene.type === 'about', onClick: () => goTo(at('about')) },
		...(projScenes.length ? [{
			label: 'Work', active: curScene.type === 'project', onClick: () => goTo(projScenes[0].i),
			subs: projScenes.map(({ s: sc, i }) => ({ label: shortTitle(sc.label), onClick: () => goTo(i) })),
		}] : []),
		...(all.length > featured.length ? [{ label: 'All projects', active: curScene.type === 'more', onClick: toAll }] : []),
	]
	const panel = (sc) => {
		if (sc.type === 'intro') return <IntroPanel onWork={() => goTo(projScenes[0]?.i ?? 1)} />
		if (sc.type === 'about') return <AboutPanel />
		if (sc.type === 'project') return <ProjectHud project={sc.project} n={sc.n} total={projScenes.length} onOpen={() => openAt(sc.n)} onAll={toAll} allCount={all.length} />
		if (sc.type === 'more') return <MorePanel count={sc.count} onAll={toAll} />
		return <ContactPanel />
	}

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			<PaperBackdrop>{canvas}</PaperBackdrop>

			<SiteNav links={links} cta={{ label: 'Say hello', onClick: () => goTo(at('contact')) }} onHome={() => goTo(0)} />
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
