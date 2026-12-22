// The Work window: a solid, machined porthole frame (a torus with an engraved dial, knurled rim, terracotta seal and
// rivets, all painted onto canvas textures, so there are no image files) around the project crystal, which the
// particles form inside it. A darker disc behind the crystal gives the window depth. On click the frame flies
// toward the camera and past it while the crystal grows, which hands over to the projects page without a cut.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PRESETS } from './shapes.js'
import { WIN, smooth } from './stage.js'
import { PAL } from './scenes.js'

const TW = 2048, TH = 256 // texture: x runs around the ring, y around the tube (0 outer edge, 64 front, 128 inner edge)

function paintFrame() {
	const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c }
	const col = mk(), bump = mk()
	const gc = col.getContext('2d'), gb = bump.getContext('2d')
	gc.fillStyle = '#57534a'; gc.fillRect(0, 0, TW, TH)
	gb.fillStyle = '#808080'; gb.fillRect(0, 0, TW, TH)

	// hammered surface: thousands of shallow dents, lighter and darker
	for (let k = 0; k < 14000; k++) {
		const x = Math.random() * TW, y = Math.random() * TH, r = 1 + Math.random() * 3.5, up = Math.random() > 0.5
		gc.fillStyle = up ? 'rgba(255,248,230,0.05)' : 'rgba(0,0,0,0.12)'
		gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill()
		gb.fillStyle = up ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)'
		gb.beginPath(); gb.arc(x, y, r, 0, Math.PI * 2); gb.fill()
	}
	// fine concentric grooves on the front face
	for (let y = 30; y <= 100; y += 5) {
		gc.fillStyle = 'rgba(255,245,225,0.06)'; gc.fillRect(0, y, TW, 1)
		gb.fillStyle = 'rgba(0,0,0,0.35)'; gb.fillRect(0, y, TW, 1.5)
	}
	// an engraved dial: 120 ticks, longer every tenth, on the face toward the opening
	for (let k = 0; k < 120; k++) {
		const x = (k / 120) * TW, long = k % 10 === 0, mid = k % 5 === 0
		const y0 = 78, y1 = long ? 106 : mid ? 98 : 92
		gc.fillStyle = long ? 'rgba(236,228,210,0.75)' : 'rgba(236,228,210,0.45)'
		gc.fillRect(x - (long ? 1.5 : 0.75), y0, long ? 3 : 1.5, y1 - y0)
		gb.fillStyle = 'rgba(0,0,0,0.8)'
		gb.fillRect(x - 1.5, y0, 3, y1 - y0)
	}
	// terracotta seal along the inner edge, slightly raised
	gc.fillStyle = '#9b3a1b'; gc.fillRect(0, 118, TW, 20)
	gc.fillStyle = 'rgba(255,210,190,0.18)'; gc.fillRect(0, 121, TW, 2)
	gb.fillStyle = '#c8c8c8'; gb.fillRect(0, 118, TW, 20)
	// knurled outer rim: a diamond crosshatch
	const knurl = (y0, y1) => {
		gc.save(); gc.beginPath(); gc.rect(0, y0, TW, y1 - y0); gc.clip()
		gb.save(); gb.beginPath(); gb.rect(0, y0, TW, y1 - y0); gb.clip()
		const h = y1 - y0
		for (let x = -h; x < TW + h; x += 7) {
			for (const [g, s] of [[gc, 'rgba(0,0,0,0.45)'], [gb, 'rgba(0,0,0,0.7)']]) {
				g.strokeStyle = s; g.lineWidth = 1.6
				g.beginPath(); g.moveTo(x, y0); g.lineTo(x + h, y1); g.moveTo(x + h, y0); g.lineTo(x, y1); g.stroke()
			}
		}
		gc.restore(); gb.restore()
	}
	knurl(0, 24); knurl(232, 256)

	const map = new THREE.CanvasTexture(col)
	map.colorSpace = THREE.SRGBColorSpace
	const bumpMap = new THREE.CanvasTexture(bump)
	for (const t of [map, bumpMap]) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8 }
	return { map, bumpMap }
}

