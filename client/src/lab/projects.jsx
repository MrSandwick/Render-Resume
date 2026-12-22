// Projects page (/projects): a one-object carousel on the shared canvas. One project crystal at a time in the
// centre; stepping swirls it apart and re-forms it as the next one. Arrows either side, ← → keys, the wheel or a swipe
// step through; the title sits in brackets at the bottom between its faded neighbours and scrambles into the next.
// Click the crystal to fly into it and read the project.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SiteNav } from './nav.jsx'
import { Label, ProjectPage } from './content.jsx'
import { PRESETS } from './shapes.js'
import { keyOf, morphTo } from './stage.js'
import { sound } from './sound.js'
import { shortTitle } from './theme.js'
import { PAL, RESET, SERIF, pad } from './scenes.js'
import { PHONE } from './device.js'

const SETTLE_MS = 4000 // an open project holds the deep zoom this long, then the camera glides out beside the text
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/+*'

// text that scrambles into its new value, left to right
function Scramble({ text, className, style }) {
	const [out, setOut] = useState(text)
	useEffect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOut(text); return }
		let raf = 0
		const t0 = performance.now(), dur = 650
		const tick = (now) => {
			const p = Math.min(1, (now - t0) / dur)
			const done = Math.floor(p * text.length)
			let s = text.slice(0, done)
			for (let i = done; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]
			setOut(s)
			if (p < 1) raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [text])
	return <span className={className} style={style} aria-hidden="true">{out}</span>
}

// a long thin arrow like ⟵, drawn so it stays crisp at any size
const Arrow = ({ dir }) => (
	<svg width="72" height="14" viewBox="0 0 72 14" fill="none" aria-hidden="true" style={{ transform: dir < 0 ? 'scaleX(-1)' : 'none' }}>
		<path d="M1 7h69M63 1l7 6-7 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
	</svg>
)

