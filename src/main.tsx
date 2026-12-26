import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { loadPrefs, routeOf } from './lib/bus'
import './styles.css'

const root = document.getElementById('root')!
const app = <StrictMode><App {...routeOf(location.pathname)} /></StrictMode>
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
requestAnimationFrame(loadPrefs)
