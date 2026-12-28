import { T } from '../piezas.js';
/* Para que las piezas pesen menos sin que se note: quitar lo que nunca se ve (enterrado, de espaldas o metido dentro de otra bola)
   y hacer versiones bastas que solo dan sombra. Todas devuelven una geometría nueva. */
/* tira los triángulos cuyas tres puntas tienen un mismo bit encendido (bits: i → número) y los puntos que ya no usa nadie */
export function quita(g, bits) {
  const N = g.attributes.position.count, ix = g.index?.array, n = ix ? ix.length : N, m = new Int32Array(N), va = new Int32Array(N).fill(-1), sale = [], orden = []; for (let i = 0; i < N; i++) m[i] = bits(i);
  for (let i = 0; i < n; i += 3) { const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, c = ix ? ix[i + 2] : i + 2; if (m[a] & m[b] & m[c]) continue; for (const k of [a, b, c]) { if (va[k] < 0) { va[k] = orden.length; orden.push(k); } sale.push(va[k]); } }
  const o = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const t = a.itemSize, d = new a.array.constructor(orden.length * t); for (let i = 0; i < orden.length; i++) for (let j = 0; j < t; j++) d[i * t + j] = a.array[orden[i] * t + j]; o.setAttribute(k, new T.BufferAttribute(d, t, a.normalized)); }
  o.setIndex(sale); return o;
}
/* sin lo que queda por debajo de y (bajo tierra o por la panza, donde no llega la cámara) */
export const enterrada = (g, y = 0) => { const p = g.attributes.position; return quita(g, i => p.getY(i) < y); };
/* solo la parte que mira a la cámara, para lo que nunca se gira (nubes, planetas, volcán) */
export const deFrente = (g, m = .3) => { const n = g.attributes.normal; return quita(g, i => n.getZ(i) < -m); };
/* sin lo que está metido dentro de unas bolas [[x, y, z, r]…] (31 como mucho); k: aplastadas [x, y, z] */
export const sinDentro = (g, bolas, [kx, ky, kz] = [1, 1, 1], q = .93) => { const p = g.attributes.position; return quita(g, i => { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); let b = 0; for (let j = 0; j < bolas.length; j++) { const [x, y, z, r] = bolas[j], u = (X - x) / kx, v = (Y - y) / ky, w = (Z - z) / kz; if (u * u + v * v + w * w < r * r * q * q) b |= 1 << j; } return b; }); };
/* versión basta para dar sombra: junta los puntos que caen en la misma casilla (de lado «c»). Lo más fino que una casilla desaparece */
export function basta(g, c = .12) {
  const p = g.attributes.position, ix = g.index?.array, N = ix ? ix.length : p.count, casillas = new Map(), va = new Int32Array(p.count), su = []; 
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (Math.round(x / c) + 512) * 1048576 + (Math.round(y / c) + 512) * 1024 + Math.round(z / c) + 512; let j = casillas.get(k); if (j === undefined) { casillas.set(k, j = su.length); su.push([0, 0, 0, 0]); } const s = su[j]; s[0] += x; s[1] += y; s[2] += z; s[3]++; va[i] = j; }
  const sale = [], ya = new Set(); for (let i = 0; i < N; i += 3) { const [a, b, d] = [0, 1, 2].map(j => va[ix ? ix[i + j] : i + j]); if (a === b || b === d || a === d) continue; const m = Math.min(a, b, d), [e, f, h] = a === m ? [a, b, d] : b === m ? [b, d, a] : [d, a, b], k = e * 1e10 + f * 1e5 + h; if (ya.has(k)) continue; ya.add(k); sale.push(e, f, h); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(su.flatMap(s => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]), 3)); o.setIndex(sale); return o;
}
/* versión sencilla para verse (modo ligero): como basta(), pero cada trozo suelto usa una casilla acorde a su grosor; de las láminas
   (hojas, briznas), si son muchas, se queda con una de cada dos, algo más grande (hojas = false: con todas); y no mezcla colores ni caras de lados distintos, así que las rayas y las esquinas siguen siendo nítidas */
