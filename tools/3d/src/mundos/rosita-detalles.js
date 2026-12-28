import { T, TAU, suave, az, C, mez, Pieza, tinta, hoja, mat4, aparte } from '../piezas.js';
import { superficie, tubo, bola, une, mueve, nubeQuieta } from './superficies.js';
import { enterrada, basta, deFrente, sinDentro } from './aligera.js';
/* Lo que solo hay en «Rosita», mundo por mundo. Cada uno recibe el K de su mundo (aquí K.pon respeta los colores y K.X dice cuánto ha avanzado
   el camino) y devuelve, si algo se mueve, f(t, dt). */
const { sin, cos, PI, abs, max, min } = Math, O = new T.Object3D(), M4 = new T.Matrix4(), lapso = (x, l) => ((x % l) + l) % l;
/* algo que va suelto por el aire y se repite cada l unidades a lo ancho */
const vuela = (K, geo, m, n, r = {}) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = !!r.sombra; K.g.add(K.mio(o)); return o; };
const plano = (f, col) => { const g = new T.ShapeGeometry(f, 7); return tinta(g, col); };

/* ---------- selva: cerezos en flor ---------- */
/* media mariposa (el otro lado es la misma, en espejo): dos lóbulos con borde y lunar */
function ala(c, borde) {
  const lobulo = (e, x, y, g, k) => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.25 * e, .55 * e, .95 * e, .75 * e, .98 * e, .38 * e); s.bezierCurveTo(1 * e, .05 * e, .5 * e, -.12 * e, 0, 0); const q = plano(s, p => k); q.rotateZ(g); q.translate(x, y, 0); return q; }, a = C(c), b = C(borde);
  const p = [lobulo(1, 0, 0, .12, b), mueve(lobulo(.80, 0, 0, .12, a), .06, .035, .012), lobulo(.72, 0, 0, -.85, b), mueve(lobulo(.55, 0, 0, -.85, mez(a, C('#ffffff'), .35)), .05, -.02, .012)];
  const l = new T.CircleGeometry(.085, 9); p.push(mueve(tinta(l, () => C('#fffaf0')), .62, .40, .02)); return une(p.map(g => { const q = g.index ? g : g; return q; }));
}
const cuerpo = () => une(bola(0, .02, 0, .05, '#7a3f8f', { ry: .24, nu: 7, nv: 6 }), bola(0, .27, 0, .07, '#7a3f8f', { nu: 8, nv: 6 }), tubo([[0, .3, 0], [.06, .42, .02], [.13, .5, .03]], { r: .012, n: 3, l: 4, tapa: 1, color: () => C('#7a3f8f') }), tubo([[0, .3, 0], [-.06, .42, .02], [-.13, .5, .03]], { r: .012, n: 3, l: 4, tapa: 1, color: () => C('#7a3f8f') }));
/* n mariposas que dan vueltas a lo suyo, cada una alrededor de su sitio */
function mariposas(K, n, tonos, { alto = [1.1, 3.4], fondo = [-3, .6], e = .3 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .06 }), alas = tonos.map(([a, b]) => vuela(K, ala(a, b), m, Math.ceil(n / tonos.length) * 2)), cu = vuela(K, cuerpo(), m, n), L = 16;
  const l = Array.from({ length: n }, (_, i) => ({ x: (i + az(.2, .8)) * L / n, y: az(...alto), z: az(...fondo), f: az(TAU), v: az(.35, .6), r: az(.8, 1.5), e: e * az(.8, 1.2) }));
  return t => { const k = tonos.map(() => 0); l.forEach((b, i) => { const a = t * b.v + b.f, x = lapso(b.x + sin(a) * b.r + .4 * sin(a * 2.7) - K.X * 1 + L / 2, L) - L / 2, dx = cos(a), y = b.y + .45 * sin(a * 1.9 + 1) + .08 * sin(t * 7 + b.f), z = b.z + .8 * cos(a * .8), bate = .25 + .95 * abs(sin(t * 7.5 + b.f)), j = i % tonos.length;
    O.position.set(x, y, z); O.rotation.set(-.45, dx > 0 ? -.55 : .55, -dx * .35); O.scale.setScalar(b.e); O.updateMatrix(); cu.setMatrixAt(i, O.matrix); for (const s of [1, -1]) { M4.makeRotationY(s > 0 ? -bate : bate); if (s < 0) M4.scale(new T.Vector3(-1, 1, 1)); alas[j].setMatrixAt(k[j]++, M4.premultiply(O.matrix)); } });
    alas.forEach((a, j) => { a.count = k[j]; a.instanceMatrix.needsUpdate = true; }); cu.instanceMatrix.needsUpdate = true; };
}
/* pétalo caído, plano, y flor de cerezo de cinco pétalos */
const petalo = () => { const s = new T.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(.42, -.2, .42, .3, .12, .5); s.lineTo(0, .40); s.lineTo(-.12, .5); s.bezierCurveTo(-.42, .3, -.42, -.2, 0, -.5); const g = new T.ShapeGeometry(s, 2); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .16 * p.getX(i) ** 2 + .02); return tinta(g, () => C('#ffffff')); };
function florCerezo() { const P = new Pieza(), a = C('#ff8fc2'), b = C('#fff0f6'); for (let k = 0; k < 5; k++) hoja(P, mat4(0, .05, 0, k * TAU / 5, -.38), { l: .42, a: .19, cae: .8, pliegue: .22, n: 3, m: 1, base: a, punta: b, nervio: b, viento: 0, forma: 1.25 }); return une(P.geo(), bola(0, .07, 0, .07, '#ffcf5a', { ry: .05, nu: 7, nv: 5 })); }
function selva(K) {
  const tonos = ['#ff9ccb', '#ffc4de', '#ffe6f0', '#ff7fb8'].map(C), p = (n, c0, c1, y) => K.fila(n, c0, c1, i => ({ e: az(.13, .22), rx: az(-.2, .2), rz: az(-.3, .3), col: tonos[i % 4], ...(y === undefined ? { dy: .03 } : { y }) }));
  K.pon(petalo(), K.verde, [...p(230, 1.1, 3.6), ...p(230, -4, -1.1), ...p(90, -.9, .9, .015)], { sombra: false, menuda: true });
  K.pon(florCerezo(), K.verde, [...K.fila(26, -3.4, -1.35, () => ({ e: az(.5, .85), dy: .02 })), ...K.fila(22, 1.35, 2.8, () => ({ e: az(.45, .7), dy: .02 }))], { sombra: false });
  return mariposas(K, 8, [['#ff6fb0', '#c22f86'], ['#c79bff', '#7a4fd6'], ['#ffd9a0', '#ff8f6b'], ['#ffffff', '#ff9ccb']]);
}

