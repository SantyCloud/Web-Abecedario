import { M } from './motor.js';
/* Trae por adelantado, de uno en uno y sin estorbar, lo que el niño va a ver enseguida: así no espera entre pantallas.
   Si algo falla no pasa nada: se pedirá cuando haga falta. */
const descansa = () => new Promise(ok => (globalThis.requestIdleCallback || (f => setTimeout(f, 120)))(ok, { timeout: 1500 }));
let hechas = new Set(), va = false;
const lista = () => {
  const J = globalThis.J, sig = J.siguiente?.() || 'a', p = J.E?.puesto || {}, q = ['abc', 'ropa', 'cosas', 'borron', 'dinos/' + sig];
  if (p.personaje && p.personaje !== 'rapi') q.unshift('heroe-' + p.personaje);
  q.push('squishies/' + sig, ...[1, 2, 3, 4, 5].map(n => 'squishies/mochi' + n), 'ropa2', 'trofeos'); return q;
};
export async function adelanta() {
  if (va || navigator.connection?.saveData) return; va = true;
  try { for (const n of lista()) { if (hechas.has(n)) continue; await descansa(); if (document.hidden || !M.activa) break; try { await M.trae(n); } catch {} hechas.add(n); } } finally { va = false; }
}
/* Al poco de abrir y después de cada pantalla (la letra siguiente cambia al rescatar un dino). */
export const vigila = () => { setTimeout(adelanta, 2500); setInterval(() => { if (M.activa && !document.hidden) adelanta(); }, 20000); };
