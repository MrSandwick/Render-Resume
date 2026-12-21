// Spike: scroll-driven scene timeline. Scroll position picks the shape pair,
// the morph amount and the physics preset; content fades in over the canvas.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { Particles } from './particles.jsx'
import { FxControls } from './fxpanel.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'

const SCENES = [
	{ id: 'intro', shape: 'mark', preset: 'calm', title: 'Baatyrbek', body: 'Full-stack developer. Scroll to explore.' },
	{ id: 'about', shape: 'cloud', preset: 'loose', title: 'About', body: 'A few lines about who I am and what I build.' },
	{ id: 'tech', shape: 'clusters', preset: 'tight', title: 'Tech', body: 'Skills grouped by category, one cluster each.' },
	{ id: 'projects', shape: 'forms', preset: 'tight', title: 'Projects', body: 'One form per project. Hover to disturb them.' },
	{ id: 'contact', shape: 'ring', preset: 'settle', title: 'Contact', body: 'Say hello. The particles settle into a ring.' },
]

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t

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

	return (
		<>
			<div className="fixed inset-0" style={{ background: 'linear-gradient(180deg,#6f7580 0%,#b4bac4 100%)' }}>
				<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
					<Particles shapes={shapes} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} />
				</Canvas>
			</div>

			<div className="fixed left-4 top-4 z-10 text-white/90 text-sm font-medium">
				<Link to="/lab" style={{ color: '#fff' }}>← /lab</Link> · scroll scenes
			</div>

			{/* experimental effect controls (physics per scene stays scroll-driven) */}
			<div className="fixed right-14 top-4 z-20 flex flex-col gap-2 text-white text-xs bg-black/30 backdrop-blur rounded-lg p-3 max-h-[70vh] overflow-y-auto">
				<button onClick={() => setShowFx(!showFx)} style={{ padding: '0.2em 0.7em' }}>{showFx ? 'hide effects' : 'effects'}</button>
				{showFx && <FxControls fx={fx} setFx={setFx} onMode={(m) => setFx((f) => ({ ...f, ...MODES[m].fx }))} />}
			</div>

			{/* progress dots */}
			<div className="fixed right-4 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-3">
				{SCENES.map((sc, i) => (
					<button key={sc.id} aria-label={sc.title}
						onClick={() => window.scrollTo({ top: i * window.innerHeight, behavior: 'smooth' })}
						style={{
							width: 10, height: 10, padding: 0, borderRadius: 999, border: '1px solid #fff',
							background: Math.abs(pos - i) < 0.5 ? '#fff' : 'transparent',
						}} />
				))}
			</div>

			{/* scene copy: fades by distance to its scroll position */}
			<div className="fixed inset-0 z-10 pointer-events-none">
				{SCENES.map((sc, i) => {
					const o = Math.max(0, 1 - Math.abs(pos - i) * 2.2)
					return (
						<div key={sc.id}
							className="absolute left-6 md:left-16 bottom-12 max-w-sm text-white"
							style={{ opacity: o, transform: `translateY(${(1 - o) * 16}px)` }}>
							<h2 className="text-4xl md:text-6xl font-bold tracking-tight">{sc.title}</h2>
							<p className="mt-3 text-white/85">{sc.body}</p>
						</div>
					)
				})}
			</div>

			{/* scroll space */}
			<div style={{ height: `${SCENES.length * 100}vh`, width: '100%' }} />
		</>
	)
}