/* ---------- playa: flamencos ---------- */
/* de pie sobre una pata o bebiendo; el cuello se mece un poco con la brisa */
function flamenco(bebe) {
  const a = C('#ff6fa8'), b = C('#ffb3d0'), o = C('#ff4a90'), pico = C('#fff0ea'), g = [], y = 1.18, cu = bebe ? [[.34, y + .06, 0], [.62, y + .20, 0], [.78, y - .10, 0], [.72, y - .48, 0], [.80, y - .78, 0]] : [[.32, y + .08, 0], [.58, y + .16, 0], [.60, y + .44, 0], [.36, y + .66, 0], [.38, y + .94, 0], [.58, y + 1.02, 0]], [hx, hy] = cu.at(-1);
  g.push(superficie({ nu: 16, nv: 10, pos: (u, v) => { const an = u * TAU, x = v * 2 - 1, r = .30 * Math.pow(max(0, 1 - Math.pow(abs(x), 2.3)), .55) * (1 - .22 * x * -1); return [x * .50 - .02, y + cos(an) * r + .10 * x * x * (x < 0 ? 1 : .6), sin(an) * r * .86]; }, color: (u, v, p, n) => mez(a, b, .30 + n.y * .5) }));
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) g.push(mueve(bola(0, 0, 0, .30 - i * .05, i % 2 ? b : o, { ry: .13 - i * .02, rz: .06, luz: .25, nu: 10, nv: 7 }), -.10 - i * .13, y + .04 + i * .02, d * (.235 - i * .02), 0, 0, -.18 - i * .1));
  g.push(tubo(cu, { r: t => .10 - .035 * t, n: 12, l: 8, tapa: [0, 0], color: (t, u, p, n) => mez(a, b, .25 + n.y * .3) }), bola(hx, hy, 0, .125, a, { ry: .11, rz: .10, luz: .3, nu: 11, nv: 8 }));
  const k = bebe ? -1.15 : -.28, px = (x, z = 0) => [hx + cos(k) * x - sin(k) * z, hy + sin(k) * x + cos(k) * z, 0]; g.push(tubo([px(.08), px(.20, .01), px(.28, -.05)], { r: t => .062 - .022 * t, n: 4, l: 7, tapa: [0, 1], color: () => pico }), tubo([px(.27, -.045), px(.31, -.09), px(.32, -.14)], { r: t => .042 - .018 * t, n: 2, l: 7, tapa: [1, 2], color: () => C('#5a2350') }));
  for (const d of [-1, 1]) g.push(bola(hx + .03, hy + .035, d * .088, .028, '#4a1c48', { nu: 7, nv: 5 }), bola(hx + .04, hy + .046, d * .108, .010, '#ffffff', { nu: 5, nv: 4 }));
  const pata = (z, l) => tubo(l.map(([x, y]) => [x, y, z]), { r: .026, n: 5, l: 5, tapa: [0, 1], color: (t, u, p) => abs(p.y - .52) < .06 ? o : C('#ff8fb4') }); g.push(pata(.08, [[.0, y - .2], [.03, .52], [0, -.2]])); g.push(bebe ? pata(-.09, [[-.10, y - .2], [-.05, .52], [-.12, -.2]]) : pata(-.09, [[-.02, y - .22], [.14, .66], [-.22, .56]]));
  const q = une(g), p = q.attributes.position, w = q.attributes.viento; for (let i = 0; i < p.count; i++) w.setX(i, p.getX(i) > .33 ? min(1, (p.getX(i) - .33) * 3) * (bebe ? .5 : max(0, p.getY(i) - y) * .7) : 0); return q;
}
/* flotador con cuello y cabeza de flamenco */
function flotaFlamenco() { const a = C('#ff7fb4'), b = C('#ffd0e2'); return une(superficie({ nu: 34, nv: 10, pos: (u, v) => { const x = u * TAU, y = v * TAU, r = .72 + .27 * cos(y); return [sin(x) * r * 1.08, .26 * sin(y), cos(x) * r]; }, color: (u, v, p, n) => mez(a, b, .3 + n.y * .5) }), mueve(flamencoCuello(), .82, .1, 0), [-1, 0, 1].map(d => mueve(bola(0, 0, 0, .28, '#ff9cc6', { ry: .12, rz: .11, luz: .4, nu: 10, nv: 7 }), -.95, .24 + (d ? 0 : .07), d * .17, d * .4, 0, -.7)), mueve(corazon(.16, '#fff3f8'), .05, .34, .94, 0, -.8)); }
const flamencoCuello = () => { const a = C('#ff7fb4'), b = C('#ffc0d8'); return une(tubo([[0, 0, 0], [.18, .32, 0], [.10, .68, 0], [.02, .96, 0], [.20, 1.14, 0]], { r: t => .17 - .04 * t, n: 12, l: 10, tapa: 0, color: (t, u, p, n) => mez(a, b, .3 + n.y * .3) }), bola(.22, 1.14, 0, .20, a, { ry: .18, rz: .17, luz: .35 }), tubo([[.36, 1.12, 0], [.52, 1.08, 0], [.60, .96, 0]], { r: t => .09 - .03 * t, n: 5, l: 8, tapa: [0, 2], color: t => t > .55 ? C('#5a2350') : C('#fff0ea') }), [-1, 1].map(d => bola(.28, 1.19, d * .145, .042, '#4a1c48', { nu: 8, nv: 6 }))); };
/* corazón gordito */
export function corazon(r, c, { luz = .35, nu = 26, nv = 8, fondo = .55 } = {}) { const a = C(c), b = mez(a, C('#ffffff'), luz); return superficie({ nu, nv, pos: (u, v) => { const t = u * TAU, x = 16 * sin(t) ** 3 / 17, y = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17 + .12, k = sin(v * PI), w = Math.pow(k, .62); return [x * w * r, (y * w) * r, cos(v * PI) * r * fondo]; }, color: (u, v, p, n) => mez(a, b, .25 + n.y * .5 + n.z * .15) }); }
/* nube con forma de corazón */
const nubeCorazon = () => { const l = [...Array.from({ length: 13 }, (_, i) => { const t = (i + .5) / 13 * TAU; return [1.22 * sin(t) ** 3, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 13 + .1, 0, .37]; }), [-.55, .45, .1, .62], [.55, .45, .1, .62], [0, -.2, .1, .62]]; return deFrente(sinDentro(une(l.map(([x, y, z, r]) => { const s = new T.SphereGeometry(r, 13, 9); s.translate(x, y, z); return tinta(s, (p, n) => mez(C('#808080'), C('#ffffff'), n.y * .55 + .55)); })), l), .4); };
function playa(K) {
  const br = K.mece(new T.MeshStandardMaterial({ roughness: .34, side: T.DoubleSide })), f1 = flamenco(), f2 = flamenco(true), pon = (g, l) => K.pon(g, br, l.map(([s, c, e, ry, y]) => ({ s, c, e, ry, ...(y === undefined ? { dy: -.02 } : { y }) })), { sombra: basta(g, .09) });
  pon(f1, [[.55, -6.9, 1.3, -.35, -.62], [8.9, -6.6, 1.25, PI + .3, -.6], [14.0, -2.3, .95, .3], [24.6, -6.8, 1.35, .2, -.62], [33.0, -2.4, .95, PI - .3], [42.6, -6.7, 1.3, PI + .2, -.62]]); pon(f2, [[9.9, -7.2, 1.2, .5, -.66], [25.9, -6.5, 1.2, PI, -.6], [16.0, -2.2, .85, PI + .2], [34.5, -6.8, 1.25, .1, -.64], [44.0, -7.1, 1.2, PI - .4, -.66]]);
  const fl = flotaFlamenco(), l = [[-3.4, -9.2, 1.05, .5], [12.2, -9.4, 1.15, 2.7], [22.0, -9.0, 1.05, .3], [36.4, -9.3, 1.15, 2.8]].map(([s, c, e, ry], i) => { const o = new T.Group(), q = new T.Mesh(fl, br); q.scale.setScalar(e); q.rotation.y = ry; o.add(q); K.suelto(K.mio(o), { s, c, y: -.28, r: 1.6 }); return [q, i * 1.7]; });
  K.quietas(nubeCorazon(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#ffffff', emissiveIntensity: .62 }), [[.95, 6.2, -29, .78], [10.6, 8.9, -30, 1.1], [-12.6, 6.4, -30, 1.0]]);
  return t => { for (const [q, f] of l) { q.position.y = sin(t * 1.2 + f) * .06; q.rotation.z = sin(t * .9 + f) * .06; q.rotation.x = sin(t * 1.1 + f) * .05; } };
}

/* ---------- volcán: arcoíris, corazones y mar de algodón ---------- */
const PASTEL = ['#ff8fbf', '#ffb59a', '#ffe08f', '#9fe9c8', '#a9c6ff', '#cba6ff'];
/* arco plano de seis franjas; R: radio de fuera, f: ancho de cada franja */
const arcoiris = (R, f) => superficie({ nu: 56, nv: 6, pos: (u, v) => { const a = PI * (u * 1.1 - .05), r = R - v * f * 6; return [-cos(a) * r, sin(a) * r, 0]; }, celda: (i, j) => C(PASTEL[j]) });
function volcan(K) {
  const luz = o => new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide, ...o }), ar = new T.Mesh(arcoiris(9.4, .40), luz()); ar.position.set(4.2, -2.4, -37); ar.frustumCulled = false; K.lejos.add(K.mio(ar));
  const nm = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#ffffff', emissiveIntensity: .34 });
  K.quietas(nubeQuieta('#808080', '#ffffff'), nm(), [[4.6, 2.3, -30, 1.7], [-8.6, 2.6, -29, 1.9], [12, 2.2, -29, 2.1], [-16, 2.4, -30, 2.0], [20, 2.4, -30, 2.0], [-3.2, 9.8, -33, 1.1], [9.6, 9.6, -33, 1.3]], ['#f58cc0', '#ffe3ef', '#ff9cc8']);
  K.quietas(nubeQuieta('#808080', '#ffffff'), nm(), [[8.4, 1.7, -28, 1.5], [-4.6, 1.6, -28, 1.3], [16, 1.8, -28, 1.6], [-12.4, 1.7, -28, 1.6], [2.2, 11.4, -33, 1.0]], ['#a98af0', '#efe6ff', '#c3a6ff']);
  /* el humo, de tres colores de algodón, y del cráter salen corazones */
  const vo = K.lejos.getObjectByName('volcan'), hu = vo?.getObjectByName('humo'); if (!vo) return;
  const baña = (U, l) => l.forEach((c, i) => U['uABC'.slice(0, 1) + 'ABC'[i]].value.set(c)); K.g.traverse(o => o.material?.userData.U && baña(o.material.userData.U, ['#f0609f', '#ff9cc6', '#fff4fa'])); vo.traverse(o => o.material?.userData.U && baña(o.material.userData.U, ['#ff4f97', '#ff8cbe', '#fff0f7']));
  if (hu) { hu.material.color.set('#ffffff'); hu.material.emissive.set('#b06a90'); const c = ['#ffa9cf', '#d3b6ff', '#a9ecd6'].map(C); for (let i = 0; i < hu.count; i++) hu.setColorAt(i, c[i % 3]); }
  const n = 9, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .25, fog: false, emissive: '#ff4f95', emissiveIntensity: .25 }), co = K.mio(new T.InstancedMesh(corazon(.62, '#ffffff', { nu: 22, nv: 6 }), m, n)), tn = ['#ff3f8c', '#ff86b8', '#c98bff'].map(C); co.frustumCulled = false; for (let i = 0; i < n; i++) co.setColorAt(i, tn[i % 3]); vo.add(co);
  return t => { for (let i = 0; i < n; i++) { const q = lapso(t * .17 + i / n, 1), k = Math.floor(t * .17 + i / n), a = i * 2.4 + k * 1.7, e = min(1, q * 7) * (1 - suave(q, .8, 1)) * (.8 + (i % 3) * .22); O.position.set(sin(a) * (.3 + 3.4 * q), 6.3 + 5.2 * q, cos(a) * q + 1); O.rotation.set(0, .35 * sin(t * 1.3 + i), .22 * sin(t * 1.7 + i * 2)); O.scale.setScalar(max(.001, e * .8)); O.updateMatrix(); co.setMatrixAt(i, O.matrix); } co.instanceMatrix.needsUpdate = true; };
}

