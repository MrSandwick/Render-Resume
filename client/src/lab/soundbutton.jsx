// The sound switch, always on screen (above the menu and open project pages). It also starts the audio on the first
// gesture anywhere, as browsers require, and plays the small click and hover sounds for every button and link.
import { useEffect, useSyncExternalStore } from 'react'
import { sound } from './sound.js'
import { PAL, RESET, SERIF } from './scenes.js'

const HOT = 'button, a, [role="button"]'

export function SoundButton() {
	// what is actually playing, not the saved choice: before the first tap the browser keeps the sound locked, so it reads off
	const on = useSyncExternalStore(sound.subscribe, sound.playing)

	useEffect(() => {
		const own = (e) => e.target.closest?.('.sbtn') // the switch handles its own press
		const down = (e) => { if (!own(e) && e.target.closest?.(HOT)) sound.click() }
		const key = (e) => { if (!own(e) && !e.metaKey && !e.ctrlKey && !e.altKey) sound.unlock() }
		const up = (e) => { if (!own(e)) sound.unlock() } // on the lift: phones count that as the gesture, and starting audio mid-press could delay the tap
		let last = null
		const hover = (e) => {
			const el = e.target.closest?.(HOT) || null
			if (el && el !== last && e.pointerType === 'mouse') sound.tick()
			last = el
		}
		window.addEventListener('pointerdown', down)
		window.addEventListener('pointerup', up)
		window.addEventListener('keydown', key)
		window.addEventListener('touchend', up) // iPhones unlock audio on touchend
		window.addEventListener('pointerover', hover)
		document.addEventListener('visibilitychange', sound.visibility)
		return () => {
			window.removeEventListener('pointerdown', down)
			window.removeEventListener('pointerup', up)
			window.removeEventListener('keydown', key)
			window.removeEventListener('touchend', up)
			window.removeEventListener('pointerover', hover)
			document.removeEventListener('visibilitychange', sound.visibility)
		}
	}, [])

	return (
		<button onClick={() => { sound.toggle(); sound.click() }} aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'} data-on={on}
			className="sbtn fixed bottom-[calc(.75rem+env(safe-area-inset-bottom))] left-6 z-[70] inline-flex items-center md:left-10"
			style={{ ...RESET, padding: '3px 13px 3px 3px', borderRadius: 999, color: PAL.ink }}>
			<span className="sdisc" aria-hidden="true">
				<svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
					<g className="samp"><path className="swave" d="M-14 14q3.5 -9 7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0" /></g>
				</svg>
			</span>
			<span className="slbl" style={{ fontFamily: SERIF }} aria-hidden="true">
				<span>Sound</span>
				<span className="sroll"><em>on</em><em>off</em></span>
			</span>
		</button>
	)
}
