/* Fotos fijas de los dinos para el álbum y las listas: 3d/fotos/dino-<id>.webp (384 px, fondo transparente).
   node tools/3d/fotos.mjs [a e i…]     sin ids: todos los que tengan escultura en 3d/dinos
   TIPO=squishy: lo mismo con los squishies (3d/squishies → 3d/fotos/squishy-<id>.webp, 256 px)
   TIPO=mochi: los bichitos de las letras, sin letra, en todas sus tintas (3d/fotos/mochi1-rosa.webp…, 256 px)
   TIPO=cara: la cara de cada personaje para los botones (3d/heroe-*.bin → 3d/fotos/cara-<id>.webp, 224 px)
   TIPO=heroe: los personajes en sus seis poses para la versión dibujada (3d/fotos/heroe-<id>-<pose>.webp, 384 px; J.rapi en js/arte-rapi.js los coloca)
   EN=1: abre el juego en inglés y hace las de las letras que allí llevan la escultura de otra (J.figuraDino), con su letra inglesa en la barriga → 3d/fotos/en/dino-<letra>.webp
     Las siluetas no llevan letra: solo faltan las de los tres retocados, y se piden en español por su archivo: SIL=1 PX=320 node tools/3d/fotos.mjs en-a en-i en-v
   Variables: PX=384 · SAL=carpeta (con PX=700 y otra carpeta sirve para revisar de cerca) · SIL=1 (la silueta) · JS3D=ruta de otro 3d.js (si no, usa js/3d.js: antes, monta.mjs) */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.split(':')[0] + '/x.js' : import.meta.url)('playwright');
const TIPO = process.env.TIPO || 'dino', DE = { dino: 'dinos', squishy: 'squishies', mochi: 'squishies' }[TIPO], PX = +process.env.PX || { dino: 384, squishy: 256, mochi: 256, cara: 224, heroe: 384 }[TIPO], EN = !!process.env.EN, SAL = path.resolve(process.env.SAL || RAIZ + '/3d/fotos' + (EN ? '/en' : '')), tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2' };
let ids = process.argv.slice(2).length ? process.argv.slice(2) : TIPO === 'cara' || TIPO === 'heroe' ? ['rapi', ...fs.readdirSync(RAIZ + '/3d').map(f => /^heroe-(.+)\.bin$/.exec(f)?.[1]).filter(Boolean)] : fs.readdirSync(`${RAIZ}/3d/${DE}`).filter(f => f.endsWith('.bin') && f.startsWith('mochi') === (TIPO === 'mochi') && !(TIPO === 'dino' && f.startsWith('en-'))).map(f => f.slice(0, -4)); fs.mkdirSync(SAL, { recursive: true });
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = u === '/js/3d.js' && process.env.JS3D || RAIZ + u; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: PX + 20, height: Math.ceil(PX * 1.3) } });
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => /Sin f/.test(m.text()) && console.log(m.text()));
await p.addInitScript(() => { const iv = setInterval(() => { if (window.J?.tres?.M) { J.tres.M.sinPintar = true; clearInterval(iv); } }, 5); }); // no hace falta pintar la portada
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?3d${EN ? '&en' : ''}`); await p.waitForFunction(() => window.J?.tres?.M?.listo && window.J.dondeEstoy, null, { timeout: 45000 });
if (EN) { const l = await p.evaluate(() => J.idioma === 'en' && Object.keys(J.figuraDino)); if (!l) { console.log('El juego no ha arrancado en inglés: falta js/datos-en.js o no está completo'); process.exit(1); } if (!process.argv[2]) ids = l; }
/* los héroes, con sitio alrededor (colas, alas, cuernos), a su tamaño de verdad con los muelles ya quietos y sin las zetas (esas se dibujan y se mueven) */
const heroe = TIPO === 'heroe', POSES = ['quieto', 'correr', 'salto', 'fiesta', 'uy', 'dormir'];
if (heroe) await p.evaluate(() => { const t = J.tres.M.tipos, d = t.rapi; t.heroe = { ...d, caja: [220, 264], ancla: [141, 249], crea: (q, m) => { const f = d.crea(q, m), c = f.cuadro; f.cuadro = (...a) => { for (let i = q.startsWith('correr') ? 8 : 11; i--;) c(...a); f.o.scale.setScalar(1); if (f.R.sueno) f.R.sueno.visible = false; }; return f; } }; });
const mochi = TIPO === 'mochi', tintas = mochi ? await p.evaluate(() => Object.keys(J.mochis)) : [];
for (const id of mochi ? ids.flatMap(x => x.includes('-') ? x : tintas.map(c => x + '-' + c)) : heroe ? ids.flatMap(x => x.includes('-') ? x : POSES.map(q => x + '-' + q)) : ids) {
  const u = await p.evaluate(async ([id, px, sil, tipo]) => { const s = await J.tres.M.foto(tipo, id + (sil ? '|sil' : ''), px); if (!s) return ''; const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * i.height / i.width); c.getContext('2d').drawImage(i, 0, 0, px, c.height); return c.toDataURL('image/webp', .86); }, [mochi ? id.replace('-', '|') : heroe ? id.replace(/(.+)-(.+)/, '$2|clasico|coral|amarillo|polvo|$1') : id, PX, !!process.env.SIL, mochi ? 'squishy' : TIPO]);
  if (!u) { console.log('sin foto', id); continue; } const f = `${SAL}/${mochi ? '' : TIPO + '-'}${id}${process.env.SIL ? '-sil' : ''}.webp`; fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB');
}
await b.close(); srv.close();
