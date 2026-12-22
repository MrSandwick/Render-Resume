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
		focus: { amt: 0, target: 0, rest: 0, restP: 0 }, // open project page: how far in, and settled beside the text after a set time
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
	applyLayout(st)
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

// The order projects appear in. The database has no reliable order (imports get fresh ids), so the ids listed in
// VITE_FEATURED (a build setting, also used by the old site) come first, in that order, then the rest as the API sent them.
const FEATURED = (import.meta.env.VITE_FEATURED || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
export function featuredFirst(list) {
	const rank = (p) => { const i = FEATURED.indexOf(String(p.id).toLowerCase()); return i < 0 ? FEATURED.length : i }
	return list.map((p, i) => [p, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([p]) => p)
}

export const keyOf = (list, i) => (list.length ? `p:${list[((i % list.length) + list.length) % list.length].id}` : 'workshard')

export const H_WORLD = 2 * 9 * Math.tan((22.5 * Math.PI) / 180) // world height visible at z = 0 (camera at 9, fov 45)
const CRYSTAL_H = 4.8 // a project crystal's height in its local units

// The Work window (appwindow.jsx), in SVG units with the origin at the centre of its content area, where the crystal
// stands: content half-width, content height (landscape / portrait), title bar above and prompt bar below it.
export const WINDOW = { hw: 470, hhLand: 540, hhPort: 880, top: 84, bottom: 104, card: 500 }

// Fit the window into the space under the Work copy, then size and place the crystal to stand in its content area.
export function workLayout(vw, vh) {
	const portrait = vh > vw
	const hh = portrait ? WINDOW.hhPort : WINDOW.hhLand
	const cardH = hh + WINDOW.top + WINDOW.bottom
	const top = vh * (portrait ? 0.36 : 0.31), bottom = vh * (portrait ? 0.925 : 0.925)
	const P = Math.min((bottom - top) / cardH, (vw * (portrait ? 0.92 : 0.6)) / (WINDOW.card * 2)) // px per SVG unit
	const cardTop = top + (bottom - top - cardH * P) / 2
	const cx = vw / 2, cy = cardTop + (WINDOW.top + hh / 2) * P
	const vfit = Math.min(1, (H_WORLD * vw) / vh / (portrait ? 6.2 : 9))
	const crystalPx = hh * P * 0.64
	return { portrait, hh, P, cx, cy, scale: (crystalPx * H_WORLD) / (CRYSTAL_H * vfit * vh), offsetY: (0.5 - cy / vh) * H_WORLD }
}

// keep the work and carousel presets in step with the screen (the morph reads presets live)
function applyLayout(st) {
	const L = workLayout(window.innerWidth, window.innerHeight)
	st.lay = L
	PRESETS.work.scale = L.scale
	PRESETS.work.offsetY = L.offsetY
	PRESETS.work.dot = Math.min(1, Math.max(0.5, L.scale / 0.6))
	PRESETS.carousel.scale = L.portrait ? 1.05 : 0.68
}
