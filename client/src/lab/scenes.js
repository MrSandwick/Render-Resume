// Scene timeline + static copy for the scroll page. Kept in .js so components stay fast-refresh friendly.
// `word` is the huge faint backdrop word drawn behind the particles; `size` is its font size in vw.
export const SCENES = [
	{ id: 'intro', label: 'Home', shape: 'mark', preset: 'calm', word: '', size: 12.5 },
	{ id: 'about', label: 'About', shape: 'cloud', preset: 'loose', word: 'ABOUT', size: 23 },
	{ id: 'projects', label: 'Work', shape: 'forms', preset: 'tight', word: 'WORK', size: 26 },
	{ id: 'contact', label: 'Contact', shape: 'ring', preset: 'settle', word: 'HELLO', size: 24 },
]

export const PROFILE = {
	name: 'Baatyrbek Turatov',
	role: 'Full-stack developer',
	status: 'Open to internships and collaborations.',
	bio: [
		'Senior at National Louis University, studying Computer Science & Information Systems. I like building software where technical precision meets a bit of play.',
		'React, Three.js, Node and MongoDB up front; Docker, Kubernetes and GitOps behind it. This site runs on my own homelab cluster.',
	],
	facts: [
		['Study', 'B.S. CS & Information Systems'],
		['Focus', 'Software, data, ML'],
		['Ops', 'Docker, Kubernetes, GitHub Actions'],
		['Data', 'MongoDB, MySQL'],
	],
}

// inline style that strips the global button look so text buttons sit in the layout
export const RESET = { background: 'none', border: 'none', borderRadius: 0, padding: 0, color: 'inherit', font: 'inherit' }
