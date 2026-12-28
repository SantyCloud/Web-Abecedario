import { T, mergeGeometries, cede } from '../piezas.js';
import { plastico } from '../modelos.js';
/* Los objetos: huevo, regalo, trofeo y rayito, y piezas sueltas para otros guiones (rayoGeo, monedaGeo, estrellaGeo, doradoMat, Confeti).
   El regalo y los trofeos son esculturas pintadas por vértice (escultura/cosas.py → 3d/cosas.bin y 3d/trofeos.bin).
   El huevo es una cáscara torneada con la misma silueta del dibujo; su estampado sale del dibujo original (J.originales.huevo),
   pasado a textura con algo de relieve. Las grietas son otra textura, la misma para todos. */
const TAU = Math.PI * 2, RAD = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), sinHuella = o => { o.castShadow = false; return o; };
const una = f => { let r; return () => (r ||= f()); }; // lo compartido se hace una vez, cuando hace falta
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const suelto = o => { o.traverse(q => { if (q.isMesh) q.frustumCulled = true; }); return o; };

/* ---------- piezas gorditas a partir de un contorno ---------- */
/* Trazado «M C L Z» (absoluto) → puntos. cx, cy: centro; e: cuántas unidades del trazado mide 1. */
const contorno = (d, cx, cy, e, n = 5) => { const q = d.match(/[MCL][^MCLZ]*/g).map(s => [s[0], s.slice(1).trim().split(/[ ,]+/).map(Number)]), l = []; let x = 0, y = 0;
  for (const [k, v] of q) { if (k === 'C') for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, m = j => u * u * u * [x, y][j] + 3 * u * u * t * v[j] + 3 * u * t * t * v[2 + j] + t * t * t * v[4 + j]; l.push([m(0), m(1)]); } else l.push([v[0], v[1]]); [x, y] = v.slice(-2); }
  return l.map(([a, b]) => [(a - cx) / e, (cy - b) / e]).filter((p, i, a) => { const o = a[(i + 1) % a.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 1e-3; }); };
