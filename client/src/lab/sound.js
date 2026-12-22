// Sound for the lab site, made in the browser with the Web Audio API: no audio files to host, download or license.
// Music: an unbroken line of soft plucked notes wandering through four warm chords. Nothing is held, so there is no hum
// underneath. Effects: touch (cursor brushing the particles), click, hover tick, whoosh (camera moves), chime (next project), key (typing), send (message fired off).
// Browsers only allow audio after a user gesture, so it starts on the first click, tap or key press, if sound is on.
import { PHONE } from './device.js'

const KEY = 'rr-sound'
const LEVEL = 0.8
const listeners = new Set()

let on = (() => {
	try { return localStorage.getItem(KEY) !== 'off' } catch { return true } // on unless the visitor turned it off
})()
let ctx = null
let master, musicBus, fx, noise
let quiet = false // an open project page: music only, no effects
let timer = 0, nextPhrase = 0, chordIx = 0, lastTick = 0, lastKey = 0, lastTouch = 0, lastPluck = 0

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
const CHORDS = [[57, 62, 66, 69, 74], [59, 62, 66, 71, 74], [55, 62, 67, 71, 74], [57, 64, 69, 71, 76]] // D, Bm, G, Asus2
const ORDERS = [[0, 2, 3, 4, 3, 2, 1, 2], [0, 1, 3, 2, 4, 3, 1, 2], [0, 3, 2, 4, 1, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 2]] // which chord notes play, in turn
const SAND = [62, 64, 66, 69, 71, 74, 76, 78, 81] // D major pentatonic, so any note fits any chord
const BELLS = [74, 76, 78, 81, 83, 86] // D major pentatonic, high

function reverb(secs) {
	const len = Math.floor(ctx.sampleRate * secs)
	const buf = ctx.createBuffer(2, len, ctx.sampleRate)
	for (let ch = 0; ch < 2; ch++) {
		const d = buf.getChannelData(ch)
		for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
	}
	const c = ctx.createConvolver()
	c.buffer = buf
	return c
}

const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g }

function build() {
	const AC = window.AudioContext || window.webkitAudioContext
	if (!AC) return false
	// phones: a larger audio buffer, so a heavy animation frame cannot starve the sound into crackles (adds a few
	// hundredths of a second of delay, which ambient sound does not mind)
	ctx = new AC(PHONE ? { latencyHint: 'playback' } : undefined)
	ctx.onstatechange = () => listeners.forEach((fn) => fn()) // the switch shows whether sound is really playing
	const comp = ctx.createDynamicsCompressor()
	comp.connect(ctx.destination)
	master = gain(0, comp)
	const verb = reverb(PHONE ? 1.6 : 2.4) // a shorter echo is much less work for a phone
	verb.connect(gain(0.4, master))

	// music through a low-pass that takes the edge off each note
	const lp = ctx.createBiquadFilter()
	lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.3
	lp.connect(master); lp.connect(verb)
	musicBus = gain(0.8, lp)

	fx = gain(0.12, master) // every effect goes through here: one number sets how loud they are against the music
	fx.connect(gain(0.35, verb))

	noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
	const d = noise.getChannelData(0)
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
	return true
}

// a soft pluck, like a felt piano: quick but rounded start, then it dies away by itself
function pluck(f, t, vol, bus, secs = 2.6) {
	const g = gain(0, bus)
	g.gain.setValueAtTime(0.0001, t)
	g.gain.exponentialRampToValueAtTime(vol, t + 0.03)
	g.gain.exponentialRampToValueAtTime(0.0001, t + secs)
	const over = gain(0.12, g)
	for (const [mul, to] of [[1, g], [2, over]]) {
		const o = ctx.createOscillator()
		o.frequency.value = f * mul
		o.connect(to); o.start(t); o.stop(t + secs + 0.05)
	}
}

function bell(f, t, vol, bus) {
	const g = gain(0, bus)
	g.gain.setValueAtTime(0.0001, t)
	g.gain.exponentialRampToValueAtTime(vol, t + 0.015)
	g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8)
	const over = gain(0.25, g)
	for (const [mul, to] of [[1, g], [2.01, over]]) {
		const o = ctx.createOscillator()
		o.frequency.value = f * mul
		o.connect(to); o.start(t); o.stop(t + 2.9)
	}
}

// keep about a second of music scheduled ahead on the audio clock
function schedule() {
	if (!ctx || ctx.state !== 'running') return
	const now = ctx.currentTime
	while (nextPhrase < now + 1) {
		const chord = CHORDS[chordIx++ % CHORDS.length], order = ORDERS[(Math.random() * ORDERS.length) | 0]
		let t = Math.max(now, nextPhrase)
		for (const k of order) {
			pluck(hz(chord[k]), t, 0.1 + Math.random() * 0.04, musicBus)
			t += 0.58 + Math.random() * 0.14 // never quite on a grid, like a person playing
		}
		nextPhrase = t // straight on into the next chord, no rest
	}
}

function fade(v) {
	master.gain.cancelScheduledValues(ctx.currentTime)
	master.gain.setTargetAtTime(v, ctx.currentTime, v ? 0.5 : 0.12)
}

