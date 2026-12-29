/* Guarda el juego en el aparato para poder jugar sin internet. Lo escribe tools/sella.mjs a partir de tools/sw-molde.js: no se toca a mano.
   Cada archivo se guarda con la huella de su contenido en la dirección: al cambiar de versión solo baja lo que cambió, y nunca se mezclan dos versiones.
   La página (js/aparato.js) decide cuándo se cambia de versión y va pidiendo lo que falta. El progreso del niño no pasa por aquí. */
const V = '__V__', LISTA = __LISTA__, NUCLEO = __NUCLEO__; // LISTA: archivo → huella; NUCLEO: sin esto no se puede empezar
const CAJA = 'rapi-archivos', BASE = self.registration.scope, PIE = BASE + '@/';
const clave = r => PIE + LISTA[r] + '/' + r, sellada = r => (/^(css|js|3d|audio)\//.test(r) && !r.startsWith('3d/fotos/') ? r + '?v=' + V : r);
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
const guardados = async () => new Set((await (await caches.open(CAJA)).keys()).map(q => q.url)), falta = async () => { const ya = await guardados(); return Object.keys(LISTA).filter(r => !ya.has(encodeURI(clave(r)))); };
const mete = async (r, b, res) => (await caches.open(CAJA)).put(clave(r), new Response(b, { headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream' } }));
const guarda = async (r, res) => { const b = await res.arrayBuffer(); if (await huella(b) !== LISTA[r]) return false; await mete(r, b, res); return true; };
/* Primero, la dirección que ya usa la página (casi siempre está en la memoria del navegador); si lo que llega no es de esta versión, otra que nadie haya guardado. */
const baja = async r => {
  if (await (await caches.open(CAJA)).match(clave(r))) return;
  for (const [u, o] of [[sellada(r), {}], [r + '?h=' + LISTA[r], { cache: 'reload' }]]) { // la que no empieza a llegar en medio minuto se da por perdida: una colgada no para a las demás
    const x = await Promise.race([fetch(BASE + u, { ...o, priority: 'low' }), new Promise((_, no) => setTimeout(() => no(Error('no contesta')), 3e4))]).catch(() => null); if (x?.ok && await guarda(r, x)) return;
  }
  throw Error('no llega entero: ' + r);
};
/* Una versión se prepara entera o no se prepara: lo imprescindible, lo que la página ha dicho que usa este niño (su idioma, su personaje), todo lo que ya estaba guardado de la anterior y, de
   cada idioma que estaba entero, también lo que se haya añadido (todo-es y todo-en traen el patrón de lo que NO es suyo). De uno en uno: puede estar abriendo una letra con la misma red. */
const prepara = async () => {
  const [suyo, ...enteros] = await Promise.all(['suyo', 'todo-es', 'todo-en'].map(k => caches.open('rapi-suyo').then(c => c.match(PIE + k)).then(x => (x ? x.json() : [])).catch(() => [])));
  const antes = [...await guardados()].map(u => decodeURI(u.slice(PIE.length)).replace(/^\w+\//, '')), todo = enteros.flat().flatMap(p => Object.keys(LISTA).filter(r => !RegExp(p).test(r)));
  for (const r of new Set([...NUCLEO, ...suyo, ...antes, ...todo])) if (LISTA[r]) await baja(r);
  if (!self.registration.active) await self.skipWaiting(); // la primera vez no hay nada que cambiar en mitad de un juego
};
self.addEventListener('install', e => e.waitUntil(prepara().catch(async f => { // si no cabe, la página lo sabe y le hace sitio (js/aparato.js)
  if (f?.name === 'QuotaExceededError') for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage('lleno'); throw f;
})));
const barre = async () => { if (self.registration.installing) return; /* otra más nueva ya está guardando lo suyo: barrerá ella */ const c = await caches.open(CAJA), si = new Set(Object.keys(LISTA).map(r => encodeURI(clave(r)))); for (const q of await c.keys()) if (!si.has(q.url)) await c.delete(q); };
self.addEventListener('activate', e => e.waitUntil(Promise.all([self.clients.claim(), Promise.race([barre().catch(() => {}), new Promise(ok => setTimeout(ok, 5000))])]))); // mientras tanto la página espera: barrer nunca la deja parada
self.addEventListener('message', e => {
  const m = e.data, di = x => e.ports[0].postMessage(x); if (m === 'pasa') self.skipWaiting(); else if (m === 'quien') di(V);
  else if (m === 'falta') e.waitUntil(falta().then(f => di({ v: V, total: Object.keys(LISTA), falta: f }), () => di(null)));
  else if (m?.baja) e.waitUntil((LISTA[m.baja] ? baja(m.baja) : Promise.reject()).then(() => di(true), () => di(false)));
});
/* Por si el navegador tarda en decir qué hay guardado, o no contesta: no se le espera para siempre. Se pide también a la red y vale lo primero que llegue, siempre que lo de la red
   sea de esta versión (acaba de publicarse otra, por ejemplo): si no lo es, se espera a lo guardado, y solo si no lo hay se da lo que haya. */
let paciencia = 4000;
const busca = r => caches.open(CAJA).then(c => c.match(clave(r))).catch(() => null);
const pronto = (p, ms) => new Promise(ok => { const t = setTimeout(() => { paciencia = 500; ok(null); }, ms); p.then(x => { clearTimeout(t); ok(x); }); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE) || u.searchParams.has('sinsw')) return;
  const r = decodeURIComponent(u.href.slice(BASE.length).split(/[?#]/)[0]) || 'index.html', v = u.searchParams.get('v'), ajena = v && v !== V; if (!LISTA[r]) return; // ajena: la página es de otra versión, que siga con la suya
  e.respondWith((async () => {
    const de = busca(r), ya = ajena ? null : await pronto(de, paciencia); if (ya) return ya;
    const red = fetch(e.request.mode === 'navigate' ? BASE + r : e.request);
    const buena = red.then(async x => {
      if (!x.ok) return null; if (ajena) return x; const b = await x.clone().arrayBuffer(); if (await huella(b) !== LISTA[r]) return null;
      try { e.waitUntil(mete(r, b, x).catch(() => {})); } catch {} return x; // sin esperar a que se guarde
    }).catch(() => null);
    return await Promise.race([ajena ? buena.then(x => x || de) : de.then(y => y || buena), buena.then(x => x || pronto(de, 15000))]) || red;
  })());
});
