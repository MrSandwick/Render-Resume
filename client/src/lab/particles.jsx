// Particle system: spring-to-target physics with switchable pointer effects and glow.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { COUNT } from './shapes.js'
import { sound } from './sound.js'
import { PICK, QUALITY } from './quality.js'

const MODE_ID = { repel: 0, igloo: 1, water: 2, magnet: 3, swirl: 4, sand: 5 }
const FLOOR_Y = -3.2

function useDotTexture() {
	return useMemo(() => {
		const c = document.createElement('canvas')
		c.width = c.height = 64
		const g = c.getContext('2d')
		const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30)
		grad.addColorStop(0, 'rgba(255,255,255,1)')
		grad.addColorStop(0.55, 'rgba(255,255,255,0.9)')
		grad.addColorStop(1, 'rgba(255,255,255,0)')
		g.fillStyle = grad
		g.fillRect(0, 0, 64, 64)
		return new THREE.CanvasTexture(c)
	}, [])
}

// An open project page (focus 0 -> 1), after igloo.inc: the camera flies deep into the object, which then wiggles gently
// from side to side (letters and all), breathes, leans toward the cursor and sheds dust that floats through the view.
// A few seconds after the page opens (focus.rest) the camera glides back out to a calmer view: the whole object, beside the text.
const ZOOM = 4.6
const ZOOM_REST = 1.75
const REST_S = 2.6 // seconds the glide takes
const WIGGLE = 0.2 // radians: how far the object swings each way on an open page
const DUST = 11 // one particle in this many leaves the surface
const N = COUNT
// each particle's drift phases, as cos and sin: sin(t * a + phase) = sin(t * a) cos(phase) + cos(t * a) sin(phase), so
// the frame needs six sines in all instead of three per particle
const PHASE = (() => {
	const ph = new Float32Array(N * 6)
	for (let n = 0; n < N; n++) {
		const i = PICK[n], o = n * 6
		ph[o] = Math.cos(i * 1.3); ph[o + 1] = Math.sin(i * 1.3)
		ph[o + 2] = Math.cos(i); ph[o + 3] = Math.sin(i)
		ph[o + 4] = Math.cos(i * 0.7); ph[o + 5] = Math.sin(i * 0.7)
	}
	return ph
})()

