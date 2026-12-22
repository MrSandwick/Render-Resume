// Work window, variant A: an engineer's sketch. A pointed-arch window drawn in ink on toned paper, with dimension
// lines, terracotta registration corners and a "fig. 02" caption. Inside: a pale dusk sky with crosshair stars and
// a hatched moon over a topographic landscape where small line-drawn crystals (the other projects) stand. Network
// cables crawl over the frame, pulse with data and end in glowing connectors. Units: see archwindow.jsx.
import { ARCH } from './stage.js'
import { PAL, SANS, SERIF } from './scenes.js'

const INK = PAL.ink
const { hw: HW, top: TOP, bottom: BOT, horizon: HOR } = ARCH

// pointed (lancet) arch, offset outward by o
function lancet(o = 0) {
	const a = HW + o, yb = BOT + o, ys = -170
	return `M${-a} ${yb}L${-a} ${ys}C${-a} ${-300} ${-a * 0.32} ${-360 - o * 0.6} 0 ${-TOP - o * 1.3}C${a * 0.32} ${-360 - o * 0.6} ${a} -300 ${a} ${ys}L${a} ${yb}Z`
}

function rng(seed) {
	let s = seed
	return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

const Crystal = ({ x, y, h, k }) => {
	const w = h * 0.26
	return (
		<g transform={`translate(${x} ${y})`} className="bp-glint" style={{ animationDelay: `${-k * 0.9}s` }}>
			<path d={`M${-w} 0L${-w} ${-h + w}L0 ${-h}L${w} ${-h + w}L${w} 0L0 ${w * 0.55}Z`} fill="#dbe6ec" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
			<path d={`M0 ${w * 0.55}L0 ${-h}M${-w} ${-h + w}L0 ${-h + w * 1.6}L${w} ${-h + w}`} fill="none" stroke={INK} strokeWidth="1" opacity="0.55" />
			<ellipse cx="0" cy={w * 0.3} rx={w * 1.9} ry={w * 0.45} fill="none" stroke={INK} strokeWidth="1" opacity="0.4" />
		</g>
	)
}

const FIELD = [[-150, 170, 64], [138, 150, 52], [-82, 118, 30], [86, 112, 26], [-178, 330, 92], [168, 360, 84], [-30, 96, 16], [40, 100, 14], [-112, 236, 44]]

export function BlueprintBack({ id }) {
	const r = rng(5)
	const stars = Array.from({ length: 26 }, () => [(r() - 0.5) * 340, -380 + r() * 300, 3 + r() * 4])
	const contours = Array.from({ length: 14 }, (_, k) => {
		const y0 = HOR + 8 + k * k * 2.7, amp = 3 + k * 1.8, f = 0.018 - k * 0.0006, ph = r() * 6
		let d = ''
		for (let x = -260; x <= 260; x += 10) d += `${x === -260 ? 'M' : 'L'}${x} ${(y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 2) * amp * 0.4).toFixed(1)}`
		return [d, 0.8 + k * 0.08]
	})
	return (
		<>
			<defs>
				<clipPath id={`${id}-clip`}><path d={lancet(0)} /></clipPath>
				<linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#c4c8cf" /><stop offset="0.55" stopColor="#e9dcd0" /><stop offset="1" stopColor="#f3d2bb" />
				</linearGradient>
				<pattern id={`${id}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
					<path d="M0 0V6" stroke={INK} strokeWidth="1.2" opacity="0.5" />
				</pattern>
			</defs>
			<g clipPath={`url(#${id}-clip)`}>
				<rect x="-260" y="-460" width="520" height={460 + HOR} fill={`url(#${id}-sky)`} />
				{stars.map(([x, y, s], k) => (
					<path key={k} className="bp-tw" style={{ animationDelay: `${-k * 0.37}s` }} d={`M${x - s} ${y}h${s * 2}M${x} ${y - s}v${s * 2}`} stroke={INK} strokeWidth="1.2" opacity="0.55" />
				))}
				<circle cx="-92" cy="-250" r="26" fill={`url(#${id}-hatch)`} stroke={INK} strokeWidth="1.8" />
				<circle cx="-80" cy="-258" r="23" fill="#d6d6d8" />
				{/* a far ridge, then the contour-mapped ground */}
				<path d={`M-260 ${HOR}L-200 ${HOR - 22}L-150 ${HOR - 8}L-90 ${HOR - 30}L-30 ${HOR - 6}L40 ${HOR - 26}L110 ${HOR - 4}L180 ${HOR - 34}L260 ${HOR - 10}L260 ${HOR}Z`} fill="#cfc4ad" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
				<rect x="-260" y={HOR} width="520" height="520" fill="#e2d7bf" />
				<path d={`M-260 ${HOR}H260`} stroke={INK} strokeWidth="2" />
				{contours.map(([d, w], k) => <path key={k} d={d} fill="none" stroke={INK} strokeWidth={w} opacity="0.42" />)}
				{FIELD.map(([x, y, h], k) => <Crystal key={k} x={x} y={y} h={h} k={k} />)}
				{/* the marker where the main crystal stands */}
				<ellipse cx="0" cy="112" rx="70" ry="12" fill="none" stroke={PAL.accent} strokeWidth="2" strokeDasharray="7 5" className="bp-spin" />
			</g>
		</>
	)
}

const Cable = ({ d, color, end, ang, delay }) => (
	<g>
		<path d={d} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
		<path d={d} fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round" />
		<path d={d} fill="none" stroke="#fff4e4" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="14 220" className="bp-flow" style={{ animationDelay: delay }} />
		<g transform={`translate(${end[0]} ${end[1]}) rotate(${ang})`}>
			<rect x="-7" y="-16" width="14" height="18" rx="2" fill="#f4efe4" stroke={INK} strokeWidth="2" />
			<path d="M-3 -16v-7M3 -16v-7" stroke={INK} strokeWidth="2" />
			<circle cy="-6" r="4" fill={PAL.accent} className="bp-led" style={{ animationDelay: delay }} />
		</g>
	</g>
)

export function BlueprintFront() {
	const tick = (x1, y1, x2, y2) => <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={INK} strokeWidth="1.2" />
	const vt = [], ht = []
	for (let y = -TOP - 20; y <= BOT + 30; y += 40) vt.push(<g key={y}>{tick(262, y, 272, y)}</g>)
	for (let x = -200; x <= 200; x += 40) ht.push(<g key={x}>{tick(x, 506, x, 516)}</g>)
	const corner = (x, y, sx, sy) => <path key={`${x}${y}`} d={`M${x} ${y + sy * 24}V${y}H${x + sx * 24}`} fill="none" stroke={PAL.accent} strokeWidth="2.6" />
	const mono = { fontFamily: SANS, fontSize: 13, fill: INK, letterSpacing: '0.08em' }
	return (
		<>
			{/* frame: a paper band between ink lines, with a dashed construction line inside it */}
			<path d={lancet(20) + lancet(0)} fillRule="evenodd" fill="#f4efe4" />
			<path d={lancet(20)} fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
			<path d={lancet(10)} fill="none" stroke={INK} strokeWidth="1" strokeDasharray="6 5" opacity="0.6" />
			<path d={lancet(0)} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
			{/* sill */}
			<path d={`M-236 ${BOT + 20}H236V${BOT + 46}H-236Z`} fill="#f4efe4" stroke={INK} strokeWidth="2.2" />
			<path d={`M-222 ${BOT + 54}H222`} stroke={INK} strokeWidth="1.2" opacity="0.6" />
			{/* dimension lines */}
			<path d={`M232 ${-TOP - 26}H284M244 ${BOT + 46}H284`} stroke={INK} strokeWidth="0.9" strokeDasharray="4 4" opacity="0.6" />
			<path d={`M267 ${-TOP - 26}V${BOT + 46}`} stroke={INK} strokeWidth="1.2" />
			{vt}
			<text transform={`translate(290 ${(BOT - TOP) / 2}) rotate(-90)`} textAnchor="middle" style={mono}>h 9.6</text>
			<path d="M-210 511H210" stroke={INK} strokeWidth="1.2" />
			{ht}
			<text x="0" y="538" textAnchor="middle" style={mono}>w 4.2</text>
			{corner(-300, -480, 1, 1)}{corner(300, -480, -1, 1)}{corner(-300, 590, 1, -1)}{corner(300, 590, -1, -1)}
			<text x="-296" y="572" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 22, fill: INK }}>fig. 02</text>
			<text x="296" y="572" textAnchor="end" style={{ ...mono, fontSize: 11, opacity: 0.7 }}>THE WORK · 1:1</text>
			{/* cables crawling over the frame */}
			<Cable d="M-360 600C-250 560 -300 330 -214 230S-180 60 -226 -40" color="#4c5243" end={[-226, -40]} ang={-20} delay="0s" />
			<Cable d="M360 640C260 590 300 420 212 330S236 190 236 150" color={PAL.accent} end={[236, 150]} ang={8} delay="-1.4s" />
			<Cable d="M-60 660C-90 600 -30 560 30 520S90 470 70 440" color="#5e6a7d" end={[70, 440]} ang={-25} delay="-2.6s" />
		</>
	)
}