export function ProjectsLayer({ st, list, failed, retry }) {
	const navigate = useNavigate()
	const n = list.length
	const [idx, setIdx] = useState(() => st.car % Math.max(1, n))
	const [page, setPage] = useState({ open: false, shown: false, keep: false })
	const [settled, setSettled] = useState(false)
	const pageRef = useRef(page)
	pageRef.current = page
	const timer = useRef(0)
	const wrap = useCallback((i) => (n ? ((i % n) + n) % n : 0), [n])

	// the shared object follows the current project; the first visit from the Work window is already there
	useEffect(() => {
		if (!n) return
		st.car = idx
		st.win.target = 0
		morphTo(st, keyOf(list, idx), 'carousel', st.preset === 'carousel' ? { dur: 1.3, scatter: 1.2 } : { dur: 1.2 })
	}, [st, list, idx, n])

	const step = useCallback((d) => { sound.chime(); sound.whoosh(0.35, d > 0 ? 'in' : 'out'); setIdx((i) => wrap(i + d)) }, [wrap])

	// open: fly into the crystal, then the project page fades in over it; close flies back out
	const open = useCallback(() => {
		clearTimeout(timer.current)
		sound.whoosh(0.35, 'in') // over before the page appears
		sound.hush(true) // the open page has music only
		st.focus.target = 1
		st.focus.rest = 0
		setSettled(false)
		setPage({ open: true, shown: false, keep: false })
		timer.current = setTimeout(() => setPage({ open: true, shown: true, keep: true }), 750)
	}, [st])
	const close = useCallback(() => {
		clearTimeout(timer.current)
		st.focus.target = 0
		st.focus.rest = 0
		setSettled(false)
		setPage((pg) => ({ ...pg, shown: false }))
		timer.current = setTimeout(() => { sound.hush(false); setPage({ open: false, shown: false, keep: false }) }, 450)
	}, [st])
	useEffect(() => () => { clearTimeout(timer.current); sound.hush(false); st.focus.target = 0; st.focus.rest = 0 }, [st])

	// first the deep zoom; SETTLE_MS after the page appears, glide out to the calmer view (and stay there)
	useEffect(() => {
		if (!page.shown || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
		const id = setTimeout(() => { st.focus.rest = 1; setSettled(true) }, SETTLE_MS)
		return () => clearTimeout(id)
	}, [page.shown, st])

	// keys, wheel and swipes step the carousel (the project page has its own keys while open)
	useEffect(() => {
		let acc = 0, lock = 0, touch = null
		const onKey = (e) => {
			if (pageRef.current.open) return
			if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1)
			else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1)
			else if (e.key === 'Enter' && document.activeElement === document.body) open()
		}
		const onWheel = (e) => {
			if (pageRef.current.open) return
			const now = performance.now()
			if (now < lock) return
			acc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
			if (Math.abs(acc) > 60) { step(Math.sign(acc)); acc = 0; lock = now + 750 }
		}
		const onStart = (e) => { touch = [e.touches[0].clientX, e.touches[0].clientY] }
		const onEnd = (e) => {
			if (!touch || pageRef.current.open) return
			const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]
			const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy
			if (Math.abs(d) > 40) step(Math.sign(d))
			touch = null
		}
		window.addEventListener('keydown', onKey)
		window.addEventListener('wheel', onWheel, { passive: true })
		window.addEventListener('touchstart', onStart, { passive: true })
		window.addEventListener('touchend', onEnd, { passive: true })
		return () => {
			window.removeEventListener('keydown', onKey)
			window.removeEventListener('wheel', onWheel)
			window.removeEventListener('touchstart', onStart)
			window.removeEventListener('touchend', onEnd)
		}
	}, [step, open])

	// the crystal is a click target
	useEffect(() => {
		const onCrystal = (x, y) => {
			const vw = window.innerWidth, vh = window.innerHeight
			const H = 2 * 9 * Math.tan((22.5 * Math.PI) / 180), W = (H * vw) / vh
			const vfit = Math.min(1, W / (vh > vw ? 6.2 : 9))
			const p = PRESETS.carousel, k = (vfit * p.scale * vh) / H
			const dx = x - vw / 2, dy = y - vh * (0.5 - p.offsetY / H)
			// a mouse can open anywhere on the crystal; a finger only on the letters, so a swipe that starts on the
			// crystal (or a tap that wobbles) steps the carousel instead of opening the project
			return PHONE ? Math.abs(dx) < 1.35 * k && Math.abs(dy) < 1 * k : Math.abs(dx) < 2.3 * k && Math.abs(dy) < 3.1 * k
		}
		const blocked = (t) => !!t.closest?.('button,a,nav,[role=dialog]')
		const move = (e) => { document.body.style.cursor = !pageRef.current.open && !blocked(e.target) && onCrystal(e.clientX, e.clientY) ? 'pointer' : '' }
		let down = null
		const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp } }
		const onUp = (e) => {
			const d = down; down = null
			if (!d || e.button > 0 || pageRef.current.open || blocked(e.target)) return
			if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === 'touch' ? 8 : 14) || e.timeStamp - d.t > 1200) return // input times, so a busy page does not turn a quick tap into a long one
			if (onCrystal(e.clientX, e.clientY)) open()
		}
		window.addEventListener('pointermove', move)
		window.addEventListener('pointerdown', onDown)
		window.addEventListener('pointerup', onUp)
		return () => {
			window.removeEventListener('pointermove', move)
			window.removeEventListener('pointerdown', onDown)
			window.removeEventListener('pointerup', onUp)
			document.body.style.cursor = ''
		}
	}, [open])

	const links = [
		{ label: 'Home', onClick: () => navigate('/') },
		{ label: 'Work', active: true, onClick: close },
	]
	const p = list[idx]
	const title = (i) => shortTitle(list[wrap(i)]?.title || '')
	const ui = page.open ? 0 : 1

	return (
		<>
			<SiteNav hidden={page.open} links={links} cta={{ label: 'Say hello', onClick: () => navigate('/#contact') }} onHome={() => navigate('/')} />

			{failed && (
				<div role="alert" className="fixed inset-x-0 bottom-[calc(7%+env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-2 px-6 text-center">
					<p className="text-[24px] leading-tight md:text-[28px]" style={{ fontFamily: SERIF, letterSpacing: '-0.02em', color: PAL.ink }}>Projects could not load.</p>
					<p className="text-[14px]" style={{ color: PAL.muted }}>The server did not answer. It is usually back in a moment.</p>
					<button onClick={retry} className="btn-pill mt-2 text-[13px] font-medium"
						style={{ ...RESET, padding: '0.5rem 0.9rem', borderRadius: 6, background: PAL.ink, color: PAL.paper, '--fill': PAL.accent }}>
						Try again
					</button>
				</div>
			)}

			{n > 0 && p && (
				<div className="scene pointer-events-none fixed inset-0 z-10 transition-opacity duration-500" data-live="true" style={{ opacity: ui }}>
					{/* top left: where you are */}
					<div className="absolute left-6 top-24 md:left-10 md:top-28">
						<Label>(02) — Work</Label>
						<p className="rv mt-1 text-[13px] tabular-nums" style={{ color: PAL.muted, '--i': 1 }}>{pad(idx + 1)} / {pad(n)}</p>
					</div>

					{/* arrows either side of the crystal */}
					<div className="absolute inset-x-0 flex items-center justify-between px-4 md:px-[max(4rem,calc(50%-22rem))]" style={{ top: `calc(50% - ${PRESETS.carousel.offsetY * 13.4}vh)` }}>
						{[-1, 1].map((d) => (
							<button key={d} onClick={() => step(d)} aria-label={d < 0 ? 'Previous project' : 'Next project'}
								className="carr pointer-events-auto p-3" data-dir={d} style={{ ...RESET, color: PAL.ink }}>
								<Arrow dir={d} />
							</button>
						))}
					</div>

					{/* bottom: the title in brackets between its neighbours */}
					<div className="absolute inset-x-0 bottom-[calc(7%+env(safe-area-inset-bottom))] flex flex-col items-center gap-3 px-4">
						<div className="flex w-full max-w-[52rem] items-center justify-center gap-4 md:gap-10">
							<button onClick={() => step(-1)} className="pointer-events-auto hidden w-[12rem] truncate text-right text-[13px] md:block"
								style={{ ...RESET, color: PAL.muted, opacity: 0.55 }} tabIndex={-1}>
								<Scramble text={title(idx - 1)} />
							</button>
							<button onClick={open} className="cbox pointer-events-auto relative min-w-0 max-w-full text-center" aria-label={`Open ${p.title}`}
								style={{ ...RESET, padding: '0.55rem 1.6rem', color: PAL.ink }}>
								<i className="tl" /><i className="tr" /><i className="bl" /><i className="br" />
								<Scramble text={title(idx)} className="block text-[20px] leading-tight [text-wrap:balance] md:whitespace-nowrap md:text-[26px]" style={{ fontFamily: SERIF, letterSpacing: '-0.02em' }} />
							</button>
							<button onClick={() => step(1)} className="pointer-events-auto hidden w-[12rem] truncate text-left text-[13px] md:block"
								style={{ ...RESET, color: PAL.muted, opacity: 0.55 }} tabIndex={-1}>
								<Scramble text={title(idx + 1)} />
							</button>
						</div>
						<p className="max-w-[90vw] truncate text-[12px]" style={{ color: PAL.muted }}>
							{(p.skills || []).slice(0, 4).join(' · ')}<span className="hidden md:inline">{'  ·  '}click the crystal to open</span>
						</p>
						<p className="sr-only" aria-live="polite">{p.title}, project {idx + 1} of {n}</p>
					</div>
				</div>
			)}

			{page.open && p && (
				<div className="transition-opacity duration-[450ms]" style={{ opacity: page.shown ? 1 : 0, pointerEvents: page.shown ? 'auto' : 'none' }}>
					{page.keep && <ProjectPage settled={settled} project={p} n={idx} total={n} onClose={close} onStep={step} />}
				</div>
			)}
		</>
	)
}
