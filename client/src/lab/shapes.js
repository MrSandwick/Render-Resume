// Shape targets and per-scene physics presets for the particle system.
export const COUNT = 12000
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
		out[i * 3 + 2] = (Math.random() - 0.5) * 1.4
	}
	return out
}

function sphereAt(out, k, cx, cy, cz, r) {
	const u = Math.random() * 2 - 1
	const t = Math.random() * Math.PI * 2
	const s = Math.sqrt(1 - u * u)
	const rr = r * (0.85 + Math.random() * 0.3)
	out[k] = cx + rr * s * Math.cos(t)
	out[k + 1] = cy + rr * u
	out[k + 2] = cz + rr * s * Math.sin(t)
}

const sampleSphere = (count, r = 2.4) => {
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) sphereAt(out, i * 3, 0, 0, 0, r)
	return out
}

const sampleRing = (count, r = 2.6) => {
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) {
		const t = Math.random() * Math.PI * 2
		const rr = r + (Math.random() - 0.5) * 0.5
		out[i * 3] = Math.cos(t) * rr
		out[i * 3 + 1] = Math.sin(t) * rr
		out[i * 3 + 2] = (Math.random() - 0.5) * 1.0
	}
	return out
}

// loose, wide, slightly flattened gaussian volume
const sampleCloud = (count) => {
	const out = new Float32Array(count * 3)
	const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
	for (let i = 0; i < count; i++) {
		out[i * 3] = g() * 5
		out[i * 3 + 1] = g() * 3
		out[i * 3 + 2] = g() * 3
	}
	return out
}

// five small spheres on an arc: one per skill category
const sampleClusters = (count) => {
	const out = new Float32Array(count * 3)
	const n = 5
	for (let i = 0; i < count; i++) {
		const c = i % n
		const a = (c / (n - 1) - 0.5) * 2.2
		sphereAt(out, i * 3, Math.sin(a) * 3.4, Math.cos(a) * 0.9 - 0.4, -Math.cos(a) * 1.2, 0.85)
	}
	return out
}

// three distinct forms side by side: sphere, ring, box shell (one per project)
const sampleForms = (count) => {
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) {
		const k = i * 3
		const f = i % 3
		const cx = (f - 1) * 3.2
		if (f === 0) sphereAt(out, k, cx, 0, 0, 1.1)
		else if (f === 1) {
			const t = Math.random() * Math.PI * 2
			const rr = 1.2 + (Math.random() - 0.5) * 0.25
			out[k] = cx + Math.cos(t) * rr
			out[k + 1] = Math.sin(t) * rr
			out[k + 2] = (Math.random() - 0.5) * 0.4
		} else {
			const face = Math.floor(Math.random() * 6)
			const u = (Math.random() - 0.5) * 2, v = (Math.random() - 0.5) * 2, s = face % 2 ? 1 : -1
			const p = [u, v, s]
			const ax = Math.floor(face / 2)
			out[k] = cx + p[ax % 3] * 1
			out[k + 1] = p[(ax + 1) % 3] * 1
			out[k + 2] = p[(ax + 2) % 3] * 1
		}
	}
	return out
}

// dotted globe (even Fibonacci spiral, latitude bands) circled by a thin tilted orbit ring
const sampleGlobe = (count, r = 2.2) => {
	const out = new Float32Array(count * 3)
	const nSphere = Math.floor(count * 0.74)
	const golden = Math.PI * (3 - Math.sqrt(5))
	for (let i = 0; i < nSphere; i++) {
		const y = 1 - (2 * (i + 0.5)) / nSphere
		const q = Math.sqrt(1 - y * y)
		const t = i * golden
		// bunch points into faint latitude bands so the rotation reads
		const band = 1 + 0.012 * Math.cos(y * Math.PI * 9)
		out[i * 3] = Math.cos(t) * q * r * band
		out[i * 3 + 1] = y * r * band
		out[i * 3 + 2] = Math.sin(t) * q * r * band
	}
	const tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt)
	for (let i = nSphere; i < count; i++) {
		const a = Math.random() * Math.PI * 2
		const rr = r * 1.55 + (Math.random() - 0.5) * 0.18
		const x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = (Math.random() - 0.5) * 0.05
		out[i * 3] = x
		out[i * 3 + 1] = y * ct - z * st
		out[i * 3 + 2] = y * st + z * ct
	}
	return out
}

