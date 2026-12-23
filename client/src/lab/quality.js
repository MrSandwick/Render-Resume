// Adaptive quality for the particle canvas. Each device starts at the first level of its ladder; if the frame rate
// stays low for a few seconds (a weak phone, an old laptop, a hot processor), the canvas steps down one level: a lower
// pixel ratio, fewer particles (a random subset, drawn larger, so every shape keeps its proportions), and last a
// steady 30 frames a second, which leaves the processor time for the music. It only ever steps down, never back up,
// so the picture does not flicker between levels. A capable desktop stays on its first level: the full picture.
import { COUNT } from './shapes.js'
import { PHONE } from './device.js'

const LADDER = PHONE
	? [
		{ dpr: 1.25, live: Math.round(COUNT / 3), cap: 0 },
		{ dpr: 1, live: Math.round(COUNT / 4), cap: 0 },
		{ dpr: 1, live: Math.round(COUNT / 4), cap: 30 },
	]
	: [
		{ dpr: [1, 2], live: COUNT, cap: 0 },
		{ dpr: 1.25, live: Math.round(COUNT * 0.6), cap: 0 },
		{ dpr: 1, live: Math.round(COUNT / 2), cap: 30 },
	]

// read by the particle system every frame and by the frame driver; `level` is the rung on the ladder
export const QUALITY = { level: 0, ...LADDER[0], last: LADDER.length - 1 }

// The order particles are simulated and drawn in: a random permutation of the shapes' particles, so the first
// QUALITY.live of them are a random subset whatever its size, and every shape keeps its proportions. Not every
// second particle: shapes hand out parts in turn (left wave, right wave; one brace diagonal, the other), so every
// second particle kept only one of each. RANK is the inverse: a shape particle's place in that order.
export const PICK = (() => {
	const all = Int32Array.from({ length: COUNT }, (_, i) => i)
	for (let i = COUNT - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = all[i]; all[i] = all[j]; all[j] = t }
	return all
})()
export const RANK = (() => {
	const r = new Int32Array(COUNT)
	for (let n = 0; n < COUNT; n++) r[PICK[n]] = n
	return r
})()
// a shape particle that is moved and drawn at the current level
export const isLive = (i) => RANK[i] < QUALITY.live

// one step down; returns false when already at the lowest level
export function stepDown() {
	if (QUALITY.level >= QUALITY.last) return false
	QUALITY.level++
	Object.assign(QUALITY, LADDER[QUALITY.level])
	return true
}

if (import.meta.env.DEV && typeof window !== 'undefined') window.__quality = { QUALITY, stepDown }
