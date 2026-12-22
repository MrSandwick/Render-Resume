import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link';
import App from './App.jsx'
import TechPage from './pages/techdetails.jsx'
import ProjectsPage from './pages/projectspage.jsx'
import Lab from './lab/lab.jsx'
import Site from './lab/scroll.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<App />} />
				<Route path="/tech" element={<TechPage />} />\
				<Route path="/projects" element={<ProjectsPage />} />
				<Route path="/lab" element={<Lab />} />
				{/* one layout for both lab pages, so their shared canvas never remounts between them */}
				<Route element={<Site />}>
					<Route path="/lab/scroll" element={null} />
					<Route path="/lab/projects" element={null} />
				</Route>
			</Routes>
		</BrowserRouter>
	</React.StrictMode>
)