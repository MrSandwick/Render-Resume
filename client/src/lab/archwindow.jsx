// The Work window, drawn as two SVG layers that share one geometry: "back" (the world inside the window) sits behind
// the particle canvas, clipped to the opening, so the project crystal stands inside it; "front" (the frame and what
// grows over it) sits over the canvas. Units are 100 per world unit at ARCH.scale, with the crystal's centre at
// (0, 0). On click the whole window scales up from its opening until we are through it, then fades, leaving the
// crystal on the projects page. Two designs for now: ?win=a (blueprint, default) and ?win=b (paper-craft).
import { useEffect, useMemo, useRef } from 'react'
import { PRESETS } from './shapes.js'
import { ARCH, smooth } from './stage.js'
import { BlueprintBack, BlueprintFront } from './winblueprint.jsx'
import { PaperBack, PaperFront } from './winpaper.jsx'

const VB = { x: -360, y: -500, w: 720, h: 1160 }
const H_WORLD = 2 * 9 * Math.tan((22.5 * Math.PI) / 180) // world height visible at z = 0
const VARIANTS = { a: [BlueprintBack, BlueprintFront], b: [PaperBack, PaperFront] }

export function ArchWindow({ stage, layer }) {
	const root = useRef(null)
	const svg = useRef(null)
	const id = `win-${layer}`
	const variant = useMemo(() => {
		const v = new URLSearchParams(window.location.search).get('win')
		return VARIANTS[v] ? v : 'a'
	}, [])
	const [Back, Front] = VARIANTS[variant]

	useEffect(() => {
		let raf = 0, lastP = 0
		const tick = () => {
			const el = root.current, win = stage.win
			if (win.w < 0.004) el.style.visibility = 'hidden'
			else {
				el.style.visibility = 'visible'
				const vw = window.innerWidth, vh = window.innerHeight
				const vfit = Math.min(1, (H_WORLD * vw) / vh / (vh > vw ? 6.2 : 9))
				const P = (vfit * ARCH.scale * vh) / H_WORLD / 100 // px per SVG unit
				if (Math.abs(P - lastP) > 1e-4) {
					lastP = P
					Object.assign(svg.current.style, { width: `${VB.w * P}px`, height: `${VB.h * P}px`, left: `${VB.x * P}px`, top: `${VB.y * P}px` })
				}
				const f = smooth(0, 1, win.fly)
				// the opening follows the crystal as it rises to the carousel's spot, and swells until we are through
				const cy = PRESETS.work.offsetY + (PRESETS.carousel.offsetY - PRESETS.work.offsetY) * f
				el.style.top = `${vh * (0.5 - cy / H_WORLD)}px`
				el.style.transform = `translateY(${(1 - win.w) * 26}px) scale(${(0.94 + 0.06 * win.w) * (1 + 16 * f * f)})`
				el.style.opacity = String(win.w * (1 - smooth(0.45, 0.9, win.fly)))
			}
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [stage])

	return (
		<div ref={root} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0" style={{ transformOrigin: '0 0', visibility: 'hidden' }}>
			<svg ref={svg} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="absolute overflow-visible">
				{variant === 'a' && (
					<defs>
						{/* a slight wobble so the ink lines read as drawn by hand */}
						<filter id={`${id}-wob`} x="-5%" y="-5%" width="110%" height="110%">
							<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={layer === 'back' ? 3 : 5} />
							<feDisplacementMap in="SourceGraphic" scale="2.5" />
						</filter>
					</defs>
				)}
				<g filter={variant === 'a' ? `url(#${id}-wob)` : undefined}>{layer === 'back' ? <Back id={id} /> : <Front />}</g>
			</svg>
		</div>
	)
}
