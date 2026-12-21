// All-projects page: every project as an editorial list, with the crystal of the hovered one morphing in 3D beside
// it. Click a row (or the crystal) to fly in and read the project, same as on the home page.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Particles } from './particles.jsx'
import { Emblem } from './emblem.jsx'
import { PaperBackdrop } from './backdrop.jsx'
import { SiteNav } from './nav.jsx'
import { Label, Pill, ProjectPage, Rv } from './content.jsx'
import { PRESETS, buildShapes } from './shapes.js'
import { initialsOf, sampleShard } from './crystal.js'
import { CSS, EMBLEM, FX, shortTitle } from './theme.js'
import { PAL, RESET, SANS, SERIF, pad } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'

const serif = { fontFamily: SERIF, letterSpacing: '-0.028em', fontWeight: 400, color: PAL.ink }
const PREVIEW = { ...PRESETS.shard, offsetX: 0, offsetY: 0, scale: 1, spin: 0.3 }

function useDesktop() {
	const [d, setD] = useState(() => window.matchMedia('(min-width: 768px)').matches)
	useEffect(() => {
		const mq = window.matchMedia('(min-width: 768px)')
		const on = () => setD(mq.matches)
		mq.addEventListener('change', on)
		return () => mq.removeEventListener('change', on)
	}, [])
	return d
}

