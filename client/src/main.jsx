import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Site from './lab/scroll.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<BrowserRouter>
			<Routes>
				{/* one layout for both pages, so their shared canvas never remounts between them */}
				<Route element={<Site />}>
					<Route path="/" element={null} />
					<Route path="/projects" element={null} />
				</Route>
				{/* old addresses (the redesign's preview under /lab, the retired /tech page) still land somewhere useful */}
				<Route path="/lab/projects" element={<Navigate to="/projects" replace />} />
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</BrowserRouter>
	</React.StrictMode>
)
