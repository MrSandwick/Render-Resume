// Particle system: spring-to-target physics with pointer repulsion.
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { COUNT } from './shapes.js'

export function Particles({ shapes, shapeA, shapeB, mixRef, paramsRef }) {
	const { viewport } = useThree()
	const pts = useRef()
	const group = useRef()
	const pointer = useRef(new THREE.Vector3())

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
		const mix = mixRef.current
		const A = shapes[typeof shapeA === 'function' ? shapeA() : shapeA]
		const B = shapes[typeof shapeB === 'function' ? shapeB() : shapeB]
		const { stiffness, damping, radius, push, drift, offsetX, offsetY, scale, spin } = paramsRef.current

		// fit the mark to narrow screens
		const fit = Math.min(1, viewport.width / 9) * scale
		group.current.scale.setScalar(fit)
		group.current.position.x = offsetX * Math.min(1, viewport.width / 9)
		group.current.position.y = offsetY || 0
		group.current.rotation.y = Math.sin(t * 0.3) * spin

		// pointer in group-local space (z=0 plane)
		pointer.current.set(
			(ptr.x * viewport.width) / 2 / fit - group.current.position.x / fit,
			((ptr.y * viewport.height) / 2 - group.current.position.y) / fit,
			0,
		)
		const px = pointer.current.x, py = pointer.current.y
		const r2 = radius * radius

		for (let i = 0; i < COUNT; i++) {
			const k = i * 3
			const tx = A[k] + (B[k] - A[k]) * mix
			const ty = A[k + 1] + (B[k + 1] - A[k + 1]) * mix
			const tz = A[k + 2] + (B[k + 2] - A[k + 2]) * mix
			let x = positions[k], y = positions[k + 1], z = positions[k + 2]
			let vx = velocities[k], vy = velocities[k + 1], vz = velocities[k + 2]
			vx += (tx + Math.sin(t * 0.5 + i * 1.3) * drift - x) * stiffness * dt
			vy += (ty + Math.sin(t * 0.6 + i) * drift - y) * stiffness * dt
			vz += (tz + Math.cos(t * 0.45 + i * 0.7) * drift - z) * stiffness * dt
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
	})

	return (
		<group ref={group}>
			<points ref={pts} frustumCulled={false}>
				<bufferGeometry>
					<bufferAttribute attach="attributes-position" args={[positions, 3]} />
					<bufferAttribute attach="attributes-color" args={[colors, 3]} />
				</bufferGeometry>
				<pointsMaterial size={0.075} vertexColors sizeAttenuation transparent opacity={0.95} depthWrite={false} />
			</points>
		</group>
	)
}
