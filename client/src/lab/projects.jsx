// All-projects page. Desktop: a pinned film strip, every project a crystal in one row that the camera glides along as
// you scroll (strip.jsx); click one to fly in and read it. Mobile: an editorial list that opens projects directly.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilmStrip } from './strip.jsx'
import { PaperBackdrop } from './backdrop.jsx'
import { SiteNav } from './nav.jsx'
import { Label, Pill, ProjectPage, Rv } from './content.jsx'
import { CSS, STRIP_STEP, shortTitle } from './theme.js'
import { PAL, RESET, SANS, SERIF, pad } from './scenes.js'
import { useProjects } from '../lib/useProjects.jsx'

const serif = { fontFamily: SERIF, letterSpacing: '-0.028em', fontWeight: 400, color: PAL.ink }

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
	const listRef = useRef(list)
	listRef.current = list
	const [zoomed, setZoomed] = useState(false)
	const [page, setPage] = useState({ n: null, open: false })
	const pageRef = useRef(page)
	pageRef.current = page
	const timer = useRef(0)
	const header = useRef(null)
	// film strip state, read and written every frame: smoothed position, fly-in target and amount, hover
	const st = useRef({ s: 0, fly: -1, flyAmt: 0, hover: -1, hov: [], camX: 0, ppu: 0 }).current

	// desktop: centre the crystal, fly the camera into it, then fade the project page in over it
	const openAt = useCallback((n) => {
		clearTimeout(timer.current)
		if (desktop) {
			window.scrollTo({ top: n * STRIP_STEP * window.innerHeight, behavior: 'auto' })
			st.fly = n
			setZoomed(true)
			timer.current = setTimeout(() => setPage({ n, open: true }), 750)
		} else {
			setPage({ n, open: true })
		}
	}, [desktop, st])
	const closePage = useCallback(() => {
		clearTimeout(timer.current)
		st.fly = -1
		setZoomed(false)
		setPage((pg) => ({ ...pg, open: false }))
		timer.current = setTimeout(() => setPage({ n: null, open: false }), 480)
	}, [st])
	const stepPage = useCallback((d) => {
		const n = pageRef.current.n
		if (n == null) return
		const k = Math.min(listRef.current.length - 1, Math.max(0, n + d))
		if (k === n) return
		if (st.fly >= 0) { st.fly = k; window.scrollTo({ top: k * STRIP_STEP * window.innerHeight, behavior: 'auto' }) } // the strip behind follows
		setPage({ n: k, open: true })
	}, [st])
	useEffect(() => () => clearTimeout(timer.current), [])
	useEffect(() => {
		if (!zoomed) return
		document.body.style.overflow = 'hidden'
		return () => { document.body.style.overflow = '' }
	}, [zoomed])

	const links = [
		{ label: 'Home', onClick: () => navigate('/lab/scroll') },
		{ label: 'About', onClick: () => navigate('/lab/scroll#about') },
		{ label: 'Work', active: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
	]

	return (
		<div style={{ fontFamily: SANS, color: PAL.ink }}>
			<style>{CSS}</style>
			<PaperBackdrop />
			<SiteNav links={links} cta={{ label: 'Say hello', onClick: () => navigate('/lab/scroll#contact') }} onHome={() => navigate('/lab/scroll')} />

			{desktop ? (
				<>
					{/* pinned intro, fades out as the strip starts moving */}
					<div ref={header} className="scene pointer-events-none fixed left-[max(5%,calc(30%-15rem))] top-[15%] z-10 w-[30rem]" data-live="true">
						<Label>(02) — All projects</Label>
						<Rv as="h1" i={1} className="mt-3 text-[56px] leading-[1.02]" style={serif}>
							Everything I have <em style={{ fontStyle: 'italic', color: PAL.accent }}>built.</em>
						</Rv>
						<Rv as="p" i={2} className="mt-3 text-[15px] leading-relaxed" style={{ color: PAL.muted }}>
							{list.length} projects across web, mobile, infrastructure, networking and machine learning.
						</Rv>
					</div>
					{list.length > 0 && <FilmStrip list={list} st={st} onOpen={openAt} zoomed={zoomed} header={header} />}
				</>
			) : (
				<div className="scene relative z-10" data-live="true">
					<main className="px-6 pb-24 pt-28">
						<Label>(02) — All projects</Label>
						<Rv as="h1" i={1} className="mt-3 text-[42px] leading-[1.02]" style={serif}>
							Everything I have <em style={{ fontStyle: 'italic', color: PAL.accent }}>built.</em>
						</Rv>
						<Rv as="p" i={2} className="mt-4 max-w-md text-[15px] leading-relaxed" style={{ color: PAL.muted }}>
							{list.length} projects across web, mobile, infrastructure, networking and machine learning. Tap one to open it.
						</Rv>
						<ul className="mt-10" style={{ borderBottom: `1px solid ${PAL.line}` }}>
							{list.map((p, n) => {
								const year = (p.date?.start || p.dateLabel || '').slice(0, 4)
								return (
									<Rv as="li" i={3 + Math.min(n, 9)} key={p.id}>
										<button onClick={() => openAt(n)} className="prow grid w-full grid-cols-[2.2rem_1fr_auto] items-baseline gap-x-3 py-5 text-left"
											style={{ ...RESET, borderTop: `1px solid ${PAL.line}`, color: PAL.ink }}>
											<span className="text-[12px]" style={{ color: PAL.muted }}>{pad(n + 1)}</span>
											<span>
												<span className="ptitle block text-[24px] leading-tight" style={{ fontFamily: SERIF, letterSpacing: '-0.028em' }}>{shortTitle(p.title)}</span>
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
			)}

			{page.n != null && list[page.n] && (
				<div className="transition-opacity duration-[450ms]" style={{ opacity: page.open ? 1 : 0, pointerEvents: page.open ? 'auto' : 'none' }}>
					<ProjectPage project={list[page.n]} n={page.n} total={list.length} onClose={closePage} onStep={stepPage} />
				</div>
			)}
		</div>
	)
}
