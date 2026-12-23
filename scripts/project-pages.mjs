// After the build: give every project a real address (dist/projects/<id>/index.html) with its own title, description and picture.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { transformWithOxc } from 'vite'

const { code } = await transformWithOxc(readFileSync('src/data.ts', 'utf8'), 'data.ts')
const { projects } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const html = readFileSync('dist/index.html', 'utf8')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const site = 'https://sparkeeeeey.github.io/portfolio'

for (const p of projects) {
  const title = `${p.title} | Yoobin Park`
  const og = `<meta property="og:title" content="${esc(title)}" /><meta property="og:description" content="${esc(p.summary)}" /><meta property="og:image" content="${site}${p.thumb.src}" />`
  const page = html
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>${og}`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(p.summary))
    .replace(/\s*<link rel="preload" as="image"[^>]*>/, '')
  mkdirSync(`dist/projects/${p.id}`, { recursive: true })
  writeFileSync(`dist/projects/${p.id}/index.html`, page)
}
console.log(`wrote ${projects.length} project pages`)
