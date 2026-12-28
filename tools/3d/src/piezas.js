import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T, mergeGeometries, mergeVertices, RoundedBoxGeometry };
/* Piezas y siembra comunes a todos los mundos. Todo se coloca en un camino recto: s = a lo largo, c = a lo ancho
   (c negativo es el fondo, c positivo viene hacia la cámara). El camino avanza y se repite cada LARGO unidades. */
export const LARGO = 48, TAU = Math.PI * 2, suave = T.MathUtils.smoothstep;
let semilla = 7; export const siembraAzar = n => { semilla = n; };
export const az = (a = 1, b) => { semilla = (semilla * 16807) % 2147483647; const r = semilla / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const elige = l => l[Math.floor(az(l.length))];
export const C = c => new T.Color(c), mez = (a, b, t) => a.clone().lerp(b, T.MathUtils.clamp(t, 0, 1));
/* ---- geometría con color y viento por vértice ---- */
export class Pieza { constructor() { this.p = []; this.n = []; this.c = []; this.v = []; this.i = []; }
  vert(p, n, c, v = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.v.push(v); return this.v.length - 1; }
  geo() { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['viento', this.v, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; } }
export const tinta = (g, f, v = () => 0) => { g = g.index ? g : g; const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), w = new Float32Array(p.count), P = new T.Vector3(), N = new T.Vector3(); for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); const q = f(P, N); c.set([q.r, q.g, q.b], i * 3); w[i] = v(P); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('viento', new T.BufferAttribute(w, 1)); g.deleteAttribute('uv'); return g; };
/* hoja curva con nervio y pliegue; M la coloca */
export function hoja(P, M, { l, a, cae = 1, pliegue = .3, n = 7, base, punta, nervio, viento = 1, forma = .75, m = 2 }) {
  const b0 = P.v.length, N = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3(), q = new T.Vector3(); let y = 0, z = 0;
  for (let i = 0; i <= n; i++) { const t = i / n, g = cae * t * t * .9 + cae * .25 * t; if (i) { z += l / n * Math.cos(g); y -= l / n * Math.sin(g); } const w = a * Math.pow(Math.sin(Math.PI * Math.min(.995, Math.pow(t, forma) * .97 + .03)), .8);
    for (let j = -m; j <= m; j++) { const x = j / m, h = Math.abs(x) * pliegue * w; v.set(x * w, y + h * Math.cos(g), z + h * Math.sin(g)).applyMatrix4(M); q.set(-Math.sign(x) * pliegue * (x ? 1 : 0), Math.cos(g), Math.sin(g)).normalize().applyMatrix3(N).normalize(); const c = mez(base, punta, t * .8 + Math.abs(x) * .25); if (!j) c.lerp(nervio, .75); P.vert(v, q, c, viento * t * t); } }
  const k = 2 * m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * m; j++) { const o = b0 + i * k + j; P.i.push(o, o + k, o + 1, o + 1, o + k, o + k + 1); }
}
export const mat4 = (x, y, z, ry = 0, rx = 0, rz = 0, e = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(e, e, e));
/* copa mullida: hojas sueltas sobre una bola, con la normal de la bola para que la luz sea suave */
export function copa(P, x, y, z, r, cuantas, osc, cla) { { const g = new T.IcosahedronGeometry(r * .84, 2), p = g.attributes.position, b = P.v.length, w = new T.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i); const m = w.clone().normalize(); P.vert(w.set(w.x + x, w.y * .86 + y, w.z + z), m, mez(osc, cla, .12 + m.y * .3).multiplyScalar(.8), .1); P.i.push(b + i); } } const u = new T.Vector3(), n = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), arr = new T.Vector3(0, 0, 1);
  for (let k = 0; k < cuantas; k++) { const h = 1 - 2 * (k + .5) / cuantas, a = k * 2.39996 + az(.5), d = Math.sqrt(1 - h * h); n.set(Math.cos(a) * d, h, Math.sin(a) * d); if (h < -.72) continue; const e = r * az(.86, 1.06), t = Math.min(r * az(.26, .38), az(.26, .36)); u.copy(n).multiplyScalar(e); q.setFromUnitVectors(arr, n).multiply(new T.Quaternion().setFromAxisAngle(arr, az(TAU))); const c = mez(osc, cla, .5 + h * .55 + az(-.16, .16)), b = P.v.length;
    for (const [px, py, pz, s] of [[0, -.95, -.34, .72], [.40, -.45, -.10, .9], [.50, .15, -.02, 1], [0, 1, -.34, 1.15], [-.50, .15, -.02, 1], [-.40, -.45, -.10, .9], [0, .0, .13, 1.06]]) { v.set(px * t, py * t, pz * t).applyQuaternion(q).add(u); const m = v.clone().normalize().lerp(n, .5).normalize(); P.vert(v.set(v.x + x, v.y * .86 + y, v.z + z), m, c.clone().multiplyScalar(s), .25); }
    for (let i = 0; i < 6; i++) P.i.push(b + 6, b + i, b + (i + 1) % 6); } }
