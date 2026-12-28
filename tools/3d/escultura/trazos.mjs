/* Saca de js/trazos.js los puntos de las 54 letras para esculpirlas: node trazos.mjs (necesita playwright). */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), aqui = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch(), p = await b.newPage();
await p.setContent('<script>' + fs.readFileSync(aqui + '/../../../js/trazos.js', 'utf8') + '</script>');
const o = await p.evaluate(() => { const r = {}; for (const c in J.trazos) { const [w, ...ts] = J.trazos[c], k = J.caja(c); r[c] = { w, y0: k.y0, y1: k.y1, t: ts.map(t => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', J.trazo(t)); const L = e.getTotalLength(), n = Math.max(1, Math.ceil(L / 3.2)); return Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength(L * i / n); return [+q.x.toFixed(2), +q.y.toFixed(2)]; }); }) }; } return r; });
fs.writeFileSync(aqui + '/trazos.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'letras', Object.keys(o).join('')); await b.close();
