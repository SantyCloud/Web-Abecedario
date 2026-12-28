/* APAGADO de emergencia del guardado sin internet. Se publica en lugar de sw.js (con ese nombre): borra lo guardado, se quita y vuelve a abrir el juego desde internet.
   Lo escribe solo tools/sella.mjs si en js/aparato.js se pone SIN_RED = false y ya había un sw.js publicado. El progreso del niño está en otro sitio y no se toca. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('rapi-')) await caches.delete(k);
  await self.clients.claim(); const l = await self.clients.matchAll({ type: 'window' }); await self.registration.unregister();
  for (const c of l) c.navigate?.(c.url).catch(() => {});
})()));