// optional: onFrame(dt) runs before the physics (scenes can move their targets), fade[i] blends a particle into the
// fog colour (0..1), camRef { y, zoom, anchor } shifts and zooms the view for scene animations
export function Particles({ shapes, shapeA, shapeB, mixRef, paramsRef, fxRef, focusRef, onFrame, fade, camRef, children }) {
	const { viewport } = useThree()
	const pts = useRef()
	const mat = useRef()
	const group = useRef()
	const dot = useDotTexture()
	const shade = useRef({ value: 0.7 })
	const fog = useRef({ value: new THREE.Color(0, 0, 0) })
	const fogOn = useRef({ value: 0 })
	const ptr = useRef({ x: 0, y: 0, vx: 0, vy: 0, init: false })
	// the real cursor, from window events. three.js reports (0, 0) -- the middle of the screen -- until the first move over
	// the canvas, which made particles react to a cursor that was not there; until a real event arrives, nothing reacts
	const real = useRef({ x: 0, y: 0, seen: false, moved: 0 }) // moved: how far since the last frame, for the touch sound
	useEffect(() => {
		const move = (e) => {
			const r = real.current
			const x = (e.clientX / window.innerWidth) * 2 - 1, y = -((e.clientY / window.innerHeight) * 2 - 1)
			// only real movement over the scene counts, not a press landing somewhere new or a cursor on the menu
			// a finger dragging is usually a scroll, so only a mouse or pen makes the touch sound
			if (r.seen && e.type === 'pointermove' && e.pointerType !== 'touch' && !e.target.closest?.('.mnav,[role=dialog]')) r.moved += Math.hypot((x - r.x) * window.innerWidth, (y - r.y) * window.innerHeight) / 2
			r.x = x; r.y = y; r.seen = true
		}
		const leave = () => { real.current.seen = false } // cursor left the window: let the particles rest
		// a lifted finger is gone, not resting there: otherwise the particles stay pushed aside where the last tap landed
		const lift = (e) => { if (e.pointerType === 'touch') real.current.seen = false }
		window.addEventListener('pointermove', move, { passive: true })
		window.addEventListener('pointerdown', move, { passive: true })
		window.addEventListener('pointerup', lift, { passive: true })
		window.addEventListener('pointercancel', lift, { passive: true }) // the browser took the gesture over as a scroll
		document.documentElement.addEventListener('pointerleave', leave)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('pointerdown', move)
			window.removeEventListener('pointerup', lift)
			window.removeEventListener('pointercancel', lift)
			document.documentElement.removeEventListener('pointerleave', leave)
		}
	}, [])
	const baseKey = useRef('')
	const baseCol = useMemo(() => new Float32Array(COUNT * 3), [])
	const energy = useMemo(() => new Float32Array(COUNT), [])
	const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
	const page = useRef({ turn: 0, leanX: 0, leanY: 0 }) // the open page's own rotation
	const hot = useMemo(() => new THREE.Color(), [])

	const { positions, velocities, colors } = useMemo(() => {
		const positions = new Float32Array(N * 3) // slot n holds particle PICK[n]
		for (let n = 0; n < N; n++) for (let c = 0; c < 3; c++) positions[n * 3 + c] = shapes.mark[PICK[n] * 3 + c]
		return { positions, velocities: new Float32Array(N * 3), colors: new Float32Array(N * 3) }
	}, [shapes])

	useEffect(() => () => dot.dispose(), [dot])

	// darken particles far from the camera so rotation reads as 3D
	const patchShade = useMemo(() => (shader) => {
		shader.uniforms.uShade = shade.current
		shader.uniforms.uFog = fog.current
		shader.uniforms.uFogOn = fogOn.current
		// far particles either darken (default) or fade toward a fog colour (light backdrops)
		shader.vertexShader = 'uniform float uShade;\nuniform vec3 uFog;\nuniform float uFogOn;\n' + shader.vertexShader.replace(
			'#include <project_vertex>',
			'#include <project_vertex>\n#ifdef USE_COLOR\nfloat fz = clamp(1.15 + (mvPosition.z + 9.0) * 0.22, 0.25, 1.15);\nvColor.rgb = uFogOn > 0.5 ? mix(vColor.rgb, uFog, clamp((1.0 - fz) * uShade * 1.3, 0.0, 0.85)) : vColor.rgb * mix(1.0, fz, uShade);\n#endif',
		)
	}, [])

	useFrame(({ clock }, dt) => {
		const pointer = real.current
		const realDt = Math.min(dt, 0.1) // for timed eases: real seconds even when frames run slow
		dt = Math.min(dt, 1 / 30)
		const t = clock.elapsedTime
		onFrame?.(dt)
		const mix = mixRef.current
		const A = shapes[typeof shapeA === 'function' ? shapeA() : shapeA]
		const B = shapes[typeof shapeB === 'function' ? shapeB() : shapeB]
		const { stiffness, damping, radius, push, drift, offsetX, offsetY, scale, spin, scatter = 0, dot = 1 } = paramsRef.current
		const fx = fxRef.current
		const mode = MODE_ID[fx.mode] ?? 0

		// per-particle base colour, rebuilt only when the colour setting changes
		if (baseKey.current !== fx.base) {
			baseKey.current = fx.base
			const b = new THREE.Color(fx.base), tmp = new THREE.Color()
			for (let i = 0; i < COUNT; i++) {
				const l = 0.78 + Math.random() * 0.22
				tmp.copy(b).multiplyScalar(l)
				baseCol[i * 3] = tmp.r; baseCol[i * 3 + 1] = tmp.g; baseCol[i * 3 + 2] = tmp.b
			}
		}
		hot.set(fx.hot)
		const vfit = Math.min(1, viewport.width / (viewport.width < viewport.height ? 6.2 : 9)) // portrait gets a larger scene

		// click-to-zoom: ease the camera into the object (focus 0 -> 1), centring it and trading the sway for a gentle wiggle
		const fo = focusRef?.current
		let fz = 0
		if (fo) {
			fo.amt += (fo.target - fo.amt) * (1 - Math.exp(-dt * 3.2))
			if (fo.target === 0 && fo.amt < 0.002) fo.amt = 0
			fz = fo.amt
			// rest: 0 deep inside .. 1 settled beside the text, on a timed ease so it starts and lands softly
			fo.restP = Math.min(1, Math.max(0, (fo.restP || 0) + (fo.rest ? realDt : -realDt * 1.6) / REST_S))
			if (fo.target === 0 && fo.amt === 0) fo.restP = 0
		}
		const sl = fo ? fo.restP * fo.restP * (3 - 2 * fo.restP) : 0
		const zoom = 1 + (ZOOM + (ZOOM_REST - ZOOM) * sl - 1) * fz
		// fewer particles are drawn larger, so the forms stay full (half of them: 1.3 times the size)
		const live = Math.min(N, QUALITY.live)
		const grow = live < N ? (N / live) ** 0.38 : 1
		mat.current.size = fx.size * dot * grow * vfit * (1 + (zoom - 1) * 0.4) // dots shrink with the scene on narrow screens

		const cam = camRef?.current
		const fit = vfit * scale * zoom * (1 + (cam?.zoom || 0))
		group.current.scale.setScalar(fit)
		// sideways offset scales with the visible width, so an object keeps the same spot (0.5 + offsetX / 9 of the screen)
		// on any landscape screen; none in portrait
		const baseX = viewport.width > viewport.height ? (offsetX * viewport.width) / 9 : 0
		// settled: beside the text column on landscape screens, behind it on phones
		const besideX = viewport.width > viewport.height ? Math.min(3.5, viewport.width * 0.24) : 0
		group.current.position.x = baseX * (1 - fz) + besideX * fz * sl
		group.current.position.y = ((offsetY || 0) * (1 - fz)) + Math.sin(t * 0.8) * fx.bob
		if (cam) group.current.position.y -= ((cam.anchor || 0) * (cam.zoom || 0) / (1 + (cam.zoom || 0)) + (cam.y || 0)) * fit
		// idle: slow sway (like igloo's figure), optional continuous turn, small tilt
		const still = 1 - fz
		const pg = page.current
		// a slow swing either way, with a little tilt; grows in with the zoom and fades out with it on close
		pg.turn = calm ? 0 : (Math.sin(t * 0.5) * WIGGLE + Math.sin(t * 0.83 + 1.3) * WIGGLE * 0.25) * fz
		const tilt = calm ? 0 : Math.sin(t * 0.37 + 0.6) * 0.05 * fz
		const lean = pointer.seen && !calm ? fz : 0, ease = 1 - Math.exp(-dt * 2.5)
		pg.leanY += (pointer.x * 0.3 * lean - pg.leanY) * ease
		pg.leanX += (-pointer.y * 0.16 * lean - pg.leanX) * ease
		const rotY = (fx.turn * t + Math.sin(t * 0.45) * (fx.sway + spin)) * still + pg.turn + pg.leanY
		group.current.rotation.y = rotY
		group.current.rotation.x = Math.sin(t * 0.35 + 1) * 0.06 * (fx.sway + spin) * still + pg.leanX + tilt
		const cosY = Math.cos(rotY), sinY = Math.sin(rotY)
		shade.current.value = fx.shade
		if (fx.fog) { fog.current.value.set(fx.fog); fogOn.current.value = 1 } else fogOn.current.value = 0

		// pointer position and smoothed velocity in the group's scale, but as seen from the front (not turned with it)
		const FAR = 1e4 // no cursor yet: far outside every effect's reach
		const px = pointer.seen ? (((pointer.x * viewport.width) / 2 - group.current.position.x) / fit) : FAR
		const py = pointer.seen ? ((pointer.y * viewport.height) / 2 - group.current.position.y) / fit : FAR
		const p = ptr.current
		if (!pointer.seen) p.init = false // so the first real position does not read as a huge jump
		if (!p.init) { p.x = px; p.y = py; p.init = true }
		const ivx = (px - p.x) / Math.max(dt, 1e-3), ivy = (py - p.y) / Math.max(dt, 1e-3)
		const clampV = (v) => Math.max(-14, Math.min(14, v))
		p.vx += (clampV(ivx) - p.vx) * 0.25
		p.vy += (clampV(ivy) - p.vy) * 0.25
		p.x = px; p.y = py
		const pvx = p.vx, pvy = p.vy

		const rad = radius / zoom // keep the cursor's reach the same on screen while zoomed
		const r2 = rad * rad
		const decay = Math.exp(-fx.glowDecay * dt)
		const damp = Math.exp(-damping * dt)
		const hr = hot.r, hg = hot.g, hb = hot.b
		const gain = fx.glow * 0.22
		const fogC = fog.current.value, fr = fogC.r, fgc = fogC.g, fb = fogC.b

		const sx = Math.sin(t * 0.5), cx = Math.cos(t * 0.5), sy = Math.sin(t * 0.6), cy = Math.cos(t * 0.6)
		const sz = Math.sin(t * 0.45), cz = Math.cos(t * 0.45)

		let touched = 0 // visible particles under the cursor
		for (let n = 0; n < live; n++) {
			const i = PICK[n] // the particle's number in the shapes (and in fade)
			const k = n * 3, q = i * 3 // k: its slot in this system's buffers, q: in the shapes
			let tx = A[q] + (B[q] - A[q]) * mix
			let ty = A[q + 1] + (B[q + 1] - A[q + 1]) * mix
			let tz = A[q + 2] + (B[q + 2] - A[q + 2]) * mix
			// mid-morph swirl: targets twist around the vertical axis and scatter, so one shape dissolves into the next
			if (scatter > 0.001) {
				const ph = i * 0.7548, ang = scatter * (0.5 + 0.35 * ty)
				const c = Math.cos(ang), s = Math.sin(ang), rx = tx * c - tz * s
				tz = tx * s + tz * c + Math.cos(ph * 9.3 + t * 1.6) * scatter * 0.9
				tx = rx + Math.sin(ph * 13.1 + t * 1.9) * scatter * 0.9
				ty += Math.sin(ph * 7.7 + t * 1.3) * scatter * 0.6 + Math.sin(ph * 3.3) * scatter * 0.5
			}
			if (fz > 0.001) {
				if (i % DUST === 0) { // dust: slow closed orbits, a cloud that fills the view, close in or settled
					const a = i * 2.399 + t * 0.05, r = 0.4 + 1.5 * sl + ((i * 0.618) % 1) * (2.2 + 2 * sl)
					tx += (Math.cos(a) * r + Math.sin(t * 0.21 + i) * (0.25 + 0.25 * sl) - tx) * fz
					ty += ((((i * 0.7548) % 1) - 0.5) * (2.8 + 3.8 * sl) + Math.sin(t * 0.17 + i * 1.7) * (0.35 + 0.35 * sl) - ty) * fz
					tz += (Math.sin(a) * r * 0.6 - tz) * fz
				} else if (!calm) { // the surface breathes: a slow wave travels up it
					const s = 1 + Math.sin(ty * 1.5 - t * 0.9) * 0.05 * fz
					tx *= s; tz *= s
				}
			}
			let x = positions[k], y = positions[k + 1], z = positions[k + 2]
			let vx = velocities[k], vy = velocities[k + 1], vz = velocities[k + 2]

			const dx = x * cosY + z * sinY - px, dy = y - py // where the particle appears on screen, however far it has turned
			const d2 = dx * dx + dy * dy
			const near = d2 < r2

			// water: travelling ripple displaces the spring target, plus a slow ambient swell
			if (mode === 2) {
				const d = Math.sqrt(d2)
				const env = Math.exp(-d * 0.55)
				ty += Math.sin(d * fx.waveFreq - t * 4) * fx.waveAmp * env + Math.sin(tx * 0.9 + t * 1.3) * 0.05 * fx.waveAmp
			}

			const o = n * 6 // drift: sin(t * 0.5 + i * 1.3), sin(t * 0.6 + i), cos(t * 0.45 + i * 0.7)
			vx += (tx + (sx * PHASE[o] + cx * PHASE[o + 1]) * drift - x) * stiffness * dt
			vy += (ty + (sy * PHASE[o + 2] + cy * PHASE[o + 3]) * drift - y) * stiffness * dt
			vz += (tz + (cz * PHASE[o + 4] - sz * PHASE[o + 5]) * drift - z) * stiffness * dt

			if (near) {
				if (!fade || fade[i] < 0.5) touched++
				const d = Math.sqrt(d2) + 0.001
				const f = 1 - d / rad
				const nx = dx / d, ny = dy / d
				const vx0 = vx
				switch (mode) {
					case 1: // igloo: drag along the cursor's motion, light repel
						vx += pvx * fx.drag * f * 12 * dt + nx * f * push * 0.25 * dt
						vy += pvy * fx.drag * f * 12 * dt + ny * f * push * 0.25 * dt
						vz += (Math.random() - 0.5) * f * push * 0.1 * dt
						break
					case 3: // magnet: pull toward the cursor, softened near the centre
						{
							const s = Math.min(1, d / 0.35)
							vx -= nx * f * push * s * dt
							vy -= ny * f * push * s * dt
						}
						break
					case 4: // swirl: tangential flow around the cursor
						vx += (-ny * fx.swirl * f * push - nx * f * push * 0.15) * dt
						vy += (nx * fx.swirl * f * push - ny * f * push * 0.15) * dt
						break
					case 2: // water: gentle push on top of the ripple
						vx += nx * f * push * dt
						vy += ny * f * push * dt
						break
					default: // repel / sand
						vx += nx * f * push * dt
						vy += ny * f * push * dt
						vz += (Math.random() - 0.3) * f * push * 0.2 * dt
				}
				const side = vx - vx0 // the sideways push is in screen space: turn it back into the object's own axes
				vx = vx0 + side * cosY; vz += side * sinY
			}

			if (fx.gravity) vy -= fx.gravity * dt * Math.min(1, energy[n] * 3)

			vx *= damp; vy *= damp; vz *= damp
			x += vx * dt; y += vy * dt; z += vz * dt
			if (fx.floor && y < FLOOR_Y) { y = FLOOR_Y; vy *= -0.25; vx *= 0.9; vz *= 0.9 }
			positions[k] = x; positions[k + 1] = y; positions[k + 2] = z
			velocities[k] = vx; velocities[k + 1] = vy; velocities[k + 2] = vz

			// glow: displaced/fast particles flash toward the hot colour, then cool off
			const sp = Math.sqrt(vx * vx + vy * vy + vz * vz)
			let e = energy[n] * decay
			const te = Math.min(1, sp * gain)
			if (te > e) e = te
			energy[n] = e
			colors[k] = baseCol[k] + (hr - baseCol[k]) * e
			colors[k + 1] = baseCol[k + 1] + (hg - baseCol[k + 1]) * e
			colors[k + 2] = baseCol[k + 2] + (hb - baseCol[k + 2]) * e
			const fd = fade ? fade[i] : 0
			if (fd > 0) {
				colors[k] += (fr - colors[k]) * fd
				colors[k + 1] += (fgc - colors[k + 1]) * fd
				colors[k + 2] += (fb - colors[k + 2]) * fd
			}
		}
		// moving through particles makes a sound: louder with more of them and a faster hand; a still cursor is silent
		const speed = pointer.moved / Math.max(realDt, 1e-3) // pixels a second
		pointer.moved = 0
		touched *= N / live // as if every particle were moving
		if (touched > 15 && speed > 40) sound.touch(Math.min(1, touched / 500) * 0.5 + Math.min(1, speed / 1600) * 0.5, (pointer.y + 1) / 2, pointer.x)
		const geo = pts.current.geometry, g = geo.attributes
		geo.setDrawRange(0, live)
		// upload only the slots in use
		g.position.clearUpdateRanges(); g.position.addUpdateRange(0, live * 3); g.position.needsUpdate = true
		g.color.clearUpdateRanges(); g.color.addUpdateRange(0, live * 3); g.color.needsUpdate = true
	})

	return (
		<group ref={group}>
			<points ref={pts} frustumCulled={false}>
				<bufferGeometry>
					<bufferAttribute attach="attributes-position" args={[positions, 3]} />
					<bufferAttribute attach="attributes-color" args={[colors, 3]} />
				</bufferGeometry>
				<pointsMaterial ref={mat} onBeforeCompile={patchShade} size={0.06} map={dot} alphaTest={0.08} vertexColors sizeAttenuation transparent depthWrite={false} />
			</points>
			{children}
		</group>
	)
}
