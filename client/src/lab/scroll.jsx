// Scroll page: one persistent canvas, scroll picks the shape pair, the morph amount and the physics
// preset. Scene content (about, tech, projects, contact) fades in over the canvas; a hamburger menu jumps between scenes.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { SiteNav } from './nav.jsx'
import { AboutPanel, ContactPanel, IntroPanel, ProjectsPanel, TechPanel } from './content.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'
import { SCENES } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'
import { useSkills } from '../lib/useSkills.jsx'

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const goTo = (i) => window.scrollTo({ top: i * window.innerHeight, behavior: 'smooth' })

export default function ScrollLab() {
	const shapes = useMemo(buildShapes, [])
	const mixRef = useRef(0)
	const idxRef = useRef(0)
	const paramsRef = useRef({ ...PRESETS.calm })
	const [pos, setPos] = useState(0) // scroll position in scene units, for the overlay
	const [fx, setFx] = useState({ ...FX_DEFAULT })
	const [showFx, setShowFx] = useState(false)
	const fxRef = useRef(fx)
	fxRef.current = fx
	const skills = useSkills()
	const projects = useProjects()
	// the experimental effects panel is hidden unless the URL has ?fx
	const devFx = useMemo(() => new URLSearchParams(window.location.search).has('fx'), [])

	useEffect(() => {
		const onScroll = () => {
			const max = SCENES.length - 1
			const s = Math.min(max, Math.max(0, window.scrollY / window.innerHeight))
			const i = Math.min(max - 1, Math.floor(s))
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
	const shapeB = () => SCENES[Math.min(idxRef.current + 1, SCENES.length - 1)].shape

	const panels = {
		intro: <IntroPanel />,
		about: <AboutPanel />,
		tech: <TechPanel skills={skills} />,
		projects: <ProjectsPanel projects={projects} />,
		contact: <ContactPanel />,
	}

	return (
		<>
			<div className="fixed inset-0" style={{ background: 'linear-gradient(180deg,#6f7580 0%,#b4bac4 100%)' }}>
				<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
					<Particles shapes={shapes} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} />
				</Canvas>
			</div>

			<button onClick={() => goTo(0)} aria-label="Back to top"
				className="fixed left-4 top-4 z-30 text-lg font-bold tracking-tight text-white md:left-8"
				style={{ background: 'none', border: 'none', padding: '0.2em 0.4em' }}>
				tB
			</button>

			<SiteNav scenes={SCENES} active={Math.round(pos)} onGo={goTo} />

			{devFx && (
				<div className="fixed bottom-4 right-4 z-20 flex max-h-[70vh] flex-col gap-2 overflow-y-auto rounded-lg bg-black/30 p-3 text-xs text-white backdrop-blur">
					<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
					{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
				</div>
			)}

			{/* progress dots */}
			<div className="fixed right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-3 md:flex">
				{SCENES.map((sc, i) => (
					<button key={sc.id} aria-label={sc.label} onClick={() => goTo(i)}
						style={{
							width: 10, height: 10, padding: 0, borderRadius: 999, border: '1px solid #fff',
							background: Math.abs(pos - i) < 0.5 ? '#fff' : 'transparent',
						}} />
				))}
			</div>

			{/* scene content: fades by distance to its scroll position, only the visible one takes input */}
			<div className="pointer-events-none fixed inset-0 z-10">
				{SCENES.map((sc, i) => {
					const o = Math.max(0, 1 - Math.abs(pos - i) * 2.2)
					const live = o > 0.5
					return (
						<section key={sc.id} id={sc.id} aria-label={sc.label} aria-hidden={!live} inert={!live}
							className="absolute bottom-6 left-4 right-4 md:bottom-14 md:left-16 md:right-auto md:w-[30rem]"
							style={{ opacity: o, transform: `translateY(${(1 - o) * 16}px)`, pointerEvents: live ? 'auto' : 'none' }}>
							{panels[sc.id]}
						</section>
					)
				})}
			</div>

			{/* scroll space */}
			<div style={{ height: `${SCENES.length * 100}vh`, width: '100%' }} />
		</>
	)
}
