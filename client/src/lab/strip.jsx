// Film strip for the projects page: every project is a crystal in one horizontal row, and scrolling glides the camera
// along it. The crystal in the middle is in focus (full size, its initials lit inside); its neighbours shrink and fade.
// Titles are HTML, placed under their crystals every frame. Click a crystal or its title to fly in and open it.
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Emblem } from './emblem.jsx'
import { initialsOf, sampleShard } from './crystal.js'
import { EMBLEM, STRIP_STEP as STEP, shortTitle } from './theme.js'
import { PAL, RESET, SERIF, pad } from './scenes.js'

const D = 4.6 // spacing between crystals, scene units
const S = 0.55 // crystal scale (a shard is about 2.8 x 4.7 units before scaling)
const HALF_H = 2.35 * S, HALF_W = 1.45 * S
const POINTS = 4000 // per crystal, taken from the shard's shell
const FOV = 45, CAM_Z = 9, FLY_Z = 3.4
const ROW_Y = -0.55 // the row sits a little below centre, clear of the page intro

const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const ppu = (vh, z) => vh / (2 * z * Math.tan((FOV / 2) * Math.PI / 180)) // pixels per scene unit at the row's depth

function useDot() {
	const tex = useMemo(() => {
		const c = document.createElement('canvas')
		c.width = c.height = 64
		const g = c.getContext('2d')
		const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30)
		grad.addColorStop(0, 'rgba(255,255,255,1)')
		grad.addColorStop(0.55, 'rgba(255,255,255,0.9)')
		grad.addColorStop(1, 'rgba(255,255,255,0)')
		g.fillStyle = grad
		g.fillRect(0, 0, 64, 64)
		return new THREE.CanvasTexture(c)
	}, [])
	useEffect(() => () => tex.dispose(), [tex])
	return tex
}

function Crystal({ p, i, st, dot }) {
	const group = useRef()
	const mat = useRef()
	const focus = useRef(0)
	const geo = useMemo(() => {
		const src = sampleShard(p.id)
		const pos = src.slice(0, POINTS * 3)
		const col = new Float32Array(POINTS * 3), ink = new THREE.Color(PAL.ink)
		for (let k = 0; k < POINTS; k++) {
			const l = 0.75 + Math.random() * 0.25
			col[k * 3] = ink.r * l; col[k * 3 + 1] = ink.g * l; col[k * 3 + 2] = ink.b * l
		}
		const g = new THREE.BufferGeometry()
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
		g.setAttribute('color', new THREE.BufferAttribute(col, 3))
		return g
	}, [p.id])
	useEffect(() => () => geo.dispose(), [geo])

	useFrame(({ clock }) => {
		const t = clock.elapsedTime
		const f = Math.max(0, 1 - Math.abs(i - st.s)) // 1 when centred
		focus.current = f
		const h = st.hover === i ? 1 : 0
		st.hov[i] = (st.hov[i] || 0) + (h - (st.hov[i] || 0)) * 0.15
		const g = group.current
		g.rotation.y = Math.sin(t * 0.32 + i * 1.7) * 0.55 // a sway, never edge-on, so the letters stay readable
		g.rotation.x = Math.sin(t * 0.4 + i) * 0.05
		g.position.y = Math.sin(t * 0.7 + i * 0.9) * 0.06
		g.scale.setScalar(S * (0.8 + 0.2 * f + 0.06 * st.hov[i]))
		mat.current.opacity = 0.28 + 0.72 * Math.max(f, st.hov[i] * 0.7)
	})

	return (
		<group position={[i * D, ROW_Y, 0]}>
			<group ref={group}>
				<points geometry={geo} frustumCulled={false}>
					<pointsMaterial ref={mat} map={dot} size={0.075} vertexColors sizeAttenuation transparent depthWrite={false} alphaTest={0.05} />
				</points>
				<Emblem text={initialsOf(p.title)} colors={EMBLEM} ease getW={() => focus.current} />
			</group>
		</group>
	)
}

// camera + DOM overlay positions, driven by the smoothed scroll position in st.s
function Rig({ n, st, titles, header, counter, list }) {
	const { camera, size } = useThree()
	useFrame((_, dt) => {
		dt = Math.min(dt, 1 / 20)
		const vh = size.height, vw = size.width
		const target = Math.min(n - 1, Math.max(0, window.scrollY / (vh * STEP)))
		st.s += (target - st.s) * (1 - Math.exp(-dt * 6))
		if (Math.abs(target - st.s) < 0.0005) st.s = target
		// fly-in: glide onto the chosen crystal and move close
		st.flyAmt += ((st.fly >= 0 ? 1 : 0) - st.flyAmt) * (1 - Math.exp(-dt * 3.4))
		const camX = st.fly >= 0 ? st.s * D + (st.fly * D - st.s * D) * st.flyAmt : st.s * D
		camera.position.x = camX
		camera.position.z = CAM_Z + (FLY_Z - CAM_Z) * st.flyAmt
		const k = ppu(vh, CAM_Z)
		st.camX = camX; st.ppu = k
		const away = 1 - st.flyAmt
		titles.current.forEach((el, i) => {
			if (!el) return
			const x = vw / 2 + (i * D - camX) * k
			const f = Math.max(0, 1 - Math.abs(i - st.s))
			el.style.transform = `translate(${x}px, ${vh / 2 + (HALF_H - ROW_Y) * k + 40}px) translateX(-50%)`
			el.style.opacity = String((0.3 + 0.7 * Math.max(f, (st.hov[i] || 0) * 0.8)) * away)
			el.dataset.sel = String(f > 0.5 || st.hover === i)
		})
		if (header.current) header.current.style.opacity = String((1 - smooth(0, 0.6, st.s)) * away)
		if (counter.current) {
			const c = Math.round(st.s)
			counter.current.textContent = `${pad(c + 1)} / ${pad(n)} · ${shortTitle(list[c]?.title || '')}`
		}
	})
	return null
}

