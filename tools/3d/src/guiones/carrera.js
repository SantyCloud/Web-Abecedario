import { T, mergeGeometries, RoundedBoxGeometry, TAU, C } from '../piezas.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { plastico } from '../modelos.js';
import { creaEstela, posa, CENTRO } from '../figuras/rapi.js';
import { traePuesto, protagonista } from '../figuras/heroes.js';
import { esRosita, tono, tira } from '../mundos/rosita.js';
/* La carrera. Las reglas (posiciones, choques, puntos) siguen en js/juegos.js: aquí se lee cada cuadro dónde está cada objeto
   (su transform en píxeles) y se dibuja con volumen en el mismo sitio: pasarelas, fichas, rayos, rampa, rizo, trampolín, tinta
   y turbo. Rapi es uno solo y sigue a .corre y .giro. Lo repetido va en mallas instanciadas. */
const RAD = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), { clamp, smoothstep: suave, lerp } = T.MathUtils, rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- geometría pintada por vértice ---------- */
const pin = (g, c) => { // c: un color o f(punto, normal) → color
  if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  const p = g.attributes.position, m = g.attributes.normal, o = new Float32Array(p.count * 3), f = typeof c === 'function', q = f ? null : C(c), a = V(), b = V();
  for (let i = 0; i < p.count; i++) { const x = f ? c(a.fromBufferAttribute(p, i), b.fromBufferAttribute(m, i)) : q; o[i * 3] = x.r; o[i * 3 + 1] = x.g; o[i * 3 + 2] = x.b; } g.setAttribute('color', new T.BufferAttribute(o, 3)); return g; };
