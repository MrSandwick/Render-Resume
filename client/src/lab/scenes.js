// Scene timeline + static copy for the scroll page. Kept in .js so components stay fast-refresh friendly.
export const SCENES = [
	{ id: 'intro', label: 'Home', shape: 'mark', preset: 'calm' },
	{ id: 'about', label: 'About', shape: 'cloud', preset: 'loose' },
	{ id: 'tech', label: 'Tech', shape: 'clusters', preset: 'tight' },
	{ id: 'projects', label: 'Projects', shape: 'forms', preset: 'tight' },
	{ id: 'contact', label: 'Contact', shape: 'ring', preset: 'settle' },
]

export const PROFILE = {
	name: 'Baatyrbek Turatov',
	role: 'Full-stack developer',
	status: 'Open to internships and collaborations.',
	bio: [
		'Senior at National Louis University, working toward a B.S. in Computer Science & Information Systems. I like software that mixes technical precision with a bit of playful creativity.',
		'My toolkit spans Java, Python, C/C++ and JavaScript, with React, Three.js and Node.js. I also explore data science and ML, and I am leveling up in DevOps and databases.',
		'This site runs on my own homelab Kubernetes cluster.',
	],
	facts: [
		'Senior, National Louis University',
		'Focus: software, data, ML',
		'DevOps: Docker, GitHub Actions, Kubernetes',
		'Databases: MongoDB, MySQL',
	],
}
