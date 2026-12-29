/* Sello de versión: añade ?v=<huella del contenido> a los css y js de index.html. El 3D, las esculturas y las voces lo heredan (J.V).
   Con SIN_RED = true en js/aparato.js escribe además sw.js, el que guarda el juego en el aparato, con la huella de cada archivo. Con false escribe en su lugar el que lo apaga
   (tools/sw-apaga.js), lo hubiera antes o no: publicar sin sw.js dejaría a quien lo tenga con la versión vieja para siempre, y a quien no lo tenga no le hace nada.
   node tools/sella.mjs          (justo antes de publicar)
   node tools/sella.mjs --mira   (no escribe nada: falla si algo ha cambiado desde que se selló) */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), h = createHash('sha256'), MIRA = process.argv.includes('--mira');
const mira = d => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const f = path.join(d, e.name); if (e.isDirectory()) mira(f); else h.update(path.relative(R, f)).update(fs.readFileSync(f)); } };
for (const d of ['css', 'js', '3d', 'audio']) mira(path.join(R, d));
const v = h.digest('hex').slice(0, 8), f = path.join(R, 'index.html'), s = fs.readFileSync(f, 'utf8');
const n = s.replace(/((?:href|src)="(?:css|js)\/[^"?]+)(?:\?v=\w+)?"/g, `$1?v=${v}"`);

/* sw.js: todo lo que se publica, con su huella, y qué hace falta para llegar al mapa. Las voces y el personaje de cada niño los pide la página. */
const lee = r => fs.readFileSync(path.join(R, r), 'utf8'), T = path.join(R, 'sw.js'); let sw = lee('tools/sw-apaga.js');
if (/^\s*const SIN_RED = true\b/m.test(fs.existsSync(path.join(R, 'js/aparato.js')) ? lee('js/aparato.js') : '')) {
  const L = {}, pon = r => { L[r] = createHash('sha256').update(r === 'index.html' ? n : fs.readFileSync(path.join(R, r))).digest('hex').slice(0, 10); };
  const anda = d => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) if (e.isDirectory()) anda(d + '/' + e.name); else if (!/^\.|\.md$/.test(e.name)) pon(d + '/' + e.name); };
  for (const e of fs.readdirSync(R).sort()) if (/^(index\.html|manifest\.webmanifest|icono[\w-]*\.(png|svg))$/.test(e)) pon(e); for (const d of ['css', 'js', 'fonts', '3d', 'img', 'audio']) anda(d);
  const N = Object.keys(L).filter(r => (/^(index|manifest|icono|css\/|fonts\/|js\/)/.test(r) && r !== 'js/viejos.js') || /^3d\/((rapi|abc|borron|cosas)\.bin|fotos\/(cara|heroe)-)/.test(r));
  sw = lee('tools/sw-molde.js').replace('__V__', v).replace('__LISTA__', JSON.stringify(L)).replace('__NUCLEO__', JSON.stringify(N));
  console.log('sin internet:', Object.keys(L).length, 'archivos; imprescindibles,', N.length);
}

if (MIRA) {
  const mal = [s !== n && 'index.html no lleva el sello de lo que hay', (!fs.existsSync(T) || fs.readFileSync(T, 'utf8') !== sw) && 'sw.js no es el de lo que hay'].filter(Boolean);
  console.log(mal.length ? 'SIN SELLAR: ' + mal.join('; ') + '. Falta node tools/sella.mjs' : 'sellado ' + v); process.exit(mal.length ? 1 : 0);
}
fs.writeFileSync(f, n); fs.writeFileSync(T, sw); console.log('sello', v, '·', (n.match(/\?v=/g) || []).length, 'archivos', /APAGADO/.test(sw) ? '· sw.js: el que lo apaga' : '· con sw.js');
