// Work scene: a crystal core with one small crystal per area orbiting it on tilted paths, each spinning on its own
// axis, plus faint dotted orbit lines. Targets are re-placed every frame while the scene is on screen. Hovering an
// area in the panel swells its crystal and darkens its path. Crystal centres are published for the floating labels.
import { sampleShard } from './crystal.js'

// shared with the panel (hover) and the labels (centres, hover amounts, visibility)
export const ORBIT = { hover: -1, centers: new Float32Array(0), hov: new Float32Array(0), w: 0 }

const RADIUS = [1.3, 1.6, 1.9, 2.2, 2.45, 2.65]
const INC = [0.6, 0.82, 0.48, 0.92, 0.68, 0.55] // how open each orbit is (rotation about x)
const TILT = [0.28, -0.38, 0.12, -0.18, 0.46, -0.06] // its lean (rotation about z)
const SPEED = [0.46, -0.36, 0.3, -0.25, 0.2, -0.17] // radians per second, alternating directions
const PATH_FADE = 0.68 // orbit lines are drawn as pale dots

export const orbitPos = (k, th, out, o) => {
	const a = RADIUS[k % RADIUS.length], inc = INC[k % INC.length], tl = TILT[k % TILT.length]
	const x0 = a * Math.cos(th), z0 = a * Math.sin(th)
	const y1 = -z0 * Math.sin(inc), z1 = z0 * Math.cos(inc)
	out[o] = x0 * Math.cos(tl) - y1 * Math.sin(tl)
	out[o + 1] = x0 * Math.sin(tl) + y1 * Math.cos(tl)
	out[o + 2] = z1
}

export function sampleOrbit(count, n) {
	const out = new Float32Array(count * 3)
	const local = new Float32Array(count * 3) // core and crystal points relative to their own centre
	const owner = new Int8Array(count) // -2 orbit line, -1 core, k = crystal k
	const nPath = Math.floor(count * 0.18), nCore = Math.floor(count * 0.22)
	const per = Math.floor((count - nPath - nCore) / n)

	// orbit lines first: they sit at the start of the array, clear of the tower's ring particles at the end
	for (let i = 0; i < nPath; i++) {
		const k = i % n
		owner[i] = -2
		orbitPos(k, Math.random() * Math.PI * 2, out, i * 3)
		local[i * 3] = k // the line's crystal, for hover
	}
	const core = sampleShard('work-core')
	for (let q = 0; q < nCore; q++) {
		const i = nPath + q
		owner[i] = -1
		local[i * 3] = core[q * 3] * 0.4; local[i * 3 + 1] = core[q * 3 + 1] * 0.4; local[i * 3 + 2] = core[q * 3 + 2] * 0.4
	}
	let i = nPath + nCore
	for (let k = 0; k < n; k++) {
		const src = sampleShard(`work-area-${k}`) // the head of the array is the shell
		const take = k === n - 1 ? count - i : per
		const rz = (Math.random() - 0.5) * 1.0, rx = (Math.random() - 0.5) * 0.8
		const [cz, sz, cx, sx] = [Math.cos(rz), Math.sin(rz), Math.cos(rx), Math.sin(rx)]
		for (let q = 0; q < take; q++, i++) {
			let x = src[q * 3] * 0.18, y = src[q * 3 + 1] * 0.18, z = src[q * 3 + 2] * 0.18
			;[y, z] = [y * cx - z * sx, y * sx + z * cx]
			;[x, y] = [x * cz - y * sz, x * sz + y * cz]
			owner[i] = k
			local[i * 3] = x; local[i * 3 + 1] = y; local[i * 3 + 2] = z
		}
	}
	// starting layout, so the shape is right even before the animator first runs
	const c = new Float32Array(n * 3)
	for (let k = 0; k < n; k++) orbitPos(k, k * 1.26, c, k * 3)
	for (let j = nPath; j < count; j++) {
		const o = owner[j], b = o < 0 ? null : o * 3
		out[j * 3] = local[j * 3] + (b == null ? 0 : c[b])
		out[j * 3 + 1] = local[j * 3 + 1] + (b == null ? 0 : c[b + 1])
		out[j * 3 + 2] = local[j * 3 + 2] + (b == null ? 0 : c[b + 2])
	}
	out.orbit = { local, owner, nPath, n }
	return out
}

// Returns step(dt, w): w is how much the Work scene is on screen (0 hides the lines and skips the work).
export function orbitAnimator(shape, fade) {
	const { local, owner, nPath, n } = shape.orbit
	const count = owner.length
	const c = new Float32Array(n * 3), cs = new Float32Array(n), sn = new Float32Array(n), hov = new Float32Array(n)
	let t = 0, lastW = 0
	return (dt, w) => {
		// published every frame: in development React may build this animator twice, keep the live one
		ORBIT.centers = c; ORBIT.hov = hov; ORBIT.w = w
		const e = 1 - Math.exp(-dt * 6)
		for (let k = 0; k < n; k++) hov[k] += ((ORBIT.hover === k ? 1 : 0) - hov[k]) * e
		if (w <= 0.001 && lastW <= 0.001) return
		lastW = w
		t += dt
		for (let k = 0; k < n; k++) {
			orbitPos(k, k * 1.26 + SPEED[k % SPEED.length] * t, c, k * 3)
			const a = t * (0.9 + k * 0.17) * (k & 1 ? -1 : 1) // each crystal spins on its own axis
			cs[k] = Math.cos(a); sn[k] = Math.sin(a)
		}
		const ca = Math.cos(t * 0.18), sa = Math.sin(t * 0.18) // the core turns slowly
		for (let i = nPath; i < count; i++) {
			const o = owner[i], j = i * 3
			const lx = local[j], ly = local[j + 1], lz = local[j + 2]
			if (o < 0) {
				shape[j] = lx * ca + lz * sa; shape[j + 1] = ly; shape[j + 2] = -lx * sa + lz * ca
			} else {
				const s = 1 + 0.8 * hov[o], b = o * 3
				shape[j] = (lx * cs[o] + lz * sn[o]) * s + c[b]
				shape[j + 1] = ly * s + c[b + 1]
				shape[j + 2] = (-lx * sn[o] + lz * cs[o]) * s + c[b + 2]
			}
		}
		for (let i = 0; i < nPath; i++) fade[i] = (PATH_FADE - 0.4 * hov[local[i * 3]]) * w
	}
}
