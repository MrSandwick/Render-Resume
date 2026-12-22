// Shared experimental controls: effect mode, effect sliders and colours.
import { MODES } from './shapes.js'

const SLIDERS = [
	['sway', 0, 1.3, 'idle sway'],
	['turn', 0, 1.5, 'idle turn'],
	['bob', 0, 0.5, 'idle bob'],
	['shade', 0, 1, 'depth shade'],
	['size', 0.02, 0.15, 'particle size'],
	['glow', 0, 3, 'glow gain'],
	['glowDecay', 0.3, 6, 'glow fade'],
	['drag', 0, 3, 'drag (igloo)'],
	['swirl', 0, 3, 'swirl'],
	['waveAmp', 0, 1.5, 'wave amp'],
	['waveFreq', 0.5, 8, 'wave freq'],
	['gravity', 0, 25, 'gravity'],
]

export function Slider({ label, value, min, max, onChange }) {
	return (
		<label className="flex items-center gap-2">
			<span className="w-24 shrink-0">{label}</span>
			<input type="range" min={min} max={max} step="any" value={value} onChange={(e) => onChange(Number(e.target.value))} />
			<span className="w-10 tabular-nums">{Number(value).toFixed(2)}</span>
		</label>
	)
}

// onMode(name) is called when a mode button is picked; the page decides what to apply.
export function FxControls({ fx, setFx, onMode }) {
	const set = (k) => (v) => setFx((f) => ({ ...f, [k]: v }))
	return (
		<>
			<div className="flex flex-wrap gap-2">
				{Object.keys(MODES).map((m) => (
					<button key={m} onClick={() => onMode(m)}
						style={{ padding: '0.3em 0.8em', borderColor: fx.mode === m ? '#fff' : 'transparent' }}>{m}</button>
				))}
			</div>
			{SLIDERS.map(([k, min, max, label]) => (
				<Slider key={k} label={label} value={fx[k]} min={min} max={max} onChange={set(k)} />
			))}
			<label className="flex items-center gap-2">
				<input type="checkbox" checked={fx.floor} onChange={(e) => set('floor')(e.target.checked)} /> floor
			</label>
			<div className="flex items-center gap-3">
				<label className="flex items-center gap-1">base <input type="color" value={fx.base} onChange={(e) => set('base')(e.target.value)} /></label>
				<label className="flex items-center gap-1">glow <input type="color" value={fx.hot} onChange={(e) => set('hot')(e.target.value)} /></label>
			</div>
		</>
	)
}
