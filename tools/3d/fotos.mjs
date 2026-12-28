/* Fotos fijas de los dinos para el álbum y las listas: 3d/fotos/dino-<id>.webp (384 px, fondo transparente).
   node tools/3d/fotos.mjs [a e i…]     sin ids: todos los que tengan escultura en 3d/dinos
   TIPO=squishy: lo mismo con los squishies (3d/squishies → 3d/fotos/squishy-<id>.webp, 256 px)
   TIPO=cara: la cara de cada personaje para los botones (3d/heroe-*.bin → 3d/fotos/cara-<id>.webp, 224 px)
   Variables: PX=384 · SAL=carpeta (con PX=700 y otra carpeta sirve para revisar de cerca) · SIL=1 (la silueta) · JS3D=ruta de otro 3d.js (si no, usa js/3d.js: antes, monta.mjs) */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.split(':')[0] + '/x.js' : import.meta.url)('playwright');
const TIPO = process.env.TIPO || 'dino', DE = { dino: 'dinos', squishy: 'squishies' }[TIPO], PX = +process.env.PX || { dino: 384, squishy: 256, cara: 224 }[TIPO], SAL = path.resolve(process.env.SAL || RAIZ + '/3d/fotos'), tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2' };
const ids = process.argv.slice(2).length ? process.argv.slice(2) : TIPO === 'cara' ? ['rapi', ...fs.readdirSync(RAIZ + '/3d').map(f => /^heroe-(.+)\.bin$/.exec(f)?.[1]).filter(Boolean)] : fs.readdirSync(`${RAIZ}/3d/${DE}`).filter(f => f.endsWith('.bin')).map(f => f.slice(0, -4)); fs.mkdirSync(SAL, { recursive: true });
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = u === '/js/3d.js' && process.env.JS3D || RAIZ + u; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: PX + 20, height: PX + 20 } });
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => /Sin f/.test(m.text()) && console.log(m.text()));
await p.addInitScript(() => { const iv = setInterval(() => { if (window.J?.tres?.M) { J.tres.M.sinPintar = true; clearInterval(iv); } }, 5); }); // no hace falta pintar la portada
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?3d`); await p.waitForFunction(() => window.J?.tres?.M?.listo && window.J.dondeEstoy, null, { timeout: 45000 });
for (const id of ids) {
  const u = await p.evaluate(async ([id, px, sil, tipo]) => { const s = await J.tres.M.foto(tipo, id + (sil ? '|sil' : ''), px); if (!s) return ''; const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(i, 0, 0, px, px); return c.toDataURL('image/webp', .86); }, [id, PX, !!process.env.SIL, TIPO]);
  if (!u) { console.log('sin foto', id); continue; } const f = `${SAL}/${TIPO}-${id}${process.env.SIL ? '-sil' : ''}.webp`; fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB');
}
await b.close(); srv.close();
