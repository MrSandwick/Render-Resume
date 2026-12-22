// Ground for the Contact tower: layered cut-paper hills with a knoll the mast stands on, a concrete footing, a small
// equipment hut and a few grass tufts. Like the Work window it is drawn behind the particle canvas. Its position is
// derived every frame from the tower's live spot (preset offset and scale, camera) so the feet always touch it, and
// it fades with the tower's weight in the morph.
import { useEffect, useRef, useState } from 'react'
import { H_WORLD, weightOf } from './stage.js'

const BASE_Y = -2.9 // the mast's feet in the tower's local units (see tower.js)

function hills(w, y, amp, seed, bottom) {
	let d = `M-40 ${bottom}L-40 ${y}`
	for (let x = -40; x <= w + 40; x += 24) d += `L${x} ${(y - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.019 + seed * 3) * amp * 0.25).toFixed(1)}`
	return `${d}L${w + 40} ${bottom}Z`
}

export function TowerGround({ stage }) {
	const root = useRef(null)
	const [g, setG] = useState({ w: 0, h: 0, x: 0, y: 0, k: 0 })

	useEffect(() => {
		let raf = 0, last = ''
		const tick = () => {
			const el = root.current
			const w = weightOf(stage, 'tower')
			if (w < 0.004) el.style.visibility = 'hidden'
			else {
				el.style.visibility = 'visible'
				el.style.opacity = String(Math.min(1, w * 1.6))
				el.style.transform = `translateY(${(1 - w) * 36}px)`
				const vw = window.innerWidth, vh = window.innerHeight
				const portrait = vh > vw
				const p = stage.params.current, cam = stage.cam || {}
				const Wd = (H_WORLD * vw) / vh
				const vfit = Math.min(1, Wd / (portrait ? 6.2 : 9))
				const fit = vfit * p.scale * (1 + (cam.zoom || 0))
				const wy = (p.offsetY || 0) + BASE_Y * fit - (((cam.anchor || 0) * (cam.zoom || 0)) / (1 + (cam.zoom || 0)) + (cam.y || 0)) * fit
				const wx = portrait ? 0 : (p.offsetX * Wd) / 9
				const px = vh / H_WORLD
				const next = { w: vw, h: vh, x: Math.round(vw / 2 + wx * px), y: Math.round(vh * 0.5 - wy * px), k: Math.round(fit * px) }
				const key = `${next.w}|${next.h}|${next.x}|${next.y}|${next.k}`
				if (key !== last) { last = key; setG(next) }
			}
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [stage])

	const { w, h, x, y, k } = g
	return (
		<div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ visibility: 'hidden' }}>
			{w > 0 && (
				<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
					<defs>
						<linearGradient id="tg-knoll" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y} y2={y + 2.6 * k}>
							<stop offset="0" stopColor="#8b9468" /><stop offset="1" stopColor="#ddd9c2" />
						</linearGradient>
						<filter id="tg-sh" x="-10%" y="-30%" width="120%" height="160%">
							<feDropShadow dx="0" dy="-3" stdDeviation="4" floodColor="#5a3b22" floodOpacity="0.26" />
						</filter>
					</defs>
					<path d={hills(w, y - 1.0 * k, 0.5 * k, 1.9, h + 40)} fill="#ecdcc3" filter="url(#tg-sh)" />
					<path d={hills(w, y - 0.45 * k, 0.4 * k, 4.4, h + 40)} fill="#d3b995" filter="url(#tg-sh)" />
					{/* the knoll the mast stands on */}
					<path d={`M-40 ${h + 40}L-40 ${y + 0.9 * k}C${x - 4.2 * k} ${y + 0.75 * k} ${x - 3 * k} ${y + 0.05 * k} ${x - 1.6 * k} ${y - 0.02 * k}L${x + 1.6 * k} ${y - 0.02 * k}C${x + 3 * k} ${y + 0.05 * k} ${x + 4.2 * k} ${y + 0.75 * k} ${w + 40} ${y + 0.9 * k}L${w + 40} ${h + 40}Z`} fill="url(#tg-knoll)" filter="url(#tg-sh)" />
					<path d={`M${x - 1.6 * k} ${y - 0.02 * k}C${x - 3 * k} ${y + 0.05 * k} ${x - 4.2 * k} ${y + 0.75 * k} ${x - 6 * k} ${y + 0.85 * k}`} fill="none" stroke="#a9b283" strokeWidth={Math.max(2, 0.05 * k)} strokeLinecap="round" />
					{/* footing and its shadow */}
					<ellipse cx={x} cy={y + 0.05 * k} rx={1.45 * k} ry={0.17 * k} fill="#6f7656" opacity="0.55" />
					<path d={`M${x - 1.2 * k} ${y - 0.05 * k}H${x + 1.2 * k}L${x + 1.35 * k} ${y + 0.08 * k}H${x - 1.35 * k}Z`} fill="#e2d8c4" filter="url(#tg-sh)" />
					{/* equipment hut with a cable up to the mast */}
					{x - 3.3 * k > 40 && (
						<g filter="url(#tg-sh)">
							<rect x={x - 3.5 * k} y={y - 0.55 * k} width={0.9 * k} height={0.6 * k} fill="#f4ecdc" />
							<path d={`M${x - 3.6 * k} ${y - 0.55 * k}L${x - 3.05 * k} ${y - 0.85 * k}L${x - 2.5 * k} ${y - 0.55 * k}Z`} fill="#c45a35" />
							<rect x={x - 3.2 * k} y={y - 0.3 * k} width={0.28 * k} height={0.35 * k} fill="#b8a888" />
						</g>
					)}
					{x - 3.3 * k > 40 && <path d={`M${x - 2.6 * k} ${y - 0.2 * k}Q${x - 1.8 * k} ${y + 0.12 * k} ${x - 1.1 * k} ${y - 0.02 * k}`} fill="none" stroke="#3a3d33" strokeWidth={Math.max(1.5, 0.025 * k)} opacity="0.7" />}
					{/* grass tufts */}
					{[-2.7, -1.9, 1.8, 2.5, 3.2].map((t) => (
						<path key={t} d={`M${x + t * k} ${y + (Math.abs(t) > 2.3 ? 0.22 : 0.03) * k}l${0.05 * k} ${-0.2 * k}l${0.04 * k} ${0.16 * k}l${0.05 * k} ${-0.24 * k}l${0.05 * k} ${0.26 * k}`} fill="none" stroke="#5c6648" strokeWidth={Math.max(2, 0.04 * k)} strokeLinejoin="round" />
					))}
				</svg>
			)}
		</div>
	)
}
