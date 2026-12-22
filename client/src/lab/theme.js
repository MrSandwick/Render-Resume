// Shared look for the lab pages: self-hosted fonts, global CSS (reveals, buttons, links), paper grain, particle
// colours. Kept in .js so component files only export components.
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/geist'
import { FX_DEFAULT } from './shapes.js'
import { PAL } from './scenes.js'

export const CSS = `
@keyframes hazeA { from { transform: translate(-6%, -2%) scale(1) } to { transform: translate(8%, 4%) scale(1.12) } }
@keyframes hazeB { from { transform: translate(5%, 3%) scale(1.08) } to { transform: translate(-8%, -3%) scale(0.96) } }
/* scene text is time-based, never scrubbed by scroll: the current scene plays a full staggered reveal, the old one fades fast */
.scene { opacity: 0; visibility: hidden; transition: opacity .28s ease, visibility 0s linear .28s; }
.scene[data-live='true'] { opacity: 1; visibility: visible; transition: opacity .12s ease, visibility 0s; }
@keyframes rv { from { opacity: 0; transform: translateY(28px); filter: blur(8px) } to { opacity: 1; transform: none; filter: blur(0) } }
.scene[data-live='true'] .rv { animation: rv 1s cubic-bezier(.16,.84,.24,1) both; animation-delay: calc(160ms + var(--i, 0) * 100ms); }
@media (prefers-reduced-motion: reduce) { .scene, .scene .rv { transition: none !important; animation: none !important } }
/* pill buttons: lift, a colour wipe from below, arrow that slides out and back in */
.btn-pill { position: relative; overflow: hidden; isolation: isolate; transition: transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .45s cubic-bezier(.2,.8,.2,1); }
.btn-pill::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--fill); transform: translateY(102%); border-radius: inherit; transition: transform .5s cubic-bezier(.7,0,.2,1); }
.btn-pill:hover { transform: translateY(-2px); box-shadow: 0 10px 24px -12px rgba(34,37,30,.55); }
.btn-pill:hover::before { transform: translateY(0); }
.btn-pill:active { transform: translateY(0) scale(.97); transition-duration: .12s; }
.btn-arrow { display: inline-grid; place-items: center; overflow: hidden; line-height: 1; }
.btn-arrow i { grid-area: 1 / 1; font-style: normal; transition: transform .45s cubic-bezier(.7,0,.2,1); }
.btn-arrow i + i { transform: translateX(-120%); }
.btn-pill:hover .btn-arrow i:first-child { transform: translateX(120%); }
.btn-pill:hover .btn-arrow i + i { transform: translateX(0); }
/* text links: a hairline that draws in from the left */
.ulink { text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat, linear-gradient(rgba(34,37,30,.18), rgba(34,37,30,.18)) 0 100% / 100% 1px no-repeat; padding-bottom: 2px; transition: background-size .5s cubic-bezier(.7,0,.2,1), color .3s; }
.ulink:hover { background-size: 100% 1px, 100% 1px; }
.ulink .ext { display: inline-block; transition: transform .35s cubic-bezier(.2,.8,.2,1); }
.ulink:hover .ext { transform: translate(2px, -2px); }
/* nav links: underline grows from the centre; the active one keeps it */
.nlink { position: relative; transition: color .3s; }
.nlink::after { content: ''; position: absolute; left: 0; right: 0; bottom: -4px; height: 1px; background: currentColor; transform: scaleX(0); transition: transform .45s cubic-bezier(.7,0,.2,1); }
.nlink:hover::after, .nlink[aria-current='true']::after { transform: scaleX(1); }
.tag { transition: border-color .3s, color .3s, transform .3s; }
.tag:hover { border-color: #b8431f !important; color: #b8431f !important; transform: translateY(-1px); }
.mlink { transition: transform .4s cubic-bezier(.2,.8,.2,1), color .3s; }
.mlink:hover { transform: translateX(8px); }
/* projects page rows: the title slides and turns terracotta, the arrow slides in */
.prow .ptitle { transition: transform .5s cubic-bezier(.2,.8,.2,1), color .3s; }
.prow:hover .ptitle, .prow:focus-visible .ptitle, .prow[data-sel='true'] .ptitle { transform: translateX(12px); color: #b8431f; }
.prow .parrow { display: inline-block; opacity: 0; transform: translateX(-8px); transition: opacity .3s, transform .45s cubic-bezier(.2,.8,.2,1); }
.prow:hover .parrow, .prow:focus-visible .parrow, .prow[data-sel='true'] .parrow { opacity: 1; transform: none; }
/* projects carousel: corner brackets around the title, arrows that nudge outward */
.cbox i { position: absolute; width: 10px; height: 10px; border: 0 solid currentColor; transition: transform .45s cubic-bezier(.2,.8,.2,1); }
.cbox .tl { left: 0; top: 0; border-width: 1.5px 0 0 1.5px } .cbox .tr { right: 0; top: 0; border-width: 1.5px 1.5px 0 0 }
.cbox .bl { left: 0; bottom: 0; border-width: 0 0 1.5px 1.5px } .cbox .br { right: 0; bottom: 0; border-width: 0 1.5px 1.5px 0 }
.cbox:hover .tl { transform: translate(-4px,-4px) } .cbox:hover .tr { transform: translate(4px,-4px) }
.cbox:hover .bl { transform: translate(-4px,4px) } .cbox:hover .br { transform: translate(4px,4px) }
.carr { opacity: .7; transition: opacity .3s, transform .45s cubic-bezier(.2,.8,.2,1); }
.carr:hover { opacity: 1; color: #b8431f !important; } .carr[data-dir='-1']:hover { transform: translateX(-6px) } .carr[data-dir='1']:hover { transform: translateX(6px) }
/* Work window (blueprint): data pulses along the cables, connector LEDs, twinkling crosshairs, glinting crystals */
@keyframes bpflow { from { stroke-dashoffset: 234 } to { stroke-dashoffset: 0 } }
.bp-flow { animation: bpflow 3.2s linear infinite; }
@keyframes bpled { 0%, 100% { opacity: .35 } 50% { opacity: 1 } }
.bp-led { animation: bpled 2.4s ease-in-out infinite; }
.bp-tw { animation: bpled 3.6s ease-in-out infinite; }
@keyframes bpglint { 0%, 80%, 100% { filter: none } 88% { filter: brightness(1.18) } }
.bp-glint { animation: bpglint 6s ease-in-out infinite; }
@keyframes bpspin { to { stroke-dashoffset: -48 } }
.bp-spin { animation: bpspin 4s linear infinite; }
@media (prefers-reduced-motion: reduce) { .bp-flow, .bp-led, .bp-tw, .bp-glint, .bp-spin { animation: none } }
:is(button, a, input, textarea):focus-visible { outline: 2px solid #b8431f; outline-offset: 3px; border-radius: 4px; }
@media (prefers-reduced-motion: reduce) { .btn-pill, .btn-pill::before, .btn-arrow i, .ulink, .ulink .ext, .nlink::after, .tag, .mlink, .prow .ptitle, .prow .parrow { transition: none !important; } }
`
// paper grain: inline SVG noise, no external asset
export const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.13 0 0 0 0 0.14 0 0 0 0 0.12 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
export const EMBLEM = { front: PAL.accent, back: '#5e2412', frost: PAL.paper }
export const FX = { ...FX_DEFAULT, size: 0.085, shade: 0.75, base: PAL.ink, hot: PAL.accent, fog: PAL.paper }
export const shortTitle = (t) => t.split(/\s[—–]\s|:\s/)[0]
