// Scene timeline + static copy + shared type styles for the scroll page.
// Kept in .js so the component files only export components (fast refresh).

// Intro, about, then one scene per project (a shard you can click into), then contact.
export function buildScenes(projects = []) {
	const list = [
		{ id: 'intro', type: 'intro', label: 'Home', shape: 'mark', preset: 'calm' },
		{ id: 'about', type: 'about', label: 'About', shape: 'globe', preset: 'orbit' },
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
		'Senior at National Louis University, finishing a B.S. in Computer Science & Information Systems. Lately I have been building across the stack: a restaurant site in Angular and Three.js, a hand-gesture controller in PyTorch, and an Android app for career fairs.',
		'Right now I am deep in infrastructure. I run a Kubernetes homelab with GitOps, which hosts this site, and I am building MC Butter, a web panel for running a Minecraft server on that cluster.',
	],
	facts: [
		['Study', 'B.S. CS & Information Systems'],
		['Now', 'Homelab K8s, MC Butter'],
		['Build', 'React, Angular, TypeScript, Python, Kotlin'],
		['Ops', 'Kubernetes, Argo CD, Docker, GitHub Actions'],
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
