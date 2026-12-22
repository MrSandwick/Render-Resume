// The Work window: a paper-craft app window. Cut-paper sheets stacked like open windows; the front one has a title
// bar with paper traffic-light dots, a recessed content area (three nested rims) holding a cut-paper landscape where
// the project crystal stands, and a terminal prompt that types `open <project>` each time the crystal changes.
// It is drawn behind the particle canvas, so particles always fly into it from the front. Layout and the crystal's
// size come from workLayout (stage.js). On click it swells from the content area until we are through it, then fades.
import { useEffect, useMemo, useRef, useState } from 'react'
import { PRESETS } from './shapes.js'
import { H_WORLD, WINDOW, smooth } from './stage.js'
import { shortTitle } from './theme.js'
import { PAL, SANS } from './scenes.js'

const MONO = '"Cascadia Mono", Consolas, "SF Mono", ui-monospace, monospace'
const { hw: HW, top: TOP, bottom: BOTTOM, card: CW } = WINDOW

// rounded rectangle path, centred horizontally, from y0 to y1
const rrect = (hw, y0, y1, r) =>
	`M${-hw + r} ${y0}H${hw - r}Q${hw} ${y0} ${hw} ${y0 + r}V${y1 - r}Q${hw} ${y1} ${hw - r} ${y1}H${-hw + r}Q${-hw} ${y1} ${-hw} ${y1 - r}V${y0 + r}Q${-hw} ${y0} ${-hw + r} ${y0}Z`

// a band of paper hills: a wavy top edge around height y, closed far below
function hills(y, amp, seed) {
	let d = `M${-HW - 40} 1200L${-HW - 40} ${y}`
	for (let x = -HW - 40; x <= HW + 40; x += 28) d += `L${x} ${(y - Math.abs(Math.sin(x * 0.009 + seed)) * amp - Math.sin(x * 0.027 + seed * 3) * amp * 0.25).toFixed(1)}`
	return `${d}L${HW + 40} 1200Z`
}

const slug = (t) => shortTitle(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// the prompt line: types the command for the current project, then a blinking block cursor
function Prompt({ project, y, size }) {
	const cmd = project ? `open ./${slug(project.title)}` : 'ls ./projects'
	const [n, setN] = useState(cmd.length)
	useEffect(() => {
		setN(0)
		const id = setInterval(() => setN((k) => { if (k >= cmd.length) { clearInterval(id); return k } return k + 1 }), 38)
		return () => clearInterval(id)
	}, [cmd])
	const head = '~/work $ '
	const cw = size * 0.6 // monospace advance
	return (
		<g transform={`translate(${-HW + 6} ${y})`} style={{ fontFamily: MONO, fontSize: size }}>
			<text fill={PAL.accent}>{head}<tspan fill={PAL.ink}>{cmd.slice(0, n)}</tspan></text>
			<rect className="aw-cursor" x={(head.length + n) * cw + 2} y={-size * 0.82} width={cw} height={size} fill={PAL.ink} />
		</g>
	)
}

function Scene({ hh, id }) {
	const h2 = hh / 2
	const layers = useRef([])
	// parallax: nearer paper layers move more with the pointer
	useEffect(() => {
		let raf = 0, tx = 0, ty = 0, x = 0, y = 0
		const move = (e) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5 }
		const tick = () => {
			x += (tx - x) * 0.06; y += (ty - y) * 0.06
			for (const el of layers.current) if (el) { const d = +el.dataset.depth; el.setAttribute('transform', `translate(${(x * d * 22).toFixed(2)} ${(y * d * 10).toFixed(2)})`) }
			raf = requestAnimationFrame(tick)
		}
		window.addEventListener('pointermove', move)
		raf = requestAnimationFrame(tick)
		return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
	}, [])
	const L = (d) => ({ ref: (el) => { layers.current[d] = el }, 'data-depth': d })
	const foot = h2 * 0.64 // where the crystal's base rests
	return (
		<>
			<defs>
				<clipPath id={`${id}-clip`}><path d={rrect(HW - 20, -h2 + 20, h2 - 20, 10)} /></clipPath>
				<linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#f6e9d8" /><stop offset="1" stopColor="#efc6a3" />
				</linearGradient>
				<filter id={`${id}-sh`} x="-20%" y="-30%" width="140%" height="160%">
					<feDropShadow dx="0" dy="-3" stdDeviation="4" floodColor="#5a3b22" floodOpacity="0.28" />
				</filter>
			</defs>
			<g clipPath={`url(#${id}-clip)`}>
				<rect x={-HW} y={-h2} width={HW * 2} height={hh} fill={`url(#${id}-sky)`} />
				<g {...L(0)}>
					<circle cx={HW * 0.42} cy={-h2 * 0.22} r={h2 * 0.44} fill="#f3b48f" opacity="0.55" />
					<circle cx={HW * 0.42} cy={-h2 * 0.22} r={h2 * 0.34} fill="#d9744c" filter={`url(#${id}-sh)`} />
				</g>
				<g {...L(1)}>
					{[[-HW * 0.55, -h2 * 0.52, 1.1], [HW * 0.1, -h2 * 0.72, 0.8], [HW * 0.72, -h2 * 0.5, 0.9]].map(([x, y, s]) => (
						<g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
							<path d={`M0 ${-h2 * 1.2}V-14`} stroke={PAL.ink} strokeWidth="0.9" opacity="0.4" />
							<path d="M-58 14C-74 14 -76 -10 -58 -12C-58 -34 -28 -40 -18 -24C-10 -46 26 -46 30 -20C48 -26 64 -10 54 6C66 10 62 14 54 14Z" fill="#fbf6ec" filter={`url(#${id}-sh)`} />
						</g>
					))}
				</g>
				<g {...L(2)}><path d={hills(h2 * 0.12, h2 * 0.16, 1.2)} fill="#e6cfb2" filter={`url(#${id}-sh)`} /></g>
				<g {...L(3)}><path d={hills(h2 * 0.42, h2 * 0.15, 2.6)} fill="#c9ae88" filter={`url(#${id}-sh)`} /></g>
				{/* the plinth the crystal stands on */}
				<g {...L(4)}>
					<path d={`M${-HW - 40} 1200L${-HW - 40} ${foot + h2 * 0.32}C${-HW * 0.6} ${foot + h2 * 0.2} ${-HW * 0.4} ${foot + 10} -170 ${foot}L170 ${foot}C${HW * 0.4} ${foot + 10} ${HW * 0.6} ${foot + h2 * 0.18} ${HW + 40} ${foot + h2 * 0.28}L${HW + 40} 1200Z`} fill="#a1855f" filter={`url(#${id}-sh)`} />
					<path d={`M-170 ${foot}H170`} stroke="#c7a982" strokeWidth="3" />
				</g>
				<g {...L(5)}>
					<path d={hills(h2 * 0.9, h2 * 0.08, 4.1)} fill="#76805d" filter={`url(#${id}-sh)`} />
					{[-0.75, -0.42, 0.38, 0.7].map((k) => (
						<path key={k} d={`M${HW * k} ${h2 * 0.86}l6 -24l4 20l6 -28l5 30`} fill="none" stroke="#5c6648" strokeWidth="3" strokeLinejoin="round" />
					))}
				</g>
				<g {...L(6)}><path d={hills(h2 * 1.02, h2 * 0.06, 5.7)} fill="#4c5243" filter={`url(#${id}-sh)`} /></g>
			</g>
		</>
	)
}

