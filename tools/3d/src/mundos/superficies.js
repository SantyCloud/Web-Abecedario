import { T, mergeGeometries, TAU, az, C, mez, Pieza, tinta, hoja, mat4 } from '../piezas.js';
import { deFrente, sinDentro } from './aligera.js';
/* Formas redondas de juguete con color por vértice, para los mundos: superficies paramétricas, tubos con punta redonda, bolas.
   color(u, v, p, n) pinta suave; celda(i, j) pinta cada cuadrito de un color liso, para franjas bien nítidas. */
const NO = () => 0;
// nn debe seguir el sentido de avance (u × v); si miran hacia dentro se les da la vuelta
function malla(nu, nv, pp, nn, { color, celda, viento = NO }) {
  const P = new Pieza(), k = nv + 1, cen = new T.Vector3(); for (const p of pp) cen.addScaledVector(p, 1 / pp.length);
  let f = 0; const q = new T.Vector3(); pp.forEach((p, i) => { f += q.subVectors(p, cen).dot(nn[i]); }); const rev = f < 0; if (rev) nn.forEach(n => n.negate());
  const cara = (a, b, c, d) => rev ? P.i.push(a, c, b, b, c, d) : P.i.push(a, b, c, b, d, c);
  if (celda) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const c = celda(i, j), o = [i * k + j, (i + 1) * k + j, i * k + j + 1, (i + 1) * k + j + 1].map(x => P.vert(pp[x], nn[x], c, viento(pp[x]))); cara(...o); } }
  else { for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const x = i * k + j; P.vert(pp[x], nn[x], color(i / nu, j / nv, pp[x], nn[x]), viento(pp[x])); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * k + j; cara(o, o + k, o + 1, o + k + 1); } }
  return P.geo();
}
/* pos(u, v) → [x, y, z] con u, v de 0 a 1 */
export function superficie({ nu, nv, pos, ...o }) {
  const pp = [], nn = [], V = (u, v) => new T.Vector3(...pos(u, v)), h = 2e-3, lim = x => Math.min(1, Math.max(0, x)), cruz = (u, v) => V(lim(u + h), v).sub(V(lim(u - h), v)).cross(V(u, lim(v + h)).sub(V(u, lim(v - h))));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; pp.push(V(u, v)); let n = cruz(u, v); if (n.length() < 2e-8) n = cruz(u, v < .5 ? v + .02 : v - .02); if (n.length() < 2e-8) n = cruz(u < .5 ? u + .02 : u - .02, v); if (n.length() < 2e-8) n = cruz(u < .5 ? u + .02 : u - .02, v < .5 ? v + .02 : v - .02); /* una normal de largo 0 sale como un punto negro en el iPhone */ nn.push(n.normalize()); }
  return malla(nu, nv, pp, nn, o);
}
/* tubo a lo largo de unos puntos, con las dos puntas redondas. r: número o función de t (0..1); giro: vueltas de las franjas; tapa: anillos de cada punta, o [los del principio, los del final] (0 si esa punta queda metida en algo) */
export function tubo(pts, { r = .1, n = 12, l = 8, giro = 0, tapa = 3, ...o }) {
  const [K, K2] = [].concat(tapa, tapa);
  const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), F = cv.computeFrenetFrames(n), R = typeof r === 'function' ? r : () => r, an = [], v = new T.Vector3();
  for (let i = -K; i <= n + K2; i++) { const t = Math.min(1, Math.max(0, i / n)), j = Math.min(n, Math.max(0, i)), f = i < 0 ? -i / K : i > n ? (i - n) / K2 : 0, a = f * Math.PI / 2, s = i < 0 ? -1 : 1, rr = R(t); an.push({ c: cv.getPointAt(t).addScaledVector(F.tangents[j], s * Math.sin(a) * rr), r: rr * Math.cos(a), j, t, s: s * Math.sin(a), k: Math.cos(a) }); }
  const pp = [], nn = [], m = an.length - 1; for (const x of an) for (let j = 0; j <= l; j++) { const a = j / l * TAU + giro * TAU * x.t, d = v.copy(F.normals[x.j]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[x.j], Math.sin(a)); pp.push(x.c.clone().addScaledVector(d, x.r)); nn.push(d.clone().multiplyScalar(x.k).addScaledVector(F.tangents[x.j], x.s).normalize().negate()); }
  const { color, celda } = o; return malla(m, l, pp, nn, { ...o, color: color && ((u, w, p, q) => color(an[Math.round(u * m)].t, w, p, q)), celda: celda && ((i, j) => celda(i - K, j)) });
}
const col = c => c.isColor ? c : C(c);
export const bola = (x, y, z, rx, c, { ry = rx, rz = rx, nu = rx < .1 ? 8 : rx < .2 ? 10 : 14, nv = Math.round(nu * .7), luz = 0 } = {}) => { const g = new T.SphereGeometry(1, nu, nv), a = col(c), b = a.clone().lerp(C('#ffffff'), luz); g.scale(rx, ry, rz); g.translate(x, y, z); return tinta(g, (p, n) => luz ? mez(a, b, n.y * .5 + .5) : a); };
export const une = (...g) => mergeGeometries(g.flat());
export const mueve = (g, x, y, z, ry = 0, rx = 0, rz = 0, e = 1) => g.applyMatrix4(mat4(x, y, z, ry, rx, rz, e));
/* nube de juguete: bolas blandas, más oscuras por debajo. bolas: [x, y, z, radio] */
export const NUBE = [[0, 0, 0, 1], [1, -.15, .1, .75], [-1.05, -.12, 0, .8], [.45, .45, -.1, .7], [-.5, .4, .1, .72], [1.75, -.35, 0, .45], [-1.8, -.35, 0, .48]];
export const nube = (abajo, arriba, bolas = NUBE, fino = 20) => une(bolas.map(([x, y, z, r]) => { const s = new T.SphereGeometry(r, fino, Math.round(fino * .7)); s.scale(1, .84, .82); s.translate(x, y, z); return tinta(s, (p, n) => mez(C(abajo), C(arriba), n.y * .55 + .55)); }));
/* la misma nube para el cielo, que nunca se gira: sin la espalda ni lo que queda dentro de otra bola */
export const nubeQuieta = (abajo, arriba) => deFrente(sinDentro(une(NUBE.map(b => nube(abajo, arriba, [b], Math.round(11 + 9 * b[3])))), NUBE, [1, .84, .82]), .5);
/* color de CSS → vec3 de GLSL (en luz lineal, como lo pide el cielo) */
export const gl = c => { const k = C(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
/* flecha plana del camino */
export function flecha(c) { const s = new T.Shape([[-.34, .92], [.02, .92], [.40, 0], [.02, -.92], [-.34, -.92], [.04, 0]].map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: .03, bevelSize: .035, bevelThickness: .03, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); return tinta(g, () => C(c)); }
export const flechas = (paso = 4) => Array.from({ length: 48 / paso * 2 }, (_, i) => ({ s: Math.floor(i / 2) * paso + (i % 2) * .5, c: 0, y: 0, ry: 0, e: .55 }));
