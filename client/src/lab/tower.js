// Signal tower for the Contact scene: a lattice mast with a dish and a beacon, plus radio rings that pulse out of the
// beacon. The rings are re-aimed every frame (faster and stronger while someone types), and a sent message fires
// them up as a beam that the camera follows out of frame before everything settles back.

// shared with the contact form: boost is set to 1 on each keystroke and decays; beam counts seconds since a send (-1 idle)
export const SIGNAL = { boost: 0, beam: -1 }
if (import.meta.env.DEV) window.__signal = SIGNAL // dev: __signal.beam = 0 replays the send animation

const O = [0, 1.45, 0] // the beacon, where the rings start
const RINGS = 4
const BEAM = 2.8 // seconds for the whole send sequence
const STRIDE = 7 // per ring particle: ring index, cos, sin, radial jitter, z jitter, beam speed, beam spread

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}

export function sampleTower(count) {
	const out = new Float32Array(count * 3)
	let n = 0
	const j = () => (Math.random() - 0.5) * 0.03
	const put = (x, y, z) => { out[n * 3] = x + j(); out[n * 3 + 1] = y + j(); out[n * 3 + 2] = z + j(); n++ }
	const seg = (a, b) => { const t = Math.random(); put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t) }

	// tapered square lattice mast
	const yB = -2.9, yT = 0.6, wB = 0.95, wT = 0.16, LV = 7
	const at = (c, y) => { const s = wB + (wT - wB) * (y - yB) / (yT - yB); return [c[0] * s, y, c[1] * s] }
	const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
	const lvl = (k) => yB + (yT - yB) * (k / LV)
	const nRing = Math.floor(count * 0.34)
	const rest = count - nRing
	const budget = { legs: 0.28, rungs: 0.15, braces: 0.3, spike: 0.05, beacon: 0.1, dish: 0.12 }
	const quota = (f) => Math.floor(rest * f)

	for (let q = quota(budget.legs); q > 0; q--) { const c = C[q % 4]; seg(at(c, yB), at(c, yT)) }
	for (let q = quota(budget.rungs); q > 0; q--) {
		const k = 1 + (q % LV), f = q % 4
		seg(at(C[f], lvl(k)), at(C[(f + 1) % 4], lvl(k)))
	}
	for (let q = quota(budget.braces); q > 0; q--) { // an X on every face between neighbouring levels
		const k = q % LV, f = (q >> 3) % 4, y0 = lvl(k), y1 = lvl(k + 1)
		if (q & 1) seg(at(C[f], y0), at(C[(f + 1) % 4], y1))
		else seg(at(C[(f + 1) % 4], y0), at(C[f], y1))
	}
	for (let q = quota(budget.spike); q > 0; q--) seg([0, yT, 0], [0, O[1] - 0.12, 0])
	for (let q = quota(budget.beacon); q > 0; q--) {
		const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 0.15 * Math.cbrt(Math.random()), s = Math.sqrt(1 - u * u)
		put(O[0] + r * s * Math.cos(a), O[1] + r * u, O[2] + r * s * Math.sin(a))
	}
	// a small dish on the front-right face, angled toward the viewer, with its strut
	{
		const yD = -0.55, c = at([1, 1], yD), centre = [c[0] + 0.32, yD + 0.05, c[2] + 0.2]
		const nl = Math.hypot(0.75, 0.15, 0.65), nv = [0.75 / nl, 0.15 / nl, 0.65 / nl]
		const e1 = [-nv[1] * nv[0], 1 - nv[1] * nv[1], -nv[1] * nv[2]], l1 = Math.hypot(...e1)
		for (let i = 0; i < 3; i++) e1[i] /= l1
		const e2 = [nv[1] * e1[2] - nv[2] * e1[1], nv[2] * e1[0] - nv[0] * e1[2], nv[0] * e1[1] - nv[1] * e1[0]]
		const total = quota(budget.dish), strut = Math.floor(total * 0.12)
		for (let q = 0; q < strut; q++) seg(c, centre)
		for (let q = strut; q < total; q++) {
			const rim = q % 3 === 0, r = 0.36 * (rim ? 1 : Math.sqrt(Math.random())), a = Math.random() * Math.PI * 2
			const u = r * Math.cos(a), v = r * Math.sin(a), d = (u * u + v * v) * 0.9
			put(centre[0] + e1[0] * u + e2[0] * v - nv[0] * d, centre[1] + e1[1] * u + e2[1] * v - nv[1] * d, centre[2] + e1[2] * u + e2[2] * v - nv[2] * d)
		}
	}
	while (n < count - nRing) put(...at(C[n % 4], yB + Math.random() * (yT - yB))) // rounding leftovers go to the legs

	// rings: arcs either side of the beacon (like a broadcast icon), placed each frame by the animator
	const ringStart = n
	const ring = new Float32Array(nRing * STRIDE)
	for (let q = 0; q < nRing; q++) {
		const side = q & 1 ? 1 : -1, a = (Math.random() * 2 - 1) * 0.8
		const d = q * STRIDE
		ring[d] = q % RINGS
		ring[d + 1] = side * Math.cos(a)
		ring[d + 2] = Math.sin(a)
		ring[d + 3] = (Math.random() - 0.5) * 0.06
		ring[d + 4] = (Math.random() - 0.5) * 0.12
		ring[d + 5] = 0.6 + Math.random() * 0.8
		ring[d + 6] = Math.random() * 2 - 1
		const r = 0.4 + (ring[d] / RINGS) * 1.7
		put(O[0] + ring[d + 1] * r, O[1] + ring[d + 2] * r, ring[d + 4])
	}
	out.ringStart = ringStart
	out.ring = ring
	return out
}

