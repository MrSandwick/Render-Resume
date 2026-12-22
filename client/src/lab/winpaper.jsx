// Work window, variant B: a paper-craft diorama. A round-topped hole cut through three stacked cards (cream, sand,
// terracotta), each hole a step smaller, so the window reads as a recess. Inside: cut-paper layers (a low sun, clouds
// hung on threads, three bands of hills, a plinth the crystal stands on, grass) that shift with the pointer for depth.
// Two paper strips curl off the card. Units: see archwindow.jsx.
import { useEffect, useRef } from 'react'
import { ARCH } from './stage.js'
import { PAL, SANS } from './scenes.js'

const INK = PAL.ink
const { hw: HW, top: TOP, bottom: BOT, horizon: HOR } = ARCH

// round-topped hole, offset outward by o
function roundArch(o = 0) {
	const a = HW + o, yb = BOT + o, yt = -TOP + HW
	return `M${-a} ${yb}L${-a} ${yt}A${a} ${a} 0 0 1 ${a} ${yt}L${a} ${yb}Z`
}

// a hill band: a wavy top edge from x -260 to 260 around height y, closed far below
function hills(y, amp, seed) {
	let d = `M-260 700L-260 ${y}`
	for (let x = -260; x <= 260; x += 26) d += `L${x} ${(y - Math.abs(Math.sin(x * 0.011 + seed)) * amp - Math.sin(x * 0.031 + seed * 3) * amp * 0.25).toFixed(1)}`
	return `${d}L260 700Z`
}

const PaperCloud = ({ x, y, s }) => (
	<g transform={`translate(${x} ${y}) scale(${s})`}>
		<path d="M0 -200V-14" stroke={INK} strokeWidth="0.8" opacity="0.45" />
		<path d="M-58 14C-74 14 -76 -10 -58 -12C-58 -34 -28 -40 -18 -24C-10 -46 26 -46 30 -20C48 -26 64 -10 54 6C66 10 62 14 54 14Z"
			fill="#fbf6ec" filter="url(#pp-sh)" />
	</g>
)

export function PaperBack({ id }) {
	const layers = useRef([])
	// parallax: deeper layers move less with the pointer
	useEffect(() => {
		let raf = 0, tx = 0, ty = 0, x = 0, y = 0
		const move = (e) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5 }
		const tick = () => {
			x += (tx - x) * 0.06; y += (ty - y) * 0.06
			for (const el of layers.current) if (el) { const d = +el.dataset.depth; el.setAttribute('transform', `translate(${(x * d * 26).toFixed(2)} ${(y * d * 12).toFixed(2)})`) }
			raf = requestAnimationFrame(tick)
		}
		window.addEventListener('pointermove', move)
		raf = requestAnimationFrame(tick)
		return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
	}, [])
	const L = (depth) => ({ ref: (el) => { layers.current[depth] = el }, 'data-depth': depth })
	return (
		<>
			<defs>
				<clipPath id={`${id}-clip`}><path d={roundArch(0)} /></clipPath>
				<linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#f5e6d3" /><stop offset="1" stopColor="#f0c7a5" />
				</linearGradient>
				<filter id="pp-sh" x="-20%" y="-20%" width="140%" height="160%">
					<feDropShadow dx="0" dy="-3" stdDeviation="4" floodColor="#5a3b22" floodOpacity="0.28" />
				</filter>
			</defs>
			<g clipPath={`url(#${id}-clip)`}>
				<rect x="-260" y="-460" width="520" height="1100" fill={`url(#${id}-sky)`} />
				<g {...L(0)}>
					<circle cx="46" cy="-40" r="110" fill="#f3b48f" opacity="0.6" />
					<circle cx="46" cy="-40" r="86" fill="#d9744c" filter="url(#pp-sh)" />
				</g>
				<g {...L(1)}>
					<PaperCloud x={-110} y={-230} s={1} />
					<PaperCloud x={120} y={-160} s={0.75} />
				</g>
				<g {...L(2)}><path d={hills(HOR - 10, 50, 1.2)} fill="#e6cfb2" filter="url(#pp-sh)" /></g>
				<g {...L(3)}><path d={hills(HOR + 40, 46, 2.6)} fill="#c9ae88" filter="url(#pp-sh)" /></g>
				{/* the plinth the crystal stands on */}
				<g {...L(4)}>
					<path d={`M-260 700L-260 ${HOR + 120}C-180 ${HOR + 96} -120 ${HOR + 60} -84 ${HOR + 42}L84 ${HOR + 42}C120 ${HOR + 60} 180 ${HOR + 100} 260 ${HOR + 110}L260 700Z`} fill="#a1855f" filter="url(#pp-sh)" />
					<path d={`M-84 ${HOR + 42}H84`} stroke="#c7a982" strokeWidth="3" />
				</g>
				<g {...L(5)}>
					<path d={hills(HOR + 230, 36, 4.1)} fill="#76805d" filter="url(#pp-sh)" />
					{[-150, -60, 40, 130].map((x) => (
						<path key={x} d={`M${x} ${HOR + 210}l6 -26l4 22l6 -30l5 32`} fill="none" stroke="#5c6648" strokeWidth="3" strokeLinejoin="round" />
					))}
				</g>
				<g {...L(6)}><path d={hills(HOR + 330, 30, 5.7)} fill="#4c5243" filter="url(#pp-sh)" /></g>
			</g>
		</>
	)
}

export function PaperFront() {
	const card = (x0, y0, x1, y1) => `M${x0 + 24} ${y0}H${x1 - 24}Q${x1} ${y0} ${x1} ${y0 + 24}V${y1 - 24}Q${x1} ${y1} ${x1 - 24} ${y1}H${x0 + 24}Q${x0} ${y1} ${x0} ${y1 - 24}V${y0 + 24}Q${x0} ${y0} ${x0 + 24} ${y0}Z`
	return (
		<>
			<defs>
				<filter id="pp-card" x="-20%" y="-20%" width="140%" height="140%">
					<feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#4a3420" floodOpacity="0.3" />
				</filter>
				<linearGradient id="pp-curl" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stopColor="#f6f1e6" /><stop offset="0.6" stopColor="#e4d6bd" /><stop offset="1" stopColor="#c9b797" />
				</linearGradient>
			</defs>
			{/* back to front: terracotta, sand, cream; each hole a step larger so the window reads as a recess */}
			<path d={card(-262, -472, 262, 536) + roundArch(0)} fillRule="evenodd" fill="#c45a35" filter="url(#pp-card)" transform="rotate(-1.2)" />
			<path d={card(-268, -478, 268, 542) + roundArch(16)} fillRule="evenodd" fill="#e7dbc4" filter="url(#pp-card)" transform="rotate(0.9)" />
			<path d={card(-272, -482, 272, 548) + roundArch(32)} fillRule="evenodd" fill="#f7f2e8" filter="url(#pp-card)" />
			<text x="0" y={BOT + 82} textAnchor="middle" style={{ fontFamily: SANS, fontSize: 14, letterSpacing: '0.32em', fill: PAL.muted }}>02 · WORK</text>
			{/* paper strips curling off the card */}
			<g filter="url(#pp-card)">
				<path d="M268 -300C330 -300 352 -250 330 -214C312 -184 278 -196 290 -224C298 -244 320 -236 316 -222L268 -250Z" fill="url(#pp-curl)" />
				<path d="M-272 380C-336 386 -360 440 -334 474C-314 500 -282 486 -296 460C-304 442 -326 452 -320 466L-272 426Z" fill="url(#pp-curl)" />
			</g>
		</>
	)
}
