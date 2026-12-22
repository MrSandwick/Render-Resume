// useProjects.jsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProjects } from './api'

// Projects come from MongoDB and can change at any time, so never trust their shape: every project gets a unique,
// stable string id (the stored `id`, else the slug of its title, else its _id, else its position), a title, and
// arrays for skills / features / links. Entries without a usable title are dropped.
export function normalizeProjects(raw) {
	const seen = new Set()
	const out = []
	for (const r of Array.isArray(raw) ? raw : []) {
		if (!r || typeof r !== 'object') continue
		const title = String(r.title ?? '').trim()
		if (!title) continue
		const strs = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : [])
		const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
		let id = String(r.id || slug || r._id || `project-${out.length + 1}`)
		for (let k = 2; seen.has(id); k++) id = `${r.id || slug || out.length + 1}-${k}`
		seen.add(id)
		out.push({
			...r,
			id,
			title,
			description: String(r.description ?? ''),
			skills: strs(r.skills),
			features: strs(r.features),
			links: (Array.isArray(r.links) ? r.links : []).filter((l) => l && typeof l.href === 'string' && /^(https?:|mailto:|\/)/i.test(l.href.trim())).map((l) => ({ label: String(l.label || l.href), href: l.href.trim() })),
		})
	}
	return out
}

export function useProjects(params = {}) {
	const [data, setData] = useState([])
	const [error, setError] = useState(null)
	const [loading, setLoading] = useState(true)
	const [attempt, setAttempt] = useState(0) // bumped by retry() to ask the API again

	const key = useMemo(() => JSON.stringify(params || {}), [params])

	useEffect(() => {
		const ac = new AbortController()
		setLoading(true)
		setError(null)

		// Local dev usually has no API/Mongo running. There, fall back to the exported projects (a copy of
		// server/db/projects.json). import.meta.env.DEV is false in production builds, so this never ships.
		const devFallback = async () => {
			if (!import.meta.env.DEV) return null
			const m = await import('../db/projects.dev.json')
			return normalizeProjects(m.default)
		}

		getProjects(params, { signal: ac.signal })
			.then(async (d) => {
				const list = normalizeProjects(d)
				setData(list.length ? list : (await devFallback()) ?? list)
			})
			.catch(async (e) => {
				if (e.name === 'AbortError') return
				const fb = await devFallback()
				if (fb && !ac.signal.aborted) setData(fb)
				else setError(e)
			})
			.finally(() => setLoading(false))

		return () => ac.abort()
	}, [key, attempt]) // eslint-disable-line react-hooks/exhaustive-deps -- key is params as a string, so a new but equal object does not refetch

	const retry = useCallback(() => setAttempt((n) => n + 1), [])
	return { data, error, loading, retry }
}
