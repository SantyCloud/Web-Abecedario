/* APAGADO de emergencia del guardado sin internet. Se publica en lugar de sw.js (con ese nombre): borra lo guardado, se quita y deja el juego como si nunca hubiera estado.
   Lo escribe solo tools/sella.mjs si en js/aparato.js se pone SIN_RED = false. A quien no lo tuviera no le hace nada: nadie lo registra. El progreso del niño está en otro sitio y no se toca. */
const zz = ms => new Promise(ok => setTimeout(ok, ms));
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.race([caches.keys().then(l => Promise.all(l.map(k => k.startsWith('rapi-') && caches.delete(k)))).catch(() => {}), zz(5000)]);
  await self.clients.claim(); const l = await self.clients.matchAll({ type: 'window' }); await self.registration.unregister();
  /* La página que funciona contesta: se recarga ella cuando nadie esté jugando (js/aparato.js). La que no contesta está rota: se recarga desde aquí. */
  await Promise.all(l.map(async c => {
    const { port1, port2 } = new MessageChannel(), vive = new Promise(ok => { port1.onmessage = () => ok(true); }); c.postMessage('vive', [port2]);
    if (!await Promise.race([vive, zz(3000)])) await c.navigate?.(c.url)?.catch(() => {});
  }));
})()));