// soft vignette for the disc behind the crystal: the room seen through the window
function paintDepth() {
	const c = document.createElement('canvas')
	c.width = c.height = 256
	const g = c.getContext('2d')
	const grad = g.createRadialGradient(128, 118, 10, 128, 128, 128)
	grad.addColorStop(0, 'rgba(236,230,214,1)')
	grad.addColorStop(0.7, 'rgba(222,213,193,1)')
	grad.addColorStop(1, 'rgba(176,163,138,1)')
	g.fillStyle = grad
	g.fillRect(0, 0, 256, 256)
	const t = new THREE.CanvasTexture(c)
	t.colorSpace = THREE.SRGBColorSpace
	return t
}

const RIVETS = 16

export function Porthole({ stage }) {
	const { viewport } = useThree()
	const grp = useRef()
	const tex = useMemo(paintFrame, [])
	const depthTex = useMemo(paintDepth, [])
	const geo = useMemo(() => ({
		frame: new THREE.TorusGeometry(WIN.R, WIN.tube, 40, 260),
		rivet: new THREE.SphereGeometry(0.07, 12, 8),
		disc: new THREE.CircleGeometry(WIN.R, 96),
	}), [])
	const mat = useMemo(() => ({
		frame: new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 2.2, roughness: 0.42, metalness: 0.2, transparent: true }),
		rivet: new THREE.MeshStandardMaterial({ color: '#4a463c', roughness: 0.35, metalness: 0.7, transparent: true }),
		disc: new THREE.MeshBasicMaterial({ map: depthTex, transparent: true, depthWrite: false }),
	}), [tex, depthTex])
	useEffect(() => () => {
		tex.map.dispose(); tex.bumpMap.dispose(); depthTex.dispose()
		Object.values(geo).forEach((g) => g.dispose()); Object.values(mat).forEach((m) => m.dispose())
	}, [tex, depthTex, geo, mat])

	const rivets = useMemo(() => Array.from({ length: RIVETS }, (_, k) => {
		const a = (k / RIVETS) * Math.PI * 2 + Math.PI / RIVETS
		return [Math.cos(a) * (WIN.R + 0.08), Math.sin(a) * (WIN.R + 0.08), WIN.tube * 0.93]
	}), [])

	useFrame(({ clock }) => {
		const w = stage.win.w, g = grp.current
		g.visible = w > 0.004
		if (!g.visible) return
		const t = clock.elapsedTime
		const f = smooth(0, 1, stage.win.fly)
		const p = PRESETS.work
		const vfit = Math.min(1, viewport.width / (viewport.width < viewport.height ? 6.2 : 9))
		g.scale.setScalar(vfit * p.scale * (0.86 + 0.14 * w))
		// fly-through: the frame rushes toward the camera (at z 9) and past it
		g.position.set(0, p.offsetY * (1 - f), f * f * 9.6)
		g.rotation.set(Math.sin(t * 0.35 + 1) * 0.05 * (1 - f), Math.sin(t * 0.45) * 0.09 * (1 - f), t * 0.035 + (1 - w) * 0.5 + f * 0.6)
		mat.frame.opacity = mat.rivet.opacity = w
		mat.frame.depthWrite = mat.rivet.depthWrite = w > 0.95
		mat.disc.opacity = w * (1 - smooth(0, 0.5, stage.win.fly)) * 0.85
	})

	return (
		<group ref={grp} visible={false}>
			<hemisphereLight args={['#fffaf0', '#a89a80', 1.3]} />
			<directionalLight position={[-4, 6, 7]} intensity={2.4} />
			<directionalLight position={[5, -4, 3]} intensity={0.7} color={PAL.accent} />
			<mesh geometry={geo.frame} material={mat.frame} />
			{rivets.map((pos, k) => <mesh key={k} geometry={geo.rivet} material={mat.rivet} position={pos} />)}
			<mesh geometry={geo.disc} material={mat.disc} position={[0, 0, -1.7]} renderOrder={-2} />
		</group>
	)
}
