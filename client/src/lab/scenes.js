// Scene timeline + static copy + shared type styles for the scroll page.
// Kept in .js so the component files only export components (fast refresh).

// Intro, about, one Work scene (a single crystal: the door to the projects page, where every project is one) and contact.
// `count` is how many projects there are, for the link text.
export function buildScenes(count = 0) {
	return [
		{ id: 'intro', type: 'intro', label: 'Home', shape: 'mark', preset: 'calm' },
		{ id: 'about', type: 'about', label: 'About', shape: 'globe', preset: 'orbit' },
		{ id: 'work', type: 'work', label: 'Work', shape: 'workshard', preset: 'work', count },
		{ id: 'contact', type: 'contact', label: 'Contact', shape: 'tower', preset: 'signal' },
	]
}

export const PROFILE = {
	name: 'Baatyrbek Turatov',
	role: 'Full-stack developer',
	status: 'Open to internships and collaborations.',
	areas: ['Full-stack', 'DevOps', 'Networking', 'Mobile', 'Machine learning'],
	bio: [
		'Recent graduate of National Louis University with a B.S. in Computer Science & Information Systems. I am a full-stack developer who likes owning a project end to end, from the interface to the infrastructure it runs on.',
		'My work spans web and mobile apps, DevOps and cloud-native infrastructure, networking, and applied machine learning. I care about software that is precise under the hood and a pleasure to use.',
	],
	facts: [
		['Study', 'B.S. CS & Information Systems'],
		['Build', 'React, Angular, TypeScript, Python, Kotlin'],
		['Ops', 'Kubernetes, Docker, GitHub Actions'],
	],
}

// Palette and type, taken from theboringblog.ai: warm paper, ink, olive-grey, terracotta; Fraunces + Geist.
export const PAL = { paper: '#faf8f2', ink: '#22251e', muted: '#4c5243', accent: '#b8431f', onAccent: '#fff2ef', line: 'rgba(34,37,30,0.14)' }
export const SERIF = '"Fraunces Variable", Georgia, "Times New Roman", serif'
export const SANS = '"Geist Variable", ui-sans-serif, system-ui, sans-serif'

// inline style that strips the global button look so text buttons sit in the layout
export const RESET = { background: 'none', border: 'none', borderRadius: 0, padding: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }

export const pad = (n) => String(n).padStart(2, '0')
export const dotDate = (d) => (d ? String(d).split('-').reverse().join('.') : '')
