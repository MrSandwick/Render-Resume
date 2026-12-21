// useProjects.jsx
import { useEffect, useMemo, useState } from 'react'
import { getProjects } from './api'

export function useProjects(params = {}) {
	const [data, setData] = useState([])
	const [error, setError] = useState(null)
	const [loading, setLoading] = useState(true)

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
			return m.default
		}

		getProjects(params, { signal: ac.signal })
			.then(async (d) => {
				const list = Array.isArray(d) ? d : []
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
	}, [key])

	return { data, error, loading }
}
