// Warm paper with two slow drifting hazes and a film of grain; the particle canvas goes between them as children.
import { GRAIN } from './theme.js'
import { PAL } from './scenes.js'
import { PHONE } from './device.js'

// The grain is multiplied into whatever is under it. Over the particle canvas that blend is redone on every frame
// across the whole screen, which a phone's graphics chip feels; phones put it under the canvas instead, where it is
// blended into the still paper once
const Grain = () => <div className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />

export function PaperBackdrop({ children }) {
	return (
		<div className="fixed inset-0 overflow-hidden"
			style={{ background: `linear-gradient(180deg, #eef0ea 0%, ${PAL.paper} 42%, #f5f1e6 100%)` }}>
			<div className="haze pointer-events-none absolute -left-[10%] top-[-5%] h-[60vh] w-[60vw] rounded-full"
				style={{ background: 'rgba(255,255,255,0.75)', filter: 'blur(80px)', animation: 'hazeA 30s ease-in-out infinite alternate' }} />
			<div className="haze pointer-events-none absolute -right-[12%] bottom-[-8%] h-[55vh] w-[55vw] rounded-full"
				style={{ background: 'rgba(233,220,196,0.45)', filter: 'blur(90px)', animation: 'hazeB 36s ease-in-out infinite alternate' }} />
			{PHONE && <Grain />}
			{children}
			{!PHONE && <Grain />}
		</div>
	)
}
