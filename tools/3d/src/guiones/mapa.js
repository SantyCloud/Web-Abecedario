import { T, mergeGeometries, RoundedBoxGeometry, Pieza, C, mez, suave, TAU, tinta, porPartes, deUna } from '../piezas.js';
import { plastico } from '../modelos.js';
import { creaKit } from '../mundos/base.js';
import { caramelo } from '../figuras/letras.js';
import { nube, NUBE } from '../mundos/superficies.js';
import { basta, sencilla, sinDentro, sombraRala } from '../mundos/aligera.js';
import { esRosita, tira } from '../mundos/rosita.js';
import { papel } from '../paleta.js';
/* El mapa de aventura: una sola isla larga con los cinco mundos, vista desde arriba en ángulo. El suelo se curva hacia el fondo
   (como un rodillo), así siempre hay horizonte y solo se dibuja lo cercano. El HTML manda: el scroll mueve la cámara y cada botón
   .nodo se recoloca sobre su pedestal. a = a lo largo del viaje, b = a lo ancho; de pie el viaje viene hacia la cámara (a = z, b = x)
   y tumbado va hacia la derecha (a = x, b = z). */
const LETRA = .325, RAD = Math.PI / 180, V3 = (x, y, z) => new T.Vector3(x, y, z), A = V3(), B = V3(), TROZO = 8, MAR = -.42;
const TIERRA = [ // lo que un mundo no diga en su «tierra» sale de aquí
  { a: '#2f9a45', b: '#8fd24c', camino: '#ffe6ad', borde: '#a9683a', arena: '#f0dc96', agua: '#27c9bd', hondo: '#0d8f9c', espuma: '#f2fff4', nube: '#ffffff' },
  { a: '#ffd684', b: '#ffedb4', camino: '#ff9d6b', borde: '#e06a45', arena: '#fff4cf', agua: '#2fd0ea', hondo: '#1191da', espuma: '#ffffff', nube: '#ffffff' },
  { a: '#ff86bb', b: '#ffb7d8', camino: '#fff1cf', borde: '#c9437f', arena: '#ffdcae', agua: '#ffb340', hondo: '#ef6a2a', espuma: '#ffeaa8', nube: '#ffd3e6' },
  { a: '#cfe9fb', b: '#ffffff', camino: '#86c5f4', borde: '#4d86d6', arena: '#ffffff', agua: '#3a9be0', hondo: '#1d5cb0', espuma: '#ffffff', nube: '#f2f8ff' },
  { a: '#6a3fc4', b: '#9b6bea', camino: '#43e6d4', borde: '#2a1a78', arena: '#ff8fdc', agua: '#2b1a72', hondo: '#120a3a', espuma: '#ff62d2', nube: '#b59cff', cosmos: 1 },
];
const CLAVES = ['a', 'b', 'camino', 'borde', 'arena', 'agua', 'hondo', 'espuma', 'nube'], SOMBRIO = C('#c3c1d8');
const VISTA = { true: { fi: 45 * RAD, fov: 30, hor: .885, foco: .52, lean: .36, med: .52 }, false: { fi: 35 * RAD, fov: 27, hor: .80, foco: .5, lean: .24, med: .40 } };
/* ruido suave y azar con semilla */
const h2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }, rui = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = suave(x - i, 0, 1), v = suave(y - j, 0, 1); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const dado = n => () => { n = n * 16807 % 2147483647; return n / 2147483647; };