/* ---------- nieve: conejitos y castillo de hielo rosa ---------- */
function conejo(bufanda, mira = 1) {
  const w = C('#fff7fb'), s = C('#f3c3dc'), r = C('#ff8fbf'), ne = C('#4a1c48'), b = (x, y, z, rx, o, c = w) => { const g = bola(0, 0, 0, rx, c, { nu: 12, nv: 8, ...o }); const q = g.attributes.color, n = g.attributes.normal; if (c === w) for (let i = 0; i < q.count; i++) { const k = mez(s, w, n.getY(i) * .6 + .62); q.setXYZ(i, k.r, k.g, k.b); } return g.translate(x, y, z); };
  const oreja = d => { const g = une(b(0, .30, 0, .095, { ry: .34, rz: .06, nu: 9 }), bola(0, .30, .045, .055, r, { ry: .25, rz: .03, nu: 8 })); const p = g.attributes.position, v = g.attributes.viento; for (let i = 0; i < p.count; i++) v.setX(i, max(0, p.getY(i)) * 1.1); return mueve(g, d * .13, .98, -.02, 0, d > 0 && mira > 0 ? .25 : -.05, -d * .16); };
  return une(b(0, .30, -.06, .31, { ry: .30, rz: .34 }), b(0, .80, .10, .27, { ry: .25, rz: .25 }), oreja(-1), oreja(1), b(0, .32, -.40, .12), b(-.15, .07, .22, .11, { ry: .08, rz: .18 }), b(.15, .07, .22, .11, { ry: .08, rz: .18 }), b(-.13, .40, .22, .08, { ry: .11 }), b(.13, .40, .22, .08, { ry: .11 }),
    bola(-.10, .84, .325, .038, ne, { ry: .05, rz: .02, nu: 8 }), bola(.10, .84, .325, .038, ne, { ry: .05, rz: .02, nu: 8 }), bola(-.088, .862, .344, .012, '#ffffff', { nu: 5, nv: 4 }), bola(.112, .862, .344, .012, '#ffffff', { nu: 5, nv: 4 }), bola(0, .77, .355, .034, '#ff6fa8', { ry: .024, rz: .02, nu: 8 }), bola(-.18, .75, .27, .045, '#ffa9cb', { ry: .03, rz: .03, nu: 8 }), bola(.18, .75, .27, .045, '#ffa9cb', { ry: .03, rz: .03, nu: 8 }),
    superficie({ nu: 18, nv: 6, pos: (u, v) => { const x = u * TAU, y = v * TAU, R = .215 + .065 * cos(y); return [sin(x) * R, .575 + .055 * sin(y), .05 + cos(x) * R]; }, color: () => C(bufanda) }), mueve(bola(0, 0, 0, .06, bufanda, { ry: .17, rz: .03, nu: 8 }), .10, .42, .29, 0, .12, .15));
}
/* torre con tejado de cucurucho, ventanas encendidas y banderín */
function torre(x, z, r, h, t, c) {
  const L = (p, col, n = 18) => tinta(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), col), a = C('#f7b3d6'), b = C('#fff4fa'), o = C(c), w = mez(o, C('#ffffff'), .5), g = [L([[r, -.6], [r * .94, h], [r * 1.18, h + .12], [r * 1.18, h + .34], [r * .9, h + .34]], (p, n) => mez(a, b, .35 + p.y / h * .5 + n.x * .15)), L([[r * 1.32, h + .30], [r * .66, h + .34 + t * .45], [0, h + .34 + t]], (p, n) => mez(o, w, .25 + n.y * .4 + .2 * sin(p.y * 7)))];
  for (const [d, y] of [[-.4, h * .78], [.35, h * .5]]) g.push(bola(sin(d) * r * .95, y, cos(d) * r * .95, r * .20, '#ffd98a', { ry: r * .34, rz: .05, nu: 9 })); g.push(bola(0, h + .40 + t, 0, .09, '#ffffff', { nu: 7 })); return une(g.map(q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); return q; })).translate(x, 0, z);
}
const castillo = () => deFrente(une(torre(0, 0, 1.0, 5.6, 2.6, '#ff6fae'), torre(-1.7, .3, .72, 3.9, 1.9, '#b48cf5'), torre(1.7, .3, .72, 4.3, 2.0, '#b48cf5'), torre(-2.9, .9, .58, 2.7, 1.5, '#ff8fc0'), torre(2.9, .9, .58, 2.9, 1.5, '#ff8fc0'), superficie({ nu: 24, nv: 6, pos: (u, v) => [(u * 2 - 1) * 2.9, v * 2.1 - .5, .95], color: (u, v) => mez(C('#f3a6cd'), C('#fff0f8'), v) }), mueve(corazon(.55, '#ff5f9f'), 0, 2.5, 1.0), bola(0, .5, .96, .55, '#b04a86', { ry: .95, rz: .08, nu: 14 })), .35);
function nieve(K) {
  const m = K.mece(new T.MeshStandardMaterial({ roughness: .6, emissive: '#ffb3d2', emissiveIntensity: .10 })), a = conejo('#ff5f9f'), b = conejo('#7fe0c0', -1), so = basta(a, .1), pon = (g, l) => K.pon(g, m, l.map(([s, c, e, ry]) => ({ s, c, e, ry, dy: .02 })), { sombra: so });
  pon(a, [[-1.0, -1.9, .95, .3], [9.0, -2.2, 1.1, -.3], [19.4, -2.0, .95, .4], [24.2, 2.2, .6, -.3], [34.6, -2.1, 1.05, .3], [43.4, -2.3, 1, -.2]]); pon(b, [[-.05, -2.35, .72, -.35], [2.5, 2.3, .55, -.4], [12.8, -2.0, .9, .3], [20.4, -2.3, .7, -.4], [29.6, -2.0, 1, -.2], [44.4, -2.6, .75, -.5], [39.4, 2.3, .55, .4]]);
  K.pon(castillo(), K.duro, [{ s: -1.9, c: -21, e: 1.12, ry: .12, dy: -.4 }, { s: 22, c: -22, e: 1.2, ry: -.15, dy: -.4 }], { sombra: false, recibe: false });
}