// Returns step(dt, w): moves the ring targets inside `shape`, writes how far each ring particle fades into the paper
// (scaled by w, how much the tower is on screen), and sets the camera offsets in `cam` for the send sequence. On a
// portrait screen the tower is also shrunk and lifted into the gap between the headline and the form.
// live(i), if given, says whether shape particle i is drawn at all: the others are skipped (see quality.js)
export function towerAnimator(shape, fade, cam, live = () => true) {
	const { ringStart, ring } = shape
	const nR = ring.length / STRIDE
	let acc = 0, lastW = 0
	return (dt, w, portrait = false) => {
		SIGNAL.boost *= Math.exp(-dt * 1.4)
		if (SIGNAL.beam >= 0) { SIGNAL.beam += dt; if (SIGNAL.beam > BEAM) SIGNAL.beam = -1 }
		if (w <= 0.001 && lastW <= 0.001) { cam.y = cam.zoom = 0; return }
		lastW = w
		const b = SIGNAL.boost
		acc += dt * 0.14 * (1 + 2.2 * b)
		const p = SIGNAL.beam < 0 ? -1 : SIGNAL.beam / BEAM
		for (let q = 0; q < nR; q++) {
			if (!live(ringStart + q)) continue // not drawn at this quality level
			const d = q * STRIDE
			const ph = (acc + ring[d] / RINGS) % 1
			const r = 0.4 + ph * 1.7 + ring[d + 3]
			let x = O[0] + ring[d + 1] * r, y = O[1] + ring[d + 2] * r, z = ring[d + 4]
			// each ring fades in near the beacon and dissolves as it spreads; typing makes them stronger
			let a = smooth(0, 0.1, ph) * (1 - smooth(0.5, 1, ph)) * (0.4 + 0.6 * b)
			if (p >= 0) {
				if (p < 0.22) { // gather into the beacon
					const c = smooth(0, 0.22, p)
					x += (O[0] - x) * c; y += (O[1] - y) * c; z *= 1 - c; a += (1 - a) * c
				} else if (p < 0.72) { // fire straight up as a beam, accelerating
					const u = (p - 0.22) / 0.5
					x = O[0] + ring[d + 6] * (0.02 + u * 0.05)
					y = O[1] + 0.15 + u * u * ring[d + 5] * 14
					z = ring[d + 4] * (0.2 + u * 0.3)
					a = 1 - smooth(0.8, 1, u)
				} else { // invisible on the way back, then the rings grow out of the beacon again
					const v = smooth(0.72, 1, p)
					x = O[0] + (x - O[0]) * v; y = O[1] + (y - O[1]) * v; z *= v
					a *= v
				}
			}
			const i = (ringStart + q) * 3
			shape[i] = x; shape[i + 1] = y; shape[i + 2] = z
			fade[ringStart + q] = (1 - a) * w
		}
		// camera: lean into the beacon while the rings gather, follow the beam up, then settle back
		cam.zoom = p < 0 ? 0 : 0.45 * smooth(0, 0.22, p) * (1 - smooth(0.3, 0.55, p)) * w
		cam.y = p < 0 ? 0 : 3.2 * smooth(0.25, 0.5, p) * (1 - smooth(0.62, 0.95, p)) * w
		cam.anchor = O[1]
		if (portrait) { cam.zoom += 0.05 * w; cam.y -= 2.5 * w }
	}
}
