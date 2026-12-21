// Scene timeline + static copy + shared type styles for the scroll page.
// Kept in .js so the component files only export components (fast refresh).

// Intro, about, then one scene per project (a shard you can click into), then contact.
export function buildScenes(projects = []) {
	const list = [
		{ id: 'intro', type: 'intro', label: 'Home', shape: 'mark', preset: 'calm' },
		{ id: 'about', type: 'about', label: 'About', shape: 'cloud', preset: 'loose' },
	]
	projects.forEach((p, n) => list.push({
		id: `p-${p.id}`, type: 'project', label: p.title, shape: `proj-${p.id}`, preset: 'shard', project: p, n,
	}))
	list.push({ id: 'contact', type: 'contact', label: 'Contact', shape: 'ring', preset: 'settle' })
	return list
}

export const PROFILE = {
	name: 'Baatyrbek Turatov',
	role: 'Full-stack developer',
	status: 'Open to internships and collaborations.',
	bio: [
		'Senior at National Louis University, studying Computer Science & Information Systems. I like building software where technical precision meets a bit of play.',
		'React, Three.js, Node and MongoDB up front; Docker, Kubernetes and GitOps behind it. This site runs on my own homelab cluster.',
	],
	facts: [
		['STUDY', 'B.S. CS & IS'],
		['FOCUS', 'SOFTWARE, DATA, ML'],
		['OPS', 'DOCKER, K8S, GH ACTIONS'],
		['DATA', 'MONGODB, MYSQL'],
	],
}

// shared type styles: mono, bold, caps, soft glow so it reads on the foggy scene
export const MONO = 'font-mono font-bold uppercase tracking-[0.05em]'
export const GLOW = { textShadow: '0 0 14px rgba(255,255,255,0.35), 0 1px 10px rgba(40,44,56,0.35)' }

// inline style that strips the global button look so text buttons sit in the layout
export const RESET = { background: 'none', border: 'none', borderRadius: 0, padding: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }

export const pad = (n) => String(n).padStart(2, '0')
export const dotDate = (d) => (d ? String(d).split('-').reverse().join('.') : '')