export default function ProjectsLab() {
	const navigate = useNavigate()
	const { data: list } = useProjects()
	const desktop = useDesktop()
	const base = useMemo(buildShapes, [])
	useMemo(() => {
		for (const p of list) {
			const k = `proj-${p.id}`
			if (!base[k]) base[k] = sampleShard(p.id)
		}
	}, [base, list])
	const listRef = useRef(list)
	listRef.current = list

	const [sel, setSel] = useState(0) // the project shown in 3D
	const [zoomed, setZoomed] = useState(false)
	const [page, setPage] = useState({ n: null, open: false })
	const pageRef = useRef(page)
	pageRef.current = page
	const timer = useRef(0)
	const focusRef = useRef({ amt: 0, target: 0 })
	const fxRef = useRef(FX)
	const paramsRef = useRef(PREVIEW)

	// morph between crystals: from -> to, eased 0..1 in mixRef
	const mixRef = useRef(1)
	const fromIdx = useRef(0)
	const toIdx = useRef(0)
	const shapeA = useCallback(() => `proj-${listRef.current[fromIdx.current]?.id}`, [])
	const shapeB = useCallback(() => `proj-${listRef.current[toIdx.current]?.id}`, [])
	useEffect(() => {
		if (!list.length || sel === toIdx.current) return
		fromIdx.current = mixRef.current > 0.5 ? toIdx.current : fromIdx.current
		toIdx.current = sel
		mixRef.current = 0
		let prog = 0, last = performance.now(), raf = 0
		const tick = (now) => {
			prog = Math.min(1, prog + Math.min(0.05, (now - last) / 1000) / 0.85)
			last = now
			mixRef.current = prog * prog * (3 - 2 * prog)
			if (prog < 1) raf = requestAnimationFrame(tick)
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	}, [sel, list.length])
	const weightOf = (i) => (i === toIdx.current ? mixRef.current : 0) + (i === fromIdx.current && fromIdx.current !== toIdx.current ? 1 - mixRef.current : 0)

	const openAt = useCallback((n) => {
		setSel(n)
		clearTimeout(timer.current)
		if (desktop) {
			focusRef.current.target = 1
			setZoomed(true)
			timer.current = setTimeout(() => setPage({ n, open: true }), 700)
		} else {
			setPage({ n, open: true })
		}
	}, [desktop])
	const closePage = useCallback(() => {
		clearTimeout(timer.current)
		focusRef.current.target = 0
		setZoomed(false)
		setPage((pg) => ({ ...pg, open: false }))
		timer.current = setTimeout(() => setPage({ n: null, open: false }), 480)
	}, [])
	const stepPage = useCallback((d) => {
		const n = pageRef.current.n
		if (n == null) return
		const k = Math.min(listRef.current.length - 1, Math.max(0, n + d))
		if (k === n) return
		setSel(k)
		setPage({ n: k, open: true })
	}, [])
	useEffect(() => () => clearTimeout(timer.current), [])
	useEffect(() => {
		if (!zoomed) return
		document.body.style.overflow = 'hidden'
		return () => { document.body.style.overflow = '' }
	}, [zoomed])

	// the crystal is a click target: pointer cursor on its middle, click opens it
	const hit = (e) => {
		const r = e.currentTarget.getBoundingClientRect()
		return Math.abs(e.clientX - (r.left + r.width / 2)) < r.width * 0.3 && Math.abs(e.clientY - (r.top + r.height / 2)) < r.height * 0.36
	}

	const links = [
		{ label: 'Home', onClick: () => navigate('/lab/scroll') },
		{ label: 'About', onClick: () => navigate('/lab/scroll#about') },
		{ label: 'All projects', active: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
	]

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			<PaperBackdrop>
				{desktop && list.length > 0 && (
					<div className="absolute right-0 top-0 h-full w-[46%]"
						onPointerMove={(e) => { e.currentTarget.style.cursor = !zoomed && hit(e) ? 'pointer' : '' }}
						onClick={(e) => { if (!zoomed && hit(e)) openAt(sel) }}>
						<Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
							<Particles shapes={base} shapeA={shapeA} shapeB={shapeB} mixRef={mixRef} paramsRef={paramsRef} fxRef={fxRef} focusRef={focusRef}>
								{list.map((p, i) => <Emblem key={p.id} text={initialsOf(p.title)} colors={EMBLEM} ease getW={() => weightOf(i)} />)}
							</Particles>
						</Canvas>
					</div>
				)}
			</PaperBackdrop>

			<SiteNav links={links} cta={{ label: 'Say hello', onClick: () => navigate('/lab/scroll#contact') }} onHome={() => navigate('/lab/scroll')} />

			{/* the list; click-through except its controls so the 3D beside it keeps the cursor */}
			<div className="pointer-events-none relative z-10 transition-opacity duration-500" style={{ opacity: zoomed ? 0 : 1 }}>
				<div className="scene" data-live="true">
					<main className="px-6 pb-24 pt-28 md:w-[54%] md:pl-[6%] md:pr-6 md:pt-36 [&_:is(a,button)]:pointer-events-auto">
						<Label>(02) — All projects</Label>
						<Rv as="h1" i={1} className="mt-3 text-[42px] leading-[1.02] md:text-[72px]" style={serif}>
							Everything I have <em style={{ fontStyle: 'italic', color: PAL.accent }}>built.</em>
						</Rv>
						<Rv as="p" i={2} className="mt-4 max-w-md text-[15px] leading-relaxed" style={{ color: PAL.muted }}>
							{list.length} projects across web, mobile, infrastructure, networking and machine learning.
							{desktop ? ' Point at one to preview it, click to fly in.' : ' Tap one to open it.'}
						</Rv>
						<ul className="mt-10 md:mt-12" style={{ borderBottom: `1px solid ${PAL.line}` }}>
							{list.map((p, n) => {
								const year = (p.date?.start || p.dateLabel || '').slice(0, 4)
								return (
									<Rv as="li" i={3 + Math.min(n, 9)} key={p.id}>
										<button onClick={() => openAt(n)} onMouseEnter={() => setSel(n)} onFocus={() => setSel(n)}
											data-sel={desktop && sel === n} className="prow grid w-full grid-cols-[2.2rem_1fr_auto] items-baseline gap-x-3 py-5 text-left"
											style={{ ...RESET, borderTop: `1px solid ${PAL.line}`, color: PAL.ink }}>
											<span className="text-[12px]" style={{ color: PAL.muted }}>{pad(n + 1)}</span>
											<span>
												<span className="ptitle block text-[24px] leading-tight md:text-[30px]" style={{ fontFamily: SERIF, letterSpacing: '-0.028em' }}>{shortTitle(p.title)}</span>
												<span className="mt-1 block text-[13px]" style={{ color: PAL.muted }}>{(p.skills || []).slice(0, 4).join(' · ')}</span>
											</span>
											<span className="flex items-center gap-3 text-[13px]" style={{ color: PAL.muted }}>{year}<span className="parrow" aria-hidden="true">→</span></span>
										</button>
									</Rv>
								)
							})}
						</ul>
						<div className="mt-10"><Pill onClick={() => navigate('/lab/scroll')} arrow={false}>← Back to home</Pill></div>
					</main>
				</div>
			</div>

			{page.n != null && list[page.n] && (
				<div className="transition-opacity duration-[450ms]" style={{ opacity: page.open ? 1 : 0, pointerEvents: page.open ? 'auto' : 'none' }}>
					<ProjectPage project={list[page.n]} n={page.n} total={list.length} onClose={closePage} onStep={stepPage} />
				</div>
			)}
		</div>
	)
}
