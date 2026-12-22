// Per-project "ice shard": an irregular faceted block (intersection of jittered half-spaces) sampled as a
// particle shell. Seeded by project id, so each shard is stable. The solid initials inside live in emblem.jsx.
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

export function sampleShard(seed) {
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
	const nShell = Math.floor(COUNT * 0.9)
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
	while (i < COUNT) want(false)
	return out
}

// The home page's Work scene: a handful of small shards packed close together, like a geode broken open. One larger
// shard sits in the middle; the rest are placed around it and pushed apart until they just touch.
export function sampleCrystalCluster(n = 8, seed = 'work') {
	const r = rng(hash(seed))
	const items = []
	for (let k = 0; k < n; k++) {
		const u = r() * 2 - 1, t = r() * Math.PI * 2, q = Math.sqrt(1 - u * u), d = k ? 1.1 + r() * 0.5 : 0
		items.push({
			s: k ? 0.2 + r() * 0.15 : 0.38,
			x: q * Math.cos(t) * d * 1.2, y: u * d * 0.9, z: q * Math.sin(t) * d * 0.7,
			rx: (r() - 0.5) * 0.7, ry: r() * Math.PI * 2, rz: (r() - 0.5) * 1.4,
		})
	}
	const rad = (it) => it.s * 2.1 // rough half-size of a scaled shard
	for (let pass = 0; pass < 80; pass++) {
		for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
			const A = items[a], B = items[b]
			const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.hypot(dx, dy, dz) || 1e-3
			const min = (rad(A) + rad(B)) * 0.92
			if (d >= min) continue
			const f = (min - d) / d
			if (a === 0) { B.x += dx * f; B.y += dy * f; B.z += dz * f } // the centre shard stays put
			else { A.x -= dx * f / 2; A.y -= dy * f / 2; A.z -= dz * f / 2; B.x += dx * f / 2; B.y += dy * f / 2; B.z += dz * f / 2 }
		}
	}
	const mx = items.reduce((p, it) => p + it.x, 0) / n, my = items.reduce((p, it) => p + it.y, 0) / n
	const out = new Float32Array(COUNT * 3)
	const per = Math.floor(COUNT / n)
	let o = 0
	items.forEach((it, k) => {
		const src = sampleShard(`${seed}-${k}`) // its first 90% is the shell, so the head of the array is enough
		const take = k === n - 1 ? COUNT - o : per
		const [cx, sx] = [Math.cos(it.rx), Math.sin(it.rx)], [cy, sy] = [Math.cos(it.ry), Math.sin(it.ry)], [cz, sz] = [Math.cos(it.rz), Math.sin(it.rz)]
		for (let i = 0; i < take; i++, o++) {
			let x = src[i * 3] * it.s, y = src[i * 3 + 1] * it.s, z = src[i * 3 + 2] * it.s
			;[y, z] = [y * cx - z * sx, y * sx + z * cx]
			;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
			;[x, y] = [x * cz - y * sz, x * sz + y * cz]
			out[o * 3] = x + it.x - mx; out[o * 3 + 1] = y + it.y - my; out[o * 3 + 2] = z + it.z
		}
	})
	return out
}
