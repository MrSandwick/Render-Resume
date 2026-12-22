// The ground under the Contact tower: a solid low-poly island in the same 3D space as the particles, so it turns with
// the mast and hides whatever is behind it. Flat-shaded, lit from the upper left, in the site's paper palette.
// It is a child of the particle group; it grows up from below once the tower has mostly formed.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const FEET = -2.9 // height of the mast's feet, and how far out they stand (see tower.js)
const SPREAD = 0.95
const SEG = 30
const TOP = [0.7, 1.4, 1.9, 2.35, 2.75] // ring radii of the surface
const UNDER = [[2.62, -0.3], [2.1, -0.62], [1.4, -0.95], [0.65, -1.25]] // [radius, depth] of the rock below it

// repeatable 0..1 noise for a ring / segment pair
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }

function buildTerrain() {
	const pos = [], col = []
	const c = new THREE.Color()
	const tri = (p, q, r, hex, k) => {
		c.set(hex).multiplyScalar(0.93 + rnd(k, 9) * 0.12)
		for (const v of [p, q, r]) { pos.push(...v); col.push(c.r, c.g, c.b) }
	}
	const edge = (s) => 1 + Math.sin(s * 0.63) * 0.05 + (rnd(s, 5) - 0.5) * 0.1 // wobbly coastline
	const ring = (r, i, y, bump) => Array.from({ length: SEG }, (_, s) => {
		const a = ((s + (i % 2) * 0.5) / SEG) * Math.PI * 2, rr = r * (r > 1.9 ? edge(s) : 1)
		return [Math.cos(a) * rr, y + (rnd(i, s) - 0.5) * bump, Math.sin(a) * rr]
	})
	const top = TOP.map((r, i) => ring(r, i, [0, 0, -0.01, 0.03, -0.08][i], [0, 0, 0.05, 0.2, 0.08][i]))
	const under = UNDER.map(([r, y], i) => ring(r, i + TOP.length, y, 0.24))
	const rings = [...top, ...under]
	const fill = (i, s) => {
		if (i < 1) return '#dccdaf' // trodden sand round the mast
		if (i < 4) return rnd(i, s + 40) > 0.8 ? '#b3b68a' : '#9ea67a' // grass
		return ['#c99a70', '#b5835c', '#9c6c4d', '#855c45'][i - 4] || '#855c45' // soil into rock
	}
	for (let s = 0; s < SEG; s++) {
		const n = (s + 1) % SEG
		tri([0, 0, 0], rings[0][n], rings[0][s], '#dccdaf', s)
		for (let i = 0; i < rings.length - 1; i++) {
			const A = rings[i], B = rings[i + 1], k = i * SEG + s
			if (i % 2) { tri(A[s], A[n], B[n], fill(i, s), k); tri(A[s], B[n], B[s], fill(i, s), k + 0.5) }
			else { tri(A[s], A[n], B[s], fill(i, s), k); tri(A[n], B[n], B[s], fill(i, s), k + 0.5) }
		}
		const L = rings[rings.length - 1]
		tri(L[s], L[n], [0.1, -1.5, 0], '#6a4836', s)
	}
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
	g.computeVertexNormals()
	return g
}

const Mat = ({ color }) => <meshLambertMaterial color={color} flatShading toneMapped={false} />

const Tree = ({ at, s = 1 }) => (
	<group position={at} scale={s}>
		<mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.03, 0.04, 0.18, 5]} /><Mat color="#7a5540" /></mesh>
		<mesh position={[0, 0.32, 0]}><coneGeometry args={[0.2, 0.36, 6]} /><Mat color="#5f6e48" /></mesh>
		<mesh position={[0, 0.53, 0]}><coneGeometry args={[0.14, 0.3, 6]} /><Mat color="#6f7f54" /></mesh>
	</group>
)

// getW() returns how formed the tower is (0..1)
export function Island({ getW }) {
	const root = useRef(), land = useRef(), terrain = useRef(), shown = useRef(0)
	const geo = useMemo(buildTerrain, [])
	useEffect(() => () => geo.dispose(), [geo])

	useFrame(({ size }, dt) => {
		const t = Math.min(1, Math.max(0, (getW() - 0.35) / 0.65))
		shown.current += (t * t * (3 - 2 * t) - shown.current) * (1 - Math.exp(-Math.min(dt, 0.05) * 7))
		const o = shown.current
		root.current.visible = o > 0.01
		root.current.scale.setScalar(Math.max(0.001, o))
		root.current.position.y = FEET - (1 - o) * 1.6
		// on a phone the form starts right below the tower, so the island is smaller and thinner there
		const small = size.height > size.width
		land.current.scale.setScalar(small ? 0.82 : 1)
		terrain.current.scale.y = small ? 0.55 : 1
	})

	return (
		<group ref={root} visible={false}>
			<ambientLight intensity={2.1} />
			<directionalLight position={[-4, 6, 5]} intensity={2.1} />
			<group ref={land}>
				<mesh ref={terrain} geometry={geo}><meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} toneMapped={false} /></mesh>
				{/* equipment hut */}
				<group position={[-1.95, 0, 0.55]} rotation={[0, 0.5, 0]}>
					<mesh position={[0, 0.17, 0]}><boxGeometry args={[0.52, 0.36, 0.4]} /><Mat color="#f1e7d4" /></mesh>
					<mesh position={[0, 0.45, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.44, 0.24, 4]} /><Mat color="#b8431f" /></mesh>
					<mesh position={[0.08, 0.12, 0.205]}><boxGeometry args={[0.13, 0.24, 0.02]} /><Mat color="#6b4a38" /></mesh>
				</group>
				<Tree at={[1.95, 0, 0.35]} s={1.15} />
				<Tree at={[2.2, 0, -0.35]} s={0.85} />
				<Tree at={[-1.5, 0, -1.6]} />
				<Tree at={[0.9, 0, -2]} s={1.2} />
				{[[1.35, 0.05, 1.5, 0.15], [1.6, 0.03, 1.3, 0.09], [-1, 0.03, 1.95, 0.12]].map(([x, y, z, r]) => (
					<mesh key={x} position={[x, y, z]}><dodecahedronGeometry args={[r]} /><Mat color="#bdb29c" /></mesh>
				))}
			</group>
			{/* concrete footings under the mast's four legs */}
			{[[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => (
				<mesh key={`${x}${z}`} position={[x * SPREAD, 0.03, z * SPREAD]}><boxGeometry args={[0.3, 0.14, 0.3]} /><Mat color="#d8d0c0" /></mesh>
			))}
		</group>
	)
}