/* Infla un contorno: canto redondo de radio r y media anchura h. color(x, y, z) → Color. */
export function inflada(puntos, { h = .1, r = .1, aros = 4, color = () => new T.Color('#fff') } = {}) {
  const v = puntos.map(p => new T.Vector2(...p)); if (T.ShapeUtils.isClockWise(v)) v.reverse(); const n = v.length, P = [], N = [], C = [], I = [];
  const nor = v.map((p, i) => { const a = p.clone().sub(v[(i + n - 1) % n]).normalize(), b = v[(i + 1) % n].clone().sub(p).normalize(), m = a.clone().add(b).normalize(), k = Math.min(1.5, 1 / Math.max(.4, m.dot(a))); return [m.y, -m.x, k]; });
  const filas = []; for (let k = -aros; k <= aros; k++) if (k || h > r) filas.push([k / aros * 90, Math.sign(k) * (h - r)]); else filas.push([0, 0]);
  if (h > r) filas.splice(aros, 1, [0, -(h - r)], [0, h - r]);
  for (const [g, z0] of filas) { const c = Math.cos(g * RAD), s = Math.sin(g * RAD), g2 = g * .8 * RAD; v.forEach((p, i) => { const [nx, ny, k] = nor[i], o = r * (1 - c) * k, x = p.x - nx * o, y = p.y - ny * o, z = z0 + r * s; P.push(x, y, z); N.push(nx * Math.cos(g2), ny * Math.cos(g2), Math.sin(g2)); const q = color(x, y, z); C.push(q.r, q.g, q.b); }); }
  const f = filas.length; for (let j = 0; j < f - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  const u = (f - 1) * n, tapa = T.ShapeUtils.triangulateShape(v.map((_, i) => new T.Vector2(P[(u + i) * 3], P[(u + i) * 3 + 1])), []); for (const [a, b, c] of tapa) I.push(u + a, u + b, u + c, c, b, a);
  const geo = new T.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) geo.setAttribute(k, new T.Float32BufferAttribute(a, 3)); geo.setAttribute('viento', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); geo.setIndex(I); return geo;
}
const tono = (a, b) => { const x = new T.Color(a), y = new T.Color(b); return t => x.clone().lerp(y, T.MathUtils.clamp(t, 0, 1)); };
const RAYO = 'M21 3.5C22.5 1.5 24.5 1 27 1L32 1C35 1 36.2 3.5 34.7 6L29.5 14.5L33 14.5C36.5 14.5 37.5 18 35.2 20.5L18.5 37.5C15.8 40 12.2 37.8 13.2 34.5L16 25L9 25C5.5 25 4 22 5.8 19.2Z';
const puntas = (r, k = .52, n = 5) => { const l = [], p = i => { const a = i * Math.PI / n, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q]; }, m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < 2 * n; i += 2) { const a = p(i - 1), b = p(i), c = p(i + 1), u = m(a, b, .7), w = m(b, c, .3); for (const t of [0, .33, .67, 1]) l.push(m(m(u, b, t), m(b, w, t), t)); l.push(c); } return l; };
/* Rayo del juego: mide 1 de alto, centrado, mira a +z. 640 triángulos. */
export const rayoGeo = una(() => { const c = tono('#ffa21a', '#ffe52e'); return inflada(contorno(RAYO, 20, 20, 40, 3), { h: .115, r: .095, aros: 3, color: (x, y) => c((y + x * .5 + .22) / .5) }); });
/* Estrella de puntas redondas: radio .5, centrada, mira a +z. */
export const estrellaGeo = una(() => { const c = tono('#ffb31a', '#ffe94a'); return inflada(puntas(.5), { h: .12, r: .12, aros: 3, color: (x, y) => c(y * 1.1 + .55) }); });
/* Moneda con el rayo en relieve por las dos caras: radio .5, mira a +z. */
export const monedaGeo = una(() => {
  const p = [[0, .045], [.36, .045], [.385, .055], [.405, .08], [.455, .085], [.49, .06], [.5, 0], [.49, -.06], [.455, -.085], [.405, -.08], [.385, -.055], [.36, -.045], [0, -.045]].map(q => new T.Vector2(...q)).reverse(), g = new T.LatheGeometry(p, 28); g.rotateX(Math.PI / 2); g.deleteAttribute('uv');
  const q = g.attributes.position, c = new Float32Array(q.count * 3), a = new T.Color('#ffc02a'), b = new T.Color('#ffdf4d'); for (let i = 0; i < q.count; i++) (Math.hypot(q.getX(i), q.getY(i)) > .39 ? b : a).toArray(c, i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('viento', new T.BufferAttribute(new Float32Array(q.count), 1));
  const r = rayoGeo().clone(); r.scale(.58, .58, .75); return mergeGeometries([g, r]);
});
export const doradoMat = una(() => plastico({ color: '#ffffff', vertexColors: true, sombra: false, roughness: .3, brillo: 1, filo: '#fff6c0', fuerza: .55, calor: .42 }));
/* papelito doblado y sus colores */
export const papelGeo = una(() => { const g = new T.PlaneGeometry(1, .62, 3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .22 * Math.cos(p.getX(i) * 3)); g.computeVertexNormals(); return g; });
export const FIESTA = ['#ffd23f', '#ff6b4a', '#19c3b1', '#7a4dff', '#ff5fa2', '#ffffff'];
/* Confeti: n papelitos (o la geometría que se diga) en un solo dibujo. lanza(x, y, z, {n, vel, abre, vida, tam}) y cuadro(dt). */
export class Confeti {
  constructor(n = 60, { geo = papelGeo(), colores = FIESTA, mat = papelMat() } = {}) { this.o = sinHuella(new T.InstancedMesh(geo, mat, n)); this.o.frustumCulled = false; this.l = Array.from({ length: n }, () => ({ v: 0 })); this.i = 0; const c = new T.Color(); this.l.forEach((_, i) => { this.o.setColorAt(i, c.set(colores[i % colores.length])); this.o.setMatrixAt(i, NADA); }); }
  lanza(x, y, z, { n = 12, vel = 4, abre = 1, vida = 1.6, tam = .16, sube = .8, cae = 6 } = {}) { for (; n--;) { const q = this.l[this.i++ % this.l.length], a = Math.random() * TAU, r = Math.sqrt(Math.random()) * abre; Object.assign(q, { x, y, z, vx: Math.cos(a) * r * vel, vz: Math.sin(a) * r * vel * .5, vy: vel * (sube + Math.random() * .6), cae, v: vida * (.6 + Math.random() * .5), a: Math.random() * TAU, w: 4 + Math.random() * 7, t: tam * (.7 + Math.random() * .6) }); } }
  cuadro(dt) { let algo = false; this.l.forEach((q, i) => { if (q.v <= 0) return; algo = true; q.v -= dt; q.vy -= q.cae * dt; const f = 1 - 1.3 * dt; q.vx *= f; q.vz *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.w * dt; E.set(q.a, q.a * .7, q.a * .4); this.o.setMatrixAt(i, q.v <= 0 ? NADA : MT.compose(PT.set(q.x, q.y, q.z), QT.setFromEuler(E), ST.setScalar(q.t * Math.min(1, q.v * 4)))); }); if (algo) this.o.instanceMatrix.needsUpdate = true; this.o.visible = algo; return algo; }
}
const NADA = new T.Matrix4().makeScale(0, 0, 0), MT = new T.Matrix4(), PT = V(0, 0, 0), ST = V(1, 1, 1), QT = new T.Quaternion(), E = new T.Euler();
export const papelMat = una(() => plastico({ color: '#ffffff', sombra: false, roughness: .45, side: T.DoubleSide, fuerza: .1, calor: .3 }));

/* ---------- materiales ---------- */
/* Pintura por vértice de las esculturas de cosas.py: masc = color y luz propia (en negativo: oro). */
export const pintado = una(() => {
  const m = plastico({ color: '#ffffff', roughness: .36, brillo: 1, filo: '#ffffff', fuerza: .3, calor: .3, metalness: .001 }), a = m.onBeforeCompile; m.customProgramCacheKey = () => 'pintado';
  m.onBeforeCompile = s => { a(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 masc; varying vec4 vMa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMa = masc;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMa;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 pin = max(vMa.rgb, 0.); pin = mix(pin / 12.92, pow((pin + .055) / 1.055, vec3(2.4)), step(.04045, pin)); diffuseColor.rgb = pin;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pin * max(vMa.w, 0.) + pin * pin * max(-vMa.w, 0.) * .22;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nfloat oro = max(-vMa.w, 0.); metalnessFactor = oro * .34; roughnessFactor = mix(roughnessFactor, .2, oro);'); };
  return m;
});
const oscuro = una(() => plastico({ color: '#2b1540', sombra: false, roughness: .25, brillo: 1, fuerza: .1 })), boca = una(() => plastico({ color: '#7c1b3f', sombra: false, roughness: .5, fuerza: .1 })), lengua = una(() => plastico({ color: '#ff6f8c', sombra: false, roughness: .4, fuerza: .2 }));
const bolita = una(() => new T.SphereGeometry(1, 28, 20)), ojos = new Map();
/* Ojo brillante que mira al frente: esfera de radio 1 con el iris del color que se diga. */
const ojoMat = iris => { if (ojos.has(iris)) return ojos.get(iris); const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .18, clearcoat: 1, clearcoatRoughness: .05 }), u = { uI: { value: new T.Color(iris) } }; m.customProgramCacheKey = () => 'ojo-cosas'; ojos.set(iris, m);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec3 uI; float disco(vec2 p, float r) { float d = length(p) - r, w = fwidth(d) * .8 + .001; return 1. - smoothstep(-w, w, d); }')
      .replace('#include <color_fragment>', 'vec2 q = vL.xy * vec2(1., 1.08) - vec2(0., .04); float fre = step(0., vL.z), ir = disco(q, .72) * fre; vec3 co = mix(uI * .35, uI * 1.15, smoothstep(.3, -.62, q.y)); co = mix(co, vec3(.03, .008, .06), smoothstep(.56, .72, length(q))); diffuseColor.rgb = mix(vec3(.97, .98, 1.), co, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .004, .03), disco(q - vec2(0., .03), .46) * fre);')
      .replace('#include <emissivemap_fragment>', 'float luz = max(disco(q - vec2(-.22, .30), .20), disco(q - vec2(.25, -.28), .10)) * fre; totalEmissiveRadiance += vec3(1.) * luz; diffuseColor.rgb *= 1. - luz;'); }; return m; };
