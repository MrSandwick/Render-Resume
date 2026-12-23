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
/* phones: the same rise and fade without the blur, which is costly to animate across a whole paragraph */
@keyframes rvp { from { opacity: 0; transform: translateY(28px) } to { opacity: 1; transform: none } }
@media (pointer: coarse) { .scene[data-live='true'] .rv { animation-name: rvp; } }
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
/* open project page: paper you can see the turning crystal through, denser under the text column. Once the camera has
   settled beside the text (data-settled), the right side clears. Only one layer ever fades (::after, an extra film over
   the right side), so the sheet behind the text never changes: crossfading two see-through layers dips mid-way. */
.pveil { isolation: isolate; }
.pveil::before, .pveil::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.pveil::before { background: rgba(250,248,242,.97); }
@media (min-width: 48rem) {
  .pveil::before { background: linear-gradient(90deg, rgba(250,248,242,.85) calc(50% - 38rem), rgba(250,248,242,.975) calc(50% - 20rem), rgba(250,248,242,.975) calc(50% + 20rem), rgba(250,248,242,.55) calc(50% + 30rem)); }
  /* .67 over .55 makes .85, the deep-zoom value on the right */
  .pveil::after { background: linear-gradient(90deg, rgba(250,248,242,0) calc(50% + 20rem), rgba(250,248,242,.67) calc(50% + 30rem)); transition: opacity 2.6s cubic-bezier(.45,0,.25,1); }
  .pveil[data-settled='true']::after { opacity: 0; }
}
/* mobile menu: a terracotta circle grows out of the button with the paper sheet chasing it; rows rise out of their
   masks, hairlines and arrows draw in. A tapped row leans italic while the others step back, then the sheet closes. */