/* ---------- materiales propios, con la curva del suelo ---------- */
/* El azar del suelo y del agua, en una textura pequeña: cada mancha es una sola lectura en vez de cuatro senos por punto. */
const uRu = { value: (() => { const z = dado(7), t = new T.DataTexture(Uint8Array.from({ length: 65536 }, () => z() * 256), 256, 256, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })() };
const U = { uDob: { value: new T.Vector2(0, .02) }, uT: { value: 0 }, uRu };
const DOBLA = 'float dq = max(0., uDob.x - transformed.z); transformed.y -= uDob.y * dq * dq;', RUIDO = 'uniform sampler2D uRu; float hm(vec2 p){ return texture2D(uRu, (floor(p) + .5) / 256.).r; } float rm(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(uRu, (i + f * f * (3. - 2. * f) + .5) / 256.).r; }';
const dobla = (m, k, { atr = '', pasa = '', cab = '', color = '', normal = '', luz = '' } = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uDob; varying vec3 vP; ${atr}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position; ${pasa} ${DOBLA}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform float uT; ${cab} ${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${luz}`); }; m.customProgramCacheKey = () => 'mapa' + k; return m; };
const mTierra = dobla(new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), 'tierra', { color: 'float n1 = rm(vP.xz * 1.15 + 3.), n2 = rm(vP.xz * 4.2); diffuseColor.rgb *= 1. + .13 * (smoothstep(.47, .53, n1 + (n2 - .5) * .16) - .5) + .10 * (n2 - .5);' });
const mCamino = dobla(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), 'camino', { color: 'diffuseColor.rgb *= .96 + .09 * rm(vP.xz * 5.);' });
const mAgua = dobla(new T.MeshStandardMaterial({ vertexColors: true, roughness: .22 }), 'agua', { atr: 'attribute float orilla; attribute vec4 espuma; varying float vO; varying vec4 vE;', pasa: 'vO = orilla; vE = espuma;', cab: 'varying float vO; varying vec4 vE;',
  color: `float ol = rm(vP.xz * vec2(1.1, 1.9) + uT * .25), o2 = rm(vP.xz * vec2(2.3, 3.1) - uT * .32); float q = -vO + (ol - .5) * .34; float es = smoothstep(.30, .24, q); float fr = fract(q * .95 - uT * .16); es = max(es, smoothstep(.0, .06, fr) * smoothstep(.20, .12, fr) * smoothstep(2.3, .5, q) * .75); es = max(es, smoothstep(.66, .70, ol * .55 + o2 * .5) * .30 * (1. - vE.w)); diffuseColor.rgb = mix(diffuseColor.rgb, vE.rgb, es);`,
  normal: 'normal = normalize(normal + (vec3(rm(vP.xz * 2.2 + uT * .5), 0., rm(vP.xz * 2.2 - uT * .4 + 9.)) - vec3(.5, 0., .5)) * .5);',
  luz: 'vec2 ce = floor(vP.xz * 3.2), ff = fract(vP.xz * 3.2) - .5; float hh = hm(ce); float st = step(.72, hh) * smoothstep(.20 * hh, .0, length(ff + (vec2(hm(ce + 3.), hm(ce + 7.)) - .5) * .6)) * (.55 + .45 * sin(uT * 2. + hh * 40.)); totalEmissiveRadiance += vE.w * (vec3(1., .95, 1.) * st * 1.3 + vE.rgb * es * .7);' });

/* ---------- piezas de los nodos (medidas para un nodo de ancho 1) ---------- */
/* verde: ya la sabe · color de tocar: la que toca ahora · gris: todavía no · oro: trofeo ganado */
const COLOR = { ya: ['hecho', 'hecho2'], va: ['tocar', 'tocar2'], no: ['#d3d1e2', '#a19dbb'], jefe: ['#7c3df0', '#3a1766'], jefeno: ['#c4c1d8', '#928eae'], jefeya: ['#ffcb1f', '#d98a00'] };
const torno = (pts, col, seg = 40) => tinta(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), seg), col), hechas = new Map(), una = (k, f) => { if (!hechas.has(k)) hechas.set(k, f()); return hechas.get(k); };
const redondo = (r, y, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [r - b + Math.cos(a) * b, y - b + Math.sin(a) * b]; });
const pedestal = (est, ap) => una('p' + est + ap + esRosita(), () => {
  const [c, o] = COLOR[est].map(x => C(papel(x) || x)), crema = C(est.endsWith('no') ? '#eceaf3' : '#ffffff'), g = [torno([[.455, -.6], [.45, .0], ...redondo(.45, .055, .035), [.40, .056], ...redondo(.395, .15, .045), [.325, .150], [.318, .132], [0, .132]], (p, n) => { const r = Math.hypot(p.x, p.z); return r < .321 ? crema : p.y < .057 ? o : mez(o, c, .25 + (p.y - .05) * 12); })];
  if (!est.startsWith('jefe')) { const m = torno([[0, -.05], [.23, -.05], [.262, -.03], ...redondo(.272, .05, .035, 5), [.226, .05], [.220, .03], [0, .03]], p => Math.hypot(p.x, p.z) < .2235 && p.y > 0 ? new T.Color(1.6, 1.6, 1.62) : p.y < -.02 ? o : c); m.applyMatrix4(new T.Matrix4().makeRotationX(Math.PI / 2 - VISTA[ap].med)); m.translate(...MED(ap)); g.push(m); }
  else for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, s = new T.SphereGeometry(.034, 12, 9); s.translate(Math.cos(a) * .418, .075, Math.sin(a) * .418); g.push(tinta(s, () => est === 'jefeno' ? C('#cfc8e6') : C('#ffd23f'))); }
  return mergeGeometries(g); });
const MED = ap => [0, .272 * Math.cos(VISTA[ap].med) + .035, .47];
const sombraPedestal = ap => una('pedS' + ap, () => { const b = () => C('#fff'), m = torno([[0, -.05], [.262, -.03], [.272, .05], [0, .05]], b, 20); m.applyMatrix4(new T.Matrix4().makeRotationX(Math.PI / 2 - VISTA[ap].med)); m.translate(...MED(ap)); return mergeGeometries([torno([[.46, -.6], [.45, .055], [.395, .15], [0, .132]], b, 24), m]); });
const mPed = plastico({ color: '#ffffff', vertexColors: true, roughness: .34, brillo: .9, sombra: false, filo: '#ffffff', fuerza: .4, calor: .1 }), mCartel = plastico({ color: papel('tinta'), roughness: .42, brillo: .6, sombra: false, filo: '#a67bff', fuerza: .5 }), mMarco = plastico({ color: papel('marco'), roughness: .35, brillo: .8, sombra: false, filo: '#ffffff', fuerza: .5, calor: .2 }), mPalo = plastico({ color: '#ffffff', roughness: .6, sombra: false, fuerza: .3 });
const luces = f => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, forceSinglePass: true, fog: false, vertexColors: true, ...f });
const halo = () => una('halo', () => { const g = new T.RingGeometry(.40, .80, 48, 4); g.rotateX(-Math.PI / 2); return tinta(g, p => C('#ffb52e').multiplyScalar(.6 * Math.pow(Math.max(0, 1 - (Math.hypot(p.x, p.z) - .40) / .40), 1.7))); }), aro = () => una('aro', () => { const g = new T.RingGeometry(.46, .60, 56, 2); g.rotateX(-Math.PI / 2); return tinta(g, p => C('#ffc84a').multiplyScalar(Math.abs(Math.hypot(p.x, p.z) - .53) < .02 ? .8 : 0)); });
/* figura apagada: mismo material, sin color */
const grises = new WeakMap(), gris = m => { if (!m.isMeshStandardMaterial) return m; if (!grises.has(m)) { const q = m.clone(); q.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.3, .59, .11))) * vec3(.86, .82, 1.06), .84) * .86;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => m.customProgramCacheKey() + '|gris'; grises.set(m, q); } return grises.get(m); };

/* solo dan sombra las piezas grandes de cada figura */
const sombras = o => { let m = 0; const l = []; o.updateMatrixWorld(true); o.traverse(q => { if (!q.isMesh || q.userData.rala) return; const g = q.geometry; g.boundingSphere || g.computeBoundingSphere(); q.receiveShadow = true; l.push(q); m = Math.max(m, q.userData.radio = g.boundingSphere.radius * q.matrixWorld.getMaxScaleOnAxis()); }); for (const q of l) { q.castShadow = !q.material.transparent && q.userData.radio > m * .45; if (q.castShadow) sombraRala(q, .1); else if (q.userData.som) q.userData.som.castShadow = false; } };

/* ---------- cielo: mezcla seguida de los colores de dos mundos ---------- */
const mCielo = new T.ShaderMaterial({ depthWrite: false, uniforms: { uA: { value: C('#fff') }, uB: { value: C('#fff') }, uG: { value: C('#fff') }, uH: { value: .85 }, uE: { value: 0 }, uP: { value: 1 }, uT: U.uT, uRu }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 u; uniform vec3 uA, uB, uG; uniform float uH, uE, uP, uT; ${RUIDO} void main(){ float y = (u.y - uH) / (1. - uH); vec3 c = mix(uA, uB, smoothstep(-.1, 1.25, y)); float d = length((u - vec2(.72, uH + .01)) * vec2(uP, 1.)); c += uG * (.42 * exp(-d * 7.) + .16 * exp(-d * 2.4)) * (1. - uE * .5); vec2 q = u * vec2(uP, 1.) * 46., i = floor(q); float h = hm(i); c += uE * step(.80, h) * smoothstep(.22, .0, length(fract(q) - .5)) * (.5 + .5 * sin(uT * 2. + h * 50.)); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` });
const nubeGeo = () => una('nube', () => sinDentro(nube('#d6dcf4', '#ffffff', NUBE.slice(0, 5), 11), NUBE.slice(0, 5), [1, .84, .82])), nubeSom = () => una('nubeS', () => basta(nube('#fff', '#fff', NUBE.slice(0, 5), 9), .3)), nubeLejos = () => una('nubel', () => nube('#e6ecfa', '#ffffff', NUBE, 14));
const mNube = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: .16 });
const mSom = new T.MeshBasicMaterial(), mSomD = new T.MeshBasicMaterial({ side: T.DoubleSide }), ADORNOS = []; // piezas de cada mundo, una vez
const piezasDe = (M, n) => ADORNOS[n] ||= porPartes(function* () {
  const q = M.mundos[n], K = creaKit({ solVista: M.dirSol, detalle: M.detalle, contraluz: q.ambiente.contraluz }); let l = []; try { l = (q.adornosMapa || M.mundos[0].adornosMapa)(K); } catch (e) { console.error(e); } yield;
  for (const p of l) { p.geo.computeBoundingBox(); const b = p.geo.boundingBox; p.r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * .82; p.h = b.max.y; p.tri = (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3; if (p.sombra !== false) { p.som = sencilla(p.geo, .2); yield; } if (p.tri > 600) { p.geo = sencilla(p.geo, .065, false); yield; } } return { K, l };
});

/* ---------- la isla: camino, relieve, mar y adornos para unas medidas dadas ---------- */
let guardada = null; // la última isla, para volver al mapa sin rehacerla
/* al cambiar los colores de los mundos se hace todo de nuevo */
export const inicia = M => M.alTema.push(() => { guardada?.suelta(); guardada = null; tira(ADORNOS.map(a => a?.olvida()?.l)); ADORNOS.length = 0; mCartel.color.set(papel('tinta')); mMarco.color.set(papel('marco')); });
/* lo que se puede ir haciendo antes de abrirlo (adelanta.js): los adornos del mundo que toca y las piezas de los nodos */
const nodosYa = porPartes(function* () { for (const ap of [M0.H > M0.W, M0.H <= M0.W]) { for (const e in COLOR) { pedestal(e, ap); yield; } sombraPedestal(ap); yield; } halo(); aro(); yield; nubeGeo(); yield; nubeSom(); yield; nubeLejos(); yield; });
let M0 = null; export const previas = M => { M0 = M; const n = globalThis.J.L[globalThis.J.siguiente() || 'a']?.mundo ?? 0; return [nodosYa, piezasDe(M, n), ...(n < 4 ? [piezasDe(M, n + 1)] : []), ...(n ? [piezasDe(M, n - 1)] : [])]; };
/* una pieza de cada material, para prepararlos con la portada quieta */
export const ensaya = async M => {
  const J = globalThis.J, sig = J.siguiente() || 'a', geo = una('ensayo', () => tinta(new T.BoxGeometry(.1, .1, .1), () => C('#fff'))), l = [], pon = (m, varias) => { const o = varias ? new T.InstancedMesh(geo, m, 1) : new T.Mesh(geo, m); if (varias) o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3), 3); o.receiveShadow = true; l.push(o); };
  for (const m of [mTierra, mCamino, mAgua, mPed, mMarco, mCartel, mCielo]) pon(m); for (const m of new Set([mPed, mNube, ...ADORNOS.flatMap(a => a?.hecho ? a.ya().l.map(p => p.mat) : [])])) pon(m, true);
  for (const m of [luces({}), caramelo('#7a7299'), new T.MeshBasicMaterial({ map: new T.DataTexture(new Uint8Array(4), 1, 1), transparent: true, toneMapped: false })]) pon(m); l.push(new T.InstancedMesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#ffffff', emissiveIntensity: .3 }), 1));
  for (const [tipo, par, ...g] of [['huevo', sig + '|0', q => q, gris], ['borron', 'burlon|1.00|' + (J.mundos[J.L[sig]?.mundo ?? 0].disfraz || ''), gris]]) { const h = M.tipos[tipo]; await h.trae?.(par, M); for (const m of g) { const { o } = h.crea(par, M); o.traverse(q => { if (q.isMesh) { q.material = Array.isArray(q.material) ? q.material.map(m) : m(q.material); q.receiveShadow = true; } }); l.push(o); } } return l;
};
class Isla {
  constructor(M, d) {
    Object.assign(this, d, { M, trozos: new Map(), g: new T.Group(), siembras: [] }); const { nodos, ap } = this; this.col = TIERRA.map((q, n) => { const o = { cosmos: q.cosmos || 0 }, t = { ...q, ...(M.mundos[n].tierra || {}) }; for (const k of CLAVES) { o[k] = C(t[k]); if (this.cerrado[n] && k !== 'nube') o[k].lerp(SOMBRIO, k === 'agua' || k === 'hondo' ? .45 : .62); } return o; });
    this.nu = nodos.map(n => [n.a, n.b, n.w]); this.k0 = [nodos[0].a - 2.6, ap ? 0 : nodos[0].b]; this.kn = [[...this.k0], ...this.nu.map(q => [q[0], q[1]])]; this.aF = this.nu.at(-1)[0]; this.ini = Math.min(this.limites[0] - 1.4, this.k0[0] - 1.2); this.fin = this.aF + 3.1;
    this.camino(); this.losas();
  }
  xz(a, b, y, o) { return this.ap ? o.set(b, y, a) : o.set(a, y, b); }
  cam(a) { const l = this.kn; if (a <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (a < l[i][0]) { const t = (a - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t * t * (3 - 2 * t); } return l.at(-1)[1]; }
  dist(a, b) { const c = this.cam(a), p = (this.cam(a + .05) - this.cam(a - .05)) * 10, f = Math.max(0, a - this.aF, this.k0[0] - a); return Math.hypot((b - c) / Math.sqrt(1 + p * p), f); }
  mundo(a, m = 1.5) { const l = this.limites; for (let n = 1; n < 5; n++) if (a < l[n] + m) return [n - 1, suave(a, l[n] - m, l[n] + m)]; return [4, 0]; }
  color(k, m, o) { o.copy(this.col[m[0]][k]); if (m[1] > 0) o.lerp(this.col[m[0] + 1][k], m[1]); return o; }
  /* cuánto falta para la orilla: positivo en tierra */
  costa(a, b) { const { ap, medio: w } = this, o = (rui(a * .42, b > 0 ? 4 : 19) - .5) * 1.5 + (rui(a * 1.25, b > 0 ? 9 : 31) - .5) * .5, m = ap ? w + o - Math.abs(b) : b > 0 ? 3.05 + o * .55 - b : 8.6 + o + b; return Math.min(m, (a - this.ini) * .9 + o * .4, (this.fin - a) * .9 + o * .4); }
  alto(a, b) { const d = this.dist(a, b), co = this.costa(a, b), l = suave(d, 1.05, 3.4), f = this.ap ? 0 : suave(-b, 3.6, 9.5), h = l * (.16 + .62 * rui(a * .5 + 5, b * .5) * suave(co, .2, 1.8)) + f * (.5 + 2.1 * rui(a * .27, b * .3 + 8)); return T.MathUtils.lerp(-1.15, h, suave(co, -.75, .42)); }
  *trozo(i) {
    const { ap, lado: [b0, b1] } = this, a0 = i * TROZO, na = ap ? 28 : 26, nb = Math.round((b1 - b0) / (ap ? .27 : .31)), da = TROZO / na, db = (b1 - b0) / nb, H = new Float32Array((na + 3) * (nb + 3)), K = nb + 3; for (let i = -1; i <= na + 1; i++) for (let j = -1; j <= nb + 1; j++) H[(i + 1) * K + j + 1] = this.alto(a0 + i * da, b0 + j * db); yield;
    const P = new Pieza(), W = new Pieza(), or = [], es = [], n = V3(), v = V3(), c = C('#fff'), q = C('#fff'), arr = V3(0, 1, 0), co = [];
    for (let i = 0; i <= na; i++) { if (i % 7 === 6) yield; for (let j = 0; j <= nb; j++) { const a = a0 + i * da, b = b0 + j * db, o = (i + 1) * K + j + 1, y = H[o], ga = (H[o + K] - H[o - K]) / (2 * da), gb = (H[o + 1] - H[o - 1]) / (2 * db), s = this.costa(a, b), d = this.dist(a, b), m = this.mundo(a + (rui(a * .9, b * .9) - .5) * 2.2, .22); co.push(s);
      this.color('a', m, c).lerp(this.color('b', m, q), T.MathUtils.clamp(suave(rui(a * .55 + 40, b * .55), .25, .75) * .75 + y * .22, 0, 1)); c.lerp(this.color('borde', m, q), .38 * (1 - suave(d, .55, 1.05))); c.lerp(this.color('arena', m, q), (1 - suave(s + (rui(a * 2, b * 2) - .5) * .3, .22, .62)) * .95); if (y < MAR) c.multiplyScalar(.8);
      this.xz(-ga, -gb, 1, n).normalize(); P.vert(this.xz(a, b, y, v), n, c);
      const mw = this.mundo(a + (rui(a * .5, b * .3) - .5) * 2, 1.3); this.color('agua', mw, c).lerp(this.color('hondo', mw, q), suave(-s, .3, 4.5)); W.vert(this.xz(a, b, MAR, v), arr, c); or.push(s); this.color('espuma', mw, q); es.push(q.r, q.g, q.b, T.MathUtils.lerp(this.col[mw[0]].cosmos, this.col[Math.min(4, mw[0] + 1)].cosmos, mw[1])); } } yield;
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const o = i * (nb + 1) + j, A1 = o + nb + 1, B1 = o + 1, D = A1 + 1, x = Math.max(co[o], co[A1], co[B1], co[D]), y = Math.min(co[o], co[A1], co[B1], co[D]), t = ap ? [o, A1, B1, B1, A1, D] : [o, B1, A1, B1, D, A1]; if (x > -.95) P.i.push(...t); if (y < .35) W.i.push(...t); }
    const g = new T.Group(), t = new T.Mesh(P.geo(), mTierra), wg = W.geo(); wg.setAttribute('orilla', new T.Float32BufferAttribute(or, 1)); wg.setAttribute('espuma', new T.Float32BufferAttribute(es, 4)); const w = new T.Mesh(wg, mAgua); for (const x of [t, w]) { x.userData.hondo = 6; x.receiveShadow = true; x.frustumCulled = false; g.add(x); } this.g.add(g); return g;
  }
  /* todo lo que se ve entre a0 y a1 (y el mundo «otro»), a ratos */
  *prepara(a0, a1, otro) {
    for (let i = Math.floor(a0 / TROZO); i <= Math.floor(a1 / TROZO); i++) if (!this.trozos.has(i)) { const g = yield* this.trozo(i); if (this.trozos.has(i)) { this.g.remove(g); g.children.forEach(x => x.geometry.dispose()); } else { g.visible = false; this.trozos.set(i, g); } yield; }
    const l = this.limites; for (let m = 0; m < 5; m++) if (!this.sembrados?.has(m) && (m === otro || l[m] < a1 + 5 && (m < 4 ? l[m + 1] : this.fin) > a0 - 5)) { const p = piezasDe(this.M, m); while (!p.poco()) yield; yield* this.siembra(m); yield; }
  }
  /* con el mapa puesto: lo de al lado y, si está parado, los mundos que faltan. Unos milisegundos por cuadro, para que deslizar no dé tirones */
  sigue(a0, a1, parado) {
    a0 -= TROZO; a1 += TROZO; if (!this.va) { const l = this.limites, otro = parado ? l.findIndex((_, m) => !this.sembrados?.has(m)) : -1; let falta = otro >= 0; for (let i = Math.floor(a0 / TROZO); i <= Math.floor(a1 / TROZO); i++) falta ||= !this.trozos.has(i); if (!falta) return; this.va = porPartes(() => this.prepara(a0, a1, otro)); }
    const fin = performance.now() + 4; do if (this.va.poco()) this.va = null; while (this.va && performance.now() < fin);
  }
  /* solo existen los trozos cercanos */
  mira(a0, a1) {
    const i0 = Math.floor(a0 / TROZO), i1 = Math.floor(a1 / TROZO); for (let i = i0; i <= i1; i++) if (!this.trozos.has(i)) this.trozos.set(i, deUna(this.trozo(i)));
    const p0 = Math.max(0, Math.floor((a0 - this.k0[0]) / this.paso) - 6), p1 = Math.max(p0, Math.ceil((a1 - this.k0[0]) / this.paso) + 6); this.pista.geometry.setDrawRange(p0 * this.porPaso, (p1 - p0) * this.porPaso); // del camino, solo el tramo que se ve
    for (const [i, g] of this.trozos) g.visible = i >= i0 && i <= i1; if (this.trozos.size > 14) for (const [i, g] of this.trozos) if (i < i0 - 2 || i > i1 + 2) { g.children.forEach(x => x.geometry.dispose()); this.g.remove(g); this.trozos.delete(i); break; }
  }
  camino() {
    const P = new Pieza(), perf = [[-.74, -.10, 0], [-.70, .03, 0], [-.60, .085, 0], [-.565, .088, 0], [-.56, .06, 1], [0, .075, 1], [.56, .06, 1], [.565, .088, 0], [.60, .085, 0], [.70, .03, 0], [.74, -.10, 0]], N = perf.length, c = C('#fff'), q = C('#fff'), v = V3(), n = V3(), a0 = this.k0[0], pasos = Math.ceil((this.aF - a0) / .17), up = V3(0, 1, 0); this.largo = [];
    for (let i = 0; i <= pasos; i++) { const a = a0 + (this.aF - a0) * i / pasos, b = this.cam(a), p = (this.cam(a + .04) - this.cam(a - .04)) / .08, l = Math.sqrt(1 + p * p), m = this.mundo(a, .25), punta = Math.min(1, i / 5); this.largo.push([a, b, p]);
      perf.forEach(([u, y, t], j) => { const w = u * Math.sqrt(punta), s = perf[Math.min(N - 1, j + 1)], r = perf[Math.max(0, j - 1)], dy = (s[1] - r[1]) / (s[0] - r[0]); this.color(t ? 'camino' : 'borde', m, c); if (t) c.lerp(q.set('#ffffff'), .10 + .10 * (1 - Math.abs(u) / .56)); else c.lerp(q.set('#ffffff'), y > .08 ? .22 : 0); n.set(0, 1, 0); this.xz(p / l * dy, -dy / l, 1, n).normalize(); P.vert(this.xz(a - p / l * w, b + w / l, y * punta - (1 - punta) * .12, v), n, c); }); }
    for (let i = 0; i < pasos; i++) for (let j = 0; j < N - 1; j++) { const o = i * N + j, A1 = o + N, B1 = o + 1, D = A1 + 1; P.i.push(...(this.ap ? [o, A1, B1, B1, A1, D] : [o, B1, A1, B1, D, A1])); }
    this.porPaso = (N - 1) * 6; this.paso = (this.aF - a0) / pasos; const g = P.geo(); this.pista = new T.Mesh(g, mCamino); this.pista.receiveShadow = true; this.pista.userData.hondo = 5; this.pista.frustumCulled = false; this.g.add(this.pista);
  }
  /* huellas redondas: doradas hasta donde ha llegado */
  losas() {
    const l = [], c = C('#fff'), meta = this.meta; let s = 0, ant = this.largo[0]; for (const q of this.largo) { s += Math.hypot(q[0] - ant[0], q[1] - ant[1]); ant = q; if (s < .62) continue; s = 0; if (this.nu.some(n => Math.hypot(n[0] - q[0], n[1] - q[1]) < n[2] * .5 + .12)) continue; const ya = q[0] < meta; this.color('borde', this.mundo(q[0], .1), c).lerp(C('#ffffff'), ya ? 0 : .35); l.push({ a: q[0], b: q[1], y: .062, e: ya ? 1 : .72, col: ya ? C('#ffc21a') : c.clone(), ry: 0 }); }
    this.pon(una('losa', () => torno([[.155, -.03], ...redondo(.155, .045, .035, 4), [0, .05]], () => C('#ffffff'), 20)), mPed, l, { sombra: false, r: .2, h: .1 });
  }
  /* sombra: sí, no, o la pieza sencilla que la hace (en la capa 1, que solo ve la luz) */
  pon(geo, mat, sitios, { sombra = true, r, h }) { if (!sitios.length) return null; const o = new T.InstancedMesh(geo, mat, sitios.length), q = new T.Quaternion(), e = new T.Euler(), v = V3(), s = V3(); o.frustumCulled = false; o.userData.hondo = 3; o.count = 0; /* hasta que «cuadro» las coloque: si no, un instante salen todas amontonadas al principio de la isla */ o.castShadow = sombra === true; o.receiveShadow = true; for (const d of sitios) { this.xz(d.a, d.b, d.y, v); d.m = new T.Matrix4().compose(v, q.setFromEuler(e.set(d.rx || 0, d.ry, 0)), s.setScalar(d.e)); d.r = r * d.e; d.h = h * d.e; d.x = v.x; d.z = v.z; } o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(sitios.length * 3).fill(1), 3); const x = { o, l: sitios }; if (sombra.isBufferGeometry) { const q = x.so = new T.InstancedMesh(sombra, mat.side === T.DoubleSide ? mSomD : mSom, 0); q.instanceMatrix = o.instanceMatrix; q.frustumCulled = false; q.castShadow = true; q.layers.set(1); this.g.add(q); } this.siembras.push(x); this.g.add(o); return x; }
  /* ¿algo de radio r y alto h en (a, b) taparía un nodo, un cartel o el camino? */
  tapa(a, b, r, h, y = 0) { const { ap, tf } = this, x = ap ? b : a, z = ap ? a : b; for (const n of [...this.nodos, ...this.carteles]) { const nx = ap ? n.b : n.a, nz = ap ? n.a : n.b, w = n.w * .5; if (Math.abs(x - nx) < r + w * (n.ancho || .95) && z + r > nz - w * .9 && z - (y + h) / tf - r * .6 < nz + w * 2.1) return true; } return false; }
  /* los adornos de un mundo, cuando se acerca */
  *siembra(n) {
    (this.sembrados ||= new Set()).add(n); const { K, l } = piezasDe(this.M, n).ya(), z = dado(97 + n * 131), a0 = Math.max(this.ini, this.limites[n]), a1 = n < 4 ? this.limites[n + 1] : this.fin, [b0, b1] = this.ap ? [-this.medio, this.medio] : [-9, 3], area = (a1 - a0) * (b1 - b0) / 150, puestos = [], tono = this.cerrado[n] ? C('#b3add8') : C('#ffffff'), { ap, tf } = this; this.kits = [...(this.kits || []), K]; const carga = l.reduce((s, p) => s + p.tri * (p.n || 10) * (p.sombra === false ? .6 : 1), 0) * area / (a1 - a0), cabe = Math.min(1, (ap ? 4000 : 2500) / carga);
    for (const p of [...l].sort((x, y) => y.h * (y.e?.[1] || 1) - x.h * (x.e?.[1] || 1))) { const s = [], N = Math.max(1, Math.round((p.n || 10) * area * (p.tri > 700 ? cabe : 1.35) * this.M.detalle)), [e0, e1] = p.e || [.8, 1.2]; yield; for (let i = 0; i < N * 9 && s.length < N; i++) { const a = a0 + z() * (a1 - a0), b = b0 + z() * (b1 - b0), e = (e0 + z() * (e1 - e0)) * (i > N * 5 ? .62 : 1) * (!ap && b < -4 ? 1.12 : 1), r = p.r * e, h = p.h * e, d = this.dist(a, b); if (d < .74 + Math.min(r, .5) * .9 || d < .78 + r * .72 || this.costa(a, b) < .40 + Math.min(1, r) * .55 || this.tapa(a, b, r, h * .9) || !ap && h > 1 && b < -6.2) continue;
      if (h > .9) { let mal = false; for (let q = .5; q < h / tf + .3 && !mal; q += .5) mal = (ap ? this.dist(a - q, b) : this.dist(a, b - q)) < .55 + r * .5; if (mal) continue; } if (puestos.some(q => Math.hypot(q[0] - a, q[1] - b) < (q[2] + r) * .72)) continue;
      puestos.push([a, b, r]); s.push({ a, b, e, y: this.alto(a, b) - .03, ry: z() * TAU, col: tono.clone().multiplyScalar(.92 + z() * .14) }); } this.pon(p.geo, p.mat, s, { sombra: p.som || false, r: p.r, h: p.h }); }
  }
  /* nubes: tapan los mundos cerrados (sin esconder letras) y pasean por las orillas */
  nubes() {
    const z = dado(41), l = [], { ap, nodos } = this; for (let n = 0; n < 5; n++) { const a0 = this.limites[n], a1 = n < 4 ? this.limites[n + 1] : this.fin + 1, ce = this.cerrado[n], N = Math.round((a1 - a0) * (ce ? 2.6 : .32)), w = this.medio; let i = 0; for (let k = 0; k < N * 8 && i < N; k++) { const a = a0 + (ce ? .4 : 0) + z() * (a1 - a0), e = ce ? (k < N * 3 ? .62 + z() * .5 : .34 + z() * .3) : .4 + z() * .35, y = ce ? .8 + z() * .7 : 1 + z() * .8, b = ap ? (ce ? (z() * 2 - 1) * (w + .8) : (z() < .5 ? -1 : 1) * (w + .5 + z() * 1.5)) : (ce ? -9.5 + z() * 13 : -8.5 + z() * 3); if (this.tapa(a, b, e * 1.45, e * .8, y) || l.some(q => Math.hypot((q.a - a) * (ap ? 1.3 : .8), (q.b - b) * (ap ? .8 : 1.3)) < (q.e + e) * .82)) continue; i++; l.push({ a, b, y, e, ry: (z() - .5) * .5, f: z() * TAU, col: this.col[n].nube }); } }
    this.nube = this.pon(nubeGeo(), mNube, l, { r: 2.2, h: .9, sombra: nubeSom() });
  }
  /* cada cuadro: coloca lo que se ve, siguiendo la curva. Con el mapa quieto (igual) solo se mueven las nubes; los colores se mandan cuando cambian las que se ven */
  cuadro(V, t, igual) {
    const sin = !!this.M.sencilla, otra = sin !== this.sin; this.sin = sin; /* con materiales sencillos, aquí también la sombra la echan solo las figuras y los pedestales */
    for (const x of this.siembras) {
      if (otra) x.hecho = false; if (x.vuela === undefined) x.vuela = x.l.some(d => d.f); if (igual && x.hecho && !x.vuela) continue; const { o, so, l } = x, a = o.instanceMatrix.array; let n = 0, h = 7, i = 0;
      for (const d of l) { i++; if (!V.ve(d.x, d.z, d.r, d.h)) continue; a.set(d.m.elements, n * 16); a[n * 16 + 13] = d.y - V.baja(d.z) + (d.f ? Math.sin(t * .6 + d.f) * .10 : 0); if (d.f) a[n * 16 + 12] = d.x + Math.sin(t * .23 + d.f) * .22; h = Math.imul(h, 31) + i | 0; n++; }
      o.count = n; if (so) so.count = sin ? 0 : n; if (n) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceMatrix.needsUpdate = true; }
      if (!x.hecho || h !== x.h) { const c = o.instanceColor.array; let j = 0; for (const d of l) if (V.ve(d.x, d.z, d.r, d.h)) { c[j++] = d.col.r; c[j++] = d.col.g; c[j++] = d.col.b; } x.h = h; o.instanceColor.needsUpdate = true; } x.hecho = true;
    }
  }
  suelta() { for (const g of this.trozos.values()) g.children.forEach(x => x.geometry.dispose()); this.pista.geometry.dispose(); for (const s of this.siembras) { s.o.dispose(); s.so?.dispose(); } }
}