// paper plane: two folded wing triangles meeting along a keel, edges drawn denser, and a looping trail behind it
const samplePlane = (count) => {
	const out = new Float32Array(count * 3)
	const N = [2.5, 0.35, 0], K = [-1.9, -0.55, 0], WL = [-1.9, 0.75, -1.55], WR = [-1.9, 0.75, 1.55], T = [-1.9, 0.12, 0]
	const tris = [[N, K, WL], [N, K, WR], [N, T, WL], [N, T, WR]]
	const area = (t) => {
		const u = t[1].map((v, i) => v - t[0][i]), w = t[2].map((v, i) => v - t[0][i])
		return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2
	}
	const areas = tris.map(area), total = areas.reduce((p, q) => p + q, 0)
	const nTrail = Math.floor(count * 0.14), nEdge = Math.floor(count * 0.22)
	const bank = 0.32, cb = Math.cos(bank), sb = Math.sin(bank) // bank and pitch so it reads as flying up and away
	const put = (i, p) => {
		const x = p[0], y = p[1] * cb - p[2] * sb * 0.25, z = p[2] * cb + p[1] * sb * 0.25
		const ang = 0.2, ca = Math.cos(ang), sa = Math.sin(ang)
		out[i * 3] = x * ca - y * sa; out[i * 3 + 1] = x * sa + y * ca; out[i * 3 + 2] = z
	}
	for (let i = 0; i < count - nTrail; i++) {
		let r = Math.random() * total, k = 0
		while (k < tris.length - 1 && r > areas[k]) { r -= areas[k]; k++ }
		const [p, q, w] = tris[k]
		if (i < nEdge) { // along the three edges of the triangle
			const e = Math.floor(Math.random() * 3), t = Math.random()
			const [a, b] = e === 0 ? [p, q] : e === 1 ? [q, w] : [w, p]
			put(i, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
		} else {
			let u = Math.random(), v = Math.random()
			if (u + v > 1) { u = 1 - u; v = 1 - v }
			put(i, [p[0] + (q[0] - p[0]) * u + (w[0] - p[0]) * v, p[1] + (q[1] - p[1]) * u + (w[1] - p[1]) * v, p[2] + (q[2] - p[2]) * u + (w[2] - p[2]) * v])
		}
	}
	// trail: a lazy loop from the tail, thinning out with distance
	for (let j = 0; j < nTrail; j++) {
		const t = Math.pow(Math.random(), 0.8) // 0 at the tail .. 1 far away
		const a = t * 6.2
		const x = -2.3 - t * 2.3 + Math.sin(a * 1.0) * 0.4
		const y = -0.7 - t * 0.9 + Math.sin(a * 1.6) * 0.55 * (0.3 + t) + Math.cos(a * 2.4) * 0.12
		const spread = 0.05 + t * 0.12
		put(count - nTrail + j, [x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, (Math.random() - 0.5) * (0.1 + t * 0.5)])
	}
	return out
}

export function buildShapes() {
	return {
		mark: sampleText('tB', COUNT),
		sphere: sampleSphere(COUNT),
		ring: sampleRing(COUNT),
		cloud: sampleCloud(COUNT),
		globe: sampleGlobe(COUNT),
		plane: samplePlane(COUNT),
		clusters: sampleClusters(COUNT),
		forms: sampleForms(COUNT),
	}
}

// Physics presets per scene. Interpolated while scrolling between scenes.
export const PRESETS = {
	calm:   { stiffness: 14, damping: 5,   radius: 1.3, push: 140, drift: 0.02, offsetX: 0, offsetY: -0.7, scale: 0.6, spin: 0.12 },
	loose:  { stiffness: 1.6, damping: 1.4, radius: 1.8, push: 90,  drift: 0.35, offsetX: 2.4, offsetY: 0.5, scale: 0.5, spin: 0.25 },
	orbit:  { stiffness: 11, damping: 4.5, radius: 1.3, push: 120, drift: 0.02, offsetX: 2.3, offsetY: 0.35, scale: 0.62, spin: 0.55 },
	more:   { stiffness: 11, damping: 4.5, radius: 1.3, push: 120, drift: 0.06, offsetX: 1.5, offsetY: 0.1, scale: 0.62, spin: 0.3 },
	send:   { stiffness: 12, damping: 4.5, radius: 1.3, push: 120, drift: 0.03, offsetX: 0.55, offsetY: 0.05, scale: 0.5, spin: 0.2 },
	shard:  { stiffness: 16, damping: 5.5, radius: 1.2, push: 150, drift: 0.03, offsetX: 0, offsetY: 0, scale: 0.88, spin: 0.3 },
	tight:  { stiffness: 22, damping: 6.5, radius: 1.1, push: 160, drift: 0.03, offsetX: -0.8, offsetY: 1.3, scale: 0.68, spin: 0.2 },
	settle: { stiffness: 9,  damping: 4,   radius: 1.5, push: 120, drift: 0.05, offsetX: 1.9, offsetY: 0.8, scale: 0.8, spin: 0.08 },
}


// ---- Effect modes: pointer interaction + look. `phys` overrides the physics sliders (lab page only). ----
export const FX_DEFAULT = {
	mode: 'igloo',
	size: 0.07,
	glow: 1.6,
	glowDecay: 2.2,
	drag: 1,
	swirl: 1,
	gravity: 0,
	waveAmp: 0.5,
	waveFreq: 3,
	floor: false,
	sway: 0.5,
	turn: 0,
	bob: 0.12,
	shade: 0.7,
	base: '#e7edf7',
	hot: '#9fd8ff',
}

export const MODES = {
	igloo: {
		fx: { mode: 'igloo', drag: 1, glow: 1.6, glowDecay: 2.2, gravity: 0, floor: false, base: '#e7edf7', hot: '#9fd8ff', size: 0.07 },
		phys: { stiffness: 10, damping: 4.5, radius: 1.5, push: 60, drift: 0.02 },
	},
	repel: {
		fx: { mode: 'repel', glow: 0.4, gravity: 0, floor: false, base: '#ffffff', hot: '#dfe6ff', size: 0.075 },
		phys: { stiffness: 14, damping: 5, radius: 1.3, push: 140, drift: 0.02 },
	},
	water: {
		fx: { mode: 'water', waveAmp: 0.5, waveFreq: 3, glow: 0.7, glowDecay: 1.6, gravity: 0, floor: false, base: '#6fb0ff', hot: '#eaf7ff', size: 0.07 },
		phys: { stiffness: 6, damping: 2.8, radius: 1.6, push: 14, drift: 0.12 },
	},
	magnet: {
		fx: { mode: 'magnet', glow: 0.8, glowDecay: 2, gravity: 0, floor: false, base: '#f6d9ff', hot: '#ff8ad8', size: 0.07 },
		phys: { stiffness: 8, damping: 3.5, radius: 2, push: 90, drift: 0.02 },
	},
	swirl: {
		fx: { mode: 'swirl', swirl: 1.4, glow: 0.8, glowDecay: 2, gravity: 0, floor: false, base: '#d9ffe9', hot: '#6dffb0', size: 0.07 },
		phys: { stiffness: 7, damping: 2.6, radius: 2.2, push: 80, drift: 0.02 },
	},
	sand: {
		fx: { mode: 'sand', glow: 0.5, glowDecay: 1.5, gravity: 9, floor: true, base: '#f0dcb4', hot: '#fff3d1', size: 0.07 },
		phys: { stiffness: 2.5, damping: 1.4, radius: 1.4, push: 70, drift: 0.01 },
	},
}
