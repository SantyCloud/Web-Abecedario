import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T, mergeGeometries, mergeVertices, RoundedBoxGeometry };
/* Piezas y siembra comunes a todos los mundos. Todo se coloca en un camino recto: s = a lo largo, c = a lo ancho
   (c negativo es el fondo, c positivo viene hacia la cámara). El camino avanza y se repite cada LARGO unidades. */
export const LARGO = 48, TAU = Math.PI * 2, suave = T.MathUtils.smoothstep;
let semilla = 7; export const siembraAzar = n => { semilla = n; };
export const az = (a = 1, b) => { semilla = (semilla * 16807) % 2147483647; const r = semilla / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
/* hace algo con el azar sin gastar la tirada común (versiones sencillas de una pieza) */
export const aparte = f => { const s = semilla, r = f(); semilla = s; return r; };
export const elige = l => l[Math.floor(az(l.length))];
/* Un trabajo largo, por partes: f es una function* y cada yield, un buen sitio para dejarlo y seguir luego. Se hace una sola vez.
   ya(…) lo acaba ahora mismo, si falta algo, y lo da · poco(…) hace el trozo siguiente y dice si ya está · olvida() para hacerlo de nuevo.
   Cada trabajo lleva su propio azar: sale igual hecho de un tirón que a ratos. */
export const porPartes = f => { let it = null, sale, hecho = false, s = 7;
  const w = { get hecho() { return hecho; }, poco(...a) { if (hecho) return true; const antes = semilla; if (it) semilla = s; try { const r = (it ||= f(...a)).next(); if (r.done) { sale = r.value; hecho = true; it = null; } } catch (e) { it = null; throw e; } finally { s = semilla; semilla = antes; } return hecho; },
    ya(...a) { while (!hecho) w.poco(...a); return sale; }, olvida() { const v = hecho ? sale : null; it = null; hecho = false; sale = undefined; return v; } }; return w; };
/* suelta el hilo un momento (para que se pinte o se atienda un toque) y sigue enseguida */
const puerta = new MessageChannel(), esperan = []; puerta.port1.onmessage = () => esperan.shift()?.(); puerta.port1.unref?.();
export const cede = () => new Promise(ok => { esperan.push(ok); puerta.port2.postMessage(0); });
/* varias cosas de las que se guardan al pedirlas la primera vez, de una en una */
export const deUnaEnUna = (...l) => porPartes(function* (...a) { for (const f of l) { f(...a); yield; } });
/* una function* de corrido, hasta el final */
export const deUna = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export const C = c => new T.Color(c), mez = (a, b, t) => a.clone().lerp(b, T.MathUtils.clamp(t, 0, 1));
/* Copias que cambian en cada cuadro: manda a la gráfica solo las «count» que hay, no la lista entera. Si no hay ninguna, nada (y el motor no la pinta): no hace falta
   esconderla, y escondida no se prepararía su programa antes de que salga. */
const manda = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
export const sube = o => { if (o.count) { manda(o.instanceMatrix, o.count); if (o.instanceColor) manda(o.instanceColor, o.count); } };
/* ---- geometría con color y viento por vértice ---- */
export class Pieza { constructor() { this.p = []; this.n = []; this.c = []; this.v = []; this.i = []; }
  vert(p, n, c, v = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.v.push(v); return this.v.length - 1; }
  geo() { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['viento', this.v, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; } }
export const tinta = (g, f, v = () => 0) => { g = g.index ? g : g; const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), w = new Float32Array(p.count), P = new T.Vector3(), N = new T.Vector3(); for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); const q = f(P, N); c.set([q.r, q.g, q.b], i * 3); w[i] = v(P); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('viento', new T.BufferAttribute(w, 1)); g.deleteAttribute('uv'); return g; };
/* hoja curva con nervio y pliegue; M la coloca. plana: una cinta que acaba en punta, misma silueta con menos de la mitad de triángulos (briznas, hojitas) */
export function hoja(P, M, { l, a, cae = 1, pliegue = .3, n = 7, base, punta, nervio, viento = 1, forma = .75, m = 2, plana = false }) {
  const b0 = P.v.length, N = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3(), q = new T.Vector3(); let y = 0, z = 0;
  for (let i = 0; i <= n; i++) { const t = i / n, g = cae * t * t * .9 + cae * .25 * t; if (i) { z += l / n * Math.cos(g); y -= l / n * Math.sin(g); } const w = a * Math.pow(Math.sin(Math.PI * Math.min(.995, Math.pow(t, forma) * .97 + .03)), .8);
    if (plana) { q.set(0, Math.cos(g), Math.sin(g)).applyMatrix3(N).normalize(); const c = mez(base, punta, t * .8 + .12).lerp(nervio, .3); for (const x of i < n ? [-1, 1] : [0]) P.vert(v.set(x * w, y, z).applyMatrix4(M), q, c, viento * t * t); continue; }
    for (let j = -m; j <= m; j++) { const x = j / m, h = Math.abs(x) * pliegue * w; v.set(x * w, y + h * Math.cos(g), z + h * Math.sin(g)).applyMatrix4(M); q.set(-Math.sign(x) * pliegue * (x ? 1 : 0), Math.cos(g), Math.sin(g)).normalize().applyMatrix3(N).normalize(); const c = mez(base, punta, t * .8 + Math.abs(x) * .25); if (!j) c.lerp(nervio, .75); P.vert(v, q, c, viento * t * t); } }
  if (plana) { for (let i = 0; i < n; i++) { const o = b0 + i * 2; P.i.push(o, o + 2, o + 1); if (i < n - 1) P.i.push(o + 1, o + 2, o + 3); } return; }
  const k = 2 * m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * m; j++) { const o = b0 + i * k + j; P.i.push(o, o + k, o + 1, o + 1, o + k, o + k + 1); }
}
export const mat4 = (x, y, z, ry = 0, rx = 0, rz = 0, e = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(e, e, e));
/* copa mullida: hojas sueltas sobre una bola, con la normal de la bola para que la luz sea suave.
   fino: 2 = de cerca (hoja con nervio en relieve) · 1 = a media distancia (misma silueta) · 0 = lejana · -1 = solo para dar sombra.
   vecinas: [[x, y, z, r]…] otras bolas de la misma planta: lo que queda dentro de ellas no se hace. h0: hasta dónde baja (-1..1) */
