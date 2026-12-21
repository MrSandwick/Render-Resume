// Spike: particle "tB" mark with cursor repulsion and shape morphing (manual controls).
import { useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { Particles } from './particles.jsx'
import { PRESETS, buildShapes } from './shapes.js'

const SHAPES = ['mark', 'sphere', 'ring', 'cloud', 'clusters', 'forms']

export default function Lab() {
	const [shape, setShape] = useState('mark')
	const [params, setParams] = useState(PRESETS.calm)
	const shapes = useMemo(buildShapes, [])
	const mixRef = useRef(0)
	const paramsRef = useRef(params)
	paramsRef.current = params
	const set = (k) => (e) => setParams((p) => ({ ...p, [k]: Number(e.target.value) }))

	return (
		<div className="fixed inset-0" style={{ background: 'linear-gradient(180deg,#7b8bb5 0%,#b9c3e3 100%)' }}>
			<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
				<Particles shapes={shapes} shapeA={shape} shapeB={shape} mixRef={mixRef} paramsRef={paramsRef} />
			</Canvas>
			<div className="absolute left-4 top-4 text-white/90 text-sm font-medium">
				/lab · particle mark spike · <Link to="/lab/scroll" style={{ color: '#fff', textDecoration: 'underline' }}>scroll scenes →</Link>
			</div>
			<div className="absolute left-4 bottom-4 flex flex-col gap-3 text-white text-xs bg-black/25 backdrop-blur rounded-lg p-3">
				<div className="flex flex-wrap gap-2">
					{SHAPES.map((s) => (
						<button key={s} onClick={() => setShape(s)}
							style={{ padding: '0.3em 0.8em', borderColor: shape === s ? '#fff' : 'transparent' }}>{s}</button>
					))}
				</div>
				{[['stiffness', 0.5, 40], ['damping', 0.5, 12], ['radius', 0.4, 3], ['push', 20, 400], ['drift', 0, 0.6]].map(([k, min, max]) => (
					<label key={k} className="flex items-center gap-2">
						<span className="w-16">{k}</span>
						<input type="range" min={min} max={max} step="any" value={params[k]} onChange={set(k)} />
						<span className="w-10 tabular-nums">{params[k].toFixed(2)}</span>
					</label>
				))}
			</div>
		</div>
	)
}
