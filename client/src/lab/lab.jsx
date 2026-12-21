// Spike: particle "tB" mark with switchable pointer effects (igloo, water, ...) and live tuning.
import { useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { Particles } from './particles.jsx'
import { FxControls, Slider } from './fxpanel.jsx'
import { FX_DEFAULT, MODES, PRESETS, buildShapes } from './shapes.js'

const SHAPES = ['mark', 'sphere', 'ring', 'cloud', 'clusters', 'forms']
const PHYS = [['stiffness', 0.3, 40], ['damping', 0.3, 12], ['radius', 0.4, 3.5], ['push', 5, 400], ['drift', 0, 0.6], ['spin', 0, 0.8]]

export default function Lab() {
	const [shape, setShape] = useState('mark')
	const [params, setParams] = useState({ ...PRESETS.calm, ...MODES.igloo.phys })
	const [fx, setFx] = useState({ ...FX_DEFAULT })
	const [open, setOpen] = useState(true)
	const shapes = useMemo(buildShapes, [])
	const mixRef = useRef(0)
	const paramsRef = useRef(params)
	const fxRef = useRef(fx)
	paramsRef.current = params
	fxRef.current = fx

	const pickMode = (m) => {
		setFx((f) => ({ ...f, ...MODES[m].fx }))
		setParams((p) => ({ ...p, ...MODES[m].phys }))
	}

	return (
		<div className="fixed inset-0" style={{ background: 'linear-gradient(180deg,#6f7580 0%,#b4bac4 100%)' }}>
			<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
				<Particles shapes={shapes} shapeA={shape} shapeB={shape} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} />
			</Canvas>
			<div className="absolute left-4 top-4 text-white/90 text-sm font-medium">
				/lab · particle spike · <Link to="/lab/scroll" style={{ color: '#fff', textDecoration: 'underline' }}>scroll scenes →</Link>
			</div>
			<div className="absolute right-4 top-4 w-72 max-h-[90vh] overflow-y-auto flex flex-col gap-2 text-white text-xs bg-black/30 backdrop-blur rounded-lg p-3">
				<button onClick={() => setOpen(!open)} style={{ padding: '0.2em 0.7em' }}>{open ? 'hide controls' : 'show controls'}</button>
				{open && (
					<>
						<div className="opacity-70">shape</div>
						<div className="flex flex-wrap gap-2">
							{SHAPES.map((s) => (
								<button key={s} onClick={() => setShape(s)}
									style={{ padding: '0.3em 0.8em', borderColor: shape === s ? '#fff' : 'transparent' }}>{s}</button>
							))}
						</div>
						<div className="opacity-70 mt-1">effect</div>
						<FxControls fx={fx} setFx={setFx} onMode={pickMode} />
						<div className="opacity-70 mt-1">physics</div>
						{PHYS.map(([k, min, max]) => (
							<Slider key={k} label={k} value={params[k]} min={min} max={max}
								onChange={(v) => setParams((p) => ({ ...p, [k]: v }))} />
						))}
					</>
				)}
			</div>
		</div>
	)
}