/* ---------- espacio: corazones de neón ---------- */
function espacio(K) {
  const pts = Array.from({ length: 25 }, (_, i) => { const t = i / 24 * TAU; return [16 * sin(t) ** 3 / 17, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17 + .12, 0]; }), tubito = (c, k) => tubo(pts, { r: .085, n: 44, l: 6, tapa: 0, color: (t, u, p, n) => mez(C(c), C('#ffffff'), Math.pow(max(0, n.z), 3) * .55).multiplyScalar(k) }), luz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const brillo = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), halo = c => tinta(new T.RingGeometry(0, 1.6, 20, 5), q => C(c).multiplyScalar(.20 * Math.pow(max(0, 1 - Math.hypot(q.x, q.y) / 1.6), 2)));
  const l = [[.3, -4.4, 3.1, .62, 0], [6.6, -5.2, 3.6, .7, 1], [11.8, -4.2, 2.9, .55, 2], [16.4, -5, 3.9, .7, 0], [22.6, -4.4, 3.0, .6, 1], [29.4, -4.8, 3.6, .7, 2], [35.6, -4.6, 3.2, .62, 0], [42.6, -5, 3.7, .66, 1], [-3.4, -9.6, 5.4, .8, 2], [18.8, -10, 5.6, .85, 1], [32.8, -9.6, 5.5, .8, 0]], gs = ['#ff2f92', '#b45cff', '#ff7a5c'].map(c => [tubito(c, 1), halo(c)]);
  const cs = l.map(([s, c, y, e, k], i) => { const g = new T.Group(), h = new T.Group(); h.add(new T.Mesh(gs[k][0], luz)); g.add(h, new T.Mesh(gs[k][1], brillo)); g.children[1].position.z = -.2; g.scale.setScalar(e); K.suelto(K.mio(g), { s, c, y, r: 1.4 }); return [h, i * 1.9]; });
  return t => { for (const [h, f] of cs) { h.position.y = .16 * sin(t * 1.1 + f); h.rotation.set(0, .45 * sin(t * .7 + f), .10 * sin(t * .9 + f)); const p = 1 + .05 * sin(t * 3.2 + f); h.scale.set(p, p, 1); h.parent.children[1].position.y = h.position.y; } };
}
export const detalles = [selva, playa, volcan, nieve, espacio];
/* y en el mapa: qué pieza de cada mundo se cambia por otra (de un gasto parecido) */
export const enMapa = [
  (l, K) => { l[7] = { geo: florCerezo(), mat: K.verde, e: [.8, 1.2], sombra: false, n: 12 }; },
  (l, K) => { l[1].n = 3; l.push({ geo: flamenco(), mat: l[1].mat, e: [1, 1.35], sombra: true, n: 4 }); }, null,
  l => { l[4] = { geo: conejo('#ff5f9f'), mat: l[0].mat, e: [.9, 1.3], sombra: true, n: 5 }; },
  l => { l[4] = { geo: corazon(.62, '#ff3f95', { nu: 20, nv: 6 }).translate(0, .5, 0), mat: l[0].mat, e: [.7, 1.1], sombra: true, n: 7 }; },
];