export function FilmStrip({ list, st, onOpen, zoomed, header }) {
	const dot = useDot()
	const titles = useRef([])
	const counter = useRef(null)
	const n = list.length

	// hit test against the crystals' screen boxes: pointer cursor on hover, click opens
	useEffect(() => {
		const at = (x, y) => {
			if (!st.ppu) return -1
			const vw = window.innerWidth, vh = window.innerHeight
			for (let i = 0; i < n; i++) {
				const cx = vw / 2 + (i * D - st.camX) * st.ppu
				if (Math.abs(x - cx) < HALF_W * st.ppu * 1.15 && Math.abs(y - (vh / 2 - ROW_Y * st.ppu)) < HALF_H * st.ppu) return i
			}
			return -1
		}
		const blocked = (t) => !!t.closest?.('button,a,nav,[role=dialog]')
		const move = (e) => {
			const i = blocked(e.target) || st.fly >= 0 ? -1 : at(e.clientX, e.clientY)
			if (!e.target.closest?.('button')) st.hover = i
			document.body.style.cursor = i >= 0 ? 'pointer' : ''
		}
		const click = (e) => {
			if (blocked(e.target) || st.fly >= 0) return
			const i = at(e.clientX, e.clientY)
			if (i >= 0) onOpen(i)
		}
		// arrow keys step one project
		const key = (e) => {
			if (st.fly >= 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
			const c = Math.round(st.s) + (e.key === 'ArrowRight' ? 1 : -1)
			if (c < 0 || c >= n) return
			e.preventDefault()
			window.scrollTo({ top: c * STEP * window.innerHeight, behavior: 'smooth' })
		}
		window.addEventListener('pointermove', move)
		window.addEventListener('click', click)
		window.addEventListener('keydown', key)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('click', click)
			window.removeEventListener('keydown', key)
			document.body.style.cursor = ''
		}
	}, [n, st, onOpen])

	// ease each scroll gesture onto a crystal
	useEffect(() => {
		const el = document.documentElement
		el.style.scrollSnapType = 'y proximity'
		el.style.scrollbarWidth = 'none'
		return () => { el.style.scrollSnapType = ''; el.style.scrollbarWidth = '' }
	}, [])

	return (
		<>
			<div className="fixed inset-0">
				<Canvas camera={{ position: [0, 0, CAM_Z], fov: FOV }} dpr={[1, 2]} className="!absolute inset-0">
					{list.map((p, i) => <Crystal key={p.id} p={p} i={i} st={st} dot={dot} />)}
					<Rig n={n} st={st} titles={titles} header={header} counter={counter} list={list} />
				</Canvas>
			</div>

			{/* titles under the crystals, positioned by Rig */}
			<div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
				{list.map((p, i) => {
					const year = (p.date?.start || p.dateLabel || '').slice(0, 4)
					return (
						<button key={p.id} ref={(el) => { titles.current[i] = el }} onClick={() => onOpen(i)}
							onMouseEnter={() => { st.hover = i }} onMouseLeave={() => { st.hover = -1 }}
							tabIndex={zoomed ? -1 : 0}
							className="prow pointer-events-auto absolute left-0 top-0 w-[17rem] text-center will-change-transform"
							style={{ ...RESET, color: PAL.ink, opacity: 0 }}>
							<span className="block text-[12px]" style={{ color: PAL.muted }}>{pad(i + 1)}</span>
							<span className="ptitle mt-1 block text-[26px] leading-[1.08]" style={{ fontFamily: SERIF, letterSpacing: '-0.028em' }}>{shortTitle(p.title)}</span>
							<span className="mt-2 block text-[12px]" style={{ color: PAL.muted }}>{[year, ...(p.skills || []).slice(0, 3)].filter(Boolean).join(' · ')}</span>
						</button>
					)
				})}
			</div>

			<div className="pointer-events-none fixed bottom-5 left-10 right-10 z-20 flex items-center justify-between text-[12px] transition-opacity duration-500"
				style={{ color: PAL.muted, opacity: zoomed ? 0 : 1 }}>
				<span ref={counter} />
				<span>Scroll or use ← → · click a crystal to open it</span>
			</div>

			{/* scroll space: one snap point per project */}
			{list.map((p, i) => (
				<div key={p.id} style={{ height: i === n - 1 ? '100vh' : `${STEP * 100}vh`, scrollSnapAlign: 'start' }} />
			))}
		</>
	)
}