function start() {
	if (ready() || !on || (!ctx && !build())) return
	ctx.resume().then(() => {
		if (!on) return
		if (!timer) {
			nextPhrase = ctx.currentTime + 0.2
			timer = setInterval(schedule, 400)
		}
		schedule()
		fade(LEVEL)
	}).catch((e) => console.debug('sound: could not start', e))
}

const ready = () => on && ctx?.state === 'running'
const fxReady = () => ready() && !quiet

export const sound = {
	isOn: () => on, // the visitor's choice
	playing: () => ready(), // whether sound is actually coming out (needs that choice and a first tap or key press)
	subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
	unlock: start,
	toggle() {
		// first press while nothing has played yet: they want to hear it, so start instead of switching off
		if (on && !ready()) { start(); return }
		on = !on
		try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode: the choice lasts this visit */ }
		if (on) start()
		else if (ctx) {
			fade(0)
			setTimeout(() => { if (!on) ctx.suspend() }, 800) // no work while silent
		}
		listeners.forEach((fn) => fn())
	},
	hush(v) { quiet = v }, // true while a project page is open
	// no music from a tab nobody is looking at
	visibility() {
		if (!ctx) return
		if (document.hidden) ctx.suspend()
		else if (on) ctx.resume()
	},

	// the cursor brushing through the particles: a grain of soft sand for the movement, and now and then a small note,
	// higher up the screen = higher pitch. amount 0..1 (how many particles, how fast), height 0..1, pan -1..1
	touch(amount, height, pan) {
		if (!fxReady()) return
		const t = ctx.currentTime
		if (t - lastTouch < 0.05) return
		lastTouch = t
		const side = ctx.createStereoPanner()
		side.pan.value = pan * 0.6
		side.connect(fx)
		const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = gain(0, side)
		s.buffer = noise
		bp.type = 'bandpass'; bp.Q.value = 0.8; bp.frequency.value = 900 + 1500 * amount
		g.gain.setValueAtTime(0.0001, t)
		g.gain.exponentialRampToValueAtTime(0.03 + 0.09 * amount, t + 0.03)
		g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
		s.connect(bp); bp.connect(g); s.start(t, Math.random() * 1.8); s.stop(t + 0.17)
		if (t - lastPluck > 0.2 - 0.08 * amount) {
			lastPluck = t
			const k = Math.min(SAND.length - 1, Math.max(0, Math.round(height * (SAND.length - 1) + Math.random() - 0.5)))
			pluck(hz(SAND[k]), t, 0.05 + 0.07 * amount, side, 0.7)
		}
	},

	click() {
		if (!fxReady()) return
		const t = ctx.currentTime
		const g = gain(0, fx), o = ctx.createOscillator()
		o.frequency.setValueAtTime(820, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.06)
		g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
		o.connect(g); o.start(t); o.stop(t + 0.13)
	},
	tick() {
		if (!fxReady()) return
		const t = ctx.currentTime
		if (t - lastTick < 0.06) return
		lastTick = t
		const g = gain(0, fx), o = ctx.createOscillator()
		o.frequency.value = 1900
		g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
		o.connect(g); o.start(t); o.stop(t + 0.05)
	},
	key() {
		if (!fxReady()) return
		const t = ctx.currentTime
		if (t - lastKey < 0.04) return
		lastKey = t
		const g = gain(0, fx), o = ctx.createOscillator()
		o.type = 'triangle'; o.frequency.value = 1100 + Math.random() * 500
		g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
		o.connect(g); o.start(t); o.stop(t + 0.06)
	},
	// a breath of filtered noise: rising for "in", falling for "out"
	whoosh(strength = 1, dir = 'in') {
		if (!fxReady()) return
		const t = ctx.currentTime, dur = 0.5 + 0.7 * strength
		const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = gain(0, fx)
		s.buffer = noise
		bp.type = 'bandpass'; bp.Q.value = 0.9
		const [a, b] = dir === 'in' ? [260, 1900] : [1700, 240]
		bp.frequency.setValueAtTime(a, t); bp.frequency.exponentialRampToValueAtTime(b, t + dur)
		g.gain.setValueAtTime(0.0001, t)
		g.gain.exponentialRampToValueAtTime(0.55 * strength, t + dur * 0.4)
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
		s.connect(bp); bp.connect(g); s.start(t); s.stop(t + dur)
	},
	chime() {
		if (!fxReady()) return
		const t = ctx.currentTime, i = (Math.random() * 3) | 0
		bell(hz(BELLS[i + 1]), t, 0.12, fx)
		bell(hz(BELLS[i + 3]), t + 0.09, 0.1, fx)
	},
	send() {
		if (!fxReady()) return
		const t = ctx.currentTime
		;[74, 78, 81, 86, 90].forEach((m, i) => bell(hz(m), t + i * 0.1, 0.13, fx))
		sound.whoosh(1.1, 'in')
	},
}

if (import.meta.env.DEV) window.__sound = { ...sound, ctx: () => ctx, level: () => master?.gain.value, out: () => master }