.mwipe, .mnav { --at: calc(100% - 3.6rem) 2.1rem; visibility: hidden; clip-path: circle(0px at var(--at)); }
.mnav { transition: clip-path .5s cubic-bezier(.7,0,.2,1), visibility 0s linear .5s; }
.mwipe { transition: clip-path .5s cubic-bezier(.7,0,.2,1) .1s, visibility 0s linear .6s; }
.mwipe[data-open='true'], .mnav[data-open='true'] { visibility: visible; clip-path: circle(150vmax at var(--at)); }
.mwipe[data-open='true'] { transition: clip-path .85s cubic-bezier(.6,0,.2,1), visibility 0s; }
.mnav[data-open='true'] { transition: clip-path .85s cubic-bezier(.6,0,.2,1) .13s, visibility 0s; }
.mrow { position: relative; transition: opacity .25s ease; }
.mrow + .mrow::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 1px; background: rgba(34,37,30,.2); transform: scaleX(0); transform-origin: left; transition: transform .3s ease; }
.mnav[data-open='true'] .mrow::before { transform: scaleX(1); transition: transform .9s cubic-bezier(.7,0,.2,1) calc(330ms + var(--i) * 80ms); }
.mmask { display: block; overflow: hidden; padding-right: .2em; }
.mt { display: block; font-size: clamp(44px, min(17vw, 10vh), 92px); line-height: 1.16; letter-spacing: -.035em; transform: translateY(110%) rotate(5deg); transform-origin: 0 100%; transition: transform .3s ease; }
.mnav[data-open='true'] .mt { transform: none; transition: transform .95s cubic-bezier(.16,.84,.24,1) calc(360ms + var(--i) * 80ms); }
.mnote { display: block; margin-top: .1rem; opacity: 0; transition: opacity .2s; }
.mnav[data-open='true'] .mnote { opacity: 1; transition: opacity .6s ease calc(620ms + var(--i) * 80ms); }
.ma { flex: none; overflow: visible; transition: transform .35s cubic-bezier(.2,.8,.2,1); }
.ma path { stroke-dasharray: 1 2; stroke-dashoffset: 1.05; transition: stroke-dashoffset .2s ease; }
.mnav[data-open='true'] .ma path { stroke-dashoffset: 0; transition: stroke-dashoffset .5s cubic-bezier(.7,0,.2,1) calc(600ms + var(--i) * 80ms); }
.mnav[data-open='true'] .ma path + path { transition-delay: calc(900ms + var(--i) * 80ms); transition-duration: .3s; }
.mdot { flex: none; width: 11px; height: 11px; margin-right: 8px; border-radius: 50%; transform: scale(0); transition: transform .2s ease; }
.mnav[data-open='true'] .mdot { transform: scale(1); transition: transform .6s cubic-bezier(.2,.8,.2,1) calc(700ms + var(--i) * 80ms); }
.mnav[data-picked='true'] .mrow { opacity: .22; }
.mnav .mrow[data-picked='true'] { opacity: 1; }
.mrow[data-picked='true'] .mt { font-style: italic !important; color: #b8431f; }
.mrow[data-picked='true'] .ma { transform: translateX(8px); color: #b8431f; }
.mfade { opacity: 0; transform: translateY(14px); transition: opacity .25s, transform .25s; }
.mnav[data-open='true'] .mfade { opacity: 1; transform: none; transition: opacity .7s ease calc(400ms + var(--i) * 80ms), transform .8s cubic-bezier(.16,.84,.24,1) calc(400ms + var(--i) * 80ms); }
/* the menu button: two lines that cross into an X, and a label that rolls over */
/* no display here: it would beat the md:hidden class and show the button on desktop */
.mbtn { gap: .55rem; transition: transform .3s cubic-bezier(.2,.8,.2,1), background-color .4s; }
.mbtn:active { transform: scale(.94); }
.mbtn[data-x='true'] { background: #b8431f !important; }
.mbtn .bars { position: relative; width: 14px; height: 8px; flex: none; }
.mbtn .bars i { position: absolute; left: 0; right: 0; height: 1.5px; background: currentColor; border-radius: 1px; transition: transform .55s cubic-bezier(.7,0,.2,1), top .55s cubic-bezier(.7,0,.2,1); }
.mbtn .bars i:first-child { top: 0 } .mbtn .bars i:last-child { top: 6.5px }
.mbtn[data-x='true'] .bars i:first-child { top: 3.2px; transform: rotate(45deg) }
.mbtn[data-x='true'] .bars i:last-child { top: 3.2px; transform: rotate(-45deg) }
.mbtn .lbl { position: relative; display: inline-block; height: 1.2em; overflow: hidden; line-height: 1.2; }
.mbtn .lbl span { display: block; transition: transform .55s cubic-bezier(.7,0,.2,1); }
.mbtn[data-x='true'] .lbl span { transform: translateY(-100%); }
/* sound switch: a paper pill with a terracotta seal. A wave runs through the seal while sound is on; switched off, the
   wave goes flat, the seal empties to an outline and "on" rolls over to "off" */
.sbtn { gap: 9px; background: rgba(250,248,242,.94); box-shadow: 0 0 0 1px rgba(34,37,30,.16), 0 8px 20px -14px rgba(34,37,30,.6); transition: transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .45s cubic-bezier(.2,.8,.2,1); }
.sbtn:hover { transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(184,67,31,.55), 0 12px 24px -12px rgba(34,37,30,.6); }
.sbtn:active { transform: scale(.96); transition-duration: .12s; }
.sbtn:focus-visible { border-radius: 999px; }
.sdisc { position: relative; flex: none; width: 28px; height: 28px; border-radius: 50%; overflow: hidden; isolation: isolate; color: #6b6a60; box-shadow: inset 0 0 0 1px rgba(34,37,30,.3); transition: color .4s; }
.sdisc::before { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: 50%; background: #b8431f; transform: scale(0); transition: transform .55s cubic-bezier(.7,0,.2,1); }
.sbtn[data-on='true'] .sdisc { color: #faf8f2; } .sbtn[data-on='true'] .sdisc::before { transform: scale(1.02); }
.sdisc svg { display: block; }
.samp { transform-origin: 14px 14px; transform: scaleY(.001); transition: transform .55s cubic-bezier(.7,0,.2,1); }
.sbtn[data-on='true'] .samp { transform: scaleY(.8); } .sbtn[data-on='true']:hover .samp { transform: scaleY(1.35); }
.swave { vector-effect: non-scaling-stroke; animation: swave 1.8s linear infinite paused; } .sbtn[data-on='true'] .swave { animation-play-state: running; }
@keyframes swave { to { transform: translateX(14px) } }
.slbl { display: inline-flex; gap: .28em; font-size: 14.5px; line-height: 20px; letter-spacing: -.01em; }
.sroll { display: inline-block; width: 1.35em; height: 20px; overflow: hidden; text-align: left; }
.sroll em { display: block; height: 20px; color: #b8431f; transition: transform .5s cubic-bezier(.7,0,.2,1); } .sroll em + em { color: #6b6a60; }
.sbtn[data-on='false'] .sroll em { transform: translateY(-100%); }
@media (prefers-reduced-motion: reduce) { .swave { animation: none; } .sbtn, .sdisc, .sdisc::before, .samp, .sroll em { transition: none; } }
/* scroll space: one page per scene. svh is the height with a phone's address bar showing, so it never changes mid-scroll */
.snap-page { height: 100vh; height: 100svh; scroll-snap-align: start; scroll-snap-stop: always; }
/* phones: the paper hazes hold still (blurred layers moving every frame are costly on a small graphics chip) */
@media (pointer: coarse) { .haze { animation: none !important; } }
/* contact form: a hairline under each field; a problem turns it terracotta, gives the field a small shake and puts a
   short hint at the end of the label's line */
.ffield .fline { border-bottom: 1px solid rgba(34,37,30,.2); transition: border-color .3s; }
.ffield[data-bad='true'] .fline { border-bottom-color: #b8431f; }
.ffield[data-bad='true'] .fline { animation: fnudge .42s cubic-bezier(.36,.07,.19,.97); }
.fhint { color: #b8431f; white-space: nowrap; animation: fhint .45s cubic-bezier(.2,.8,.2,1) both; }
.fstatus:not(:empty) { animation: fhint .5s cubic-bezier(.2,.8,.2,1) both; }
@keyframes fhint { from { opacity: 0; transform: translateX(8px) } to { opacity: 1; transform: none } }
@keyframes fnudge { 20% { transform: translateX(-5px) } 40% { transform: translateX(4px) } 60% { transform: translateX(-2px) } 80% { transform: translateX(1px) } }
@media (prefers-reduced-motion: reduce) { .ffield .fline, .fhint, .fstatus { animation: none !important } }
/* Work window: the prompt's block cursor */
@keyframes awblink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }
.aw-cursor { animation: awblink 1.05s steps(1) infinite; }
:is(button, a):focus-visible { outline: 2px solid #b8431f; outline-offset: 3px; border-radius: 4px; }
/* text fields: the blinking cursor already shows which one is active (browsers ring them even after a click) */
:is(input, textarea):focus-visible { outline: none; }
@media (prefers-reduced-motion: reduce) { .btn-pill, .btn-pill::before, .btn-arrow i, .ulink, .ulink .ext, .nlink::after, .tag, .prow .ptitle, .prow .parrow, .mwipe, .mnav, .mrow, .mrow::before, .mt, .mnote, .ma, .ma path, .mdot, .mfade, .mbtn, .mbtn .bars i, .mbtn .lbl span { transition: none !important; } }
`
// paper grain: inline SVG noise, no external asset
export const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.13 0 0 0 0 0.14 0 0 0 0 0.12 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
export const EMBLEM = { front: PAL.accent, back: '#5e2412', frost: PAL.paper }
export const FX = { ...FX_DEFAULT, size: 0.085, shade: 0.75, base: PAL.ink, hot: PAL.accent, fog: PAL.paper }
export const shortTitle = (t) => t.split(/\s[—–]\s|:\s/)[0]
