import { M } from './motor.js';
import { porPartes } from './piezas.js';
import * as mapa from './guiones/mapa.js'; import * as premios from './guiones/premios.js'; import * as carrera from './guiones/carrera.js'; import * as trazo from './guiones/trazo.js'; import * as duelo from './guiones/duelo.js'; import * as elige from './guiones/elige.js'; import { rotulo } from './guiones/titulo.js';
/* Trae y prepara por adelantado, de uno en uno y sin estorbar, lo que el niño va a ver enseguida: así ninguna pantalla se para al abrirse.
   Si algo falla no pasa nada: se pedirá cuando haga falta. */
const rica = globalThis.requestIdleCallback; // Safari no la tiene: allí, justo después de pintar cada cuadro
/* espera un hueco y dice cuántos milisegundos se pueden gastar en él */
const hueco = () => new Promise(ok => rica ? rica(d => ok(d.didTimeout ? 5 : Math.min(9, Math.max(2, d.timeRemaining()))), { timeout: 80 }) : requestAnimationFrame(t => setTimeout(() => ok(Math.max(1.5, Math.min(5, 12 - (performance.now() - t)))), 0))); // sin ella, lo que quede del cuadro
/* tampoco mientras se corre (un guion con «corre: true»): ahí un cuadro perdido se ve, y lo que falte puede esperar medio minuto */
const corren = () => { for (const g of M.vivos.values()) if (g.corre) return true; return false; };
const parado = () => document.hidden || !M.activa || M.perdido || corren() || globalThis.J?.enPausa?.();
const libre = async () => { let ms = await hueco(); while (parado() || M.enObras()) { await new Promise(ok => setTimeout(ok, parado() ? 500 : 60)); ms = await hueco(); } /* primero, la pantalla que se está abriendo */ return performance.now() + ms; };
/* acaba un trabajo a ratos sueltos */
async function haz(t) { while (!t.hecho) { const fin = await libre(); do t.poco(M); while (!t.hecho && performance.now() < fin); } return t.ya(); }
/* Compilar ocupa la gráfica: primero se deja que calidad.js cronometre la portada (con un tope, por si no lo hace) */
let empezo = 0; const medido = () => { const V = M.vigila; empezo ||= performance.now(); return !V || V.fijo || V.ms || performance.now() - empezo > 6000; };
/* Deja listos los programas de unas piezas: se mandan compilar pocos cada vez y se estrenan cuando la gráfica los tiene. */
async function compila(...l) {
  while (!medido()) await new Promise(ok => setTimeout(ok, 100)); const mallas = [], s = new Set(); for (const o of l) o.traverse(q => { if (q.material) mallas.push(q); });
  while (mallas.length) { const fin = await libre(); do for (const p of M.compila(mallas.splice(0, 1))) s.add(p); while (mallas.length && performance.now() < fin); } await estrena(s);
}
async function estrena(s) { const tope = performance.now() + 9000; while (s.size && performance.now() < tope) { await libre(); for (const p of s) if (M.estrena(p)) { s.delete(p); break; } } }

/* ---------- archivos ---------- */
let hechas = new Set(), va = false;
const lista = () => {
  const J = globalThis.J, sig = J.siguiente?.() || 'a', p = J.E?.puesto || {}, q = ['abc', 'dinos/' + (J.fig?.(sig) || sig), 'squishies/' + (J.archivoSq?.(sig) || sig), 'cosas', 'ropa'];
  if (p.personaje && p.personaje !== 'rapi') q.unshift('heroe-' + p.personaje);
  if (J.E?.conocido) q.push('borron'); else q.unshift('borron'); // la primera vez, el cuento sale nada más tocar «jugar»
  q.push(...[1, 2, 3, 4, 5].map(n => 'squishies/mochi' + n), 'ropa2', 'trofeos'); return q;
};
const trae = async l => { for (const n of l) { if (hechas.has(n)) continue; await libre(); try { await M.trae(n); } catch {} hechas.add(n); } };

/* ---------- piezas, figuras y programas ---------- */
/* Cada paso se da una vez por ambiente y clase de material (los sencillos son otros programas). Primero lo del mapa y la lección siguiente, y al final lo que tarda más en llegar. */
const dados = new Set(); let turno = 0; // al cambiar de ambiente se tira lo guardado (cada guion lo suyo, con alTema): hay que darlos otra vez, también a la vuelta
const una = async (clave, f) => { const k = M.tema + !!M.sencilla + '|' + clave; if (dados.has(k)) return; dados.add(k); try { await f(); } catch (e) { console.warn('Sin preparar', clave, e); } };
const figura = (tipo, par, clave = tipo) => una(clave, async () => { await libre(); const x = await M.prepara(tipo, par); if (!x) return; try { await compila(x.o); await M.pintaYa(x.o); } finally { x.guarda(); } });
const piezas = (clave, x) => una(clave, async () => { for (const t of x.previas(M)) await haz(t); if (!x.ensaya) return; const l = await x.ensaya(M); await compila(...l); for (const o of l) if (!o.parent) await M.pintaYa(o); });
async function prepara() {
  const J = globalThis.J, sig = J.siguiente?.() || 'a', L = J.L[sig], n = L?.mundo ?? 0, mio = ++turno, sigue = () => mio === turno, color = J.GLOTON[n]; // el del glotón de ese mundo (js/nucleo.js)
  await piezas('mapa' + n, mapa);
  const w = await haz(M.haceMundo(n)); if (!sigue()) return; await una('mundo' + n, () => compila(w.g, w.lejos));
  await piezas('trazo', trazo); for (const [t, p, k] of [['pregunta', 'voz'], ['bola', 'a|#ff6b4a'], ['huevo', sig + '|0', 'huevo'], ['dino', sig, 'dino' + sig], ['borron', 'burlon|1.00|' + (J.mundos[n].disfraz || ''), 'borron' + n], ['gloton', color], ['plato', '0'], ['cartel', 'A|a'], ['tablero', ''], ['casilla', ''], ['globo', 'a|#7a4dff|globo'], ['marcador', 'A'], ['naipe', 'm|m'], ['rayito', '']]) { if (!sigue()) return; await figura(t, p, k); }
  await piezas('premios', premios); await piezas('carrera', carrera); await piezas('duelo', duelo);
  for (const [t, p] of [['regalo', '2'], ['popit', J.moldes[n] + '|v'], ['squishy', 'mochi1|rosa|a'], ['carril', '']]) { if (!sigue()) return; await figura(t, p); }
  await piezas('elige', elige);
}
/* En cuanto la portada tiene lo suyo, y después cada poco (la letra siguiente cambia al rescatar un dino). */
let ultima = '';
export async function adelanta() {
  const ahorra = navigator.connection?.saveData, c = [M.tema, !!M.sencilla, globalThis.J?.siguiente?.() || 'a', ahorra].join(); if (va || c === ultima) return; va = true;
  try { const l = lista(); if (!ahorra) await trae(l.slice(0, 4)); const p = prepara(); if (!ahorra) await trae(l); await p; ultima = M.adelantado = c; } catch (e) { console.warn('Sin adelantar', e); } finally { va = false; }
}
export const vigila = () => { M.alTema.push(() => dados.clear()); M.trae(rotulo()).catch(() => {}).then(() => setTimeout(adelanta, 800)); setInterval(() => { if (!parado()) adelanta(); }, 5000); };
