// Small text labels that ride along with the Work scene's orbiting crystals. Each is a camera-facing sprite drawn
// from a canvas; it follows its crystal's centre (published by orbit.js), fades with the scene and turns terracotta
// while its area is hovered in the panel.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ORBIT } from './orbit.js'
import { PAL, SANS } from './scenes.js'

const H = 0.26 // label height in scene units
const PX = 64 // canvas font size

function draw(tex, text) {
	const c = tex.image, g = c.getContext('2d')
	g.font = `500 ${PX}px ${SANS}`
	const w = Math.ceil(g.measureText(text).width) + 24
	c.width = w; c.height = Math.ceil(PX * 1.4)
	g.font = `500 ${PX}px ${SANS}`
	g.fillStyle = '#fff'
	g.textBaseline = 'middle'
	g.fillText(text, 12, c.height / 2)
	tex.needsUpdate = true
	return w / c.height
}

export function OrbitLabels({ names }) {
	const sprites = useRef([])
	const ink = useMemo(() => new THREE.Color(PAL.ink), [])
	const hot = useMemo(() => new THREE.Color(PAL.accent), [])
	const items = useMemo(() => names.map((name) => {
		const tex = new THREE.CanvasTexture(document.createElement('canvas'))
		tex.colorSpace = THREE.SRGBColorSpace
		return { name, tex, aspect: draw(tex, name) }
	}), [names])

	// redraw once the web font has loaded, so the labels use Geist rather than the fallback
	useEffect(() => {
		let live = true
		document.fonts?.load(`500 ${PX}px ${SANS}`).then(() => {
			if (!live) return
			items.forEach((it, k) => {
				it.aspect = draw(it.tex, it.name)
				sprites.current[k]?.scale.set(H * it.aspect, H, 1)
			})
		})
		return () => { live = false; items.forEach((it) => it.tex.dispose()) }
	}, [items])

	useFrame(() => {
		const c = ORBIT.centers, hv = ORBIT.hov
		items.forEach((it, k) => {
			const s = sprites.current[k]
			if (!s || c.length < (k + 1) * 3) return
			const h = hv[k] || 0
			// sit to the right of the crystal (left-aligned), a little further out when it swells
			s.position.set(c[k * 3] + 0.36 + 0.3 * h + s.scale.x / 2, c[k * 3 + 1], c[k * 3 + 2])
			// dim on the far side of the orbit, so a label behind the core does not read on top of it
			const back = Math.min(1, Math.max(0, (0.4 - c[k * 3 + 2]) / 1.4))
			s.material.opacity = Math.min(1, ORBIT.w * 1.2) * (0.8 + 0.2 * h) * (1 - 0.65 * back * (1 - h))
			s.material.color.copy(ink).lerp(hot, h)
			s.visible = ORBIT.w > 0.01
		})
	})

	return items.map((it, k) => (
		<sprite key={it.name} ref={(el) => { sprites.current[k] = el }} scale={[H * it.aspect, H, 1]} renderOrder={3}>
			<spriteMaterial map={it.tex} transparent depthWrite={false} depthTest={false} opacity={0} />
		</sprite>
	))
}