export function AppWindow({ stage, list }) {
	const root = useRef(null)
	const svg = useRef(null)
	const [portrait, setPortrait] = useState(() => window.innerHeight > window.innerWidth)
	const [car, setCar] = useState(stage.car)
	const hh = portrait ? WINDOW.hhPort : WINDOW.hhLand
	const h2 = hh / 2
	const vb = useMemo(() => ({ x: -CW - 90, y: -h2 - TOP - 110, w: CW * 2 + 180, h: hh + TOP + BOTTOM + 200 }), [hh, h2])

	useEffect(() => {
		let raf = 0, lastP = 0, lastCar = stage.car, lastPortrait = portrait
		const tick = () => {
			const el = root.current, win = stage.win, L = stage.lay
			if (stage.car !== lastCar) { lastCar = stage.car; setCar(lastCar) }
			if (L && L.portrait !== lastPortrait) { lastPortrait = L.portrait; setPortrait(L.portrait); lastP = 0 }
			if (!L || win.w < 0.004) el.style.visibility = 'hidden'
			else {
				el.style.visibility = 'visible'
				if (Math.abs(L.P - lastP) > 1e-5) {
					lastP = L.P
					Object.assign(svg.current.style, { width: `${vb.w * L.P}px`, height: `${vb.h * L.P}px`, left: `${vb.x * L.P}px`, top: `${vb.y * L.P}px` })
				}
				// the content area follows the crystal as it rises to the carousel's spot, and swells until we are through
				const f = smooth(0, 1, win.fly)
				const vh = window.innerHeight, to = vh * (0.5 - PRESETS.carousel.offsetY / H_WORLD)
				el.style.left = `${L.cx}px`
				el.style.top = `${L.cy + (to - L.cy) * f}px`
				el.style.transform = `translateY(${(1 - win.w) * 30}px) scale(${(0.95 + 0.05 * win.w) * (1 + 9 * f * f)})`
				el.style.opacity = String(win.w * (1 - smooth(0.5, 0.92, win.fly)))
			}
			raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [stage, vb, portrait])

	const y0 = -h2 - TOP, y1 = h2 + BOTTOM // the card's top and bottom
	const hole = (inset) => rrect(HW - inset, -h2 + inset, h2 - inset, 16 - inset * 0.4)
	const n = list.length
	const p = n ? list[((car % n) + n) % n] : null
	const num = String(((car % Math.max(1, n)) + Math.max(1, n)) % Math.max(1, n) + 1).padStart(2, '0')
	const total = String(n).padStart(2, '0')
	const skills = (p?.skills || []).slice(0, 3).join(' · ')
	const name = p ? shortTitle(p.title) : ''
	const fs = portrait ? 30 : 24
	const V = new URLSearchParams(window.location.search).get('win') || '1'
	const small = { fontFamily: SANS, fontSize: portrait ? 24 : 18, fill: PAL.muted }
	const ink = { fill: PAL.ink }

	let chrome
	if (V === '2') {
		// flat terminal: square corners, ink outline, no window buttons
		chrome = (
			<>
				<path d={`M${-CW} ${y0}H${CW}V${y1}H${-CW}Z${hole(0)}`} fillRule="evenodd" fill="#f4efe3" stroke={PAL.ink} strokeWidth="3" filter="url(#aw-card)" />
				<path d={`M${-HW} ${-h2}H${HW}V${h2}H${-HW}Z`} fill="none" stroke={PAL.ink} strokeWidth="3" />
				<path d={`M${-CW} ${-h2 - 14}H${CW}`} stroke={PAL.ink} strokeWidth="3" />
				<text x={-CW + 30} y={y0 + 52} style={{ fontFamily: MONO, fontSize: portrait ? 28 : 24, fill: PAL.ink }}>projects/</text>
				<text x={CW - 30} y={y0 + 52} textAnchor="end" style={{ fontFamily: MONO, fontSize: portrait ? 28 : 24, fill: PAL.accent }}>{num} of {total}</text>
				<Prompt project={p} y={h2 + BOTTOM * 0.6} size={fs} />
				{!portrait && <text x={CW - 30} y={h2 + BOTTOM * 0.6} textAnchor="end" style={{ fontFamily: MONO, fontSize: 20, fill: PAL.muted }}>[ click to open ]</text>}
			</>
		)
	} else if (V === '3') {
		// museum label: card with a caption plate, number, title, skills and an arrow
		chrome = (
			<>
				<path d={rrect(CW, y0, y1, 12) + hole(0)} fillRule="evenodd" fill="#f7f2e8" filter="url(#aw-card)" />
				<text x={-CW + 34} y={y0 + 52} style={{ fontFamily: SANS, fontSize: portrait ? 24 : 19, letterSpacing: '0.12em', fill: PAL.muted }}>SELECTED WORK</text>
				<text x={CW - 34} y={y0 + 52} textAnchor="end" style={{ fontFamily: SANS, fontSize: portrait ? 24 : 19, letterSpacing: '0.12em', fill: PAL.muted }}>{num} / {total}</text>
				<text x={-CW + 34} y={h2 + BOTTOM * 0.82} style={{ fontFamily: '"Fraunces", Georgia, serif', fontSize: portrait ? 64 : 54, fill: PAL.accent }}>{num}</text>
				<text x={-CW + 34 + (portrait ? 110 : 96)} y={h2 + BOTTOM * 0.62} style={{ fontFamily: '"Fraunces", Georgia, serif', fontSize: portrait ? 40 : 34, ...ink }}>{name}</text>
				<text x={-CW + 34 + (portrait ? 110 : 96)} y={h2 + BOTTOM * 0.62 + (portrait ? 36 : 30)} style={small}>{skills}</text>
				<text x={CW - 34} y={h2 + BOTTOM * 0.78} textAnchor="end" style={{ fontFamily: SANS, fontSize: portrait ? 36 : 30, fill: PAL.accent }}>→</text>
			</>
		)
	} else {
		// picture frame: one terracotta rim, a title plate underneath
		chrome = (
			<>
				<path d={rrect(CW, y0, y1, 20) + hole(0)} fillRule="evenodd" fill="#f7f2e8" filter="url(#aw-card)" />
				<text x="0" y={y0 + 52} textAnchor="middle" style={{ fontFamily: SANS, fontSize: portrait ? 24 : 19, letterSpacing: '0.12em', fill: PAL.muted }}>{num} / {total}</text>
				<text x="0" y={h2 + BOTTOM * 0.62} textAnchor="middle" style={{ fontFamily: '"Fraunces", Georgia, serif', fontSize: portrait ? 44 : 38, ...ink }}>{name}</text>
				<text x="0" y={h2 + BOTTOM * 0.62 + (portrait ? 38 : 32)} textAnchor="middle" style={small}>{skills}</text>
			</>
		)
	}
	const band = V === '1' ? '#c45a35' : V === '2' ? '#22251e' : '#e7dbc4'

	return (
		<div ref={root} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0" style={{ transformOrigin: '0 0', visibility: 'hidden' }}>
			<svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="absolute overflow-visible">
				<defs>
					<filter id="aw-card" x="-15%" y="-15%" width="130%" height="135%">
						<feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#4a3420" floodOpacity="0.26" />
					</filter>
				</defs>
				<Scene hh={hh} id="aw" />
				<path d={rrect(HW, -h2, h2, 16) + hole(22)} fillRule="evenodd" fill={band} />
				{chrome}
			</svg>
		</div>
	)
}