/* ---------- el guion ---------- */
const mapa = { sel: '.p-mapa', suMundo: null, crea(el, M) {
  const tira = el.querySelector('.tira'); if (!tira) return {}; M.ponMundo(null); el.classList.add('en3dm'); tira.dataset.suyo = '';
  const cam = M.cam, raiz = new T.Group(), cielo = new T.Mesh(new T.PlaneGeometry(2, 2), mCielo), lejanas = new T.InstancedMesh(nubeLejos(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#ffffff', emissiveIntensity: .3 }), 7); cielo.frustumCulled = lejanas.frustumCulled = false; lejanas.userData.hondo = 7; cielo.renderOrder = 90; /* después de lo opaco: solo cuesta donde se ve */ raiz.add(cielo, lejanas); M.E.add(raiz);
  /* la sombra de todos los pedestales de letra, de una vez y con una pieza sencilla */
  const somPed = new T.InstancedMesh(sombraPedestal(false), mSom, 40); somPed.count = 0; somPed.frustumCulled = false; somPed.castShadow = true; somPed.layers.set(1); raiz.add(somPed);
  let isla = null, nodos = [], carteles = [], W = 0, H = 0, ap = true, vi = VISTA.true, k = 1, F = 0, listo = false, vivo = true, x0 = 0, xh = 14, fov = 30, cerca = 7, curva = .02, luz = '', sol = '', abc = null, rapi = null, cuantas = 0, nl = [], tx = 1, ty = 1, viejosC = [], quieto = 0, obra = null, sx = 0, sy = 0, sx1 = -1, sy1 = -1, F1 = NaN, F2 = NaN, ni = null; tira.style.opacity = 0;
  const V = { baja: z => { const q = Math.max(0, x0 - z); return curva * q * q; }, ve(x, z, r, h) { if (z < x0 - xh - r - h * 1.6 - .5 || z > x0 + cerca + r + h * 1.4) return false; return Math.abs(x - cam.position.x) < fondo(z, 0) * tx + r; } };
  const fondo = (z, y) => (cam.position.z - z) * Math.cos(vi.fi) + (cam.position.y - y + V.baja(z)) * Math.sin(vi.fi);
  const scroll = () => ap ? tira.scrollTop : tira.scrollLeft, foco = () => ap ? (scroll() + vi.foco * H) * k / Math.sin(vi.fi) : (scroll() + W / 2) * k;
  function mide() {
    W = M.W; H = M.H; if (!W || !H || !el.isConnected) return; ap = el.classList.contains('alto'); vi = VISTA[ap]; const zonas = [...el.querySelectorAll('.zona')], uno = el.querySelector('.nodo:not(.es):not(.jefe-n)') || el.querySelector('.nodo'); k = 2.2 / uno.offsetWidth; M.k = k; const s = Math.sin(vi.fi);
    fov = ap ? vi.fov : Math.min(vi.fov, 2 * Math.atan(.38 * H / W) / RAD); ty = Math.tan(fov / 2 * RAD); tx = ty * W / H; const D = H * k / 2 / ty, be = Math.atan((1 - 2 * vi.foco) * ty), pr = Math.tan(vi.fi - Math.atan((2 * vi.hor - 1) * ty)), alto = D * Math.sin(vi.fi - be), atras = D * Math.cos(vi.fi - be); M.d = D; xh = 2 * (alto - pr * atras) / pr; curva = pr / 2 / xh; cerca = atras - alto / Math.tan(vi.fi + fov / 2 * RAD) + .4; V.atras = atras; V.alto = alto;
    cam.fov = fov; cam.aspect = W / H; cam.near = 2; cam.far = D + 70; cam.rotation.set(-vi.fi, 0, 0); cam.updateProjectionMatrix(); U.uDob.value.y = curva; mCielo.uniforms.uH.value = vi.hor; mCielo.uniforms.uP.value = W / H;
    const largo = z => (ap ? z.offsetTop * k / s : z.offsetLeft * k), viejos = new Map(nodos.map(n => [n.el, n])); nodos = []; carteles = [];
    zonas.forEach((z, i) => { z.querySelectorAll('.nodo').forEach(e => { const cl = e.classList, jefe = cl.contains('jefe-n'), es = cl.contains('es'), est = cl.contains('ya') ? 'ya' : cl.contains('va') ? 'va' : 'no', x = z.offsetLeft + e.offsetLeft, y = z.offsetTop + e.offsetTop, n = viejos.get(e) || { el: e, fig: null, sale: 0, toca: -9, izq: 1 }; Object.assign(n, { jefe, es, est, zona: i, w: e.offsetWidth * k, px: x, py: y - e.offsetHeight * .12, alt: e.offsetHeight, a: ap ? y * k / s : x * k, b: ap ? (x - W / 2) * k : (e.offsetTop / H - .54) * H * k / s * .8, clave: jefe ? (est === 'no' ? 'jefeno' : est === 'ya' ? 'jefeya' : 'jefe') : est }); n.pri = e === z.querySelector('.nodo'); n.lado = ap ? (n.b < 0 !== jefe ? 1 : -1) : n.pri && !i ? 1 : -1; /* de pie, hacia el hueco del camino; con el jefe, al revés, que en ese lado está la última letra. Tumbado va a la izquierda, sobre el camino ya andado: a la derecha tapaba la letra siguiente */ nodos.push(n); });
      const h = z.querySelector('h2'), pri = nodos.find(n => n.zona === i), w = h.offsetWidth * k + .36, al = h.offsetHeight * k + .16, z0 = largo(z); let a = z0 + (pri.a - z0) * (i ? .27 : .19), b = Math.sign(-pri.b) * Math.min(W * k / 2 - w / 2 - (i ? .12 : -.4), W * k * (i ? .21 : .27)); /* el primero, más al fondo y al lado: allí Rapi le tapaba el nombre */
      if (!ap) { let mejor = 1e9; for (const y of H < 500 ? [-2.95] : H < 620 ? [-3.8] : [-3.8, -4.4]) for (let x = z0 + w / 2 + (i ? -w / 2 : H < 500 ? 2 : 1); x < z0 + w / 2 + (H < 620 ? 7.5 : 5); x += .3) { const c = Math.abs(x - z0 - w / 2 - 1) * .12 - y * .1 + nodos.reduce((s, n) => s + Math.max(0, w / 2 + n.w * .42 - Math.abs(x - n.a)) * Math.max(0, y + 1 - n.b + n.w * (n.jefe ? 1.15 : .95) / Math.tan(vi.fi)), 0); if (c < mejor) { mejor = c; a = x; b = y; } } }
      carteles.push({ h, a, b, w, ancho: 1, al }); });
    const meta = nodos.find(n => n.es), limites = zonas.map(largo), datos = { ap, nodos, carteles, limites, cerrado: zonas.map(z => z.classList.contains('cerrada')), meta: meta ? meta.a : nodos.at(-1).a + 1, medio: W * k / 2 * (ap ? .90 : 1), lado: ap ? [-(fondoLejos() * tx + .8), fondoLejos() * tx + .8] : [-(xh + 3.5), cerca + 1.5], tf: Math.tan(vi.fi) * .92 }, clave = JSON.stringify([ap, W, H, k, datos.meta, datos.cerrado, nodos.map(n => n.clave), M.mundos.map(q => !!q.tierra)]);
    /* la isla se hace a ratos, y mientras el motor no pinta */
    obra = porPartes(function* () {
      if (isla) raiz.remove(isla.g); if (guardada?.clave !== clave) { guardada?.suelta(); guardada = null; const q = new Isla(M, datos); yield; q.nubes(); q.clave = clave; guardada = q; yield; } isla = guardada; while (isla.va && !isla.va.poco()) yield; isla.va = null; raiz.add(isla.g); for (const n of nodos) if (n.g) monta(n); quitaCarteles();
      if (!listo) F = foco(); luz = sol = ''; yield* isla.prepara(...tramo()); pon(true); cuadro(0, M.t); listo = true; tira.style.opacity = '';
    });
  }
  const tramo = () => ap ? [F - xh - 2.5, F + cerca + 1] : [F - fondoLejos() * tx - .5, F + fondoLejos() * tx + .5];
  const fondoLejos = () => (V.atras + xh) * Math.cos(vi.fi) + (V.alto + curva * xh * xh) * Math.sin(vi.fi);
  /* cámara, luces y cielo según por dónde vaya */
  function pon(todo) {
    if (M.niebla !== ni) luz = ''; /* otro ha vuelto a poner las luces (cambio de escalón) */ else if (!todo && F === F2) return; F2 = F; const x = ap ? 0 : F; x0 = ap ? F : 0; cam.position.set(x, V.alto, x0 + V.atras); cam.updateMatrixWorld(true); U.uDob.value.x = x0;
    const [n, q] = isla.mundo(F, 3.2), c = n + '|' + q.toFixed(3); if (c !== luz) { luz = c; const p = M.mundos[n].ambiente, r = M.mundos[Math.min(4, n + 1)].ambiente; M.ambiente(p, r, q); ni = M.niebla = [5, 34]; const u = mCielo.uniforms; u.uA.value.copy(M.E.fog.color); u.uB.value.set(p.entorno[2]).lerp(A1.set(r.entorno[2]), q); u.uG.value.copy(M.sol.color); u.uE.value = T.MathUtils.lerp(isla.col[n].cosmos, isla.col[Math.min(4, n + 1)].cosmos, q); sol = ''; const nu = isla.color('nube', [n, q], A1); lejanas.material.color.copy(nu); }
    M.rayos.visible = false; M.polvo.position.set(x, 0, x0);
    const s = Math.round(F / 1.5) * 1.5, ks = s + luz; if (ks !== sol) { sol = ks; M.enc.centro = ap ? [0, 0, s - 2.2] : [s, 0, -1.5]; M.colocaSol(); }
    const [i, j] = tramo(); isla.mira(i, j); for (let m = 0; m < 5; m++) { const l = isla.limites, a = l[m], b = m < 4 ? l[m + 1] : isla.fin; if (!isla.sembrados?.has(m) && a < j + 5 && b > i - 5) { deUna(isla.siembra(m)); if (!todo) break; } }
    if (todo || !nl.length) nl = [[.10, .035, 26, 1.1], [.36, .055, 30, 1.25], [.60, .02, 28, .9], [.86, .06, 31, 1.35], [.24, .10, 34, .8], [.72, .105, 34, .85], [1.0, .015, 27, .9]].map(([px, py, d, e]) => { const D = M.d + d - 8, u = M.punto(px * W, H * (1 - vi.hor - py * (ap ? 1 : 1.5)), D, A); return { p: A.clone().sub(B.set(x, 0, x0)), e: e * H * u * (ap ? .042 : .062), v: px * 7 }; });
  }
  const A1 = new T.Color(), m4 = new T.Matrix4();
  /* pedestal, letra y luces de un nodo */
  function monta(n) {
    if (n.g) { raiz.remove(n.g); } const g = n.g = new T.Group(), p = new T.Mesh(pedestal(n.clave, ap), mPed); p.receiveShadow = true; p.castShadow = n.jefe; g.add(p); n.cuerpo = g; g.position.set(ap ? n.b : n.a, .03, ap ? n.a : n.b); n.z = g.position.z; n.x = g.position.x;
    if (!n.jefe && abc) { const le = J.may(n.el.dataset.id), m = new T.Mesh(abc['l_' + le], caramelo(n.est === 'no' ? '#8d89aa' : papel('tinta'))), [x, y, z] = MED(ap), f = vi.med; n.le = LETRA * (le === 'Ñ' ? .84 : 1); m.scale.setScalar(n.le); m.position.set(x, y - (le === 'Ñ' ? .022 : 0) + Math.sin(f) * .045, z + Math.cos(f) * .045); m.rotation.x = -f; g.add(m); n.letra = m; }
    if (n.es) { n.aro?.material.dispose(); n.haz?.material.dispose(); n.aro = new T.Mesh(aro(), luces({})); n.haz = new T.Mesh(halo(), luces({})); n.haz.position.y = .05; n.aro.position.y = .06; g.add(n.aro, n.haz); }
    if (n.fig) g.add(n.fig.caja); raiz.add(g);
  }
  /* figuras: se cargan al acercarse y se sueltan al alejarse */
  async function trae(n) {
    const h = n.el.querySelector('.fig [data-f3]'), def = h && M.tipos[h.dataset.f3]; if (!def) { n.sin = true; n.el.classList.add('pinta'); return; } n.pide = true; cuantas++;
    try { const par = h.dataset.par || ''; await def.trae?.(par, M); if (!vivo) return; const f = def.crea(par, M); f.cambia?.(par, true); const [cw, ch] = def.caja, dino = n.est === 'ya' && !n.jefe, caja = new T.Group(); caja.add(f.o); const e = def.unidad * Math.min((dino ? .98 : n.jefe ? .92 : .80) / cw, (dino ? .98 : n.jefe ? .92 : .84) / ch); caja.scale.setScalar(e); caja.position.set(0, .135, dino ? (ap ? -.15 : -.19) : 0); caja.rotation.x = -vi.lean; if (n.est === 'no') f.o.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(gris) : gris(o.material); }); sombras(f.o); n.fig = { f, caja, e, el: h, info: info() }; n.sale = 0; n.g?.add(caja); }
    catch (e) { console.warn('Sin figura', e); n.sin = true; } finally { n.pide = false; cuantas--; }
  }
  const info = () => ({ op: 1, izq: false, w: 60, h: 60, px: 0, py: 0, esc: 1, u: k, t: 9, prop: 1 }), suelta = n => { if (!n.fig) return; n.fig.caja.removeFromParent(); n.fig.f.suelta?.(); n.fig = null; };
  /* Rapi, al lado del nivel que toca */
  async function traeRapi() { const n = nodos.find(q => q.es), def = M.tipos.rapi; if (!n || !def || rapi) return; rapi = {}; const pu = J.E.puesto || {}, par = n.el.querySelector('.aqui [data-f3]')?.dataset.par || ['quieto', pu.casco || 'clasico', pu.color || 'coral', pu.patines || 'amarillo', pu.estela || 'polvo', pu.personaje || 'rapi'].join('|'); await def.trae?.(par, M); if (!vivo) return; const f = def.crea(par, M), g = new T.Group(), g2 = new T.Group(); f.cambia?.(par, true); g2.add(f.o); sombras(f.o); g2.rotation.x = -vi.lean * .8; g.add(g2); raiz.add(g); rapi = { f, g, g2, n, sale: 0, info: { ...info(), izq: n.lado > 0 }, el: n.el.querySelector('.aqui svg') }; }
  const quitaCarteles = () => { for (const { g } of viejosC) { raiz.remove(g); g.traverse(o => { if (o.geometry && o.geometry !== hechas.get('palo')) o.geometry.dispose(); if (o.userData.texto) { o.material.map.dispose(); o.material.dispose(); } }); } viejosC = []; };
  function cartel(c) {
    const g = c.g = new T.Group(), t = new T.Group(); viejosC.push(c); const b = new T.Mesh(new RoundedBoxGeometry(c.w - .14, c.al - .14, .16, 4, .075), mCartel), m = new T.Mesh(new RoundedBoxGeometry(c.w, c.al, .12, 4, .06), mMarco); b.position.z = .035; 
    const f = getComputedStyle(c.h), px = parseFloat(f.fontSize), q = 2.4, li = document.createElement('canvas'), x2 = li.getContext('2d'), pinta = () => { li.width = Math.ceil(c.h.offsetWidth * q); li.height = Math.ceil(c.h.offsetHeight * q); x2.font = `${f.fontWeight} ${px * q}px ${f.fontFamily}`; x2.textAlign = 'center'; x2.textBaseline = 'alphabetic'; const y = li.height * .5 + px * q * .35; x2.fillStyle = '#14062a'; x2.fillText(c.h.textContent, li.width / 2, y + px * q * .07); x2.fillStyle = '#ffffff'; x2.fillText(c.h.textContent, li.width / 2, y); }; pinta();
    const tex = new T.CanvasTexture(li); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const l = new T.Mesh(new T.PlaneGeometry(c.w - .36, c.al - .16), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); l.position.z = .128; l.userData.texto = true; document.fonts?.ready.then(() => { pinta(); tex.needsUpdate = true; });
    t.add(m, b, l); t.position.y = (ap ? .42 : .8) + c.al / 2; t.rotation.x = -(ap ? .5 : .3); g.add(t); for (const s of [-1, 1]) { const p = new T.Mesh(una('palo', () => new T.CylinderGeometry(.075, .095, 1, 14)), mPalo); p.scale.y = t.position.y + .7; p.position.set(s * (c.w / 2 - .42), t.position.y / 2 - .35, -.10); g.add(p); } g.traverse(o => { o.castShadow = o.receiveShadow = !o.userData.texto; }); b.castShadow = false; // la hace su marco
    const x = ap ? c.b : c.a, z = ap ? c.a : c.b; g.position.set(x, Math.max(0, isla.alto(c.a, c.b)), z); c.y = g.position.y; raiz.add(g);
  }
  /* pone el botón de un nodo encima de su pedestal */
  const sitio = (n, x, y, z) => { const f = fondo(z, y), s = M.d / f, X = W / 2 * (1 + (x - cam.position.x) / (f * tx)), Y = H / 2 * (1 - ((y - V.baja(z) - cam.position.y) * Math.cos(vi.fi) + (cam.position.z - z) * Math.sin(vi.fi)) / (f * ty)) - .12 * n.alt * s, t = `translate3d(${(X - n.px + sx).toFixed(1)}px,${(Y - n.py + sy).toFixed(1)}px,0) scale(${s.toFixed(3)})`; if (n.t !== t) { n.t = t; n.el.style.transform = t; } if (n.oc) { n.oc = false; n.el.style.visibility = ''; } };
  const quita = n => { if (n.oc) return; n.oc = true; n.t = ''; n.el.style.visibility = 'hidden'; n.el.style.transform = ''; };
  function cuadro(dt, t) {
    if (!isla) return; sx = tira.scrollLeft; sy = tira.scrollTop; /* una vez, antes de tocar nada: preguntarlo entre botón y botón obliga a recolocar la página */ const igual = dt > 0 && F === F1 && sx === sx1 && sy === sy1; F1 = F; sx1 = sx; sy1 = sy;
    U.uT.value = t; for (const q of isla.kits || []) q.T0.value = t; isla.cuadro(V, t, igual); const cx = ap ? 0 : F;
    nl.forEach((q, i) => lejanas.setMatrixAt(i, m4.makeScale(q.e, q.e, q.e).setPosition(A.copy(q.p).add(B.set(cx + Math.sin(t * .06 + q.v) * .8, 0, x0))))); lejanas.instanceMatrix.needsUpdate = true;
    let mejor = null, md = 1e9, ns = 0; for (const n of nodos) {
      const x = ap ? n.b : n.a, z = ap ? n.a : n.b, ve = V.ve(x, z, n.w * .6, n.w * .9), d = Math.abs(n.a - F); if (!ve) { quita(n); if (n.g) n.g.visible = false; if (n.fig && d > (ap ? xh + 9 : 26)) suelta(n); if (d < (ap ? xh + 5 : fondoLejos() * tx + 5) && !n.fig && !n.pide && !n.sin && d < md) { md = d; mejor = n; } continue; }
      if (!n.fig && !n.pide && !n.sin && d - 50 < md) { md = d - 50; mejor = n; } if (!n.g) monta(n); const g = n.g; g.visible = true; const q = t - n.toca, bo = q < .6 ? Math.sin(q * 21) * Math.exp(-q * 6) * .13 : 0, no = n.el.classList.contains('no-n') ? Math.sin(t * 42) * .09 : 0; g.scale.set(n.w * (1 + bo), n.w * (1 - bo), n.w * (1 + bo)); g.position.set(x + no, .03 - V.baja(z), z); g.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); if (ns < 40 && !n.jefe) { g.updateMatrix(); somPed.setMatrixAt(ns++, g.matrix); }
      if (n.es) { const l = t * .85 % 1; n.aro.scale.setScalar(.95 + l * .5); n.aro.material.color.setScalar((1 - l) * .8); n.haz.material.color.setScalar(.8 + .2 * Math.sin(t * 3)); n.letra && n.letra.scale.setScalar(n.le * (1 + .06 * Math.sin(t * 4.2))); }
      if (n.fig) { const { f, caja, e, info: o } = n.fig; if (n.sale < 1) n.sale = Math.min(1, n.sale + dt * 2.4); const p = n.sale, r = p >= 1 ? 1 : 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2); caja.scale.setScalar(Math.max(.001, e * r)); caja.rotation.z = n.es && !n.jefe ? Math.sin(t * 5) * Math.max(0, Math.sin(t * 1.7)) * .13 : 0; if (n.est !== 'no' || !n.quieta) { o.t += dt; o.w = o.h = n.w / k / 2; f.cuadro?.(dt || .016, t, o, n.fig.el); n.quieta = true; } }
      if (!igual || !n.t || n.oc) sitio(n, x, .05, z);
    }
    somPed.count = ns; somPed.geometry = sombraPedestal(ap); somPed.visible = ns > 0; somPed.instanceMatrix.needsUpdate = true; if (mejor && cuantas < 3) trae(mejor);
    for (const c of carteles) { const x = ap ? c.b : c.a, z = ap ? c.a : c.b; if (!V.ve(x, z, c.w * .6, 1.6)) { if (c.g) c.g.visible = false; continue; } if (!c.g) cartel(c); c.g.visible = true; c.g.position.y = c.y - V.baja(z); }
    if (rapi?.g) { const { n, f, g, g2 } = rapi, x = (ap ? n.b : n.a) + n.lado * (n.w * .40 + (!ap ? n.lado > 0 ? .5 : n.jefe ? -.1 : .36 : n.pri ? .55 : .42)), z = (ap ? n.a : n.b) + (!ap ? n.lado > 0 ? .3 : n.jefe ? 1.35 /* delante: detrás quedaba escondido por el dino de la última letra */ : .75 : n.pri ? (H > W * 1.9 ? 1.95 : 1.4) : .05); g.visible = V.ve(x, z, 1, 2); if (g.visible) { rapi.sale = Math.min(1, rapi.sale + dt * 2); const e = (ap ? .94 : .8) * rapi.sale, s = Math.max(0, Math.sin(t * 1.25)) ** 14 * .35; g.scale.setScalar(Math.max(.001, e)); g.position.set(x, .10 + s - V.baja(z), z); rapi.info.t += dt; f.cuadro?.(dt || .016, t, rapi.info, rapi.el); } }
  }
  const baja = e => { const b = e.target.closest?.('.nodo'), n = b && nodos.find(q => q.el === b); if (n) n.toca = M.t; }; tira.addEventListener('pointerdown', baja, { passive: true });
  M.trae('abc').then(g => { if (!vivo) return; abc = g; for (const n of nodos) if (n.g) monta(n); }, () => {}); traeListo();
  function traeListo() { setTimeout(() => vivo && traeRapi(), 0); }
  return { mundo: null, encuadre: { tipo: 'mapa', mesa: 4, sombra: 11, alto: 12, pon: mide }, nodos: () => nodos, get obra() { return obra; },
    cuadro(dt, t) { if (!isla) return; if (!rapi && nodos.length) traeRapi(); const q = foco(), d = q - F; F = Math.abs(d) > 30 ? q : Math.abs(d) < .002 ? q : F + d * (1 - Math.exp(-dt * 13)); pon(Math.abs(d) > 8); cuadro(dt, t);
      quieto = Math.abs(d) < .01 ? quieto + dt : 0; isla.sigue(...tramo(), quieto > 1);
    },
    cierra() { vivo = false; M.E.remove(raiz); for (const n of nodos) { suelta(n); n.aro?.material.dispose(); n.haz?.material.dispose(); } rapi?.f?.suelta?.(); quitaCarteles(); somPed.dispose(); lejanas.dispose(); lejanas.material.dispose(); cielo.geometry.dispose(); M.polvo.position.set(0, 0, 0); if (isla) raiz.remove(isla.g); } };
} };
export const guiones = [mapa];
