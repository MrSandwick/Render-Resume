// Solid initials suspended inside each project shard. Drawn as a stack of letter layers (a cheap extrusion:
// light front face, darker body) from a canvas texture, so no font files or CDN are needed. Rendered inside
// the particle group, so it sways and scales with the shard; it fades in only while its shard is formed.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { initialsOf } from './crystal.js'

const LAYERS = 16
const DEPTH = 0.42 // world units front to back
const H = 2.3 // plane height in world units (canvas height)
const MAX_OPACITY = 0.82 // seen through ice, never fully crisp

function makeTexture(text, blur = 0) {
	const W = 512, CH = 320
	const c = document.createElement('canvas')
	c.width = W; c.height = CH
	const g = c.getContext('2d')
	g.fillStyle = '#fff'
	if (blur) { g.filter = `blur(${blur}px)` }
	g.textAlign = 'center'; g.textBaseline = 'middle'
	g.font = '700 250px "Cascadia Mono", Consolas, "SF Mono", ui-monospace, monospace'
	g.fillText(text, W / 2, CH / 2 + 10)
	const t = new THREE.CanvasTexture(c)
	t.colorSpace = THREE.SRGBColorSpace
	t.anisotropy = 4
	return t
}

// getW() returns how formed this emblem's object is (0..1); with ease the opacity follows it smoothly.
export function Emblem({ text, getW, colors, ease = false }) {
	const group = useRef()
	const shown = useRef(0)
	const tex = useMemo(() => makeTexture(text), [text])
	const frostTex = useMemo(() => makeTexture(text, 18), [text])
	const geo = useMemo(() => new THREE.PlaneGeometry(H * 1.6, H), [])
	const mats = useMemo(() => Array.from({ length: LAYERS }, (_, i) => {
		const k = i / (LAYERS - 1) // 0 back .. 1 front
		const col = new THREE.Color(colors.back).lerp(new THREE.Color(colors.front), k * k)
		return new THREE.MeshBasicMaterial({
			map: tex, color: col, transparent: true, alphaTest: 0.04, depthWrite: true, side: THREE.DoubleSide, opacity: 0,
		})
	}), [tex, colors.back, colors.front])
	// a blurred, faint veil just in front of the letters: frost between the viewer and the emblem
	const frost = useMemo(() => new THREE.MeshBasicMaterial({
		map: frostTex, color: colors.frost, transparent: true, depthWrite: false, opacity: 0,
	}), [frostTex, colors.frost])

	useEffect(() => () => {
		tex.dispose(); frostTex.dispose(); geo.dispose(); frost.dispose(); mats.forEach((m) => m.dispose())
	}, [tex, frostTex, geo, frost, mats])

	useFrame((_, dt) => {
		const w = getW()
		// appear late in the morph, once the shard is mostly formed
		const t = Math.min(1, Math.max(0, (w - 0.55) / 0.4))
		const target = t * t * (3 - 2 * t)
		shown.current = ease ? shown.current + (target - shown.current) * (1 - Math.exp(-dt * 9)) : target
		const o = shown.current
		group.current.visible = o > 0.01
		for (const mat of mats) mat.opacity = o * MAX_OPACITY
		frost.opacity = o * 0.45
		group.current.scale.setScalar(0.92 + 0.08 * o)
	})

	return (
		<group ref={group}>
			{mats.map((mat, i) => (
				// drawn before the particles (renderOrder -1) so the shard's front particles land over the letters
				<mesh key={i} geometry={geo} material={mat} position={[0, 0, -DEPTH / 2 + (DEPTH * i) / (LAYERS - 1)]} renderOrder={-1} />
			))}
			<mesh geometry={geo} material={frost} position={[0, 0, DEPTH / 2 + 0.12]} scale={1.08} renderOrder={-1} />
		</group>
	)
}

const ICE = { front: '#e4ebf5', back: '#6c788b', frost: '#f2f6fb' }

export function Emblems({ scenes, fromRef, toRef, mixRef, colors = ICE }) {
	return scenes.map((s, i) => s.type === 'project' && (
		<Emblem key={s.id} text={initialsOf(s.project.title)} colors={colors}
			getW={() => { const m = mixRef.current; return (i === fromRef.current ? 1 - m : 0) + (i === toRef.current ? m : 0) }} />
	))
}