const D = new T.Object3D(), en = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); return g.applyMatrix4(D.matrix); };
const caja = (w, h, d, r = .04, c = '#fff', n = 1) => pin(new RoundedBoxGeometry(w, h, d, n, r), c), bola = (r, c, a = 12, b = 9) => pin(new T.SphereGeometry(r, a, b), c), palo = (r, h, c, n = 12) => pin(new T.CylinderGeometry(r, r, h, n), c), torno = (p, c, n = 32) => pin(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), c);
/* silueta con las esquinas redondeadas y con canto */
const silueta = (pts, r) => { const s = new T.Shape(), n = pts.length, v = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), q = Math.min(r, l * .45) / l; return [a[0] + x * q, a[1] + y * q]; }; pts.forEach((p, i) => { const a = v(p, pts[(i + n - 1) % n]), b = v(p, pts[(i + 1) % n]); i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(...p, ...b); }); s.closePath(); return s; };
const extr = (s, d, b, c, cs = 3, bs = 3) => { const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: bs, curveSegments: cs }); g.translate(0, 0, b - d / 2); g.deleteAttribute('uv'); return pin(toCreasedNormals(g, .75), c); };
const RAYO = [[.16, .52], [-.34, -.08], [-.05, -.08], [-.16, -.52], [.34, .12], [.05, .12]], ESTRELLA = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .27 : .52; return [Math.cos(a) * r, Math.sin(a) * r]; });
const punta = (l, h, g) => [[0, h], [l, 0], [0, -h], [-g, -h], [l - g, 0], [-g, h]]; // flecha «>»
/* Barre una sección por un camino [{ x, y, z, a }] (a: ángulo de la subida). Cara: { p: [[ancho, alto]…], n: normales, c: tramo → color } */
const plano = (u0, h0, u1, h1, c) => { const x = u1 - u0, y = h1 - h0, l = Math.hypot(x, y), n = [-y / l, x / l]; return { p: [[u0, h0], [u1, h1]], n: [n, n], c }; }, tubo = (u, h, r, c, m = 8) => { const p = [], n = []; for (let i = 0; i <= m; i++) { const a = i / m * TAU, q = [Math.cos(a), Math.sin(a)]; n.push(q); p.push([u + q[0] * r, h + q[1] * r]); } return { p, n, c }; };
function barre(via, caras) {
  const P = [], N = [], K = [], pt = (c, [u, h], [nu, nh]) => { const s = -Math.sin(c.a), q = Math.cos(c.a); return [[c.x + s * h, c.y + q * h, c.z + u], [s * nh, q * nh, nu]]; }, a = V(), b = V(), d = V();
  for (const f of caras) for (let i = 0; i < via.length - 1; i++) { const co = f.c(i); for (let j = 0; j < f.p.length - 1; j++) { const q = [pt(via[i], f.p[j], f.n[j]), pt(via[i + 1], f.p[j], f.n[j]), pt(via[i + 1], f.p[j + 1], f.n[j + 1]), pt(via[i], f.p[j + 1], f.n[j + 1])]; a.fromArray(q[1][0]).sub(d.fromArray(q[0][0])); b.fromArray(q[2][0]).sub(d); const bien = a.cross(b).dot(d.fromArray(q[0][1])) > 0; for (const k of bien ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...q[k][0]); N.push(...q[k][1]); K.push(co.r, co.g, co.b); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
}
/* los juguetes de la pista, en rosita: morado, coral y amarillo pasan a lila, rosa y nata */
const JUGUETE = { '#7a4dff': '#b58cff', '#6638f2': '#a478f5', '#ff5a38': '#ff5f9f', '#ffc81e': '#ffd3e6', '#ffdf5a': '#fff3f8', '#5a2fe0': '#9a6cf2', '#ff7a18': '#f77fb0', '#ff941f': '#ff9cc4', '#ffce1f': '#ffc9e0', '#e07a00': '#d9609f', '#3a1a8c': '#a8489a', '#19d977': '#ff6fae', '#ffd92e': '#ffe08f', '#9dffb5': '#eafff6' }, R = c => esRosita() ? JUGUETE[c] : c;
const siempre = c => { const q = C(c); return () => q; }, alterna = (n, ...l) => { const q = l.map(C); return i => q[Math.floor(i / n) % q.length]; };

/* ---------- colores de cada mundo: tablas, viga, barra de caramelo, postes ---------- */
const PISTAS = [
  { t: ['#e9ab66', '#d9924c'], v: '#8a4f2c', b: ['#ff5a38', '#fff6e6'], p: '#a8683c', r: '#ffc72e' }, { t: ['#fbe6bb', '#f1d197'], v: '#1aa3b4', b: ['#ff5668', '#ffffff'], p: '#ffc98a', r: '#ff7a4a' },
  { t: ['#a5623f', '#8f5034'], v: '#5a2c22', b: ['#ff5fa2', '#fff6ea'], p: '#ffe3ee', r: '#ffc72e' }, { t: ['#e3f5ff', '#c6e7fd'], v: '#6fb1ee', b: ['#ff4f6e', '#ffffff'], p: '#ffffff', r: '#ff4f6e' },
  { t: ['#c3b2ff', '#a993fb'], v: '#4a2fb0', b: ['#22e6d6', '#ff62cf'], p: '#8468f0', r: '#ffd23f' }];
const PISTAS_ROSITA = [
  { t: ['#f9cdc6', '#efb3b3'], v: '#a3567a', b: ['#ff5f9f', '#fff4f8'], p: '#c98299', r: '#ff9fcb' }, { t: ['#fff0e6', '#ffdccf'], v: '#9a78e8', b: ['#ff6fa8', '#ffffff'], p: '#ffb6c8', r: '#ff7db6' },
  { t: ['#ffaad0', '#f790bd'], v: '#9a62d8', b: ['#8fe6ca', '#ffffff'], p: '#fff0f7', r: '#b48cf5' }, { t: ['#ffeef6', '#ffd3e6'], v: '#b48cf5', b: ['#ff4f93', '#ffffff'], p: '#fff6fa', r: '#ff6fae' },
  { t: ['#d9c2ff', '#c3a4fb'], v: '#8a44b8', b: ['#8ff0cc', '#ff62b0'], p: '#b07ae8', r: '#ffb3d6' }];
const LM = 1, PO = 4; // largo de un tramo de pasarela y separación de los postes
const tramo = q => { const l = []; for (let i = 0; i < 2; i++) l.push(en(caja(.47, .15, 1.16, .05, q.t[i]), -.25 + i * .5, -.075, 0)); for (const z of [-.36, .36]) l.push(en(caja(LM, .15, .13, .03, q.v), 0, -.21, z)); for (let i = 0; i < 2; i++) l.push(en(torno([[0, -.25], [.06, -.245], [.09, -.215], [.09, .215], [.06, .245], [0, .25]], q.b[i], 10), -.25 + i * .5, -.10, .62, 0, 0, Math.PI / 2)); return mergeGeometries(l); };
const remate = q => mergeGeometries([en(bola(.15, q.r, 14, 10), 0, .30, 0), en(palo(.075, .5, q.p, 10), 0, .1, 0), en(caja(.14, .14, .74, .04, q.v), 0, -.30, .38), en(caja(.26, .12, .26, .05, q.v), 0, -.30, 0)]);

/* ---------- la ficha de letra: moneda gorda con canto de color y cara clara ---------- */
function moneda() { const g = new T.LatheGeometry([[0, -.13], [.76, -.13], [.80, -.15], [.84, -.215], [.90, -.24], [.96, -.21], [1, -.14], [1, .14], [.96, .21], [.90, .24], [.84, .215], [.80, .15], [.76, .13], [0, .13]].map(q => new T.Vector2(...q)), 44); g.rotateX(Math.PI / 2); const p = g.attributes.position, m = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) m[i * 4] = (.815 - Math.hypot(p.getX(i), p.getY(i))) * 4; g.setAttribute('masc', new T.BufferAttribute(m, 4)); g.deleteAttribute('uv'); return g; }
const cantos = new Map(), canto = c => { if (!cantos.has(c)) cantos.set(c, plastico({ color: c, zonas: ['#fffdf8'], sombra: false, roughness: .28, brillo: 1, filo: '#ffffff', fuerza: .6, calor: .62 })); return cantos.get(c); };

/* ---------- rizo: cinta en espiral, un poco girada para que se vea por dentro ---------- */
const PASO = .42, TORCE = .42, enRizo = (a, R) => { const x = Math.sin(a) * R / Math.cos(TORCE), z = PASO * (1 - a / Math.PI), s = Math.sin(TORCE), c = Math.cos(TORCE); return [x * c + z * s, z * c - x * s]; }; // ángulo → [x, z] desde el centro
function rizo(Ra) {
  const n = 80, w = .44, e = 1 / Math.cos(TORCE), zh = a => PASO * (1 - a / Math.PI), via = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return { x: Math.sin(a) * Ra * e, y: Ra - Math.cos(a) * Ra, z: zh(a), a }; }), en2 = (g, a, d, z) => en(g, Math.sin(a) * (Ra + d) * e, Ra - Math.cos(a) * (Ra + d), zh(a) + z);
  const l = [barre(via, [plano(-w, 0, w, 0, alterna(4, R('#7a4dff'), R('#6638f2'))), plano(w, -.15, -w, -.15, alterna(5, R('#ff5a38'), '#fff6e6')), tubo(w, -.05, .135, alterna(5, R('#ffc81e'), R('#ffdf5a')), 10), tubo(-w, -.05, .135, alterna(5, R('#ffc81e'), R('#ffdf5a')), 10)])];
  const f = silueta(punta(.20, .22, .14), .02); for (let i = 0; i < 15; i++) { const a = (i + .5) / 15 * TAU, g = extr(f, .06, .014, R('#9dffb5'), 1, 1); g.rotateX(-Math.PI / 2); g.rotateZ(a); l.push(en2(g, a, -.02, 0)); }
  for (let i = 0; i < 26; i++) l.push(en2(bola(.075, ['#ffffff', '#ff62a8', '#35e0ff'][i % 3], 9, 7), (i + .5) / 26 * TAU, .06, w + .115));
  for (const s of [-1, 1]) { const x = s * (Ra + .04) * e, z = zh(s > 0 ? Math.PI / 2 : Math.PI * 1.5); l.push(en(palo(.11, Ra + .1, R('#ff5a38')), x, Ra / 2, z - .62), en(bola(.19, R('#ffc81e')), x, Ra + .12, z - .62), en(torno([[0, .14], [.24, .14], [.34, .05], [.36, 0]].reverse(), R('#5a2fe0'), 20), x, 0, z - .62)); }
  l.push(en(extr(silueta(ESTRELLA, .05), .26, .07, R('#ffd92e')), 0, 2 * Ra + .46, 0, 0, -TORCE, 0, 1.15)); const g = mergeGeometries(l); g.rotateY(TORCE); return g;
}
/* ---------- rampa (1 = 100 píxeles, como el resto de objetos de la pista) ---------- */
const RAMPA = Array.from({ length: 19 }, (_, i) => { const t = i / 18, u = 1 - t; return { x: 3 * u * t * t * 1.4 + 3 * u * u * t * .8 + t * t * t * 1.92 - 1, y: 3 * u * u * t * .04 + 3 * u * t * t * .36 + t * t * t * .96, z: 0 }; }); RAMPA.forEach((p, i) => { const a = RAMPA[Math.max(0, i - 1)], b = RAMPA[Math.min(18, i + 1)]; p.a = Math.atan2(b.y - a.y, b.x - a.x); });
const enRampa = x => { if (x <= -1 || x >= .92) return null; let i = 1; while (RAMPA[i].x < x) i++; const a = RAMPA[i - 1], b = RAMPA[i], t = (x - a.x) / (b.x - a.x); return [lerp(a.y, b.y, t), lerp(a.a, b.a, t)]; };
function rampa() {
  const w = .52, s = new T.Shape(); s.moveTo(-1, -.02); RAMPA.forEach(p => s.lineTo(p.x, p.y - .07)); s.lineTo(.92, -.02); s.closePath();
  const l = [extr(s, .86, .02, p => C(p.y < .05 ? R('#ff7a18') : R('#ff941f')), 1, 1), barre(RAMPA, [plano(-w, 0, w, 0, siempre(R('#ffce1f'))), plano(w, -.09, -w, -.09, siempre(R('#e07a00'))), tubo(w, -.04, .07, alterna(2, R('#ff5a38'), '#fff6e6')), tubo(-w, -.04, .07, alterna(2, R('#ff5a38'), '#fff6e6'))])];
  const f = silueta(punta(.20, .24, .14), .02); for (const x of [-.45, -.02, .36, .68]) { const [y, a] = enRampa(x), g = extr(f, .05, .012, R('#ff5a38'), 1, 1); g.rotateX(-Math.PI / 2); g.rotateZ(a); l.push(en(g, x, y + .012, 0)); }
  for (const [x, e] of [[.45, .16], [.72, .22]]) l.push(en(extr(silueta(ESTRELLA, .05), .08, .02, '#fff3c4', 2, 2), x, (enRampa(x)[0] - .07) * .48, .44, 0, 0, 0, e / .45)); return mergeGeometries(l);
}
function muelle() { const pts = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU * 3.25; pts.push(V(Math.cos(a) * .27, .08 + i / 56 * .28, Math.sin(a) * .27)); } return mergeGeometries([pin(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 72, .05, 7), '#f4eeff'), torno([[.56, 0], [.56, .05], [.5, .10], [0, .10]], R('#5a2fe0'), 28)]); }
const cojin = () => mergeGeometries([torno([[0, 0], [.52, 0], [.62, .05], [.66, .12], [.62, .19], [.54, .225], [.5, .21]], R('#ff5a38'), 36), torno([[.51, .205], [.3, .215], [0, .22]], '#fff6e6', 36), en(extr(silueta(ESTRELLA, .05), .05, .015, R('#ffc81e'), 2, 2), 0, .225, 0, -Math.PI / 2, 0, 0, .72)]);
/* ---------- mancha de tinta: gota con faldón ondulado y ojos que miran a Rapi ---------- */
function mancha() { const g = new T.SphereGeometry(1, 30, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = clamp((y + 1) / 2, 0, 1), f = Math.pow(1 - h, 2.2), r = .27 + .11 * f * (1 + .35 * Math.sin(a * 5 + .6)); p.setXYZ(i, x * r / .92, h * .54, z * r * .85 / .92); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }
const ojos = () => mergeGeometries([-.02, .19].flatMap((z, i) => [en(bola(.082, '#ffffff', 14, 10), -.13 + i * .19, .335, .175 + (i ? .02 : .0), 0, 0, 0, 1, 1.12, .8), en(bola(.043, '#1c0a33', 10, 8), -.155 + i * .19, .325, .235 + (i ? .02 : 0), 0, 0, 0, 1, 1.15, .6), en(bola(.016, '#ffffff', 6, 5), -.142 + i * .19, .35, .262 + (i ? .02 : 0))]).concat([en(pin(new T.TorusGeometry(.05, .013, 6, 12, Math.PI), '#1c0a33'), -.05, .19, .262, .25)]));
/* ---------- turbo: placa con tres flechas y un aro de luz ---------- */
const placa = () => mergeGeometries([en(caja(1.95, .09, 1.02, .04, R('#3a1a8c'), 2), 0, .02, 0), en(caja(2.05, .05, 1.12, .025, R('#ffc81e'), 2), 0, 0, 0)]), aro = () => mergeGeometries([pin(new T.TorusGeometry(1, .085, 12, 48), p => (Math.floor(((Math.atan2(p.y, p.x) + TAU) % TAU) / TAU * 16 + .001) % 2 ? C(R('#19d977')) : C(R('#ffd92e')))), ...Array.from({ length: 8 }, (_, i) => en(bola(.075, '#ffffff', 9, 7), Math.cos((i + .5) / 8 * TAU) * 1.0, Math.sin((i + .5) / 8 * TAU) * 1.0, .07))]), flecha = () => { const g = extr(silueta(punta(.30, .36, .22), .03), .06, .018, '#fff', 2, 2); g.rotateX(-Math.PI / 2); return g; };

/* ---------- piezas: se hacen una vez ---------- */
const inst = (g, m, n, { som = true, rec = false, col = false } = {}) => { const o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = som; o.receiveShadow = rec; if (col) o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); return o; };
let P = null; const COL = new T.Color();
function piezas(M) {
  if (P) return P; const VC = plastico({ color: '#ffffff', vertexColors: true, sombra: false, roughness: .55, filo: '#fff1d0', fuerza: .35 }), VB = plastico({ color: '#ffffff', vertexColors: true, sombra: false, roughness: .3, brillo: .9, filo: '#ffffff', fuerza: .5, calor: .10 });
  const oro = plastico({ color: '#ffe03a', sombra: false, roughness: .25, brillo: 1, filo: '#fff6c0', fuerza: 1, calor: .5, emissive: '#8f6200' }), goma = plastico({ color: '#ffffff', sombra: false, roughness: .4, filo: '#ffffff', fuerza: .5, calor: .12 }), tinta = plastico({ color: '#5b22b4', sombra: false, roughness: .12, brillo: 1, filo: '#d49bff', fuerza: 1.5, calor: .5 }), letra = plastico({ color: '#31125e', roughness: .3, brillo: 1, filo: '#a27bff', fuerza: .5 });
  const luz = new T.MeshBasicMaterial({ color: '#ffffff' }), raya = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false, fog: false }), g = new T.Group(), suelto = (geo, m, som = true) => { const o = new T.Mesh(geo, m); o.visible = false; o.castShadow = som; o.receiveShadow = false; g.add(o); return o; };
  const I = { via: inst(new T.BufferGeometry(), VC, 64, { rec: true, col: true }), poste: inst(new T.BufferGeometry(), VC, 10, { rec: true }), remate: inst(new T.BufferGeometry(), VC, 20, { rec: true }), ray: inst(extr(silueta(RAYO, .05), .2, .055, '#fff'), oro, 40), gota: inst(new T.IcosahedronGeometry(1, 2), goma, 72, { som: false, col: true }), estrella: inst(extr(silueta(ESTRELLA, .06), .2, .06, '#fff', 2, 2), goma, 64, { som: false, col: true }), mancha: inst(mancha(), tinta, 8), ojos: inst(ojos(), VB, 8, { som: false }), flecha: inst(flecha(), luz, 3, { som: false, col: true }), raya: inst(new T.SphereGeometry(1, 6, 5), raya, 26, { som: false }) };
  for (const o of Object.values(I)) g.add(o); I.raya.renderOrder = 5;
  const mon = moneda(), fichas = Array.from({ length: 6 }, () => { const o = new T.Group(), d = new T.Mesh(mon, canto('#ff6b4a')), le = new T.Mesh(new T.BufferGeometry(), letra); d.castShadow = true; o.add(d, le); o.visible = false; g.add(o); return { o, d, le, el: null }; });
  // halo de la ficha que se ayuda a encontrar
  const sol = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; sol.push(en(extr(silueta([[-.13, 0], [.13, 0], [.03, .34], [-.03, .34]], .03), .08, .025, i % 2 ? '#ffd21e' : '#fff3b0', 2, 1), Math.cos(a) * 1.06, Math.sin(a) * 1.06, 0, 0, 0, a - Math.PI / 2)); }
  // estela: una cinta de seis colores que recuerda por dónde ha pasado Rapi
  const NC = 30, cg = new T.BufferGeometry(), ix = []; for (let c = 0; c < 6; c++) for (let i = 0; i < NC - 1; i++) { const o = c * NC * 2 + i * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } cg.setAttribute('position', new T.BufferAttribute(new Float32Array(NC * 36), 3)); cg.setAttribute('color', new T.BufferAttribute(new Float32Array(NC * 48), 4)); cg.setIndex(ix); const cinta = new T.Mesh(cg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); cinta.frustumCulled = false; g.add(cinta);
  const estela = creaEstela(M), eje = new T.Group(), cen = new T.Group(), yaw = new T.Group(); cen.add(yaw); eje.add(cen); g.add(eje, estela.o);
  // el personaje elegido; su sombra la echan unas bolas sencillas colgadas de los huesos: ahorra muchos triángulos
  const yo = protagonista(yaw, R => { if (!R.bolas) { R.bolas = true; sombra(R); } R.yo.traverse(o => { if (o.isMesh) o.castShadow = !!o.userData.sombra; }); });
  const nada = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), bs = new T.SphereGeometry(1, 12, 8), sombra = R => { for (const [h, x, y, z, a, b, c] of [['cabeza', 0, 1.78, -.02, .36, .36, .36], ['cabeza', 0, 1.52, .42, .2, .15, .24], ['cadera', 0, 1.02, -.02, .22, .34, .24], ['cola1', 0, .76, -.52, .12, .12, .3], ['cola3', 0, 1.05, -1.1, .13, .3, .16], ['piernaD', .2, .26, .05, .11, .27, .24], ['piernaI', -.2, .26, .05, .11, .27, .24]]) { const o = new T.Mesh(bs, nada); o.position.set(x, y, z).sub(R.pos[h]); o.scale.set(a, b, c); o.castShadow = o.userData.sombra = true; R.H[h].add(o); } };
  return P = { g, I, fichas, yo, estela, eje, cen, yaw, cinta, NC, halo: suelto(mergeGeometries(sol), VB, false), rampa: suelto(rampa(), VB), muelle: suelto(muelle(), VB), cojin: suelto(cojin(), VB), placa: suelto(placa(), VB), aro: suelto(aro(), VB), rizo: suelto(new T.BufferGeometry(), VB), vias: new Map() };
}
const lee = e => { const s = e.style.transform, i = s.indexOf('('), j = s.indexOf(',', i); return [parseFloat(s.slice(i + 1)) || 0, parseFloat(s.slice(j + 1)) || 0]; };
const ESTELAS = { polvo: ['#ffd75a', '#ffe98a', '#fff7d0', '#ffffff', '#fff7d0', '#ffe98a'], estrellas: ['#ffe45c', '#ffd21e', '#ff8fd0', '#ffe45c', '#ffb21e', '#ff8fd0'], burbujas: ['#d8f6ff', '#9fe6ff', '#6fd0ff', '#b8f0ff', '#8fdcff', '#d8f6ff'], arcoiris: ['#ff4b5c', '#ff9a2e', '#ffe03d', '#4fdc6b', '#38b6ff', '#a05cff'], fuego: ['#ffe45c', '#ffb21e', '#ff8a1f', '#ff6a1a', '#ff4a26', '#ffd21e'], corazones: ['#ffd3e8', '#ff9ccb', '#ff5aa6', '#ff8cc3', '#c79bff', '#ffc4e2'] };