export function sencilla(g, c, hojas = true) {
  const p = g.attributes.position, q = g.attributes.normal, k = g.attributes.color, w = g.attributes.viento, np = p.count, ix = g.index ? g.index.array : Uint32Array.from({ length: np }, (_, i) => i);
  /* trozos sueltos: puntos unidos por algún triángulo o que están en el mismo sitio */
  const pa = Int32Array.from({ length: np }, (_, i) => i), raiz = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, sitio = new Map(); for (let i = 0; i < np; i++) { const t = Math.round(p.getX(i) * 500) * 4e8 + Math.round(p.getY(i) * 500) * 2e4 + Math.round(p.getZ(i) * 500), j = sitio.get(t); if (j === undefined) sitio.set(t, i); else pa[raiz(i)] = raiz(j); }
  for (let i = 0; i < ix.length; i += 3) { pa[raiz(ix[i])] = raiz(ix[i + 1]); pa[raiz(ix[i + 1])] = raiz(ix[i + 2]); }
  const Nt = new Uint16Array(np), A = new Float32Array(np), Vo = new Float32Array(np), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3(), cen = new Float32Array(np * 4); for (let i = 0; i < np; i++) { const j = raiz(i) * 4; cen[j] += p.getX(i); cen[j + 1] += p.getY(i); cen[j + 2] += p.getZ(i); cen[j + 3]++; }
  for (let i = 0; i < ix.length; i += 3) { const j = raiz(ix[i]); a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); d.fromBufferAttribute(p, ix[i + 2]).sub(a); n.crossVectors(b, d); Nt[j]++; A[j] += n.length() / 2; a.x -= cen[j * 4] / cen[j * 4 + 3]; a.y -= cen[j * 4 + 1] / cen[j * 4 + 3]; a.z -= cen[j * 4 + 2] / cen[j * 4 + 3]; Vo[j] += a.dot(n) / 6; }
  /* láminas: cuáles sobran y cuánto crecen las otras */
  const lam = new Map(); for (let i = 0; i < np; i++) { const j = raiz(i); if (!lam.has(j) && (Nt[j] < 9 || 4 * Math.abs(Vo[j]) / (A[j] || 1) < .012)) lam.set(j, lam.size); } const mucha = hojas && lam.size > 40, sobra = j => mucha && lam.get(j) % 2 === 1;
  const casillas = new Map(), pos = [], va = new Int32Array(np), pu = new Map(), su = [], vb = new Int32Array(np);
  for (let i = 0; i < np; i++) { const j = raiz(i), gr = 4 * Math.abs(Vo[j]) / (A[j] || 1), e = lam.has(j) ? 0 : Math.min(c, gr * .55), m0 = j * 4, ag = mucha && lam.has(j) ? 1.36 : 1, x = cen[m0] / cen[m0 + 3] * (1 - ag) + p.getX(i) * ag, y = cen[m0 + 1] / cen[m0 + 3] * (1 - ag) + p.getY(i) * ag, z = cen[m0 + 2] / cen[m0 + 3] * (1 - ag) + p.getZ(i) * ag, t = e ? j + ':' + Math.round(x / e) + ',' + Math.round(y / e) + ',' + Math.round(z / e) : 'i' + i; let o = casillas.get(t); if (o === undefined) { casillas.set(t, o = pos.length); pos.push([0, 0, 0, 0]); } const l = pos[o]; l[0] += x; l[1] += y; l[2] += z; l[3]++; va[i] = o;
    const nx = q.getX(i), ny = q.getY(i), nz = q.getZ(i), m = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)), ca = m === Math.abs(nx) ? (nx > 0 ? 0 : 1) : m === Math.abs(ny) ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5, f = o + ':' + ca + ',' + Math.round(k.getX(i) * 3) + ',' + Math.round(k.getY(i) * 3) + ',' + Math.round(k.getZ(i) * 3); let u = pu.get(f); if (u === undefined) { pu.set(f, u = su.length); su.push([o, 0, 0, 0, 0, 0, 0, 0, 0]); } const s = su[u]; s[1] += nx; s[2] += ny; s[3] += nz; s[4] += k.getX(i); s[5] += k.getY(i); s[6] += k.getZ(i); s[7] += w.getX(i); s[8]++; vb[i] = u; }
  const sale = [], ya = new Set(); for (let i = 0; i < ix.length; i += 3) { if (sobra(raiz(ix[i]))) continue; const [x, y, z] = [va[ix[i]], va[ix[i + 1]], va[ix[i + 2]]]; if (x === y || y === z || x === z) continue; const m = Math.min(x, y, z), t = x === m ? x + ',' + y + ',' + z : y === m ? y + ',' + z + ',' + x : z + ',' + x + ',' + y; if (ya.has(t)) continue; ya.add(t); sale.push(vb[ix[i]], vb[ix[i + 1]], vb[ix[i + 2]]); }
  const o = new T.BufferGeometry(), at = (t, m, f) => o.setAttribute(t, new T.Float32BufferAttribute(su.flatMap(f), m)); at('position', 3, s => { const l = pos[s[0]]; return [l[0] / l[3], l[1] / l[3], l[2] / l[3]]; }); at('normal', 3, s => { const l = Math.hypot(s[1], s[2], s[3]) || 1; return [s[1] / l, s[2] / l, s[3] / l]; }); at('color', 3, s => [s[4] / s[8], s[5] / s[8], s[6] / s[8]]); at('viento', 1, s => [s[7] / s[8]]); o.setIndex(sale); return mucha ? quita(o, () => 0) : o;
}
