// Per-project "ice shard": an irregular faceted block (intersection of jittered half-spaces) sampled as a
// particle shell, with the project's initials suspended inside. Seeded by project id, so each shard is stable.
import { COUNT } from './shapes.js'

const WORLD_H = 6

function hash(str) {
	let h = 2166136261
	for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
	return h >>> 0
}

function rng(seed) {
	let s = seed || 1
	return () => {
		s = (Math.imul(s, 1664525) + 1013904223) >>> 0
		return s / 4294967296
	}
}

// "Homelab Kubernetes Cluster" -> "HK", "MC Butter — Minecraft Server Panel" -> "MB", "Render-Resume" -> "RR"
export function initialsOf(title = '') {
	const head = title.split(/\s[—–:-]\s|:\s/)[0]
	const words = head.split(/[\s-]+/).filter(Boolean)
	return words.slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'
}

function sampleInitials(text, count, rnd, height) {
	const W = 512, H = 320
	const c = document.createElement('canvas')
	c.width = W; c.height = H
	const g = c.getContext('2d')
	g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
	g.fillStyle = '#fff'
	g.textAlign = 'center'; g.textBaseline = 'middle'
	g.font = '700 250px "Cascadia Mono", Consolas, "SF Mono", ui-monospace, monospace'
	g.fillText(text, W / 2, H / 2 + 10)
	const d = g.getImageData(0, 0, W, H).data
	const px = []
	for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4] > 128) px.push(x, y)
	const n = px.length / 2
	const s = height / H
	const out = new Float32Array(count * 3)
	for (let i = 0; i < count; i++) {
		const j = Math.floor(rnd() * n) * 2
		out[i * 3] = (px[j] - W / 2 + rnd() * 2) * s
		out[i * 3 + 1] = -(px[j + 1] - H / 2 + rnd() * 2) * s
		out[i * 3 + 2] = (rnd() - 0.5) * 0.35
	}
	return out
}

export function sampleShard(seed, initials) {
	const r = rng(hash(String(seed)))
	const ax = 1.15 + r() * 0.45, ay = WORLD_H * 0.36 + r() * 0.4, az = 0.75 + r() * 0.3
	const planes = []
	const add = (x, y, z, d) => { const l = Math.hypot(x, y, z); planes.push([x / l, y / l, z / l, d]) }
	// six slightly tilted box faces
	const tilt = () => (r() - 0.5) * 0.5
	for (const sgn of [1, -1]) {
		add(sgn, tilt(), tilt(), ax * (0.9 + r() * 0.15))
		add(tilt(), sgn, tilt(), ay * (0.9 + r() * 0.12))
		add(tilt(), tilt(), sgn, az * (0.9 + r() * 0.15))
	}
	// random chamfer cuts knock off corners and edges
	for (let k = 0; k < 10; k++) {
		const u = r() * 2 - 1, t = r() * Math.PI * 2, q = Math.sqrt(1 - u * u)
		const nx = q * Math.cos(t), ny = u, nz = q * Math.sin(t)
		const support = Math.abs(nx) * ax + Math.abs(ny) * ay + Math.abs(nz) * az
		add(nx, ny, nz, support * (0.72 + r() * 0.16))
	}

	const out = new Float32Array(COUNT * 3)
	const nText = Math.floor(COUNT * 0.3)
	const nShell = Math.floor((COUNT - nText) * 0.9)
	const bx = ax * 1.3, by = ay * 1.3, bz = az * 1.3
	let i = 0
	const want = (shell) => {
		for (;;) {
			const x = (r() * 2 - 1) * bx, y = (r() * 2 - 1) * by, z = (r() * 2 - 1) * bz
			let m = -Infinity
			for (const [nx, ny, nz, d] of planes) {
				const v = nx * x + ny * y + nz * z - d
				if (v > m) m = v
				if (m > 0) break
			}
			if (m > 0) continue
			if (shell ? m > -0.055 : m < -0.25) { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; i++; return }
		}
	}
	for (let k = 0; k < nShell; k++) want(true)
	while (i < COUNT - nText) want(false)
	const txt = sampleInitials(initials, nText, r, ay * 1.05)
	out.set(txt, i * 3)
	return out
}
