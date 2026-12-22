// Touch-first devices (phones, tablets): a finger, not a mouse, is the main pointer. They get scroll snapping, a lighter
// particle scene and a sturdier audio buffer, so the animation and the sound do not fight over a small processor.
export const PHONE = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
