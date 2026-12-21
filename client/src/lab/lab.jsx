// Spike: particle "tB" mark with cursor repulsion and shape morphing.
import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const COUNT = 12000
const WORLD_H = 6 // world units spanned by the mark's height

function sampleText(text, count) {
	const W = 900, H = 450
	const c = document.createElement('canvas')
	c.width = W; c.height = H
	const g = c.getContext('2d')
	g.fillStyle = '#000'
	g.fillRect(0, 0, W, H)
	g.fillStyle = '#fff'
	g.textAlign = 'center'
	g.textBaseline = 'middle'
	g.font = '900 380px "Arial Rounded MT Bold", "Nunito", "Trebuchet MS", system-ui, sans-serif'
	g.fillText(text, W / 2, H / 2 + 20)
	// soften corners slightly by drawing a rounded stroke
	g.strokeStyle = '#fff'
	g.lineJoin = 'round'
	g.lineWidth = 8
	g.strokeText(text, W / 2, H / 2 + 20)
	const data = g.getImageData(0, 0, W, H).data
	const px = []
	for (let y = 0; y < H; y += 2) {
		for (let x = 0; x < W; x += 2) {
			if (data[(y * W + x) * 4] > 128) px.push([x, y])
		}
	}
	const out = new Float32Array(count * 3)
	const s = WORLD_H / H
	for (let i = 0; i < count; i++) {
		const [x, y] = px[Math.floor(Math.random() * px.length)]
		out[i * 3] = (x - W / 2 + Math.random() * 2) * s
		out[i * 3 + 1] = -(y - H / 2 + Math.random() * 2) * s
		out[i * 3 + 2] = (Math.random() - 0.5) * 0.5
	}
	return out
}

function sampleSphere(count, r = 2.4) {
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) {
		const u = Math.random() * 2 - 1
		const t = Math.random() * Math.PI * 2
		const k = Math.sqrt(1 - u * u)
		const rr = r * (0.85 + Math.random() * 0.3)
		out[i * 3] = rr * k * Math.cos(t)
		out[i * 3 + 1] = rr * u
		out[i * 3 + 2] = rr * k * Math.sin(t)
	}
	return out
}

function sampleRing(count, r = 2.6) {
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) {
		const t = Math.random() * Math.PI * 2
		const rr = r + (Math.random() - 0.5) * 0.5
		out[i * 3] = Math.cos(t) * rr
		out[i * 3 + 1] = Math.sin(t) * rr
		out[i * 3 + 2] = (Math.random() - 0.5) * 0.6
	}
	return out
}

function Particles({ shape, params }) {
	const { viewport } = useThree()
	const pts = useRef()
	const pointer = useRef(new THREE.Vector3(999, 999, 0))

	const shapes = useMemo(() => ({
		mark: sampleText('tB', COUNT),
		sphere: sampleSphere(COUNT),
		ring: sampleRing(COUNT),
	}), [])

	const { positions, velocities, colors } = useMemo(() => {
		const p = new Float32Array(shapes.mark)
		const col = new Float32Array(COUNT * 3)
		const a = new THREE.Color('#ffffff'), b = new THREE.Color('#dfe6ff')
		const tmp = new THREE.Color()
		for (let i = 0; i < COUNT; i++) {
			tmp.copy(a).lerp(b, Math.random())
			col.set([tmp.r, tmp.g, tmp.b], i * 3)
		}
		return { positions: p, velocities: new Float32Array(COUNT * 3), colors: col }
	}, [shapes])

	useFrame(({ pointer: ptr, clock }, dt) => {
		dt = Math.min(dt, 1 / 30)
		const t = clock.elapsedTime
		pointer.current.set((ptr.x * viewport.width) / 2, (ptr.y * viewport.height) / 2, 0)
		const target = shapes[shape]
		const { stiffness, damping, radius, push } = params
		const px = pointer.current.x, py = pointer.current.y
		const r2 = radius * radius
		for (let i = 0; i < COUNT; i++) {
			const k = i * 3
			let x = positions[k], y = positions[k + 1], z = positions[k + 2]
			let vx = velocities[k], vy = velocities[k + 1], vz = velocities[k + 2]
			const drift = Math.sin(t * 0.6 + i) * 0.02
			vx += (target[k] - x) * stiffness * dt
			vy += (target[k + 1] + drift - y) * stiffness * dt
			vz += (target[k + 2] - z) * stiffness * dt
			const dx = x - px, dy = y - py
			const d2 = dx * dx + dy * dy
			if (d2 < r2) {
				const d = Math.sqrt(d2) + 0.001
				const f = (1 - d / radius) * push
				vx += (dx / d) * f * dt
				vy += (dy / d) * f * dt
				vz += (Math.random() - 0.3) * f * 0.2 * dt
			}
			const damp = Math.exp(-damping * dt)
			vx *= damp; vy *= damp; vz *= damp
			positions[k] = x + vx * dt
			positions[k + 1] = y + vy * dt
			positions[k + 2] = z + vz * dt
			velocities[k] = vx; velocities[k + 1] = vy; velocities[k + 2] = vz
		}
		pts.current.geometry.attributes.position.needsUpdate = true
		pts.current.rotation.y = Math.sin(t * 0.3) * 0.12
	})

	return (
		<points ref={pts} frustumCulled={false}>
			<bufferGeometry>
				<bufferAttribute attach="attributes-position" args={[positions, 3]} />
				<bufferAttribute attach="attributes-color" args={[colors, 3]} />
			</bufferGeometry>
			<pointsMaterial size={0.075} vertexColors sizeAttenuation transparent opacity={0.95} depthWrite={false} />
		</points>
	)
}

export default function Lab() {
	const [shape, setShape] = useState('mark')
	const [params, setParams] = useState({ stiffness: 14, damping: 5, radius: 1.3, push: 140 })
	const set = (k) => (e) => setParams((p) => ({ ...p, [k]: Number(e.target.value) }))

	return (
		<div className="fixed inset-0" style={{ background: 'linear-gradient(180deg,#7b8bb5 0%,#b9c3e3 100%)' }}>
			<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
				<Particles shape={shape} params={params} />
			</Canvas>
			<div className="absolute left-4 top-4 text-white/90 text-sm font-medium">/lab · particle mark spike</div>
			<div className="absolute left-4 bottom-4 flex flex-col gap-3 text-white text-xs bg-black/25 backdrop-blur rounded-lg p-3">
				<div className="flex gap-2">
					{['mark', 'sphere', 'ring'].map((s) => (
						<button key={s} onClick={() => setShape(s)}
							style={{ padding: '0.3em 0.8em', borderColor: shape === s ? '#fff' : 'transparent' }}>{s}</button>
					))}
				</div>
				{[['stiffness', 2, 40], ['damping', 1, 12], ['radius', 0.4, 3], ['push', 20, 400]].map(([k, min, max]) => (
					<label key={k} className="flex items-center gap-2">
						<span className="w-16">{k}</span>
						<input type="range" min={min} max={max} step="any" value={params[k]} onChange={set(k)} />
						<span className="w-10 tabular-nums">{params[k].toFixed(1)}</span>
					</label>
				))}
			</div>
		</div>
	)
}
