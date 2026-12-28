import { M } from './motor.js';
import * as mapa from './guiones/mapa.js'; import * as premios from './guiones/premios.js'; import * as carrera from './guiones/carrera.js'; import * as dinos from './figuras/dinos.js';
/* Trae por adelantado, de uno en uno y sin estorbar, lo que el niño va a ver enseguida: así no espera entre pantallas.
   Si algo falla no pasa nada: se pedirá cuando haga falta. */
const descansa = () => new Promise(ok => (globalThis.requestIdleCallback || (f => setTimeout(f, 120)))(ok, { timeout: 1500 }));
let hechas = new Set(), va = false;
const lista = () => {
  const J = globalThis.J, sig = J.siguiente?.() || 'a', p = J.E?.puesto || {}, q = ['abc', 'dinos/' + sig, 'squishies/' + sig, 'cosas', 'ropa'];
  if (p.personaje && p.personaje !== 'rapi') q.unshift('heroe-' + p.personaje);
  if (J.E?.conocido) q.push('borron'); else q.unshift('borron'); // la primera vez, el cuento sale nada más tocar «jugar»
  q.push(...[1, 2, 3, 4, 5].map(n => 'squishies/mochi' + n), 'ropa2', 'trofeos'); return q;
};
export async function adelanta() {
  if (va || navigator.connection?.saveData) return; va = true;
  try { for (const n of lista()) { if (hechas.has(n)) continue; await descansa(); if (document.hidden || !M.activa) break; try { await M.trae(n); } catch {} hechas.add(n); } } finally { va = false; }
}
/* La primera vez que se pinta un material el juego da un tirón, y sería justo al entrar en una pantalla. Se preparan antes, de uno en uno y
   con la portada o el mapa quietos: primero los del mapa y, con todo descargado, los de los premios y la carrera. */
const listos = new Set(), ensayos = [];
async function ensaya(...l) {
  for (const x of l) { const k = l.indexOf(x) + M.tema + l.length; if (listos.has(k)) continue; listos.add(k); try { for (const o of await x.ensaya(M)) { await descansa(); if (document.hidden || !M.activa || M.perdido) return; ensayos.push(o); M.r.compile(o, M.cam, M.E); } } catch (e) { console.warn('Sin ensayo', e); } }
}
/* En cuanto la portada tiene lo suyo, y después cada poco (la letra siguiente cambia al rescatar un dino). */
export const vigila = () => { M.trae('letras').catch(() => {}).then(() => setTimeout(async () => { ensaya(mapa); await adelanta(); ensaya(dinos, premios, carrera); }, 800)); setInterval(() => { if (M.activa && !document.hidden) adelanta(); }, 20000); };
