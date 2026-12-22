// The sound switch, always on screen (above the menu and open project pages). It also starts the audio on the first
// gesture anywhere, as browsers require, and plays the small click and hover sounds for every button and link.
import { useEffect, useSyncExternalStore } from 'react'
import { sound } from './sound.js'
import { PAL, RESET } from './scenes.js'

const HOT = 'button, a, [role="button"]'

export function SoundButton() {
	const on = useSyncExternalStore(sound.subscribe, sound.isOn)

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
		window.addEventListener('pointerover', hover)
		document.addEventListener('visibilitychange', sound.visibility)
		return () => {
			window.removeEventListener('pointerdown', down)
			window.removeEventListener('pointerup', up)
			window.removeEventListener('keydown', key)
			window.removeEventListener('pointerover', hover)
			document.removeEventListener('visibilitychange', sound.visibility)
		}
	}, [])

	return (
		<button onClick={() => { sound.toggle(); sound.click() }} aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'}
			className="sbtn fixed bottom-3.5 left-6 z-[70] inline-flex items-center gap-2 text-[12px] font-medium md:left-10"
			style={{ ...RESET, padding: '0.3rem 0.6rem', borderRadius: 6, background: 'rgba(250,248,242,.94)', boxShadow: `0 0 0 1px ${PAL.line}`, fontSize: 12, lineHeight: '18px', color: PAL.ink }}>
			<span className="eq" data-on={on} aria-hidden="true"><i /><i /><i /><i /></span>
			<span className="tabular-nums">Sound {on ? 'on' : 'off'}</span>
		</button>
	)
}
