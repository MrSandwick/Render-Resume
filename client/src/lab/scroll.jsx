// Scroll page: one persistent canvas, scroll picks the shape pair, the morph amount and the physics preset.
// Type is set on the scene itself: a huge faint word per scene sits behind the particles (they pass over it),
// small content layers fade in on top, and a minimal HUD replaces buttons and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { AboutPanel, ContactPanel, IntroPanel, Label, ProjectsPanel } from './content.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'
import { RESET, SCENES } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const goTo = (i) => window.scrollTo({ top: i * window.innerHeight, behavior: 'smooth' })
const LAST = SCENES.length - 1

export default function ScrollLab() {
	const shapes = useMemo(buildShapes, [])
	const mixRef = useRef(0)
	const idxRef = useRef(0)
	const paramsRef = useRef({ ...PRESETS.calm })
	const [pos, setPos] = useState(0) // scroll position in scene units
	const [fx, setFx] = useState({ ...FX_DEFAULT })
	const [showFx, setShowFx] = useState(false)
	const fxRef = useRef(fx)
	fxRef.current = fx
	const projects = useProjects()
	// the experimental effects panel is hidden unless the URL has ?fx
	const devFx = useMemo(() => new URLSearchParams(window.location.search).has('fx'), [])

	useEffect(() => {
		document.documentElement.style.scrollbarWidth = 'none'
		return () => { document.documentElement.style.scrollbarWidth = '' }
	}, [])

	useEffect(() => {
		const onScroll = () => {
			const s = Math.min(LAST, Math.max(0, window.scrollY / window.innerHeight))
			const i = Math.min(LAST - 1, Math.floor(s))
			const f = s - i
			// hold each scene for the first 30% of its span, morph during 30-70%
			const m = smooth(0.3, 0.7, f)
			idxRef.current = i
			mixRef.current = m
			const a = PRESETS[SCENES[i].preset], b = PRESETS[SCENES[i + 1].preset]
			for (const k in a) paramsRef.current[k] = lerp(a[k], b[k], m)
			setPos(s)
		}
		onScroll()
		window.addEventListener('scroll', onScroll, { passive: true })
		window.addEventListener('resize', onScroll)
		return () => {
			window.removeEventListener('scroll', onScroll)
			window.removeEventListener('resize', onScroll)
		}
	}, [])

	const shapeA = () => SCENES[idxRef.current].shape
	const shapeB = () => SCENES[Math.min(idxRef.current + 1, LAST)].shape

	const panels = {
		intro: <IntroPanel />,
		about: <AboutPanel />,
		projects: <ProjectsPanel projects={projects} />,
		contact: <ContactPanel />,
	}
	const cur = Math.round(pos)

	return (
		<div className="text-white" style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, system-ui, sans-serif' }}>
			{/* the scene: dark atmosphere, faint scene word, then the particles on top */}
			<div className="fixed inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg,#434955 0%,#6c7482 100%)' }}>
				<div className="pointer-events-none absolute inset-0"
					style={{ background: 'radial-gradient(ellipse 55% 50% at 50% 46%, rgba(205,214,228,0.30), rgba(205,214,228,0) 70%)' }} />
				<div className="pointer-events-none absolute inset-0"
					style={{ background: 'radial-gradient(ellipse 90% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(20,23,31,0.4) 100%)' }} />
				{SCENES.map((sc, i) => {
					const d = i - pos
					return (
						<div key={sc.id} aria-hidden="true" className="pointer-events-none absolute inset-0 grid select-none place-items-center pb-[10vh]">
							<span className="whitespace-nowrap font-extralight leading-none tracking-[-0.05em]"
								style={{
									fontSize: `${sc.size}vw`, color: 'rgba(255,255,255,0.20)',
									opacity: Math.max(0, 1 - Math.abs(d) * 1.5),
									transform: `translateX(${d * 14}vw)`,
								}}>
								{sc.word}
							</span>
						</div>
					)
				})}
				<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
					<Particles shapes={shapes} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} />
				</Canvas>
			</div>

			{/* HUD */}
			<button onClick={() => goTo(0)} aria-label="Back to top"
				className="fixed left-6 top-6 z-30 text-xl font-semibold tracking-tight text-white md:left-14" style={{ ...RESET, cursor: 'pointer' }}>
				tB
			</button>
			<SiteNav scenes={SCENES} active={cur} onGo={goTo} />
			<div className="pointer-events-none fixed bottom-5 left-6 right-6 z-20 flex items-center justify-between md:left-14 md:right-14">
				<Label className="text-white/70">{String(cur + 1).padStart(2, '0')} / {String(SCENES.length).padStart(2, '0')} — {SCENES[cur].label}</Label>
				<Label className="hidden text-white/70 md:block">{cur < LAST ? 'Scroll ↓' : 'Thanks for stopping by'}</Label>
			</div>
			<div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-px bg-white/15">
				<div className="h-full bg-white/80" style={{ width: `${(pos / LAST) * 100}%` }} />
			</div>

			{devFx && (
				<div className="fixed bottom-12 right-4 z-20 flex max-h-[70vh] flex-col gap-2 overflow-y-auto rounded-lg bg-black/30 p-3 text-xs text-white backdrop-blur">
					<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
					{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
				</div>
			)}

			{/* scene content: fades by distance to its scroll position, only the visible one takes input */}
			<div className="pointer-events-none fixed inset-0 z-10">
				{SCENES.map((sc, i) => {
					const o = Math.max(0, 1 - Math.abs(pos - i) * 2.2)
					const live = o > 0.5
					return (
						<section key={sc.id} id={sc.id} aria-label={sc.label} aria-hidden={!live} inert={!live}
							className="absolute inset-0"
							style={{ opacity: o, transform: `translateY(${(1 - o) * 14}px)`, pointerEvents: 'none' }}>
							{/* click-through so the canvas keeps getting the cursor; only controls take input */}
							<div className={`absolute inset-0 ${live ? '[&_:is(a,button,input,textarea,label)]:pointer-events-auto' : ''}`}>{panels[sc.id]}</div>
						</section>
					)
				})}
			</div>

			{/* scroll space */}
			<div style={{ height: `${SCENES.length * 100}vh`, width: '100%' }} />
		</div>
	)
}
