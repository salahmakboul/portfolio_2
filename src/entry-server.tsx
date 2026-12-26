import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './App'
import { PERSON, SITE_URL, SKILLS, type Lang } from './lib/data'
import { pathTo, rootOf, type Page } from './lib/bus'

export const render = (page: Page, lang: Lang) =>
  renderToString(<StrictMode><App page={page} lang={lang} /></StrictMode>)
export { PERSON, SITE_URL, SKILLS, pathTo, rootOf }
