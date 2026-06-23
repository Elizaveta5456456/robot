import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const base = path.join(__dirname, '../public/cars')

const colors = { green: '#22c55e', yellow: '#eab308', red: '#ef4444' }

const models = {
  '1': `<path d="M15 58h12l6-14h42l8 14h22c3 0 6 3 6 8v6H15v-14z"/>
<circle cx="40" cy="72" r="8" fill="#1e293b"/>
<circle cx="98" cy="72" r="8" fill="#1e293b"/>`,
  '2': `<path d="M18 52h18l10-16h38l12 16h18c5 0 9 5 9 12v10H18V64z"/>
<circle cx="48" cy="74" r="10" fill="#1e293b"/>
<circle cx="102" cy="74" r="10" fill="#1e293b"/>`,
  '3': `<path d="M22 54h14l6-10h28l8 10h18c4 0 7 4 7 9v9H22V63z"/>
<circle cx="44" cy="72" r="8" fill="#1e293b"/>
<circle cx="88" cy="72" r="8" fill="#1e293b"/>
<rect x="48" y="46" width="18" height="10" rx="2" fill="rgba(255,255,255,0.2)"/>`,
  '4': `<path d="M18 56h14l10-12h38l8 12h20c4 0 7 3 7 8v7H18v-15z"/>
<circle cx="42" cy="71" r="8" fill="#1e293b"/>
<circle cx="96" cy="71" r="8" fill="#1e293b"/>
<path d="M38 56h40l-6-10H44z" fill="rgba(0,0,0,0.12)"/>`,
  '5': `<path d="M12 59h10l8-16h44l10 16h24c3 0 5 2 5 7v5H12v-12z"/>
<circle cx="38" cy="71" r="8" fill="#1e293b"/>
<circle cx="100" cy="71" r="8" fill="#1e293b"/>
<path d="M30 59h54l-10-14H40z" fill="rgba(0,0,0,0.15)"/>`,
}

for (const [status, fill] of Object.entries(colors)) {
  for (const [id, body] of Object.entries(models)) {
    const dir = path.join(base, status)
    fs.mkdirSync(dir, { recursive: true })
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 90" fill="${fill}">
${body}
</svg>`
    fs.writeFileSync(path.join(dir, `${id}.svg`), svg)
  }
}

console.log('Created placeholder SVGs: 1–5 in green, yellow, red')