const HOJAS = { 2: [[[0, -.95, -.34, .72], [.40, -.45, -.10, .9], [.50, .15, -.02, 1], [0, 1, -.34, 1.15], [-.50, .15, -.02, 1], [-.40, -.45, -.10, .9], [0, .0, .13, 1.06]], [6, 0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0]],
  1: [[[0, -.95, -.30, .74], [.40, -.45, -.06, .92], [.50, .15, .03, 1.03], [0, 1, -.30, 1.15], [-.50, .15, .03, 1.03], [-.40, -.45, -.06, .92]], [0, 1, 5, 1, 2, 5, 5, 2, 4, 2, 3, 4]], 0: [[[-.30, -.80, -.2, .8], [.30, -.80, -.2, .8], [.52, .12, .02, 1.03], [0, 1, -.30, 1.15], [-.52, .12, .02, 1.03]], [0, 1, 2, 0, 2, 4, 2, 3, 4]], [-1]: [[[0, -.95, -.2, 1], [.5, .1, 0, 1], [0, 1, -.3, 1], [-.5, .1, 0, 1]], [0, 1, 3, 1, 2, 3]] };
export function copa(P, x, y, z, r, cuantas, osc, cla, { fino = 2, vecinas = [], h0 = -.72 } = {}) {
  const dentro = (a, b, c, k) => vecinas.some(([X, Y, Z, R]) => (X !== x || Y !== y || Z !== z) && Math.hypot(a - X, (b - Y) / .86, c - Z) < R * k), u = new T.Vector3(), n = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), arr = new T.Vector3(0, 0, 1);
  { const g = new T.IcosahedronGeometry(r * .84, fino > 1 ? 2 : 1), p = g.attributes.position, w = [0, 1, 2].map(() => new T.Vector3()); for (let i = 0; i < p.count; i += 3) { w.forEach((a, j) => a.fromBufferAttribute(p, i + j)); if (w.every(a => a.y < (h0 - .3) * r || dentro(a.x + x, a.y * .86 + y, a.z + z, .8))) continue; for (const a of w) { const m = a.clone().normalize(); P.i.push(P.vert(a.set(a.x + x, a.y * .86 + y, a.z + z), m, mez(osc, cla, .12 + m.y * .3).multiplyScalar(.8), .1)); } } }
  const [pts, tri] = HOJAS[fino];
  for (let k = 0; k < cuantas; k++) { const h = 1 - 2 * (k + .5) / cuantas, a = k * 2.39996 + az(.5), d = Math.sqrt(1 - h * h); n.set(Math.cos(a) * d, h, Math.sin(a) * d); if (h < -.72) continue; const e = r * az(.86, 1.06), t = Math.min(r * az(.26, .38), az(.26, .36)); u.copy(n).multiplyScalar(e); q.setFromUnitVectors(arr, n).multiply(new T.Quaternion().setFromAxisAngle(arr, az(TAU))); const c = mez(osc, cla, .5 + h * .55 + az(-.16, .16)), b = P.v.length;
    if (h < h0 || dentro(u.x + x, u.y * .86 + y, u.z + z, .84)) continue;
    for (const [px, py, pz, s] of pts) { v.set(px * t, py * t, pz * t).applyQuaternion(q).add(u); const m = v.clone().normalize().lerp(n, .5).normalize(); P.vert(v.set(v.x + x, v.y * .86 + y, v.z + z), m, c.clone().multiplyScalar(s), .25); }
    for (const i of tri) P.i.push(b + i); } }
/* varias copas juntas: [[x, y, z, r]…]; cuantas(r) hojas en cada una */
export const copas = (P, l, cuantas, osc, cla, o) => { for (const [x, y, z, r] of l) copa(P, x, y, z, r, cuantas(r), osc, cla, { ...o, vecinas: l }); };
