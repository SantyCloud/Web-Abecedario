/* Sello de versión: añade ?v=<huella del contenido> a los css y js de index.html. El 3D, las esculturas y las voces lo heredan (J.V).
   node tools/sella.mjs   (justo antes de publicar) */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), h = createHash('sha256');
const mira = d => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const f = path.join(d, e.name); if (e.isDirectory()) mira(f); else h.update(path.relative(R, f)).update(fs.readFileSync(f)); } };
for (const d of ['css', 'js', '3d', 'audio']) mira(path.join(R, d));
const v = h.digest('hex').slice(0, 8), f = path.join(R, 'index.html'), s = fs.readFileSync(f, 'utf8');
const n = s.replace(/((?:href|src)="(?:css|js)\/[^"?]+)(?:\?v=\w+)?"/g, `$1?v=${v}"`);
fs.writeFileSync(f, n); console.log('sello', v, '·', (n.match(/\?v=/g) || []).length, 'archivos');