const ojo = (iris, x, y, z, r) => { const o = malla(bolita(), ojoMat(iris), x, y, z); o.scale.set(r, r * 1.1, r * .7); return sinHuella(o); };
const arco = (P, g) => { const c = new T.CatmullRomCurve3(P.map(p => V(...p))), l = [new T.TubeGeometry(c, 14, g, 10)]; for (const t of [0, 1]) { const b = new T.SphereGeometry(g, 10, 8), p = c.getPoint(t); b.translate(p.x, p.y, p.z); l.push(b); } return mergeGeometries(l); };

/* ================= HUEVO ================= */
/* silueta del dibujo (160 × 190, pie en y = 182): filas [radio, alto, normal] de arriba abajo */
const PERFIL = una(() => { const b = (a, t) => { const u = 1 - t, m = j => u * u * u * a[j] + 3 * u * u * t * a[2 + j] + 3 * u * t * t * a[4 + j] + t * t * t * a[6 + j]; return [m(0), m(1)]; }, l = []; for (const c of [[0, 8, 32, 8, 63, 62, 63, 112], [63, 112, 63, 154, 35, 182, 0, 182]]) for (let i = l.length ? 1 : 0; i <= 60; i++) l.push(b(c, i / 60)); return l; });
const enPerfil = y => { const P = PERFIL(); let i = 1; while (i < P.length - 1 && P[i][1] < y) i++; const [a, b] = [P[i - 1], P[i]], t = T.MathUtils.clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * t, (b[1] - a[1]) / d, (b[0] - a[0]) / d]; }; // radio y normal (fuera, arriba)
/* ángulo ↔ x del estampado: de frente se ve como el dibujo, por detrás se repite reflejado y casa por los lados */
const FX = a => .45 * Math.sin(a) + .52 * a, xDe = (a, r) => { const q = Math.abs(a) > Math.PI / 2 ? Math.sign(a) * Math.PI - a : a; return 80 + r * FX(q); };
const aDe = (x, y) => { const [r] = enPerfil(y), q = (x - 80) / Math.max(r, 1); let a = q; for (let i = 0; i < 6; i++) a -= (FX(a) - q) / (.45 * Math.cos(a) + .52); return a; };
const punto = (a, y, hondo = 0) => { const [r, nr, ny] = enPerfil(y); return [V((r - nr * hondo) * Math.sin(a), 182 - y - ny * hondo, (r - nr * hondo) * Math.cos(a)).multiplyScalar(.01), V(nr * Math.sin(a), ny, nr * Math.cos(a)).normalize()]; };
/* trozo de cáscara entre dos alturas que dependen del ángulo */
function cascara(desde, hasta, { cols = 48, filas = 22, hondo = 0, alReves = false } = {}) {
  const P = [], N = [], U = [], S = [], I = [];
  for (let j = 0; j <= filas; j++) for (let i = 0; i <= cols; i++) { const a = (i / cols * 2 - 1) * Math.PI, t = j / filas, y0 = desde(a, i), y1 = hasta(a, i), w = (1 - Math.cos(t * Math.PI)) / 2, y = y0 + (y1 - y0) * (y0 <= 8 && y1 >= 182 ? w : y0 <= 8 ? 1 - Math.cos(t * Math.PI / 2) : Math.sin(t * Math.PI / 2)), [p, n] = punto(a, y, hondo); P.push(p.x, p.y, p.z); const s = alReves ? -1 : 1; N.push(n.x * s, n.y * s, n.z * s); U.push(xDe(a, enPerfil(y)[0]) / 160, 1 - y / 190); S.push(alReves ? .75 : .45 + .55 * T.MathUtils.smoothstep(p.y, -.05, .55)); }
  for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; alReves ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('sombra', new T.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
/* canto blanco de la cáscara siguiendo una lista de [ángulo, y] */
function canto(l, g = 4.5) { const P = [], N = [], I = [], n = l.length; l.forEach(([a, y], i) => { const [p, m] = punto(a, y, -.6), [q] = punto(a, y, g), t = punto(...l[(i + 1) % n])[0].sub(punto(...l[(i + n - 1) % n])[0]), k = t.cross(m).normalize(); P.push(p.x, p.y, p.z, q.x, q.y, q.z); N.push(k.x, k.y, k.z, k.x, k.y, k.z); }); for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; I.push(a, a + 1, b, b, a + 1, b + 1); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setIndex(I); return o; }
const AGUJERO = [[44, 66], [60, 58], [74, 66], [90, 54], [108, 62], [116, 78], [108, 92], [114, 106], [94, 102], [78, 112], [64, 102], [48, 106], [52, 88], [42, 80]];
const dientes = (_, i) => 104 + [-10, 1, 11, 0, -7, 2, 9, -1, -12, 0, 12, 1][i % 12];
const GEO = {
  entero: una(() => cascara(() => 8, () => 182)),
  dentro: una(() => cascara(() => 9, () => 180, { hondo: 5, filas: 12, cols: 32, alReves: true })),
  borde: una(() => { const l = []; AGUJERO.forEach(([x, y], i) => { const [u, w] = AGUJERO[(i + 1) % AGUJERO.length]; for (let k = 0; k < 3; k++) l.push([x + (u - x) * k / 3, y + (w - y) * k / 3]); }); return canto(l.map(([x, y]) => [aDe(x, y), y])); }),
  abajo: una(() => cascara(dientes, () => 182, { filas: 14 })), abajoD: una(() => cascara(dientes, () => 180, { filas: 8, hondo: 4.5, alReves: true })),
  arriba: una(() => cascara(() => 8, dientes, { filas: 14 })), arribaD: una(() => cascara(() => 9, dientes, { filas: 8, hondo: 4.5, alReves: true })),
  filo: una(() => canto(Array.from({ length: 48 }, (_, i) => [(i / 48 * 2 - 1) * Math.PI, dientes(0, i)]))),
};
/* grietas: rojo = fase 1, verde = fase 2, azul = agujero (con su borde blanco a medio valor) */
const grietas = una(() => {
  const c = document.createElement('canvas'), k = 2.4, g = Object.assign(c, { width: 160 * k, height: 190 * k }).getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const raya = (d, col, w = 5) => { const p = d.match(/-?[\d.]+/g).map(Number), n = p.length / 2 - 1; g.fillStyle = col; g.beginPath(); const l = [], r = []; for (let i = 0; i <= n; i++) { const [x, y] = [p[i * 2], p[i * 2 + 1]], a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1], m = Math.hypot(dx, dy), h = w / 2 * (1 - .82 * i / n); l.push([x - dy / m * h, y + dx / m * h]); r.unshift([x + dy / m * h, y - dx / m * h]); } [...l, ...r].forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); };
  raya('86 12 92 20 84 38 100 50 88 66 102 78 95 94', '#f00', 6.5); raya('100 50 114 54 121 67', '#f00', 4.4); raya('84 38 72 44 66 56', '#f00', 4);
  for (const d of ['74 66 66 44 78 32 71 2', '108 62 122 50 117 36', '48 106 34 118 40 134 12 148', '94 102 104 122 92 138 104 156 98 186', '112 88 130 96 152 87', '46 72 30 66 20 74', '64 104 68 124 58 140']) raya(d, '#0f0', 6.5);
  g.globalCompositeOperation = 'source-over'; g.beginPath(); AGUJERO.forEach(p => g.lineTo(...p)); g.closePath(); g.strokeStyle = '#000066'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#0000ff'; g.fill();
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
});
/* Estampado: el dibujo del huevo sin sombra, brillo ni recorte, en una textura; el alfa guarda el relieve (lo pintado sobresale). */
const estampas = new Map(), listas = new Map();
/* guarda una docena de estampados; los que nadie usa desde hace rato se sueltan */
const limpia = () => { for (const [k, x] of listas) { if (listas.size <= 12) break; if (x.usos || performance.now() - x.hora < 5000) continue; x.t.dispose(); x.mat.forEach(m => m?.dispose()); listas.delete(k); estampas.delete(k); } };
function estampa(id) {
  if (estampas.has(id)) return estampas.get(id);
  const p = (async () => {
    const J = globalThis.J, W = 384, H = 456, s = (J.originales?.huevo || J.huevo)(id, 0), base = /<path d="M80 8[^>]*fill="(#[0-9a-f]{3,8})"/i.exec(s.replace(/<clipPath.*?<\/clipPath>/, ''))?.[1] || '#ffffff', marca = /<g clip-path="url\(#([^)]+)\)">/.exec(s)?.[1];
    let d = s.slice(s.indexOf(`<g clip-path="url(#${marca})">`)).replace(`clip-path="url(#${marca})"`, '').replace(/<path [^>]*fill-rule="evenodd"[^>]*\/>/g, '').replace(/<path [^>]*opacity="\.55"\/>(?=<\/g><\/svg>)/, '').replace(/<\/g><\/svg>$/, '');
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 160 190">${d}</svg>`); await im.decode();
    await cede(); const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const q = g.getImageData(0, 0, W, H).data, n = W * H; let a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = q[i * 4 + 3] / 255;
    /* el relieve, suavizado en cuatro pasadas; entre una y otra se suelta el hilo: así no da un tirón al asomar un huevo */
    for (const p of [1, W, 1, W]) { await cede(); const m = p * 2, f = n - m, borde = (i, h) => { for (; i < h; i++) { let z = 0; for (let k = -2; k <= 2; k++) z += a[Math.min(n - 1, Math.max(0, i + k * p))]; b[i] = z / 5; } }; borde(0, m); for (let i = m; i < f; i++) b[i] = (a[i - m] + a[i - p] + a[i] + a[i + p] + a[i + m]) / 5; borde(f, n); [a, b] = [b, a]; }
    await cede(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = base; g.fillRect(0, 0, W, H); const f = new Uint32Array(g.getImageData(0, 0, W, H).data.buffer), u = new Uint8Array(n * 4), o = new Uint32Array(u.buffer); for (let y = 0; y < H; y++) for (let x = 0, i = y * W, j = (H - 1 - y) * W; x < W; x++, i++, j++) { o[j] = f[i]; u[j * 4 + 3] = a[i] * 255; }
    const t = new T.DataTexture(u, W, H); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    const e = { t, base, mat: [], usos: 0, hora: performance.now() }; listas.set(id, e); limpia(); return e;
  })(); p.catch(() => estampas.delete(id)); estampas.set(id, p); return p;
}
function matHuevo(id, fase) {
  const e = listas.get(id); if (e.mat[fase]) return e.mat[fase]; const osc = new T.Color(e.base); osc.offsetHSL(0, .1, 0).multiplyScalar(.06);
  const m = plastico({ color: '#ffffff', map: e.t, roughness: .34, brillo: 1, filo: '#ffffff', fuerza: .4, calor: .12 }), a = m.onBeforeCompile, U = { uG: { value: grietas() }, uF: { value: fase }, uO: { value: osc } }; m.customProgramCacheKey = () => 'huevo';
  m.onBeforeCompile = s => { a(s); Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uG; uniform float uF; uniform vec3 uO;\nfloat raja(vec2 u) { vec4 g = texture2D(uG, u); return uF == 1. ? g.r : uF == 2. ? g.g * (1. - step(.25, g.b)) : 0.; }')
      .replace('#include <map_fragment>', 'vec4 mp = texture2D(map, vMapUv); diffuseColor.rgb *= mp.rgb; float rj = smoothstep(.35, .65, raja(vMapUv)); float ag = uF == 2. ? texture2D(uG, vMapUv).b : 0.; if (ag > .75) discard; float luzR = smoothstep(.35, .65, raja(vMapUv + vec2(-.011, .009))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), max(luzR * .7, smoothstep(.12, .3, ag))); diffuseColor.rgb = mix(diffuseColor.rgb, uO, rj);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float h = texture2D(map, vMapUv).a, r0 = raja(vMapUv); vec2 dh = vec2(texture2D(map, vMapUv + ux).a - h, texture2D(map, vMapUv + uy).a - h) * 1.1 - vec2(raja(vMapUv + ux) - r0, raja(vMapUv + uy) - r0) * 1.6;
          vec3 px = normalize(dFdx(-vViewPosition)), py = normalize(dFdy(-vViewPosition)), r1 = cross(py, normal), r2 = cross(normal, px); float de = dot(px, r1) * faceDirection; normal = normalize(abs(de) * normal - sign(de) * (dh.x * r1 + dh.y * r2)); }`); };
  return e.mat[fase] = m;
}
const crema = una(() => plastico({ color: '#fff6e6', sombra: false, roughness: .55, side: T.DoubleSide, fuerza: .3 })), nacar = una(() => plastico({ color: '#ffe9cf', roughness: .6, fuerza: .25 })), hondo = una(() => new T.MeshBasicMaterial({ color: '#38194f' }));
const huevo = {
  capa: 'mundo', caja: [160, 190], ancla: [80, 182], unidad: 100, reserva: 0, clave: par => par,
  trae(par) { const id = par.split('|')[0], e = listas.get(id); if (e) { e.hora = performance.now(); return null; } return estampa(id); },
  crea(par) {
    const [id, f] = par.split('|'), fase = Math.min(3, +f || 0), o = new T.Group(), yo = new T.Group(), e = listas.get(id); o.add(yo); e.usos++; let tapa, t0 = 0, ojs;
    const m = matHuevo(id, fase === 3 ? 0 : fase);
    if (fase < 3) yo.add(malla(GEO.entero(), m)); else { const b = new T.Group(); yo.add(b); b.add(malla(GEO.abajo(), m), malla(GEO.abajoD(), nacar()), malla(GEO.filo(), crema())); tapa = new T.Group(); const t = new T.Group(); t.position.y = -1.1; t.add(malla(GEO.arriba(), m), malla(GEO.arribaD(), nacar()), malla(GEO.filo(), crema())); tapa.add(t); yo.add(tapa); }
    if (fase === 2) { const iris = irisDe(globalThis.J.fig?.(id) || id); yo.add(sinHuella(malla(GEO.dentro(), hondo())), malla(GEO.borde(), crema())); ojs = new T.Group(); ojs.add(ojo(iris, .155, 1.0, .455, .125), ojo(iris, -.135, 1.0, .455, .135)); yo.add(ojs); }
    const desf = (id.charCodeAt(0) * 1.7) % TAU; suelto(o);
    return { o, cambia(_, alEmpezar) { if (alEmpezar) t0 = -1; }, cuadro(dt, t, info) {
      if (info.foto) { yo.rotation.y = -.12; if (tapa) pon(9); return; } const s = info.t || 0; if (t0 < 0) t0 = 0;
      yo.rotation.y = Math.sin(t * .9 + desf) * (fase === 2 ? .16 : .34); const k = Math.sin(t * 2.3 + desf) * .012; yo.scale.set(1 - k, 1 + k, 1 - k); if (ojs) { ojs.position.x = Math.sin(t * 1.3) * .03; const p = t % 2.9; ojs.scale.y = p < .16 ? 1 - .9 * Math.sin(p / .16 * Math.PI) : 1; ojs.position.y = 1.0 * (1 - ojs.scale.y); } if (tapa) pon(s);
    }, suelta() { e.usos--; } };
    /* la tapa salta y cae a un lado */
    function pon(s) { const k = Math.min(1, s / .55), a = k * k * (3 - 2 * k); tapa.position.set(.78 * a, 1.1 + (1 - Math.pow(2 * k - .75, 2) / .5625) * .55 * (k < 1 ? 1 : 0) * (k > 0 ? 1 : 0) + (.34 - 1.1) * a, .12 * a); tapa.rotation.z = -a * 124 * RAD; tapa.rotation.x = a * .35; tapa.scale.setScalar(1 - .34 * a); }
  },
};
/* colores del ojo que asoma: un color vivo por huevo */
const irisDe = id => ({ a: '#ffcb3a', e: '#ffd23f', i: '#2cc6ee', o: '#ff4f4f', u: '#ff8fcb', m: '#ff7a46', p: '#ff9b2e', s: '#3fbf55', l: '#8fa2ff', t: '#ff9426', d: '#3f9bff', n: '#ff9d3f', f: '#ff5fae', r: '#35c0ff', c: '#ffd23f', b: '#ff8a2e', g: '#3f9bff', h: '#b77cff', j: '#e8862a', nn: '#3fbf4a', v: '#ff8fb0', q: '#f0a01f', z: '#19c3b1', y: '#9a66ff', k: '#ff4f5f', x: '#5ff5e1', w: '#b4e030', 'en-a': '#f0a01f', 'en-i': '#4fc93f', 'en-v': '#ffd23f' })[id] || '#ffb52e';

/* ================= REGALO ================= */
const abanico = una(() => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 u; uniform float uT; void main(){ float r = length(u), a = atan(u.x, u.y), s = .55 + .45 * sin(a * 11. + uT * .7) * sin(a * 5. - uT * .4 + 1.); float k = pow(max(0., 1. - r / 1.25), 1.5) * smoothstep(1.75, 1.25, abs(a)) * smoothstep(-.05, .12, u.y + .05); gl_FragColor = vec4(vec3(1., .80, .28) * k * (s * 1.25 + .35), k * s); }' }));
const abanicoG = una(() => new T.PlaneGeometry(2.6, 1.3).translate(0, .6, 0));
const caraG = una(() => { const z = .598, m = [[-.2, .485], [-.1, .455], [0, .447], [.1, .455], [.2, .485], [.19, .40], [.14, .325], [.07, .287], [0, .275], [-.07, .287], [-.14, .325], [-.19, .40]], elipse = (x, y, a, b) => Array.from({ length: 16 }, (_, i) => [x + a * Math.cos(i / 16 * TAU), y + b * Math.sin(i / 16 * TAU)]);
  return { feliz: mergeGeometries([arco([[-.40, .54, z], [-.36, .60, z], [-.31, .615, z], [-.26, .60, z], [-.22, .54, z]], .026), arco([[.40, .54, z], [.36, .60, z], [.31, .615, z], [.26, .60, z], [.22, .54, z]], .026), arco([[-.15, .45, z], [-.08, .385, z], [0, .362, z], [.08, .385, z], [.15, .45, z]], .026)]),
    grande: inflada(m, { h: .03, r: .025, aros: 2 }), lenguaG: inflada(elipse(0, .335, .105, .05), { h: .03, r: .03, aros: 2 }), oh: inflada(elipse(0, .39, .078, .095), { h: .03, r: .025, aros: 2 }), lenguaO: inflada(elipse(0, .342, .048, .035), { h: .03, r: .03, aros: 2 }) }; });
/* fase: [x, y, z, giro z, giro x, escala] de la tapa */
const TAPA = [[0, .90, 0, 0, 0, 1], [-.02, 1.13, 0, 9, 6, 1], [-.80, 1.13, -.12, 50, 12, .86]];
const regalo = {
  capa: 'mundo', caja: [200, 200], ancla: [100, 186], unidad: 100, reserva: 2, clave: () => '', trae: (_, M = regalo.M) => (M.geos.cosas ? null : M.trae('cosas')),
  crea(par, M) {
    const G = M.geos.cosas, C = caraG(), o = new T.Group(), yo = new T.Group(), z = .598; o.add(yo); let fase = 0, ult = -9, est = [...TAPA[0]], vel = [0, 0, 0, 0, 0, 0], brinco = 0;
    const caja = malla(G.caja, pintado()), tapa = malla(G.tapa, pintado()); yo.add(caja, tapa);
    const caras = [new T.Group(), new T.Group(), new T.Group()]; caras[0].add(sinHuella(malla(C.feliz, oscuro())));
    for (const [i, r, b, l] of [[1, .135, C.oh, C.lenguaO], [2, .125, C.grande, C.lenguaG]]) caras[i].add(ojo('#ff8a1f', .31, .58, z - .045, r), ojo('#ff8a1f', -.31, .58, z - .045, r), sinHuella(malla(b, boca(), 0, 0, z)), sinHuella(malla(l, lengua(), 0, 0, z + .014))); yo.add(...caras);
    const luz = sinHuella(malla(abanicoG(), abanico(), 0, .88, -.35)); luz.receiveShadow = false; yo.add(luz);
    const fi = new T.Group(), est3 = [[.24, 1.62, .42, '#fff'], [-.08, 1.30, .26, '#fff'], [.66, 1.30, .30, '#ff7fc4']].map(([x, y, e, c], i) => { const q = sinHuella(malla(estrellaGeo(), c === '#fff' ? doradoMat() : rosa(), x, y, .1 - i * .1)); q.scale.setScalar(e); fi.add(q); return q; }), pa = new T.InstancedMesh(papelGeo(), papelMat(), 9), lug = [[.10, 1.66], [.46, 1.60], [.80, 1.42], [-.18, 1.50], [.50, 1.32], [.86, 1.04], [.16, 1.20], [-.06, 1.78], [.32, 1.80]], co = new T.Color(); lug.forEach((_, i) => pa.setColorAt(i, co.set(FIESTA[(i + 1) % 5]))); sinHuella(pa); pa.frustumCulled = false; fi.add(pa); yo.add(fi); let sale = 0; suelto(o); pa.frustumCulled = false;
    return { o, cambia(p, alEmpezar) { const f = Math.min(2, +p || 0), sigue = M.t - ult < .6; if (alEmpezar && !sigue) { est = [...TAPA[f]]; vel.fill(0); sale = f === 2 ? 1 : 0; } else if (f !== fase) { brinco = 1; if (f === 2) { vel[1] = 5; sale = 0; } } fase = f; caras.forEach((c, i) => { c.visible = i === f; }); luz.visible = f > 0; fi.visible = f === 2; },
      cuadro(dt, t, info) {
        ult = M.t; const q = TAPA[fase], h = Math.min(dt, .033), foto = info.foto;
        for (let i = 0; i < 6; i++) { vel[i] += ((q[i] - est[i]) * 130 - vel[i] * 11) * h; est[i] += vel[i] * h; } if (foto) est = [...q]; brinco = Math.max(0, brinco - dt * 1.8);
        const f = foto ? 0 : t, tem = fase === 0 ? Math.max(0, Math.sin(f * 1.1)) ** 12 : 0; tapa.position.set(est[0], est[1] + (fase ? Math.sin(f * 2.2) * .025 : tem * .05), est[2]); tapa.rotation.set(est[4] * RAD, 0, (est[3] + (fase ? Math.sin(f * 1.7) * 2.5 : Math.sin(f * 26) * 2.4 * tem)) * RAD); tapa.scale.setScalar(est[5]);
        const s = Math.sin(brinco * 9) * brinco * .10 + Math.sin(f * 2.6) * .008; yo.scale.set(1 - s, 1 + s, 1 - s); yo.rotation.set(.17, -.20 + Math.sin(f * .8) * .13, 0); abanico().uniforms.uT.value = t; luz.rotation.y = -yo.rotation.y;
        if (fi.visible) { sale = foto ? 1 : Math.min(1, sale + dt * 1.7); const k = 1 - (1 - sale) ** 3; fi.position.set(0, (1 - k) * .75, 0); fi.scale.set(.25 + .75 * k, .3 + .7 * k, 1); est3.forEach((e, i) => { e.rotation.set(0, Math.sin(f * 1.4 + i * 2) * .6, Math.sin(f * 1.1 + i) * .25 + [-.2, .25, .3][i]); e.position.y = [1.62, 1.30, 1.30][i] + Math.sin(f * 1.8 + i * 1.7) * .05; });
          lug.forEach(([x, y], i) => pa.setMatrixAt(i, MT.compose(PT.set(x + Math.sin(f + i * 2) * .03, y + Math.sin(f * 1.6 + i) * .05, .15 * Math.sin(i * 5)), QT.setFromEuler(E.set(f * 1.3 + i, f * .9 + i * 2, i)), ST.setScalar(.14)))); pa.instanceMatrix.needsUpdate = true; }
      }, suelta() { pa.dispose(); } };
  },
};
const rosa = una(() => plastico({ color: '#ff7fc4', sombra: false, roughness: .3, brillo: 1, fuerza: .4, calor: .2 }));

/* ================= TROFEO y RAYITO ================= */
const trofeo = {
  capa: 'mundo', caja: [160, 160], ancla: [80, 152], unidad: 100, reserva: 2, clave: par => String(+par || 0), trae: (_, M = trofeo.M) => (M.geos.trofeos ? null : M.trae('trofeos')),
  crea(par, M) { const o = new T.Group(), m = malla(M.geos.trofeos['t' + (+par || 0)] || M.geos.trofeos.t0, pintado()); o.add(m);
    return { o, gira: true, cuadro(dt, t, info) { const k = info.foto ? 1 : Math.min(1, (info.t || 0) / 1.5); m.rotation.set(.10, info.foto ? -.22 : (1 - (1 - k) ** 3) * TAU + Math.sin(t * .9) * .5, 0); } }; // una vuelta al salir y luego se balancea, siempre de cara
  },
};
const rayito = {
  capa: 'mundo', z: 1, caja: [40, 40], ancla: [20, 20], unidad: 40, reserva: 24, clave: () => '',
  crea() { const o = new T.Group(), m = malla(rayoGeo(), doradoMat()); o.add(m); const d = Math.random() * TAU; return { o, cuadro(dt, t, info) { m.rotation.y = info.foto ? -.3 : Math.sin(t * 1.9 + d) * .75; m.position.y = info.foto ? 0 : Math.sin(t * 2.6 + d) * .03; } }; },
};
export const tipos = { huevo, regalo, trofeo, rayito };
/* Chispas y confeti del lienzo de efectos (js/nucleo.js) con volumen: cada forma y color se pinta una vez, con luz y sombra. */
const sellos = new Map();
function sello(f, c) {
  const k = f + c; if (sellos.has(k)) return sellos.get(k); const o = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = o.getContext('2d'), x = new T.Color(c), t = (l, s = 0) => '#' + x.clone().offsetHSL(0, s, l).getHexString();
  g.translate(32, 31); const forma = e => { g.beginPath(); if (f === 'c') g.arc(0, 0, 26 * e, 0, 7); else if (f === 'h') { e *= 2.35; g.moveTo(0, 10 * e); g.bezierCurveTo(-16 * e, -1 * e, -9 * e, -14 * e, 0, -5 * e); g.bezierCurveTo(9 * e, -14 * e, 16 * e, -1 * e, 0, 10 * e); } else puntas(28 * e, .54).forEach(p => g.lineTo(p[0], -p[1])); g.closePath(); }; g.lineJoin = 'round';
  g.translate(0, 2.5); g.fillStyle = g.strokeStyle = t(-.2); g.lineWidth = 4; forma(1); g.fill(); g.stroke(); g.translate(0, -3.5); const d = g.createLinearGradient(-8, -28, 10, 28); d.addColorStop(0, t(.14)); d.addColorStop(.5, c); d.addColorStop(1, t(-.09)); g.fillStyle = g.strokeStyle = d; g.lineWidth = 3; forma(.97); g.fill(); g.stroke();
  g.fillStyle = '#ffffffb8'; g.beginPath(); f !== 'e' ? g.ellipse(-9 - (f === 'h' ? 2 : 0), -11, 8, 5, -.7, 0, 7) : g.ellipse(-4.5, -11, 2.6, 7, .38, 0, 7); g.fill(); sellos.set(k, o); return o;
}
/* El papelito: 24 posturas de media vuelta por color, ya pintadas (el lado claro, de canto y el oscuro). Doscientos a la vez, trazados uno a uno, pesaban más que toda la escena. */
const tiras = new Map(), POSTURAS = 24, LADO = 40, FINO = 30, PAPELITO = 15; // el más grande que hay, a dos puntos y pico por píxel
function tiraDe(c) {
  if (tiras.has(c)) return tiras.get(c); const o = Object.assign(document.createElement('canvas'), { width: LADO * POSTURAS, height: FINO }), g = o.getContext('2d'), e = LADO / 18;
  for (let i = 0; i < POSTURAS; i++) {
    const k = 1 - 2 * i / (POSTURAS - 1), w = PAPELITO * Math.abs(k) + 1.5, h = PAPELITO * .66; g.setTransform(e, 0, 0, e, LADO * (i + .5), FINO / 2); g.fillStyle = c;
    g.beginPath(); g.moveTo(-w / 2, -h / 2); g.quadraticCurveTo(0, -h / 2 - h * .3 * k, w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.quadraticCurveTo(0, h / 2 - h * .3 * k, -w / 2, h / 2); g.closePath(); g.fill(); g.fillStyle = k > 0 ? `rgba(255,255,255,${(.42 * k * k).toFixed(2)})` : `rgba(43,21,64,${(.34 * (1 - k * k) + .12).toFixed(2)})`; g.fill();
  }
  tiras.set(c, o); return o;
}
/* R: puntos del lienzo por píxel */
function chispa3d(g, q, R) {
  const suelta = q.f === 'e' || q.f === 'c' || q.f === 'h', a = q.f === 'e' ? q.a * .45 : q.f === 'h' ? Math.sin(q.a) * .35 : q.a, c = Math.cos(a) * R, s = Math.sin(a) * R; g.setTransform(c, s, -s, c, q.x * R, q.y * R);
  if (suelta) { const l = q.s * 1.2; g.drawImage(sello(q.f, q.c), -l * 1.12, -l * 1.12, l * 2.24, l * 2.24); return; }
  const k = Math.cos(q.a * 2), i = Math.round((1 - k) / 2 * (POSTURAS - 1)), w = Math.min(LADO, Math.ceil(Math.abs(k) * 17) * 2 + 8), e = q.s * 18 / PAPELITO / LADO; // solo el trozo que ocupa
  g.drawImage(tiraDe(q.c), i * LADO + (LADO - w) / 2, 0, w, FINO, -w * e / 2, -FINO * e / 2, w * e, FINO * e);
}
export function inicia(M) {
  regalo.M = trofeo.M = M; const J = globalThis.J; if (!J || !globalThis.document) return; J.chispa3d = chispa3d;
  /* foto del rayito para el contador y para los que vuelan por encima de todo */
  M.foto('rayito', '', 128).then(u => { if (!u) return; M.fotoRayito = u; const s = document.querySelector('#rayitos > svg.rayito'); if (s) s.innerHTML = `<image href="${u}" width="40" height="40"/>`; });
}
