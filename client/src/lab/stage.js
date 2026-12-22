// Shared state for the one persistent particle canvas that both lab pages (home and projects) drive. The canvas
// never remounts between the two routes, so moving from the Work window into the projects page is one continuous
// camera move. Pages only call morphTo(); the canvas steps the morph every frame (stepStage).
import { PRESETS } from './shapes.js'

export const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t

export function createStage() {
	return {
		a: 'mark', b: 'mark', // shape keys the object morphs from and to
		prog: 1, dur: 1.1, preset: 'calm', start: { ...PRESETS.calm }, scatter: 0,
		mix: { current: 1 },
		params: { current: { ...PRESETS.calm, scatter: 0 } },
		focus: { amt: 0, target: 0 }, // click-to-zoom into the object (project pages)
		cam: { y: 0, zoom: 0, anchor: 0 },
		win: { w: 0, target: 0, fly: 0, flying: false }, // the Work window: how visible, and the fly-through progress
		car: 0, // which project crystal is showing (the Work window and the carousel share it)
	}
}

// Morph the object to shape `to` with physics `preset`. scatter > 0 swirls the particles apart mid-morph.
export function morphTo(st, to, preset, { dur = 1.1, scatter = 0 } = {}) {
	if (to === st.b && preset === st.preset) return
	if (to !== st.b) { st.a = st.prog >= 0.5 ? st.b : st.a; st.b = to } else st.a = st.b
	st.prog = 0
	st.dur = dur
	st.preset = preset
	st.scatter = scatter
	st.start = { ...st.params.current }
}

export function stepStage(st, dt) {
	st.prog = Math.min(1, st.prog + dt / st.dur)
	const m = smooth(0, 1, st.prog)
	st.mix.current = m
	const b = PRESETS[st.preset], p = st.params.current
	for (const k in b) p[k] = lerp(st.start[k] ?? b[k], b[k], m)
	p.scatter = st.scatter * Math.sin(Math.PI * Math.min(1, st.prog * 1.15))
	// the window eases in and out; once hidden after a fly-through it resets
	const w = st.win
	w.w += (w.target - w.w) * (1 - Math.exp(-dt * (w.target > w.w ? 3 : 6)))
	if (w.flying) w.fly = Math.min(1, w.fly + dt / 1.25)
	if (w.w < 0.003 && w.target === 0) { w.w = 0; w.fly = 0; w.flying = false }
}

// how much a given shape is on screen right now (0..1)
export const weightOf = (st, key) => (st.a === key ? 1 - st.mix.current : 0) + (st.b === key ? st.mix.current : 0)

export const keyOf = (list, i) => (list.length ? `p:${list[((i % list.length) + list.length) % list.length].id}` : 'workshard')

// the Work window (archwindow.jsx), in the crystal's local units x100 with the crystal centre at 0: inner half-width,
// how far the arch rises above the centre, where the straight sides end, the bottom point, the waterline
// scale: the window's own size (world units per 100 arch units, like a preset scale); the crystal is smaller inside it
export const ARCH = { hw: 190, top: 400, bottom: 430, horizon: 70, scale: 0.38 }