const carrera = { sel: '.pantalla.carrera, .etapa.carrera', crea(el, M) {
  const uno = q => el.querySelector(q), cosas = uno('.cosas'), corre = uno('.corre'), giro = uno('.giro'), vias = [...el.querySelectorAll('.railes i')], esc = uno('.paisaje')._escena;
  let px = 0, m = null, vivo = true, n0 = -1, X0 = 0, vel = 1, W = 1, H = 1, k = .01, S = 100, tam = 80, pisos = [0, 0, 0], textos = '', nSi = 0;
  el.dataset.suyo = ''; if (esc) { const mv = esc.mover; esc.mover = x => { px = x; mv(x); }; }
  const vistos = new Map(), part = [], vuelan = [], cinta = [], X = p => (p - W / 2) * k, Y = p => (H * (1 - M.enc.suelo) - p) * k;
  const r = { x: 0, y: 0, z: 0, vy: 0, fase: 0, ap: 0, vap: 0, alza: 0, inc: 0, dip: 0, vdip: 0, pose: '', tPose: 0, aire: false, ang: 0, zoom: 1, cx: 0, cy: 0 };
  const puesto = globalThis.J?.E?.puesto || {}, est = ESTELAS[puesto.estela] ? puesto.estela : 'polvo', cEst = ESTELAS[est].map(C), rayas = Array.from({ length: 26 }, () => ({ x: rnd(-1, 1), y: rnd(-.05, 1), z: rnd(-2.5, 2.2), l: rnd(.5, 1.3), v: rnd(.8, 1.3) }));
  /* ---- partículas ---- */
  const brota = (n, o) => { if (globalThis.J?.quieto) n = Math.ceil(n / 3); for (let i = 0; i < n && part.length < 130; i++) { const a = rnd(0, TAU), v = rnd(.35, 1) * (o.vel || 0); part.push({ est: !!o.est, x: o.x + rnd(-1, 1) * (o.d || 0), y: o.y + rnd(-1, 1) * (o.d || 0), z: (o.z || 0) + rnd(-.2, .2), vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), vz: rnd(-.4, 1) * v * .5, g: o.g ?? 7, r: o.r * rnd(.6, 1.2), t: 0, dur: o.dur * rnd(.7, 1.2), c: o.c[Math.floor(Math.random() * o.c.length)], w: rnd(-7, 7), a, crece: o.crece || 0 }); } };
  const cs = (...l) => l.map(C), ORO = cs('#ffd21e', '#fff3a0', '#ffb01e'), FIESTA = cs('#ff5a38', '#19d3bf', '#8a5cff', '#ff5fa2', '#ffc81e', '#38a8ff'), NEGRO = cs('#5b22b4', '#7a35d8', '#3d1583', '#ff5fa2'), NUBE = cs('#ffffff', '#fff3d6', '#f1e6ff');
  const pon = (o, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, c) => { if (o.count >= o.instanceMatrix.count) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); D.matrix.toArray(o.instanceMatrix.array, o.count * 16); if (c) c.toArray(o.instanceColor.array, o.count * 3); o.count++; };
  /* ---- medidas: las pone el juego (js/juegos.js, mide) ---- */
  const mide = () => { const s = vias[0].style.top + vias[1].style.top + corre.style.width + M.W + M.k; if (s === textos) return; textos = s; W = M.W; H = M.H; k = M.k; S = parseFloat(corre.style.width) || 100; tam = parseFloat(el.style.getPropertyValue('--bola')) || 80; pisos = [0, Y(parseFloat(vias[0].style.top)), Y(parseFloat(vias[1].style.top))]; };
  const viste = n => { if (n === n0 || !m) return; n0 = n; const l = esRosita() ? PISTAS_ROSITA : PISTAS, q = l[n] || l[0]; if (!m.vias.has(n)) m.vias.set(n, [tramo(q), pin(new T.CylinderGeometry(.095, .115, 1, 12).translate(0, .5, 0), q.p), remate(q)]); [m.I.via.geometry, m.I.poste.geometry, m.I.remate.geometry] = m.vias.get(n); };
  /* la escena sale cuando está lista del todo; si tarda, mientras tanto se ve el dibujo */
  el.classList.add('en3d'); const tarda = setTimeout(() => el.classList.remove('en3d'), 1200);
  Promise.all([M.trae('abc'), traePuesto(puesto)]).then(() => { const q = piezas(M); if (!vivo) return; m = q; m.g.visible = false; M.E.add(m.g); viste(M.nMundo || 0); m.yo.mira(puesto); m.estela.pon(est); if (M.r.extensions.has('KHR_parallel_shader_compile')) return M.r.compileAsync(m.g, M.cam, M.E); M.r.compile(m.g, M.cam, M.E); }).then(() => { if (!vivo) return; clearTimeout(tarda); m.g.visible = true; el.classList.add('en3d'); }).catch(e => { console.warn('Carrera sin 3D', e); clearTimeout(tarda); el.classList.remove('en3d'); });

  const letraDe = e => { const q = (e.dataset.par || '').split('|')[0]; return M.geos.abc['l_' + q] ? q : ''; };
  const nueva = e => { const c = e.classList, tipo = c.contains('ficha') ? 'ficha' : c.contains('ray') ? 'ray' : c.contains('manchita') ? 'mancha' : c.contains('trampolin') ? 'tramp' : c.contains('rizo') ? 'rizo' : c.contains('rampa') ? 'rampa' : c.contains('flechas') ? 'turbo' : '', o = { e, tipo, t: 0, f: Math.random() * 6, x: 0, y: 0 };
    if (tipo === 'ficha') { const f = m.fichas.find(q => !q.el) || m.fichas[0]; f.el = e; o.f3 = f; const l = letraDe(e); f.d.material = canto(e.style.getPropertyValue('--c').trim() || '#ff6b4a'); f.le.visible = !!l; if (l) { const g = M.geos.abc['l_' + l]; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, w = (b.max.x - b.min.x) / 2, h = (b.max.y - b.min.y) / 2, s = Math.min(1.25, .77 / Math.hypot(w, h * .97)); f.le.geometry = g; f.le.scale.set(s, s, s * .95); f.le.position.set(-(b.max.x + b.min.x) / 2 * s, -(b.max.y + b.min.y) / 2 * s, .17); } else e.classList.add('conletra'); }
    if (tipo === 'rizo') { const R = (parseFloat(e.style.width) - 40) / 2 * k, id = R.toFixed(3); if (m.rizo.userData.id !== id) { m.rizo.geometry.dispose(); m.rizo.geometry = rizo(R); m.rizo.userData.id = id; } o.R = R; } return o; };
  const suelta = o => { if (o.f3 && o.f3.el === o.e) { o.f3.el = null; o.f3.o.visible = false; } };
  /* el juego ha quitado un objeto: si Rapi estaba encima, se celebra */
  const quitado = o => {
    const cerca = Math.abs(o.x - r.x) < S * k; if (!cerca) return suelta(o);
    if (o.tipo === 'ray') { brota(5, { est: true, x: o.x, y: o.y + .25, z: .3, vel: 3.2, r: .3, dur: .5, c: ORO }); r.ap -= .02; }
    else if (o.tipo === 'mancha') { brota(14, { x: o.x, y: o.y + .25, z: .3, vel: 5, vy: 2.4, vx: 2, g: 12, r: .19, dur: .7, c: NEGRO }); r.vap += .8; }
    else if (o.tipo === 'ficha') { const si = el.querySelectorAll('.marcador .si'), bien = si.length > nSi; o.t = 0; o.x0 = o.x; o.y0 = o.y; o.bien = bien; if (bien) { nSi = si.length; const b = si[nSi - 1].getBoundingClientRect(), q = el.getBoundingClientRect(); o.a = [X(b.left - q.left + b.width / 2), Y(b.top - q.top + b.height / 2), b.width / 2 * k]; brota(16, { est: true, x: o.x, y: o.y, z: .5, vel: 5.4, r: .38, dur: .8, c: FIESTA }); r.vap += 1.6; } else { brota(9, { x: o.x, y: o.y, z: .3, vel: 3, r: .17, dur: .5, g: 2, c: cs('#cfc6df', '#9a8fb0', '#ffffff') }); r.vdip -= 2.2; } vuelan.push(o); return; }
    suelta(o);
  };
  return { encuadre: () => (M.H > M.W ? { ojo: 6.4 } : { ojo: 5 }), mide() { textos = ''; },
    cuadro(dt, t) {
      if (!m) return; mide(); if (M.nMundo !== undefined) viste(M.nMundo); const { I } = m, XX = px * k, dX = clamp(XX - X0, 0, 2); X0 = XX; if (dt > .004) { const v = dX / dt / (Math.min(W * .34, 430) * k); vel += (Math.min(3, v) - vel) * Math.min(1, dt * 8); }
      const rapido = el.classList.contains('rapido'), empuje = suave(vel, 1.5, 2.6), u = Math.min(k * 100, pisos[1] * .72); for (const o of Object.values(I)) o.count = 0;
      /* objetos de la pista */
      const hay = new Set(cosas.children); for (const e of hay) if (!vistos.has(e)) vistos.set(e, nueva(e));
      let zr = null, tr = null, ra = null, tu = null, brilla = null;
      for (const [e, o] of vistos) {
        if (!hay.has(e)) { vistos.delete(e); quitado(o); continue; } const [a, b] = lee(e); o.x = X(a); o.y = Y(b); o.t += dt; if (Math.abs(o.x) > W * k / 2 + 4) { if (o.f3) o.f3.o.visible = false; if (o.tipo !== 'rizo') continue; }
        if (o.tipo === 'ficha') { const f = o.f3, q = tam * k * .53; o.y += tam * k * .5; if (e.classList.contains('adios')) o.ad = (o.ad || 0) + dt; const s = o.ad ? Math.max(0, 1 - o.ad / .38) : Math.min(1, .3 + o.t * 6), g = o.ad ? o.ad * 9 : .30 * Math.sin(t * 2.6 + o.f); f.o.visible = s > .02; f.o.position.set(o.x, o.y + Math.abs(Math.sin(t * 3.1 + o.f)) * .05 + (o.ad || 0) * 1.5, 0); f.o.rotation.set(-.05, g, .05 * Math.sin(t * 2.1 + o.f)); f.o.scale.setScalar(Math.max(.001, q * s)); if (!o.ad && e.classList.contains('brilla')) brilla = o; }
        else if (o.tipo === 'ray') pon(I.ray, o.x, o.y + .20 * u + .10 + Math.sin(t * 4 + a * .02) * .05, 0, 0, Math.sin(t * 3.6 + a * .012) * 1.05, -.12, .52 * u);
        else if (o.tipo === 'mancha') { const q = Math.sin(t * 11 + o.f) * .13, w = u * 1.12; pon(I.mancha, o.x, o.y, 0, 0, -.12, Math.sin(t * 5.5 + o.f) * .06, w * (1 - q * .6), w * (1 + q), w * (1 - q * .6)); pon(I.ojos, o.x, o.y, 0, 0, -.12, Math.sin(t * 5.5 + o.f) * .06, w * (1 - q * .6), w * (1 + q), w * (1 - q * .6)); }
        else if (o.tipo === 'rizo') zr = o; else if (o.tipo === 'tramp') tr = o; else if (o.tipo === 'rampa') ra = o; else if (o.tipo === 'turbo') tu = o;
      }
      m.halo.visible = !!brilla; if (brilla) { const q = tam * k * .53 * (1.04 + .06 * Math.sin(t * 7)); m.halo.position.set(brilla.x, brilla.y, -.12); m.halo.rotation.z = t * .8; m.halo.scale.setScalar(q); }
      m.rizo.visible = !!zr; if (zr) m.rizo.position.set(zr.x, 0, 0);
      m.rampa.visible = !!ra; if (ra) { m.rampa.position.set(ra.x, 0, 0); m.rampa.scale.setScalar(u); }
      m.muelle.visible = m.cojin.visible = !!tr; if (tr) { if (tr.e.classList.contains('rebota') && tr.r === undefined) tr.r = 0; let h = 1; if (tr.r !== undefined) { tr.r += dt; h = 1 + .75 * Math.exp(-tr.r * 5) * Math.sin(tr.r * 26 - 1.1); } m.muelle.position.set(tr.x, 0, 0); m.muelle.scale.set(u, u * h, u); m.cojin.position.set(tr.x, .33 * u * h, 0); m.cojin.scale.setScalar(u); }
      m.placa.visible = m.aro.visible = !!tu; if (tu) { const y = pisos.reduce((q, p) => (Math.abs(p - tu.y) < Math.abs(q - tu.y) ? p : q)), q = Math.min(S * k * .62, pisos[1] * .43); m.placa.position.set(tu.x, y + .08 * u, 0); m.placa.rotation.x = .13; m.placa.scale.setScalar(u); m.aro.position.set(tu.x + .5 * u, y + q * .9, 0); m.aro.rotation.y = 1.05; m.aro.scale.setScalar(q * (1 + .04 * Math.sin(t * 16))); for (let i = 0; i < 3; i++) { const l = .5 + .5 * Math.sin(t * 16 - i * 2.1); pon(I.flecha, tu.x + (i - 1) * .56 * u, y + .145 * u, 0, .13, 0, 0, u, u, u, COL.set('#22c46a').lerp(cBlanco, l * .75)); } }
      /* pasarelas y postes: donde está el rizo se abre un hueco */
      const lado = W * k / 2 + .4, abre = zr ? [zr.x - zr.R - .62, zr.x + zr.R + .62] : null; let i0 = Math.floor((XX - lado) / LM);
      for (let p = 1; p < 3; p++) for (let i = i0; i * LM - XX < lado; i++) { let a = i * LM - XX, b = a + LM; if (abre && pisos[p] < 2 * zr.R + .75) { if (a >= abre[0] && b <= abre[1]) continue; if (a < abre[0] && b > abre[0]) b = abre[0]; else if (a < abre[1] && b > abre[1]) a = abre[1]; if (b - a < LM * .35) continue; } pon(I.via, (a + b) / 2, pisos[p], 0, 0, 0, 0, (b - a) / LM, 1, 1, TONOS[((i * 7 + p) % 5 + 5) % 5]); }
      for (let i = Math.floor((XX - lado) / PO); i * PO - XX < lado; i++) { const a = i * PO + 1 - XX; if (abre && a > abre[0] - .2 && a < abre[1] + .2) continue; pon(I.poste, a, -.1, -.76, 0, 0, 0, 1, pisos[2] + .1, 1); pon(I.remate, a, pisos[1], -.76); pon(I.remate, a, pisos[2], -.76); }
      rapi(dt, t, { zr, tr, ra, u, dX, XX, empuje, rapido });
      /* fichas cogidas: la buena vuela a su sitio del marcador; la mala sale rodando */
      for (let i = vuelan.length - 1; i >= 0; i--) { const o = vuelan[i], f = o.f3; o.t += dt; const s = o.t / (o.bien ? .55 : .5); if (s >= 1 || f.el !== o.e) { vuelan.splice(i, 1); suelta(o); if (o.bien) brota(9, { est: true, x: o.a[0], y: o.a[1], z: .2, vel: 3.4, r: .24, dur: .6, c: ORO }); continue; } f.o.visible = true; const q = tam * k * .53; if (o.bien) { const e = s * s * (3 - 2 * s), z = Math.sin(s * Math.PI); f.o.position.set(lerp(o.x0, o.a[0], e), lerp(o.y0, o.a[1], e) + z * .5, z * 1.6); f.o.rotation.set(0, e * TAU, 0); f.o.scale.setScalar(lerp(q, o.a[2], e) * (1 + z * .35)); } else { f.o.position.set(o.x0 + s * 1.6, o.y0 + 2.2 * s * (1.1 - s) * 2, -s * 2.4); f.o.rotation.set(s * 6, s * 3, s * 5); f.o.scale.setScalar(q * (1 - s * s)); } }
      /* partículas y líneas de velocidad */
      for (let i = part.length - 1; i >= 0; i--) { const p = part[i]; p.t += dt; const s = p.t / p.dur; if (s >= 1) { part[i] = part.at(-1); part.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt - dX; p.y += p.vy * dt; p.z += p.vz * dt; const e = p.r * (p.crece ? Math.sin(Math.min(1, s * 1.15 + .12) * Math.PI) * (1 + p.crece * s) : Math.min(1, s * 9 + .3) * Math.pow(1 - s, .7)); pon(p.est ? I.estrella : I.gota, p.x, p.y, p.z, 0, p.est ? Math.sin(p.a + p.t * p.w) * .9 : 0, p.a + p.t * p.w, e, e, e, p.c); }
      if (rapido || empuje > .1) for (const q of rayas) { q.x -= dt * q.v * 2.6; if (q.x < -1.3) { q.x = 1.3; q.y = rnd(-.05, 1); } const w = W * k / 2 + 1; pon(I.raya, q.x * w, q.y * M.enc.alto * .78, q.z, 0, 0, 0, q.l * (.4 + empuje) * 1.1, .022, .022); }
      for (const o of Object.values(I)) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    },
    cierra() { vivo = false; clearTimeout(tarda); if (m) { M.E.remove(m.g); for (const f of m.fichas) { f.el = null; f.o.visible = false; } } } };

  /* ---------- Rapi: uno solo, sigue a .corre (sitio) y a .giro (vuelta y pose) ---------- */
  function rapi(dt, t, { zr, tr, ra, u, dX, XX, empuje }) {
    const { eje, cen, yaw } = m, { R } = m.yo, [a, b] = lee(corre), pose = giro.dataset.pose || 'correr', ang = (parseFloat(giro.style.transform.slice(7)) || 0) * -RAD, x = X(a), y = Y(b), e = Math.min(S * k * 94 / 260 * 1.12, (pisos[1] - .2) / 2.2), PV = CENTRO, dts = Math.max(dt, .004);
    if (pose !== r.pose) { r.pose = pose; r.tPose = 0; } r.tPose += dt; const vy = clamp((y - r.y) / dts, -14, 14); r.vy += (vy - r.vy) * Math.min(1, dt * 24); const dist = Math.min(...pisos.map(p => Math.abs(p - y))), sep = pisos[1] || 1, vuelta = zr && y > .02 && Math.abs(Math.hypot(x - zr.x, y - zr.R) - zr.R) < .06, aire = !vuelta && (dist > sep * .06 || Math.abs(r.vy) > 1.6);
    if (r.aire && !aire && !vuelta) { r.vap -= 3.2; r.vdip -= 1.3; brota(7, { x, y: y + .08, z: .1, vel: 2.2, vy: .8, r: .15, dur: .45, g: 1, c: NUBE, crece: .6 }); } if (aire && !r.aire) r.vap += 2.4; r.aire = aire;
    /* subir por la rampa y al trampolín antes de que el juego lo lance */
    let al = 0, inc = 0; const suelo = y < .05 && !vuelta; if (ra && suelo) { const q = enRampa((x - ra.x) / u); if (q) { al = q[0] * u; inc = q[1]; } } if (tr && suelo && tr.r === undefined) { const q = suave((x - tr.x) / u, -1.25, -.45); al = .5 * u * q + .35 * u * Math.sin(q * Math.PI); inc = .3 * Math.cos(q * Math.PI) * (q > 0 && q < 1); } r.alza = al > r.alza ? al : lerp(r.alza, al, Math.min(1, dt * 7)); r.inc = lerp(r.inc, inc, Math.min(1, dt * 14));
    /* muelles: aplastarse y rebotar, y golpe de cámara */
    r.vap += (-r.ap * 260 - r.vap * 15) * dt; r.ap = clamp(r.ap + r.vap * dt, -.24, .24); r.vdip += (-r.dip * 120 - r.vdip * 13) * dt; r.dip += r.vdip * dt;
    let cxp = x, cyp = y + r.alza, dx = 0, dy = 1, giraR = null, zq = aire ? 1.05 : .1; if (vuelta) { const l = Math.hypot(zr.x - x, zr.R - y) || 1, g = (Math.atan2(x - zr.x, zr.R - y) + TAU) % TAU; dx = (zr.x - x) / l; dy = (zr.R - y) / l; giraR = Math.atan2(-dx, dy); [cxp, zq] = enRizo(g, zr.R); cxp += zr.x; } else if (zr && !aire && Math.abs(zr.x - x) < zr.R) { const l = zr.x > x + .1, q = (l ? 1 : -1) * suave(-Math.abs(x - zr.x), -zr.R, -.1); zq = enRizo(0, 1)[1] * q; cxp += enRizo(0, 1)[0] * q; }
    if (!vuelta && y < sep) zq = Math.max(zq, 1.05 * suave(y + r.alza + 2.3 * e, sep - .4, sep - .12)); r.z += (zq - r.z) * Math.min(1, dt * (vuelta ? 20 : aire ? 42 : 9)); r.x = x; r.y = y; const piv = PV * e; eje.position.set(cxp + dx * piv, cyp + dy * piv, r.z); const tumba = pose === 'uy' ? .16 * Math.sin(r.tPose * 26) * Math.exp(-r.tPose * 2.5) + .16 * Math.exp(-r.tPose * 3) : 0; eje.rotation.z = giraR ?? ang + r.inc + tumba - (ang ? 0 : .07 * empuje - clamp(r.vy * .022, -.2, .2)); eje.scale.set(e * (1 - r.ap * .5), e * (1 + r.ap), e * (1 - r.ap * .5)); cen.position.y = -PV;
    const v = vuelta ? 2 : vel; r.fase += dt * (4.5 + 4.5 * v); anima(R, vuelta ? 'correr' : pose, dt, t, yaw, vuelta); if (!aire) for (const w of R.ruedas) w.rotation.x += dt * 9 * v;
    if (pose === 'fiesta' && Math.random() < dt * 14) brota(1, { est: true, x: x + rnd(-1, 1), y: y + rnd(.2, 1.8), z: -.3, vel: 1.4, vy: 2.6, r: .34, dur: 1, g: 4, c: FIESTA });
    /* estela: la que lleva puesta, y una cinta de color cuando va muy rápido, salta o da la vuelta */
    m.estela.cuadro(dt, vuelta ? null : { x: cxp - dy * .34 * e, y: cyp + dx * .34 * e + .10, z: r.z - .06 }, { v: [-dX / dts, 0, 0], fuerza: aire ? .45 : Math.min(1, .35 + .4 * v), e: e * 1.05 });
    const L = cinta, n = m.NC, ult = L[0], q = { x: cxp + XX, y: cyp, z: r.z - .12, dx, dy }; if (!ult || Math.hypot(q.x - ult.x, q.y - ult.y) > .16) { L.unshift(q); if (L.length > n - 1) L.pop(); } const pt = m.cinta.geometry.attributes.position, co = m.cinta.geometry.attributes.color, fz = Math.max(empuje * .8, vuelta ? .8 : 0, aire && pose !== 'correr' ? .45 : 0); r.fz = lerp(r.fz || 0, fz, Math.min(1, dt * 9)); m.cinta.visible = r.fz > .03;
    if (m.cinta.visible) { for (let i = 0; i < n; i++) { const g = i ? L[Math.min(i - 1, L.length - 1)] : q, s = 1 - i / (n - 1), gr = e * .215 * (.35 + .65 * s); for (let c = 0; c < 6; c++) { const j = (c * n + i) * 2, h0 = e * .28 + (c) * gr, cc = cEst[c]; for (let w = 0; w < 2; w++) { const h = h0 + w * gr; pt.setXYZ(j + w, g.x - XX + g.dx * h, g.y + g.dy * h, g.z); co.setXYZW(j + w, cc.r, cc.g, cc.b, r.fz * s * Math.sqrt(s) * .9); } } } pt.needsUpdate = co.needsUpdate = true; }
    /* cámara: balanceo, un poco más arriba si Rapi sube y empujón al acelerar; el plano de juego no se mueve */
    const qu = globalThis.J?.quieto ? .2 : 1; r.cx = lerp(r.cx, (vel - 1) * .55, Math.min(1, dt * 2.5)); r.cy = lerp(r.cy, y * .16, Math.min(1, dt * 3)); r.zoom = lerp(r.zoom, 1 + .045 * empuje * qu, Math.min(1, dt * 5)); M.lente((Math.sin(t * .5) * .22 + r.cx) * qu, (Math.sin(t * .37) * .07 + r.cy + r.dip * .5) * qu); const falta = zr ? Math.max(0, zr.R / k + S * .42 - a) / W * 2 * suave(-Math.abs(zr.x - x), -zr.R * 1.7, -zr.R * .5) : 0; r.pan = lerp(r.pan || 0, falta, Math.min(1, dt * 5)); const z = r.zoom, E = M.cam.projectionMatrix.elements, fx = a / W * 2 - 1, fy = -1 + 2 * M.enc.suelo; E[0] *= z; E[5] *= z; E[8] = z * E[8] - (1 - z) * fx - r.pan; E[9] = z * E[9] - (1 - z) * fy; M.cam.projectionMatrixInverse.copy(M.cam.projectionMatrix).invert();
  }
  function I() { return m.I; }
  function anima(R, pose, dt, t, yaw, vuelta) {
    const g = { correr: 56, salto: 52, uy: 36, fiesta: 30, bola: 74 }[pose] || 52, mira = Math.atan2(M.cam.position.x - r.x, M.d) * .85; r.yaw = lerp(r.yaw ?? g, g, Math.min(1, dt * 9)); yaw.rotation.y = r.yaw * RAD + (pose === 'bola' ? 0 : mira); // que en los lados de la pantalla se le vea igual de perfil
    posa(R, pose, r.fase, t, dt, { x: .2, brio: clamp(vel / 1.5, .4, 1), alza: vuelta ? .7 : 0, mareo: true });
  }
} };
const cBlanco = C('#eafff0'), TONOS = ['#ffffff', '#f4ece6', '#ffffff', '#eee6e0', '#faf6f0'].map(C);
export const guiones = [carrera];
/* con el juego ya en marcha se van bajando las esculturas, para que la primera carrera empiece lista */
export const inicia = M => { M.alTema.push(() => { tira(P); P = null; }); const v = setInterval(() => { if (!M.listo) return; clearInterval(v); setTimeout(() => { M.trae('abc').catch(() => {}); traePuesto(globalThis.J?.E?.puesto).catch(() => {}); }, 2500); }, 500); };
