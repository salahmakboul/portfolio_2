// Writes the four real pages: / , /fr/ , /fast/ , /fast/fr/ as finished HTML, so text shows before any script.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const { render, PERSON, SITE_URL, SKILLS, pathTo, rootOf } = await import(pathToFileURL('node_modules/.ssr/entry-server.js'))
const shell = readFileSync('dist/index.html', 'utf8')
const fonts = readdirSync('dist/assets').filter((f) => f.endsWith('.woff2'))
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const pages = []

for (const page of ['world', 'fast'])
  for (const lang of ['en', 'fr']) {
    const at = pathTo(page, lang)
    const url = `${SITE_URL}/${at}`
    const title = `${PERSON.name}, ${PERSON.title[lang]}`
    const desc = `${PERSON.pitch[lang]} ${PERSON.status[lang]}. ${PERSON.place[lang]}.`
    const person = {
      '@context': 'https://schema.org', '@type': 'Person', name: PERSON.name, jobTitle: PERSON.title[lang], url: SITE_URL,
      email: `mailto:${PERSON.email}`, sameAs: [PERSON.github, PERSON.linkedin], knowsAbout: SKILLS.map((s) => s.name),
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'ESTL, Ibn Zohr University' },
    }
    const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <meta name="author" content="${PERSON.name}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${SITE_URL}/${pathTo(page, 'en')}" />
    <link rel="alternate" hreflang="fr" href="${SITE_URL}/${pathTo(page, 'fr')}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE_URL}/og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${SITE_URL}/og.jpg" />
    ${fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./assets/${f}" />`).join('\n    ')}
    <script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`
    const html = shell
      .replace('<html lang="en"', `<html lang="${lang}"`)
      .replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head)
      .replace(/(href|src)="\.\//g, `$1="${rootOf(page, lang)}`)
      .replace('<div id="root"></div>', () => `<div id="root">${render(page, lang)}</div>`)
    mkdirSync(join('dist', at), { recursive: true })
    writeFileSync(join('dist', at, 'index.html'), html)
    pages.push(url)
  }
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`)
console.log('prerendered', pages.join(' '))
