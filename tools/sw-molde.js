/* Guarda el juego en el aparato para poder jugar sin internet. Lo escribe tools/sella.mjs a partir de tools/sw-molde.js: no se toca a mano.
   Cada archivo se guarda con la huella de su contenido en la dirección: al cambiar de versión solo baja lo que cambió, y nunca se mezclan dos versiones.
   La página (js/aparato.js) decide cuándo se cambia de versión y va pidiendo lo que falta. El progreso del niño no pasa por aquí. */
const V = '__V__', LISTA = __LISTA__, NUCLEO = __NUCLEO__; // LISTA: archivo → huella; NUCLEO: sin esto no se puede empezar
const CAJA = 'rapi-archivos', BASE = self.registration.scope, PIE = BASE + '@/';
const clave = r => PIE + LISTA[r] + '/' + r, sellada = r => (/^(css|js|3d|audio)\//.test(r) && !r.startsWith('3d/fotos/') ? r + '?v=' + V : r);
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
const guardados = async () => new Set((await (await caches.open(CAJA)).keys()).map(q => q.url)), falta = async () => { const ya = await guardados(); return Object.keys(LISTA).filter(r => !ya.has(encodeURI(clave(r)))); };
const guarda = async (r, res) => {
  const b = await res.arrayBuffer(); if (await huella(b) !== LISTA[r]) return false;
  await (await caches.open(CAJA)).put(clave(r), new Response(b, { headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream' } })); return true;
};
/* Primero, la dirección que ya usa la página (casi siempre está en la memoria del navegador); si lo que llega no es de esta versión, otra que nadie haya guardado. */
const baja = async r => {
  if (await (await caches.open(CAJA)).match(clave(r))) return;
  for (const [u, o] of [[sellada(r), {}], [r + '?h=' + LISTA[r], { cache: 'reload' }]]) { const x = await fetch(BASE + u, o); if (x.ok && await guarda(r, x)) return; }
  throw Error('no llega entero: ' + r);
};
/* Una versión se prepara entera o no se prepara: lo imprescindible, lo que la página ha dicho que usa este niño (su idioma, su personaje) y todo lo que ya estaba guardado de la anterior. */
const prepara = async () => {
  const suyo = await caches.open('rapi-suyo').then(c => c.match(PIE + 'suyo')).then(x => (x ? x.json() : [])).catch(() => []);
  const antes = [...await guardados()].map(u => decodeURI(u.slice(PIE.length)).replace(/^\w+\//, '')), l = [...new Set([...NUCLEO, ...suyo, ...antes])].filter(r => LISTA[r]);
  await Promise.all([0, 1, 2, 3].map(async () => { while (l.length) await baja(l.shift()); }));
  if (!self.registration.active) await self.skipWaiting(); // la primera vez no hay nada que cambiar en mitad de un juego
};
self.addEventListener('install', e => e.waitUntil(prepara()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CAJA), si = new Set(Object.keys(LISTA).map(r => encodeURI(clave(r)))); for (const q of await c.keys()) if (!si.has(q.url)) await c.delete(q);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  const m = e.data, di = x => e.ports[0].postMessage(x); if (m === 'pasa') self.skipWaiting();
  else if (m === 'falta') e.waitUntil(falta().then(f => di({ v: V, total: Object.keys(LISTA), falta: f }), () => di(null)));
  else if (m?.baja) e.waitUntil((LISTA[m.baja] ? baja(m.baja) : Promise.reject()).then(() => di(true), () => di(false)));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE) || u.searchParams.has('sinsw')) return;
  const r = decodeURIComponent(u.href.slice(BASE.length).split(/[?#]/)[0]) || 'index.html', v = u.searchParams.get('v'); if (!LISTA[r]) return;
  e.respondWith((async () => {
    const ya = await caches.open(CAJA).then(c => c.match(clave(r))).catch(() => null);
    if (v && v !== V) return fetch(e.request).catch(x => { if (ya) return ya; throw x; }); // la página es de otra versión: que siga con la suya
    if (ya) return ya;
    const x = await fetch(e.request.mode === 'navigate' ? BASE + r : e.request); if (x.ok) e.waitUntil(guarda(r, x.clone()).catch(() => {})); return x;
  })());
});
