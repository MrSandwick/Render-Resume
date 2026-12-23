// Drives the particle canvas (frameloop="never"): renders a frame on every display refresh, or on every other one
// when the quality level caps it at 30 a second, and watches the frame rate to step the quality down (quality.js).
// The browser stops calling requestAnimationFrame in a hidden tab, so a background tab costs nothing.
import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { QUALITY, stepDown } from './quality.js'

const WARMUP = 2500 // ms after start (or after the tab comes back) before frames count: loading and shader compiles
const WINDOW = 2000 // ms per measurement
const LOW = 46 // frames a second below which a window counts as slow
const STRIKES = 2 // slow windows in a row before stepping down

export function FrameDriver() {
	const advance = useThree((s) => s.advance)
	const setDpr = useThree((s) => s.setDpr)

	useEffect(() => {
		const t0 = performance.now()
		let raf = 0, odd = false
		let since = t0 + WARMUP, frames = 0, strikes = 0
		const tick = (now) => {
			raf = requestAnimationFrame(tick)
			odd = !odd
			if (QUALITY.cap && odd) return // capped: every other refresh (a 60 Hz screen gives 30)
			advance((now - t0) / 1000) // seconds on the canvas clock: useFrame gets the time since the last frame
			if (QUALITY.level >= QUALITY.last || now < since) return // the lowest level (the capped one) is final
			frames++
			if (now - since < WINDOW) return
			const fps = (frames * 1000) / (now - since)
			strikes = fps < LOW ? strikes + 1 : 0
			if (strikes >= STRIKES && stepDown()) { setDpr(QUALITY.dpr); strikes = 0; since = now + WARMUP } else since = now
			frames = 0
		}
		raf = requestAnimationFrame(tick)
		// coming back to the tab: the first frames are slow while the page wakes up, do not count them
		const vis = () => { since = performance.now() + WARMUP; frames = 0; strikes = 0 }
		document.addEventListener('visibilitychange', vis)
		return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
	}, [advance, setDpr])

	return null
}
