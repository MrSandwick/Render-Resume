// Sound for the lab site, made in the browser with the Web Audio API: no audio files to host, download or license.
// Music: a slow pad moving through four warm chords, with sparse bell notes, in a generated reverb.
// Effects: click, hover tick, whoosh (camera moves), chime (next project), key (typing), send (message fired off).
// Browsers only allow audio after a user gesture, so it starts on the first click, tap or key press, if sound is on.
const KEY = 'rr-sound'
const LEVEL = 0.8
const listeners = new Set()

let on = (() => {
	try { return localStorage.getItem(KEY) !== 'off' } catch { return true } // on unless the visitor turned it off
})()
let ctx = null
let master, musicBus, bellBus, fx, noise
let timer = 0, nextChord = 0, nextBell = 0, chordIx = 0, lastTick = 0, lastKey = 0

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
const CHORDS = [[50, 54, 57, 61], [47, 50, 54, 61], [43, 47, 50, 54], [45, 50, 52, 57]] // Dmaj7, Bm(add9), Gmaj7, Asus4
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
	ctx = new AC()
	const comp = ctx.createDynamicsCompressor()
	comp.connect(ctx.destination)
	master = gain(0, comp)
	const verb = reverb(3.6)
	verb.connect(gain(0.6, master))

	// music through a low-pass that slowly opens and closes, so the pad breathes
	const lp = ctx.createBiquadFilter()
	lp.type = 'lowpass'; lp.frequency.value = 1050; lp.Q.value = 0.4
	const lfo = ctx.createOscillator()
	lfo.frequency.value = 0.045
	lfo.connect(gain(420, lp.frequency))
	lfo.start()
	lp.connect(master); lp.connect(verb)
	musicBus = gain(0.34, lp)
	bellBus = gain(0.5, master); bellBus.connect(verb)

	fx = gain(0.5, master)
	fx.connect(gain(0.35, verb))

	noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
	const d = noise.getChannelData(0)
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
	return true
}

function pad(f, t, dur) {
	const g = gain(0, musicBus)
	g.gain.setValueAtTime(0, t)
	g.gain.linearRampToValueAtTime(0.08, t + 3.5)
	g.gain.setValueAtTime(0.08, t + dur - 4)
	g.gain.linearRampToValueAtTime(0, t + dur)
	for (const [type, cents] of [['triangle', -5], ['sine', 6]]) {
		const o = ctx.createOscillator()
		o.type = type; o.frequency.value = f; o.detune.value = cents
		o.connect(g); o.start(t); o.stop(t + dur + 0.1)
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
	while (nextChord < now + 1) {
		for (const m of CHORDS[chordIx++ % CHORDS.length]) pad(hz(m), Math.max(now, nextChord), 13)
		nextChord = Math.max(now, nextChord) + 9
	}
	while (nextBell < now + 1) {
		bell(hz(BELLS[(Math.random() * BELLS.length) | 0]), Math.max(now, nextBell), 0.04 + Math.random() * 0.03, bellBus)
		nextBell = Math.max(now, nextBell) + 2.5 + Math.random() * 4.5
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
			nextChord = ctx.currentTime + 0.1
			nextBell = ctx.currentTime + 3
			timer = setInterval(schedule, 400)
		}
		schedule()
		fade(LEVEL)
	}).catch((e) => console.debug('sound: could not start', e))
}

const ready = () => on && ctx?.state === 'running'

export const sound = {
	isOn: () => on,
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
	// no music from a tab nobody is looking at
	visibility() {
		if (!ctx) return
		if (document.hidden) ctx.suspend()
		else if (on) ctx.resume()
	},

	click() {
		if (!ready()) return
		const t = ctx.currentTime
		const g = gain(0, fx), o = ctx.createOscillator()
		o.frequency.setValueAtTime(820, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.06)
		g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
		o.connect(g); o.start(t); o.stop(t + 0.13)
	},
	tick() {
		if (!ready()) return
		const t = ctx.currentTime
		if (t - lastTick < 0.06) return
		lastTick = t
		const g = gain(0, fx), o = ctx.createOscillator()
		o.frequency.value = 1900
		g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
		o.connect(g); o.start(t); o.stop(t + 0.05)
	},
	key() {
		if (!ready()) return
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
		if (!ready()) return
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
		if (!ready()) return
		const t = ctx.currentTime, i = (Math.random() * 3) | 0
		bell(hz(BELLS[i + 1]), t, 0.12, fx)
		bell(hz(BELLS[i + 3]), t + 0.09, 0.1, fx)
	},
	send() {
		if (!ready()) return
		const t = ctx.currentTime
		;[74, 78, 81, 86, 90].forEach((m, i) => bell(hz(m), t + i * 0.1, 0.13, fx))
		sound.whoosh(1.1, 'in')
	},
}

if (import.meta.env.DEV) window.__sound = { ...sound, ctx: () => ctx, level: () => master?.gain.value, out: () => master }
