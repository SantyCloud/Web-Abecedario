import * as T from 'three';
import { plastico } from '../modelos.js';
import { M } from '../motor.js';
import { sombraRala, sombraJunta, mallaSombra } from '../mundos/aligera.js';
/* Rapi, el protagonista: esqueleto, ropa, poses y estelas. Para usarlo en un guion:
     const R = creaRapi(M.geos.rapi); algo.add(R.yo); viste(R, J.E.puesto);      // mira a +z, pies en y = 0, mide 2,2
     cada cuadro: posa(R, pose, fase, t, dt, { x, y, salto, alza, brio, rueda, mareo })  → mezcla sola al cambiar de pose
   Poses: quieto, correr, salto, uy, fiesta, dormir, bola (centro a CENTRO de alto; la hace girar quien llama, o rueda: rad/s).
   fase: ciclo de las piernas al correr. x, y: adónde mira (−1..1). salto: altura. alza: brazos arriba (0..1). brio: ganas al correr (0..1). mareo: estrellas al tropezar.
   Al terminar para siempre: R.suelta(). Esculturas: 3d/rapi.bin (cuerpo), 3d/ropa.bin (escultura/rapi_extra.py) y 3d/ropa2.bin (escultura/ropa2.py: lazo, flores, unicornio, corazones),
   que solo se descarga si alguien lleva algo de ella: await traeRopa(Object.values(J.E.puesto)) antes de viste evita verlo cambiar. */
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, RAD = Math.PI / 180, lerp = (a, b, k) => a + (b - a) * k, tope = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = k => k * k * (3 - 2 * k), { sin, cos, abs, max, min } = Math;
export const CENTRO = .93;
const HUESOS = { cadera: [null, 0, .86, -.07], pecho: ['cadera', 0, 1.08, 0], cabeza: ['pecho', 0, 1.42, .02], mandibula: ['cabeza', 0, 1.44, .1], brazoD: ['pecho', .205, 1.19, .03], anteD: ['brazoD', .36, 1.03, .06], manoD: ['anteD', .40, 1.04, .27], brazoI: ['pecho', -.205, 1.19, .03], anteI: ['brazoI', -.36, 1.03, .06], manoI: ['anteI', -.40, 1.04, .27],
  musloD: ['cadera', .2, .84, 0], piernaD: ['musloD', .2, .64, .05], musloI: ['cadera', -.2, .84, 0], piernaI: ['musloI', -.2, .64, .05], cola1: ['cadera', 0, .80, -.36], cola2: ['cola1', 0, .71, -.72], cola3: ['cola2', 0, .765, -1.04], cola4: ['cola3', 0, .97, -1.21] };

/* ---------- colores ---------- */
export const COLORES = {
  coral: { piel: '#ff7447', panza: '#ffe9c4', raya: '#16bfac', pluma: '#16c7b4', claro: '#74f0de', mejilla: '#ff3f6e', filo: '#ffb27a', ceja: '#8e1530' },
  lima: { piel: '#86dc25', panza: '#fffbd2', raya: '#8344ff', pluma: '#8648ff', claro: '#c3a2ff', mejilla: '#ffe23d', filo: '#e2ff96', ceja: '#1f6130' },
  violeta: { piel: '#a26aff', panza: '#ffe8fa', raya: '#22cbf5', pluma: '#22cbf5', claro: '#a6f2ff', mejilla: '#ff62c6', filo: '#e6d2ff', ceja: '#3f158f' },
  turquesa: { piel: '#17cbb7', panza: '#fff1cf', raya: '#ff6844', pluma: '#ff6844', claro: '#ffab86', mejilla: '#ff9088', filo: '#b4fff2', ceja: '#054d5b' },
  dorado: { piel: '#ffbf1f', panza: '#fffae0', raya: '#f2326f', pluma: '#f53a78', claro: '#ff96ba', mejilla: '#ff7f2e', filo: '#fff0a8', ceja: '#8a3f06' },
  rosa: { piel: '#ff72b6', panza: '#fff2f3', raya: '#a96bff', pluma: '#b27dff', claro: '#e9d6ff', mejilla: '#ff2f7c', filo: '#ffd3e8', ceja: '#8a1263' },
};
/* las prendas del segundo archivo se suman al primero en cuanto llegan */
const NUEVA = new Set(['lazo', 'flores', 'unicornio', 'corazones']); let dos = null;
export const traeRopa = cosas => { if (!(cosas || []).some(x => NUEVA.has(x))) return M.trae('ropa'); if (!dos) { const p = dos = Promise.all([M.trae('ropa'), M.trae('ropa2')]).then(([a, b]) => { p.hecho = true; return Object.assign(a, b); }, e => { dos = null; throw e; }); } return dos; };
const mats = new Map(); export const mat = (k, o) => { if (!mats.has(k)) mats.set(k, typeof o === 'function' ? o() : plastico(o)); return mats.get(k); };
/* Q es quién: sin él, Rapi. Los demás (heroes.js) traen sus propios colores, huesos de más, ojos y piezas. */
const pinturas = (n, Q) => mat('c:' + (Q?.id || '') + n, () => { if (Q) return Q.pintura(n); const c = COLORES[n] || COLORES.coral; return {
  piel: plastico({ color: c.piel, zonas: [c.panza, c.raya, '#6d1230'], difusa: c.mejilla, roughness: .5, filo: c.filo, fuerza: .6, calor: .2, hondo: true }), pluma: plastico({ color: c.pluma, zonas: [c.claro], roughness: .5, filo: c.claro, fuerza: .5, side: T.DoubleSide }), codo: plastico({ color: c.pluma, roughness: .5, filo: c.claro, fuerza: .5 }),
  parpado: plastico({ color: c.piel, roughness: .5, sombra: false, side: T.DoubleSide, filo: c.filo, fuerza: .4, calor: .2 }), ceja: plastico({ color: c.ceja, roughness: .55, sombra: false, filo: c.filo, fuerza: .3 }), ovillo: plastico({ color: c.piel, zonas: [c.panza, c.raya], roughness: .45, filo: c.filo, fuerza: .6, calor: .2 }) }; });
const BLANCO = { color: '#ffffff', roughness: .45, fuerza: .2 }, ORO = { color: '#ffd02e', roughness: .3, brillo: .8, filo: '#fff0b0', fuerza: .4 }, LILA = { color: '#7040ff', roughness: .35, filo: '#c9b4ff', fuerza: .3 };
/* cristal: burbujas y casco de astronauta. Transparente en el centro, con borde y brillos de dibujo */
export const cristal = (k, c1, c2, op) => mat(k, () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: new T.Color(c1) }, uB: { value: new T.Color(c2) }, uO: { value: op } },
  vertexShader: 'varying vec3 n, p; void main(){ mat4 m = modelViewMatrix;\n#ifdef USE_INSTANCING\nm = m * instanceMatrix;\n#endif\nvec4 q = m * vec4(position, 1.); n = mat3(m) * normal; p = q.xyz; gl_Position = projectionMatrix * q; }',
  fragmentShader: `varying vec3 n, p; uniform vec3 uA, uB; uniform float uO; void main(){ vec3 N = normalize(n), v = normalize(-p); float f = 1. - clamp(dot(N, v), 0., 1.), r = length(N.xy), a = atan(N.y, N.x), e = pow(f, 2.2);
    float b = smoothstep(.035, .0, abs(r - .80) - .035) * smoothstep(.12, 0., abs(a - 2.3) - .42) + smoothstep(.03, 0., length(N.xy - vec2(-.80, .10)) - .035) + .8 * smoothstep(.03, 0., abs(r - .84) - .02) * smoothstep(.12, 0., abs(a + .72) - .3);
    gl_FragColor = vec4(mix(mix(uA, uB, e), vec3(1.), min(1., b)), clamp(uO + e * .62 + b * .85, 0., .95));\n#include <colorspace_fragment>\n}` }));

/* ---------- geometrías que se preparan una vez ---------- */
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); }, esfera = () => geo('esfera', () => new T.SphereGeometry(1, 40, 28));
/* une copias de una pieza en una sola (menos dibujos). sitios: [x, y, z, media vuelta] */
function junta(g, sitios) {
  const s = new T.BufferGeometry(), ix = [], vuelta = (o, c, k) => o[3] && c !== 1 && k !== 'sombra' && k !== 'masc' ? -1 : 1; for (const [k, n] of [['position', 3], ['normal', 3], ['sombra', 1], ['masc', 4]]) { const a = g.attributes[k]; if (!a) continue; const v = new Float32Array(a.count * n * sitios.length); sitios.forEach((o, j) => { for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) v[(j * a.count + i) * n + c] = a.getComponent(i, c) * vuelta(o, c, k) + (k === 'position' ? o[c] : 0); }); s.setAttribute(k, new T.BufferAttribute(v, n)); }
  sitios.forEach((_, j) => { for (const i of g.index.array) ix.push(i + j * g.attributes.position.count); }); s.setIndex(ix); return s;
}
/* la misma malla con otras zonas pintadas: cada función da >0 dentro */
const repinta = (g, ...f) => { const s = new T.BufferGeometry(), p = g.attributes.position, m = new Float32Array(p.count * 4).fill(-1); for (const k of ['position', 'normal', 'sombra']) s.setAttribute(k, g.attributes[k]); s.setIndex(g.index); for (let i = 0; i < p.count; i++) f.forEach((q, j) => { m[i * 4 + j] = tope(q(p.getX(i), p.getY(i), p.getZ(i)) / .05, -1, 1); }); s.setAttribute('masc', new T.BufferAttribute(m, 4)); return s; };
const arco = (k, y) => geo(k, () => { const p = []; for (let i = 0; i <= 14; i++) { const x = (i / 7 - 1) * .66, q = y(x); p.push(V(.165 * x, .213 * q, .123 * Math.sqrt(max(.02, 1 - x * x - q * q)) + .010)); } const c = new T.CatmullRomCurve3(p); return bolitas(new T.TubeGeometry(c, 22, .0165, 10), .0165, p[0], p[14]); });
const bolitas = (tubo, r, ...pts) => une([tubo, ...pts.map(p => new T.SphereGeometry(r, 12, 10).translate(p.x, p.y, p.z))]);

/* tubo que se afina de r a r·fin, para pestañas y rayas */
const afina = (c, n, r, fin, k = 1) => { const g = new T.TubeGeometry(c, n, r, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.floor(i / 9) / n, o = c.getPointAt(t), e = fin + (1 - fin) * Math.pow(1 - t, k); q.setXYZ(i, o.x + (q.getX(i) - o.x) * e, o.y + (q.getY(i) - o.y) * e, o.z + (q.getZ(i) - o.z) * e); } return bolitas(g, r * fin, c.getPoint(1)); };
/* pestañas: dos pelitos en la esquina de fuera del ojo, por debajo del casco */
const pestanas = l => une([[33, .085], [12, .070]].map(([a, d]) => { a *= RAD; const p = V(l * .147 * cos(a), .192 * sin(a), .030), q = V(p.x + l * d, p.y + d * .30, -.004), m = V(p.x + l * d * .55, p.y - d * .02, .018); return afina(new T.QuadraticBezierCurve3(p, m, q), 10, .0165, .3); }));
/* raya del párpado: sale de la esquina de fuera y se afina hacia el centro */
const raya = l => { const p = []; for (let i = 0; i <= 24; i++) { const a = .04 + i / 24 * 1.9; p.push(V(l * cos(a), 0, sin(a))); } return afina(new T.CatmullRomCurve3(p), 24, .085, .25, .7); };
const une = l => { const s = new T.BufferGeometry(), P = [], N = [], I = []; for (const q of l) { const b = P.length / 3; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(i + b); } s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); s.setIndex(I); return s; };

/* ---------- cascos ---------- plumas: [tamaño, giro] para que la cresta no atraviese el sombrero */
const CASCOS = {
  clasico: { alto: 2.22, hace: (G) => [[G.casco, mat('morado', { color: '#7d4dff', roughness: .28, brillo: 1, filo: '#c9b4ff', fuerza: .5 }), 1], [G.ribete, mat('blanco', BLANCO)], [G.rayo, mat('oro', ORO)]] },
  aviador: { alto: 2.24, hace: (G, P) => [[P.aviador, mat('cuero', { color: '#a8541f', zonas: ['#ffeccb', '#4d2a68', '#ffbe26'], roughness: .5, filo: '#ffc78a', fuerza: .5, calor: .12 }), 1], [P.lentes, mat('lente', { color: '#12b4da', roughness: .08, brillo: 1, filo: '#b8fbff', fuerza: 1.1, calor: .2 })]] },
  pirata: { alto: 2.38, plumas: [.86, -.30], hace: (G, P) => [[P.pirata, mat('pirata', { color: '#4b2d92', zonas: ['#ffc42a', '#f2303c', '#ffffff'], roughness: .5, filo: '#a98cff', fuerza: .6, calor: .1 }), 1]] },
  vikingo: { alto: 2.42, hace: (G, P) => [[P.vikingo, mat('vikingo', { color: '#c4bfe8', zonas: ['#ffc42a', '#ffefcc'], roughness: .26, brillo: .9, filo: '#ffffff', fuerza: .6 }), 1]] },
  mago: { alto: 2.44, plumas: [.86, -.30], hace: (G, P) => [[P.mago, mat('mago', { color: '#4355ef', zonas: ['#ffcb2e', '#6272ff'], roughness: .5, filo: '#a8b4ff', fuerza: .6, calor: .12 }), 1], [P.magoE, mat('oro', ORO)]] },
  rey: { alto: 2.42, hace: (G, P) => [[P.rey, mat('rey', { color: '#ffc21f', zonas: ['#f0284c', '#12c4b0', '#7a48ff'], roughness: .22, brillo: 1, filo: '#fff4b8', fuerza: .7, calor: .22 }), 1]] },
  astronauta: { alto: 2.52, plumas: [.42, 0], aro: true, hace: (G, P) => [[P.astro, mat('astro', { color: '#ffffff', zonas: ['#7a48ff', '#a988ff', '#ff6a3c'], roughness: .35, brillo: .7, filo: '#d8ccff', fuerza: .4 }), 1], [geo('esfera2', () => new T.SphereGeometry(1, 48, 32)), cristal('casco', '#9fe0ff', '#e6f8ff', .10), 0, [0, 1.745, .13], .775]] },
  lazo: { alto: 2.52, hace: (G, P) => [[G.casco, mat('h:lazo', { color: '#ff9ccd', roughness: .28, brillo: 1, filo: '#ffe3f1', fuerza: .5 }), 1], [G.ribete, mat('blanco', BLANCO)], [P.lazo, mat('lazo', { color: '#ff2f8b', zonas: ['#ffc4e0', '#ff5aa6'], roughness: .34, brillo: .7, filo: '#ffd0e6', fuerza: .5, calor: .08 }), 1]] },
  flores: { alto: 2.34, hace: (G, P) => [[G.casco, mat('h:flores', { color: '#fff1e2', roughness: .32, brillo: .8, filo: '#ffffff', fuerza: .4 }), 1], [G.ribete, mat('ribete:flores', { color: '#ffb9d8', roughness: .4, filo: '#ffffff', fuerza: .3 })], [P.hojas, mat('hojas', { color: '#46cf6c', roughness: .45, filo: '#dcffc0', fuerza: .5, calor: .1 }), 1], [P.flores, mat('flores', { color: '#ff69b0', zonas: ['#ffffff', '#b78bff', '#ffc92e'], roughness: .45, filo: '#ffffff', fuerza: .45, calor: .12 }), 1]] },
  unicornio: { alto: 2.58, plumas: [1, -.10], hace: (G, P) => [[G.casco, mat('h:unicornio', { color: '#fbf5ff', roughness: .2, brillo: 1, iridescence: .8, iridescenceIOR: 1.45, filo: '#ffd2f0', fuerza: .7 }), 1], [G.ribete, mat('ribete:unicornio', { color: '#cdb0ff', roughness: .35, filo: '#ffffff', fuerza: .4 })], [P.unicornio, mat('unicornio', { color: '#fdf7ff', zonas: ['#ff9ccb', '#ffd23c'], roughness: .3, brillo: .8, filo: '#fff0b8', fuerza: .5, calor: .08 }), 1], [P.crin, mat('crin', { color: '#ff94cb', zonas: ['#b99bff', '#7fe3da'], roughness: .42, brillo: .3, filo: '#ffffff', fuerza: .5, calor: .12 }), 1]] },
};
export const altoCon = (casco, Q) => max((CASCOS[casco] || CASCOS.clasico).alto, Q?.alto?.(casco) || 0);

/* ---------- patines ---------- cada uno: piezas del pie derecho (el izquierdo es su espejo) y las ruedas */
const llama = G => [G.P.fuego, mat('llama', { color: '#ff641c', zonas: ['#ffa91c', '#fff08a'], roughness: .6, filo: '#fff0a0', fuerza: .8, calor: .9 })];
const rueda = (k, goma, eje, centro, calor = 0) => mat('r:' + k, { color: goma, zonas: [eje, centro], roughness: .4, filo: '#ffffff', fuerza: .4, calor }), plancha = (k, c, calor = 0) => mat('p:' + k, { color: c, roughness: .3, brillo: .8, filo: '#e0d4ff', fuerza: .4, calor }), puno = (k, c) => mat('u:' + k, { color: c, roughness: .85, filo: '#ffffff', fuerza: .25 });
const len = (z, n, d = 0) => { const q = ((z * n + d) % 1 + 1) % 1; return Math.pow(sin(q * Math.PI), 1.4); }; // lenguas de fuego pintadas
const PATINES = {
  amarillo: G => ({ p: [[G.bota, mat('b:am', { color: '#ffc92e', zonas: ['#fff3d6'], roughness: .38, brillo: .6, filo: '#fff0b0', fuerza: .4 }), 1], [G.rayobota, mat('lila', LILA)], [G.puno, puno('am', '#ffffff')], [G.chasis, plancha('am', '#6234f0'), 1]], r: rueda('am', '#14c2ae', '#ffffff', '#6f3dff') }),
  fuego: G => ({ p: [[geo('b:fu', () => repinta(G.bota, (x, y, z) => .285 + .105 * len(z + .02 * sin(x * 30), 7.5, .1) - y - .05 * z, (x, y, z) => .238 + .078 * len(z, 7.5, .32) - y)), mat('b:fu', { color: '#f0263a', zonas: ['#ff8c1a', '#ffd93a'], roughness: .36, brillo: .7, filo: '#ffc0a0', fuerza: .4, calor: .12 }), 1], [G.puno, puno('fu', '#ffc92e')], [G.chasis, plancha('fu', '#6b1838'), 1]], ll: [[0, .33, -.20], .50, 1.15], r: rueda('fu', '#ff8214', '#fff0a0', '#c01f45', .15) }),
  hielo: G => ({ p: [[G.bota, mat('b:hi', { color: '#dcf6ff', zonas: ['#ffffff'], roughness: .16, brillo: 1, filo: '#8fdcff', fuerza: .7, calor: .06 }), 1], [G.puno, puno('hi', '#3f9dff')], [G.P.cuchilla, mat('hielo', { color: '#5fd0ff', zonas: ['#2478e0'], roughness: .12, brillo: 1, filo: '#ffffff', fuerza: .9, calor: .2 }), 1]] }),
  neon: G => ({ p: [[geo('b:ne', () => repinta(G.bota, (x, y) => .228 - y)), mat('b:ne', { color: '#3c1a7c', zonas: ['#ff3aa4'], roughness: .22, brillo: 1, filo: '#b88cff', fuerza: .9, calor: .1 }), 1], [G.P.zigzag, mat('zigzag', () => new T.MeshBasicMaterial({ color: '#2ff0ff' }))], [G.puno, puno('ne', '#ff3aa4')], [G.chasis, plancha('ne', '#12dcf5', .7), 1]], r: rueda('ne', '#ff3aa4', '#fff36b', '#ffffff', .6) }),
  cohete: G => ({ p: [[geo('b:co', () => repinta(G.bota, (x, y, z) => z - .185 + .5 * (y - .27) * (y - .27) * 4)), mat('b:co', { color: '#f6f3ff', zonas: ['#ff3f4c'], roughness: .28, brillo: 1, filo: '#d0c4ff', fuerza: .5 }), 1], [G.P.buey, mat('buey', { color: '#46357a', zonas: ['#4cc6ff'], roughness: .2, brillo: 1, filo: '#ffffff', fuerza: .5, calor: .1 })], [G.puno, puno('co', '#ff3f4c')], [G.P.cohete, mat('cohete', { color: '#ff4450', zonas: ['#46357a', '#cf2247'], roughness: .28, brillo: 1, filo: '#ffc4b8', fuerza: .5 }), 1], [G.chasis, plancha('co', '#4c3a86'), 1]], ll: [[0, .345, -.46], .30, 1.5], r: rueda('co', '#4c3a86', '#ffcb2e', '#ff4450') }),
  corazones: G => ({ p: [[G.bota, mat('b:cor', { color: '#ff5ba6', zonas: ['#ffffff'], roughness: .3, brillo: 1, filo: '#ffd0e6', fuerza: .5, calor: .08 }), 1], [G.P.corabota, mat('corabota', { color: '#fff5fa', roughness: .3, brillo: .8, filo: '#ffffff', fuerza: .4, calor: .1 })], [G.puno, puno('cor', '#fff3fa')], [G.chasis, plancha('cor', '#b18cff'), 1]], g: 'ruedac', r: mat('r:cor', { color: '#ff86c8', zonas: ['#fff2fb', '#ff2f86'], roughness: .25, brillo: 1, filo: '#ffffff', fuerza: .6, calor: .3, emissive: '#ff3f9c', emissiveIntensity: .4 }), halo: true }),
};
const EJES = [-.10, .215];
/* luz de las ruedas de corazones */
const HALO = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uF: { value: .5 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float uF; void main(){ float r = length(u); gl_FragColor = vec4(1., .55, .86, smoothstep(1., .45, r) * smoothstep(.40, .50, r) * uF); }' });
export function zapato(G, tipo) {
  const c = new T.Group(), q = (PATINES[tipo] || PATINES.amarillo)(G), ruedas = []; som = []; for (const [g, m, s] of q.p) { const o = new T.Mesh(g, m); if (s && g) som.push([g]); o.receiveShadow = true; c.add(o); }
  if (q.r) { const g = geo('eje' + (q.g || ''), () => junta(q.g ? G.P[q.g] : G.rueda, [[-.082, 0, 0, true], [.082, 0, 0]])); for (const z of EJES) { const r = new T.Mesh(g, q.r); r.position.set(0, .10, z); som.push([g, 0, .10, z]); c.add(r); ruedas.push(r); } }
  if (q.ll) { const [s, e, l] = q.ll, [g, m] = llama(G), f = new T.Mesh(g, m); f.position.set(...s); f.rotation.set(-Math.PI / 2 - .12, Math.PI / 2, 0); f.userData = { e, l }; c.add(f); c.userData.llama = f; }
  if (q.halo) { const h = new T.Mesh(geo('halo', () => { const s = new T.BufferGeometry(), P = [], U = []; for (const z of EJES) for (const x of [-.135, .135]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x, .10 + b * .2, z + a * .2); U.push(a, b); } s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return s; }), mat('halo', HALO)); h.renderOrder = 2; c.add(h); }
  const ms = mallaSombra(geo('som:' + tipo, () => sombraJunta(som, .16))); c.traverse(o => { if (o !== c) o.userData.som = ms; }); c.add(ms); c.userData.ruedas = ruedas; return c; // la sombra del patín, de una sola pieza
}

/* ---------- el muñeco ---------- */
export function creaRapi(G, Q = null) {
  const yo = new T.Group(), H = {}, pos = {}, lista = [], c0 = pinturas('coral', Q), tinte = [];
  for (const [k, [pa, x, y, z]] of Object.entries({ ...HUESOS, ...Q?.huesos })) { const b = new T.Bone(); b.name = k; pos[k] = V(x, y, z); if (pa) { b.position.copy(pos[k]).sub(pos[pa]); H[pa].add(b); } else b.position.copy(pos[k]); H[k] = b; lista.push(b); }
  const cuerpo = new T.SkinnedMesh(G.cuerpo, c0.piel); cuerpo.add(H.cadera); cuerpo.updateMatrixWorld(true); const esq = new T.Skeleton(lista), viste1 = (o, k) => { o.bind(esq); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; sombraRala(o); yo.add(o); tinte.push([o, k]); return o; }; viste1(cuerpo, 'piel');
  const velo = G.velo && viste1(new T.SkinnedMesh(G.velo, c0.pluma), 'pluma'); // aletas, branquias, crin…: otra piel con los mismos huesos
  const pon = (h, g, m, s) => { const o = new T.Mesh(g, m); o.position.copy(pos[h]).negate(); o.castShadow = !!s; o.receiveShadow = true; if (s) sombraRala(o, .08); H[h].add(o); return o; };
  const de = (h, g, k, s) => { const o = pon(h, g, c0[k], s); tinte.push([o, k]); return o; }, plumas = G.plumas && de('cabeza', G.plumas, 'pluma', 1); if (G.punta) de('cola4', G.punta, 'pluma', 1); for (const [h, g, k, s] of Q?.piezas || []) de(h, G[g], k, s); if (G.dientes) pon('cabeza', G.dientes, mat('diente', { color: '#ffffff', roughness: .3, fuerza: .1, calor: .25 })); pon('mandibula', G.lengua, mat('lengua', { color: '#ff5b8a', roughness: .4, fuerza: .1 }));
  if (G.codo) { de('anteD', G.codo, 'codo'); const ci = de('anteI', G.codo, 'codo'); ci.scale.x = -1; ci.position.x = -pos.anteI.x; }
  // ojos: el iris se dibuja en el propio material y mira hacia donde se le diga. uOjo: tamaño de la pupila, espiral de mareo y su giro
  const mira = { value: new T.Vector2(0, 0) }, uOjo = { value: V(1, 0, 0) }, oj = { en: [.168, 1.742, .318], giro: .34, e: 1, iris: ['#5930ae', '#ae7bff'], ceja: [.95, 1, 1], ...Q?.ojos }, iris = oj.iris.map(c => ({ value: new T.Color(c) })), ojos = new T.Group(), parp = [], cejas = [], arcos = [];
  const blanco = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .18, clearcoat: 1, clearcoatRoughness: .04 });
  blanco.onBeforeCompile = s => { s.uniforms.uMira = mira; s.uniforms.uOjo = uOjo; s.uniforms.uI1 = iris[0]; s.uniforms.uI2 = iris[1]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec2 uMira; uniform vec3 uOjo, uI1, uI2; float disco(vec2 p, float r) { float d = length(p) - r, w = fwidth(d) * .8 + .001; return 1. - smoothstep(-w, w, d); }')
      .replace('#include <color_fragment>', `vec2 q = (vL.xy * vec2(1., 1.3) - uMira) / uOjo.x; float fre = step(0., vL.z); float ir = disco(q, .66) * fre; vec3 iris = mix(uI1, uI2, smoothstep(.45, -.62, q.y)); iris = mix(iris, uI1 * .42, smoothstep(.52, .66, length(q)));
        diffuseColor.rgb = mix(vec3(.96, .97, 1.), iris, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .004, .03), disco(q - vec2(0., .02), .40) * fre);
        if (uOjo.y > .01) { float rr = length(vL.xy) * 2.5, w = fwidth(rr) + .02, e = fract(rr - atan(vL.y, vL.x) / 6.28319 + uOjo.z); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.97, .97, 1.), vec3(.16, .05, .62), smoothstep(0., w, e) * (1. - smoothstep(.46, .46 + w, e))), uOjo.y); }
        diffuseColor.rgb *= mix(.62, 1., smoothstep(.98, .5, vL.y));`)
      .replace('#include <emissivemap_fragment>', 'float luz = max(disco(q - vec2(-.20, .27), .185), disco(q - vec2(.22, -.26), .085)) * fre * (1. - uOjo.y); totalEmissiveRadiance += vec3(1.) * luz; diffuseColor.rgb *= 1. - luz;'); };
  const tinta = mat('tinta', { color: '#2b1540', roughness: .4, sombra: false, fuerza: .1 }), casquete = geo('casquete', () => new T.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2)), feliz = arco('feliz', x => .30 - 1.0 * x * x), duerme = arco('duerme', x => -.34 + .72 * x * x);
  for (const l of [1, -1]) {
    const o = new T.Group(); o.position.set(l * oj.en[0], oj.en[1], oj.en[2]); o.rotation.set(-.08, l * oj.giro, l * -.05); o.scale.setScalar(oj.e); const e = new T.Mesh(esfera(), blanco); e.scale.set(.158, .205, .115); o.add(e);
    const f = new T.Group(), pa = new T.Mesh(casquete, c0.parpado); f.scale.set(.165, .213, .123); pa.rotation.x = -1.1; f.add(pa); o.add(f); parp.push(pa); const ar = [feliz, duerme].map(g => { const m = new T.Mesh(g, tinta); m.visible = false; o.add(m); return m; }); arcos.push(ar);
    const cj = new T.Mesh(geo('ceja' + l, () => { const cv = new T.CatmullRomCurve3([V(-.125, -.01, .0), V(-.045, .032, .02), V(.045, .034, .02), V(.13, -.012, -.01)].map(p => (p.x *= l, p))); return bolitas(new T.TubeGeometry(cv, 20, .027, 12), .027, cv.getPoint(0), cv.getPoint(1)); }), c0.ceja);
    cj.position.set(l * .008, .205, .085); cj.rotation.z = l * -.02; cj.scale.set(...oj.ceja); if (oj.pestanas) { o.add(new T.Mesh(geo('pest' + l, () => pestanas(l)), tinta)); pa.add(new T.Mesh(geo('raya' + l, () => raya(l)), tinta)); } o.add(cj); o.userData.ceja = cj; cejas.push(cj); tinte.push([pa, 'parpado'], [cj, 'ceja']); ojos.add(o);
  }
  ojos.position.copy(pos.cabeza).negate(); H.cabeza.add(ojos);
  const pies = {}, suelas = {}; for (const [k, l] of [['D', 1], ['I', -1]]) { const f = new T.Group(); f.position.set(l * .2, .45, 0).sub(pos['pierna' + k]); H['pierna' + k].add(f); const d = new T.Group(); d.position.y = -.45; d.scale.x = l; f.add(d); pies[k] = f; suelas[k] = d; }
  const R = { Q, tinte, velo, yo, H, mira, uOjo, parp, cejas, arcos, ojos, ruedas: [], llamas: [], pies, suelas, pos, cuerpo, plumas, G, cascos: {}, zapatos: {}, puesto: {}, A: new Float32Array(NC), D: new Float32Array(NC), pose: null, k: 1, vuelta: 0, suelta() { esq.dispose(); blanco.dispose(); } };
  viste(R, {}); return R;
}

/* Cambia la ropa en caliente. Solo se construye lo que se pone por primera vez. */
export function viste(R, { casco = R.puesto.casco || 'clasico', color = R.puesto.color || 'coral', patines = R.puesto.patines || 'amarillo' } = {}) {
  const { G, H, pos } = R; G.P = M.geos.ropa; if (!CASCOS[casco]) casco = 'clasico'; if (!COLORES[color]) color = 'coral'; if (!PATINES[patines]) patines = 'amarillo'; R.quiere = { casco, color, patines };
  const falta = x => x !== 'clasico' && x !== 'amarillo' && (!G.P || NUEVA.has(x) && !G.P.lazo); if (falta(casco) || falta(patines)) { if (!R.pide) { R.pide = true; traeRopa([casco, patines]).then(() => { R.pide = false; viste(R, R.quiere); }, () => { R.pide = false; }); } if (falta(casco)) casco = R.puesto.casco || 'clasico'; if (falta(patines)) patines = R.puesto.patines || 'amarillo'; } // la ropa llega aparte: mientras, lo que llevaba
  const q = R.puesto;
  if (q.color !== color) { const c = pinturas(color, R.Q); for (const [o, k] of R.tinte) o.material = c[k]; if (R.bola) R.bola.children[0].material = c.ovillo; }
  if (q.casco !== casco) {
    const d = CASCOS[casco]; if (!R.cascos[casco]) { const g = R.cascos[casco] = new T.Group(); g.position.copy(pos.cabeza).negate(); H.cabeza.add(g); for (const [ge, m, s, p, e] of d.hace(G, G.P)) { const o = new T.Mesh(ge, m); o.castShadow = !!s; if (s) sombraRala(o, .08); o.receiveShadow = !p; if (p) { o.position.set(...p); o.scale.setScalar(e); o.renderOrder = 3; } g.add(o); } if (d.aro) { const o = R.aro = new T.Mesh(G.P.aro, mat('aro', { color: '#ffffff', zonas: ['#ff6a3c', '#c4b8ea'], roughness: .35, brillo: .7, filo: '#d8ccff', fuerza: .4 })); o.position.copy(pos.pecho).negate(); o.castShadow = true; H.pecho.add(o); } }
    for (const k in R.cascos) R.cascos[k].visible = k === casco; if (R.aro) R.aro.visible = !!d.aro;
    R.Q?.gorro?.(R, casco); if (R.plumas) { const [e, g] = d.plumas || [1, 0], b = [0, 1.72, -.30]; R.plumas.scale.setScalar(e); R.plumas.rotation.x = g; const s = sin(g), c = cos(g); R.plumas.position.set(0, b[1] - e * (b[1] * c - b[2] * s), b[2] - e * (b[1] * s + b[2] * c)).sub(pos.cabeza); }
  }
  if (q.patines !== patines) {
    if (!R.zapatos[patines]) { const z = R.zapatos[patines] = {}; for (const k of ['D', 'I']) R.suelas[k].add(z[k] = zapato(G, patines)); }
    for (const k in R.zapatos) for (const l of ['D', 'I']) R.zapatos[k][l].visible = k === patines; const z = R.zapatos[patines]; R.ruedas = [...z.D.userData.ruedas, ...z.I.userData.ruedas]; R.llamas = [z.D.userData.llama, z.I.userData.llama].filter(Boolean); if (R.bola) calza(R, patines);
  }
  R.puesto = { casco, color, patines }; return R;
}
/* el ovillo de la pose «bola», con sus patines asomando */
const calza = (R, tipo) => { const b = R.bola; if (b.userData.tipo === tipo) return; b.userData.tipo = tipo; b.children.slice(1).forEach(o => b.remove(o)); for (const l of [1, -1]) { const z = zapato(R.G, tipo), g = new T.Group(); z.scale.x = l; if (z.userData.llama) z.userData.llama.visible = false; g.add(z); g.position.set(l * .19, 0, 0); g.rotation.x = l > 0 ? -.62 : -.95; z.position.set(0, -1.06, -.06); b.add(g); } };
function ovillo(R) { const b = R.bola = new T.Group(), o = new T.Mesh(R.G.ovillo || R.G.P.ovillo, pinturas(R.puesto.color, R.Q).ovillo); o.castShadow = o.receiveShadow = true; b.add(o); b.position.y = CENTRO; R.yo.add(b); calza(R, R.puesto.patines); }

/* ---------- poses ---------- cada pose rellena una lista de números; al cambiar, se funde de una lista a otra */
const IX = {}; let NC = 0; for (const k of [...Object.keys(HUESOS), 'cad', 'pieD', 'pieI', 'yo']) { IX[k] = NC; NC += 3; } for (const k of ['parp', 'ceY', 'ceR', 'pup', 'esp', 'feliz', 'duerme', 'suelo', 'alto', 'est', 'bola', 'mx', 'my', 'mareo']) IX[k] = NC++;
let A = null; const g3 = (k, x, y = 0, z = 0) => { const i = IX[k]; A[i] = x; A[i + 1] = y; A[i + 2] = z; }, g1 = (k, v) => { A[IX[k]] = v; }, mas = (k, x, y = 0, z = 0) => { const i = IX[k]; A[i] += x; A[i + 1] += y; A[i + 2] += z; };
/* pierna: tobillo a «adel» por delante y «baja» por debajo de la cadera, abierta «abre», con la punta a «punta» */
const L1 = .2062, L2 = .1964; function pata(l, adel, baja, abre = .04, punta = 0) { const d = l === 'D' ? 1 : -1, r = min(.4, Math.hypot(adel, baja)), a = Math.atan2(adel, baja) + Math.acos(tope((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1)), i = Math.acos(tope((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1)), c = A[IX.cadera], m = -(a - .245) - c, s = a - (Math.PI - i); g3('muslo' + l, m, 0, abre * d); g3('pierna' + l, -(s + .257) - m - c); g3('pie' + l, punta, 0, 0); }
const cola = (f, ...v) => { for (let i = 1; i < 5; i++) g3('cola' + i, ...f(i)); };
/* miradas al azar pero siempre iguales para el mismo momento */
const dado = n => { const s = sin(n * 127.1) * 43758.5; return s - Math.floor(s); }, vaga = (t, c) => { const n = Math.floor(t / c), k = suave(tope((t / c - n) * 5)); return [lerp(dado(n - 1), dado(n), k) * 2 - 1, lerp(dado(n + 9), dado(n + 10), k) * 2 - 1]; };
const emp = x => { const s = max(0, sin(x)); return s * s * (3 - 2 * s); };
const POSES = {
  quieto(f, t, e) {
    const r = sin(t * 2.4), [vx, vy] = e.fija ? [0, 0] : vaga(t, 2.3), lx = vx * .55 + e.x, ly = vy * .35 + e.y, p = sin(t * 1.2); g3('cad', .018 * p, 0, 0); g3('cadera', .07 + .012 * r, 0, .03 * p); pata('D', .11, .372 + .007 * r, .05); pata('I', -.05, .372 + .007 * r, .05);
    g3('pecho', .02 - .022 * r, 0, -.03 * p); g3('cabeza', -.08 + .02 * r + ly * .16, -.30 + lx * .30, .05 * sin(t * .8) + vx * .05); g3('mandibula', .015 + .02 * max(0, r));
    g3('brazoD', -.42 + .04 * r, 0, .30 + .04 * r); g3('anteD', -.28, .25, 0); g3('manoD', .1 * sin(t * 2.4 - 1)); g3('brazoI', .22 + .03 * r, 0, -.12 - .04 * r); g3('anteI', -.10, .55, 0); g3('manoI', .1 * sin(t * 2.4 + 1));
    cola(i => [.05 * sin(t * 2.4 - i * .6), .15 * sin(t * 1.9 - i * .7), 0]); g1('mx', lx * .16); g1('my', ly * .12); g1('pup', 1); g1('ceY', .006 * vy);
  },
  correr(f, t, e) {
    const S = sin(f), b = e.brio; g3('cad', S * .07); const cx = lerp(.16, .27, b); g3('cadera', cx, S * .10, S * .07);
    for (const [l, d, x] of [['D', 1, emp(f)], ['I', -1, emp(f + Math.PI)]]) { const m = lerp(-.42 - .10 * b, .62 + .10 * b, x), n = lerp(.62 + .12 * b, .55, x), z = lerp(.03, .30, x) * d; g3('muslo' + l, m, 0, z); g3('pierna' + l, n); g3('pie' + l, lerp(0, .42, x)); }
    g3('pecho', .10 + .07 * b + .03 * sin(2 * f), -S * .20, -S * .05); g3('cabeza', -.23 - .19 * b + .035 * sin(2 * f + .6) + e.y * .18, S * .07 - .30 + e.x * .3, -S * .03 + .05 * sin(t * .9));
    for (const [l, d] of [['D', 1], ['I', -1]]) { g3('brazo' + l, -.15 + .15 * b + d * S * (.55 + .3 * b), 0, d * (.18 + .10 * sin(2 * f))); g3('ante' + l, -.35 + d * S * .28); g3('mano' + l, sin(f * 2 + d) * .15); }
    cola(i => [.05 * sin(2 * f - i * .7) - .05 + .04 * b, -S * .05 + .19 * sin(f - i * .75), 0]); g3('mandibula', .02 + .05 * max(0, sin(t * 2.1)) + .15 * b); g1('parp', .10 * b); g1('ceR', .16 * b); g1('ceY', -.008 * b); g1('mx', -.03 + e.x * .1); g1('my', .02); g1('pup', 1);
  },
  salto(f, t, e) {
    const w = sin(t * 11); g3('cadera', -.02 + .02 * w, 0, .04 * w); pata('D', .25, .20 + .008 * w, .10, -.14); pata('I', .07, .235 - .008 * w, .10, .36); g3('pecho', -.10, 0, 0); g3('cabeza', -.24 + e.y * .1, -.26 + e.x * .3, .05 * w); g3('mandibula', .36);
    g3('brazoD', -.3, 0, 1.10 + .12 * w); g3('anteD', -.3, .55, 0); g3('brazoI', 0, -.60, -1.05 + .12 * w); g3('anteI', -.3, -.75, 0); cola(i => [i === 1 ? .22 : -.16, .10 * sin(t * 9 - i), 0]); g1('pup', 1.04); g1('ceY', .012); g1('my', .06); g1('mx', -.02);
  },
  uy(f, t, e) {
    const w = sin(t * 7), v = sin(t * 5.2 + 1); g3('cad', .05 * v, 0, -.02); g3('cadera', -.13 + .09 * w, .06 * v, .13 * v); pata('I', .06 + .03 * w, .345, .07); pata('D', .26 + .03 * v, .235 + .03 * w, .10, -.42 + .12 * w); g3('pecho', -.07 + .07 * w, 0, .09 * v); g3('cabeza', .06 - .10 * w, -.26 + .12 * v, .17 * sin(t * 5.2)); g3('mandibula', .20 + .05 * w);
    g3('brazoD', -.6 + .7 * sin(t * 9), 0, .95 + .35 * cos(t * 9)); g3('anteD', -.2, .5, 0); g3('brazoI', -.6 + .7 * sin(t * 9 + 2.4), 0, -.95 - .35 * cos(t * 9 + 2.4)); g3('anteI', -.2, -.5, 0); cola(i => [.10 * sin(t * 8 - i), .28 * sin(t * 6.4 - i * .8), 0]); g1('pup', .62); g1('esp', 1); g1('ceY', .012); g1('ceR', -.30); g1('mareo', 1);
  },
  fiesta(f, t, e) {
    const q = t / .62 % 1, h = 4 * q * (1 - q), g = max(0, 1 - h * 5), a = sin(t * TAU / 1.24), w = sin(t * 21); g1('alto', .27 * h); g1('est', 1 - .09 * g + .04 * (h > .2 && q < .5 ? 1 : 0) * (1 - h)); g3('cadera', .04 - .05 * h, .10 * a, .05 * a); pata('D', .09 + .09 * h, .372 - .03 * g - .10 * h, .08, .20 * h); pata('I', -.03 + .02 * h, .372 - .03 * g - .07 * h, .08, .42 * h);
    g3('pecho', -.05, 0, -.03 * a); g3('cabeza', -.12 + .06 * g, -.28, .11 * a); g3('mandibula', .33 + .04 * w); g3('brazoD', -.25, 0, 1.12 + .16 * w); g3('anteD', -.35, .62 + .25 * w, 0); g3('manoD', .2 * w); g3('brazoI', -.25, 0, -1.12 + .16 * w); g3('anteI', -.35, -.62 + .25 * w, 0); g3('manoI', .2 * w);
    cola(i => [.10 - .14 * h * (i > 1 ? 1 : 0), .24 * sin(t * TAU / .62 - i * .8), 0]); g1('parp', 1); g1('feliz', 1); g1('ceY', .016); g1('pup', 1);
  },
  dormir(f, t) { // sentado, con la barbilla caída
    const r = sin(t * 1.7), i = max(0, r); g1('suelo', 0); g1('alto', -.632); g3('cad', 0, 0, -.30); g3('cadera', -.10 + .02 * r, 0, .02); pata('D', .37, .015, .30, -1.38); pata('I', .37, .015, .34, -1.42); g3('pieD', -1.38, .22, 0); g3('pieI', -1.42, -.26, 0); g3('pecho', .20 - .03 * r, 0, .03); g3('cabeza', .20 + .045 * r, -.20, .16 + .02 * r); g3('mandibula', .015 + .03 * i);
    g3('brazoD', .02, 0, .08 + .03 * r); g3('anteD', .32, -.42, 0); g3('manoD', .35); g3('brazoI', .02, 0, -.08 - .03 * r); g3('anteI', .32, .42, 0); g3('manoI', .35); cola(k => k === 1 ? [.13, .42, 0] : k === 4 ? [-.35, .25, 0] : [.06, .52, 0]); g1('parp', 1); g1('duerme', 1); g1('ceY', -.004); g1('ceR', -.06); g1('pup', 1);
  },
  bola(f, t, e) { POSES.salto(f, t, e); g3('cadera', .5); pata('D', .22, .14, .02); pata('I', .16, .16, .02); g3('pecho', .5); g3('cabeza', .3); g1('bola', 1); g1('parp', 1); g1('feliz', 1); },
};
const FUNDE = { salto: .14, uy: .12, bola: .15, dormir: .5, correr: .24 }, Q = V(0, 0, 0), REST = { x: 0, y: 0, salto: 0, alza: 0, brio: 1, rueda: 0, mareo: false };
export function posa(R, pose, fase = 0, t = 0, dt = 0, extra) {
  if (fase && typeof fase === 'object') ({ fase = 0, t = 0, dt = 0, ...extra } = fase); const e = { ...REST, ...extra }, { H, D } = R; if (!POSES[pose]) pose = 'quieto';
  if (R.pose !== pose) { if (R.pose === null) R.k = 1; else { D.set(R.A); R.k = 0; R.dur = FUNDE[pose] || .22; } R.pose = pose; R.nace = t; }
  A = R.A; A.fill(0); g1('suelo', 1); g1('est', 1); POSES[pose](fase, t, e);
  if (e.alza) for (const [l, d] of [['D', 1], ['I', -1]]) { mas('brazo' + l, 0, 0, e.alza * d * 1.3); mas('ante' + l, -e.alza * .7); if (l === 'D') mas('mandibula', e.alza * .12); }
  if (R.k < 1) { R.k = min(1, R.k + dt / R.dur); const k = suave(R.k); for (let i = 0; i < NC; i++) A[i] = lerp(D[i], A[i], k); }
  /* de la lista al esqueleto */
  const v = k => A[IX[k]]; for (const k in HUESOS) { const i = IX[k]; H[k].rotation.set(A[i], A[i + 1], A[i + 2]); } const ca = H.cadera.rotation; { const i = IX.cad; H.cadera.position.set(R.pos.cadera.x + A[i], R.pos.cadera.y + A[i + 1], R.pos.cadera.z + A[i + 2]); }
  for (const l of ['D', 'I']) { const m = H['muslo' + l].rotation, n = H['pierna' + l].rotation, i = IX['pie' + l]; R.pies[l].rotation.set(A[i] - m.x - n.x - ca.x, A[i + 1], A[i + 2] - m.z * .8 - ca.z); }
  /* cara */
  const c = t % 3.7, gui = pose !== 'dormir' && c < .16 ? sin(c / .16 * Math.PI) : 0, pa = max(v('parp'), gui), cerrado = pa > .8; R.parp.forEach(p => { p.rotation.x = -1.1 + 2.5 * pa; }); R.arcos.forEach(([a, b]) => { a.visible = cerrado && v('feliz') > .5; b.visible = cerrado && v('duerme') > .5; }); R.cejas.forEach((o, i) => { const l = i ? -1 : 1; o.position.y = .205 + v('ceY'); o.rotation.z = l * (v('ceR') - .02); });
  R.mira.value.set(-.05 + v('mx'), .02 + v('my')); R.uOjo.value.set(max(.3, v('pup')) * (R.Q?.ojos?.grande || 1), v('esp'), t * 1.3 % 1);
  /* llamas de los patines */
  R.llamas.forEach((o, i) => { const { e: s, l } = o.userData, q = 1 + .16 * sin(t * 31 + i * 2) + .10 * sin(t * 47 + i), z = pose === 'correr' || pose === 'salto' ? 1.25 : 1; o.scale.set(s * (1.05 - .1 * q), s * l * q * z, s * .8); });
  if (R.puesto.patines === 'corazones') { const l = .5 + .5 * sin(t * (pose === 'correr' ? 11 : 4)); mat('r:cor').emissiveIntensity = .15 + .5 * l; mats.get('halo').uniforms.uF.value = .25 + .5 * l; } // ruedas con luces
  /* apoyar las ruedas en el suelo */
  const { yo } = R, es = v('est'), su = v('suelo'), bo = v('bola'); yo.position.y = 0; yo.scale.set(1 / Math.sqrt(es), es, 1 / Math.sqrt(es)); yo.updateMatrixWorld(true); let y = 9; if (su > .01) for (const l of ['D', 'I']) for (const z of [-.13, .245]) { Q.set(0, .008 - .45, z); R.pies[l].localToWorld(Q); if (yo.parent) yo.parent.worldToLocal(Q); y = min(y, Q.y); } else y = 0; yo.position.y = -y * su + v('alto') + e.salto;
  /* ovillo */
  if (bo > .02 && !R.bola && (R.G.ovillo || (R.G.P ||= M.geos.ropa))) ovillo(R); if (R.bola) { const si = bo > .02; R.bola.visible = si; R.cuerpo.visible = bo < .6; if (si) { const s = .55 + .45 * bo + .16 * sin(bo * Math.PI); R.bola.scale.setScalar(bo > .4 ? s : .001); R.vuelta += dt * e.rueda; R.bola.rotation.x = R.vuelta; R.bola.position.y = CENTRO - (yo.position.y - e.salto) * bo; if (bo > .4) R.cuerpo.visible = false; } if (R.velo) R.velo.visible = R.cuerpo.visible; }
  R.Q?.mueve?.(R, { pose, fase, t, dt, e, v }); adornos(R, pose, t, dt, e, v); yo.updateMatrixWorld(true);
}
/* estrellas de mareo, zetas y pompa de dormir */
function adornos(R, pose, t, dt, e, v) {
  const { P } = R.G; if (!P) return; const mar = e.mareo && v('mareo') > .3, due = v('duerme') > .7;
  if (mar && !R.estrellas) { R.estrellas = new T.Group(); R.estrellas.position.set(0, 2.33, 0).sub(R.pos.cabeza); for (let i = 0; i < 3; i++) R.estrellas.add(new T.Mesh(P.estrella, mat('oro', ORO))); R.H.cabeza.add(R.estrellas); }
  if (R.estrellas) { R.estrellas.visible = mar; if (mar) R.estrellas.children.forEach((o, i) => { const a = t * 4.6 + i * TAU / 3; o.position.set(sin(a) * .46, .05 * sin(a * 2), cos(a) * .46); o.rotation.set(0, a * .4, a); o.scale.setScalar(.26 * v('mareo')); }); }
  if (due && !R.sueno) { const g = R.sueno = new T.Group(), z = mat('zeta', { color: '#d6c8ff', roughness: .3, brillo: 1, filo: '#ffffff', fuerza: .6, calor: .35 }); for (let i = 0; i < 3; i++) g.add(new T.Mesh(P.zeta, z)); R.yo.add(g); R.pompa = new T.Mesh(esfera(), cristal('burbuja', '#a8e8ff', '#ffffff', .30)); R.H.cabeza.add(R.pompa); }
  if (R.sueno) { R.sueno.visible = R.pompa.visible = due; if (due) { R.sueno.rotation.y = -(R.yo.rotation.y + (R.yo.parent?.rotation.y || 0)); R.sueno.position.set(0, 2.15, .3); R.sueno.children.forEach((o, i) => { const q = (t / 3.3 + i / 3) % 1; o.position.set(.34 + .50 * q + .05 * sin(q * 9), -.12 + 1.05 * q, .2); o.rotation.set(0, .25 * sin(q * 7), -.18 + .3 * sin(q * 6)); o.scale.setScalar(max(.001, .27 * min(1, q * 5) * min(1, (1 - q) * 4) * (.55 + .6 * q))); }); const b = .075 + .05 * (.5 + .5 * sin(t * 1.7)); R.pompa.scale.setScalar(b); R.pompa.position.set(-.085, 1.625, .765 + b * .75).sub(R.pos.cabeza); } }
}
/* patinar, como antes: para quien solo quiera eso */
export const patina = (R, f, t, x) => posa(R, 'correr', f, t, 0, { brio: .3, ...x });

/* ---------- la figura que usa el espejo ---------- par = pose|casco|color|patines|estela|personaje (heroes.js elige el muñeco) */
/* cuánto se ve de lado algo que no está en el centro de la pantalla */
const lado = info => { if (info.foto || info.px === undefined) return 0; const p = M.cam.projectionMatrix.elements; return Math.atan((info.px / M.W * 2 - 1 + p[8]) / p[0]); };
const GIROS = { quieto: 42, correr: 54, salto: 50, uy: 36, fiesta: 32, dormir: 40, bola: 74 };
export const rapi = {
  caja: [260, 240], ancla: [133, 229], unidad: 94, reserva: 2,
  trae: par => traeRopa((par || '').split('|')),
  crea(par, _, R = creaRapi(M.geos.rapi)) {
    const o = new T.Group(); o.add(R.yo); let pose = 'quieto', fase = 0, giro = null, visto = -9, E = null, est = '';
    return { o, R, suelta() { R.suelta(); E?.suelta(); },
      cambia(p, nuevo) { const [q, casco, color, patines, es] = p.split('|'); est = es; pose = POSES[q] ? q : 'quieto'; viste(R, { casco, color, patines }); if (nuevo) { if (M.t - visto > .3) { R.pose = null; giro = null; } R.cuerpo.castShadow = R.cuerpo.receiveShadow = true; sombraRala(R.cuerpo); } },
      cuadro(dt, t, info) { // giro corregido por la perspectiva: se ve igual a la izquierda que a la derecha
        visto = M.t; const corre = pose === 'correr', g = (info.izq ? -1 : 1) * GIROS[pose] * RAD - lado(info); fase += dt * (corre ? 9.5 : 2); giro = giro === null ? g : lerp(giro, g, min(1, dt * 9)); o.rotation.y = giro; if (info.foto) o.scale.setScalar(min(1, 2.4 / altoCon(R.puesto.casco, R.Q))); // los sombreros altos, enteros en la foto
        posa(R, pose, fase, t, dt, { mareo: true, fija: info.foto, rueda: 9, salto: pose === 'salto' ? .12 + .03 * sin(t * 5) : 0 });
        if (corre && est && !info.foto && !E) { E = creaEstela(M, est); o.add(E.o); } if (E) { E.pon(est || 'polvo'); const l = info.izq ? -1 : 1; E.o.rotation.y = -giro; E.cuadro(dt, corre ? pv.set(-.34 * l, .16, 0) : null, { v: [-3.4 * l, 0, 0], e: .8 }); }
        if (corre || pose === 'salto') for (const w of R.ruedas) w.rotation.x += dt * (corre ? 26 : 12);
      } };
  },
};

/* ---------- estelas ---------- */
export const ESTELAS = {
  polvo: { g: () => M.geos.ropa.nube, m: () => mat('e:polvo', { color: '#fff1d6', roughness: .8, filo: '#ffffff', fuerza: .7, calor: .25 }), cada: .05, vida: .55, tam: [.12, .42], sube: .5, cae: -.3, abre: .5, gira: 2, u: 36, y: -1 },
  estrellas: { g: () => M.geos.ropa.estrella, m: () => mat('e:estrella', { color: '#ffd42e', roughness: .28, brillo: 1, filo: '#fff6c0', fuerza: .7, calor: .5 }), cada: .06, vida: .7, tam: [.34, .16], sube: 1.7, cae: 3.6, abre: 1.1, gira: 7, u: 38, y: 0 },
  burbujas: { g: () => geo('esfera3', () => new T.SphereGeometry(1, 22, 16)), m: () => cristal('burbuja', '#a8e8ff', '#ffffff', .30), cada: .07, vida: .95, tam: [.07, .21], sube: .7, cae: -.9, abre: .7, gira: 0, onda: .3, u: 14, y: 0 },
  arcoiris: { g: () => M.geos.ropa.arco, m: () => mat('e:arco', { color: '#ff3f52', zonas: ['#ffc638', '#3ddc6e', '#ffffff'], roughness: .35, brillo: .8, filo: '#ffffff', fuerza: .5, calor: .16 }), cinta: ['#ff3f52', '#ff9a26', '#ffe02e', '#3fd468', '#3a9dff', '#9a55ff'], cada: .028, vida: .5, u: 31, y: 4 },
  fuego: { g: () => M.geos.ropa.fuego, m: () => mat('e:fuego', { color: '#ff4f1c', zonas: ['#ff9d1c', '#fff08a'], roughness: .5, filo: '#fff0a0', fuerza: .8, calor: .8 }), cada: .035, vida: .42, tam: [.46, .08], sube: .7, cae: -2.4, abre: .5, gira: 0, tumba: 1.0, u: 27, y: 3 },
  corazones: { g: () => M.geos.ropa.corazon, m: () => mat('e:corazon', { color: '#ff4f9a', roughness: .26, brillo: 1, filo: '#ffe0ee', fuerza: .7, calor: .4 }), colores: [[1, 1, 1], [1, 4, 1.9], [.62, 1.7, 2.6]], cada: .055, vida: .9, tam: [.22, .50], sube: 1.0, cae: -1.1, abre: .8, gira: 0, recto: .4, onda: .35, u: 33, y: 0 },
};
const N = 46, m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), pv = V(0, 0, 0), sv = V(1, 1, 1), vd = V(1, 0, 0), va = V(0, 0, 0), EX = V(1, 0, 0), EY = V(0, 1, 0), kc = new T.Color();
/* el polvillo de siempre no adelanta la descarga del armario, que frenaría lo demás: espera un rato a que lo traiga adelanta.js */
const sinPrisa = async () => { for (let i = 0; i < 60 && !M.geos.ropa; i++) await new Promise(ok => setTimeout(ok, 250)); return M.trae('ropa'); };
/* ¿esto es del armario (3d/ropa.bin)? El casco clásico, los patines amarillos y los colores no lo necesitan; el polvo llega solo un poco después */
export const deRopa = x => x === 'bola' || x !== 'clasico' && x in CASCOS || x !== 'amarillo' && x in PATINES || x !== 'polvo' && x in ESTELAS;
/* Estela detrás de los patines. const E = creaEstela(M, J.E.puesto.estela); padre.add(E.o); cada cuadro:
   E.cuadro(dt, punto, { v: [vx, vy, vz], fuerza: 0..1, e: tamaño }) → punto: talones en el espacio del padre (null: no echa más); v: cómo se aleja lo ya echado. E.pon(tipo) la cambia. E.suelta() al terminar. */
export function creaEstela(_ = M, tipo = 'polvo') {
  const o = new T.Group(), l = []; let im = null, d = null, falta = 0, cual = '', vivo = true, n = 0;
  const E = { o, pon(id) { if (!ESTELAS[id]) id = 'polvo'; if (id === cual) return; cual = id; (id === 'polvo' ? sinPrisa() : traeRopa([id])).then(() => { if (!vivo || cual !== id) return; l.length = 0; if (im) { o.remove(im); im.dispose(); } d = ESTELAS[id]; const c = d.cinta; im = new T.InstancedMesh(c ? geo('tramo', () => new T.CapsuleGeometry(.5, 1, 4, 10).rotateZ(Math.PI / 2)) : d.g(), c ? mat('e:tramo', { color: '#ffffff', roughness: .35, brillo: .6, sombra: false, filo: '#ffffff', fuerza: .4, calor: .25 }) : d.m(), c ? 132 : N); if (c || d.colores) im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(396), 3); im.frustumCulled = false; im.count = 0; o.add(im); }, () => {}); },
    cuadro(dt, p, { v = [-5, 0, 0], fuerza = 1, e = 1 } = {}) {
      if (!im) return; for (let i = l.length; i--;) { const q = l[i]; q.t += dt; if (q.t > q.vida) { l.splice(i, 1); continue; } q.vy -= (d.cae || 0) * dt * e; q.x += (v[0] + q.vx) * dt; q.y += (v[1] + q.vy) * dt; q.z += (v[2] + q.vz) * dt; }
      if (p && fuerza > .02) { falta += dt; const cada = d.cada / fuerza; while (falta > cada) { falta -= cada; if (l.length < (d.cinta ? 22 : N)) { const r = () => Math.random() * 2 - 1, a = d.cinta ? 0 : 1; l.push({ x: p.x + v[0] * falta + a * r() * .05 * e, y: p.y + v[1] * falta + a * r() * .05 * e, z: p.z + v[2] * falta + a * r() * .10 * e, vx: a * r() * .3 * e, vy: a * (d.sube || 0) * (.6 + .4 * r()) * e, vz: a * r() * (d.abre || 0) * e, t: falta, vida: d.vida * (a ? .8 + .2 * r() : 1), g: r() * 3, w: r() * (d.gira || 0), s: .8 + .2 * r(), n: n++ }); } } }
      vd.set(...v).normalize(); let c = 0, paso = d.cada / max(.02, fuerza) * Math.hypot(...v);
      for (let i = 0; i < l.length; i++) { const q = l[i], k = q.t / q.vida; if (d.cinta) { const s = (1 - k) * min(1, k * 8 + .4), z = l[i + 1]; if (z) { va.set(q.x - z.x, q.y - z.y, q.z - z.z); paso = va.length(); if (paso > .01) vd.copy(va).divideScalar(paso); } /* cada tramo llega hasta el siguiente, vaya a la velocidad que vaya */ paso = max(paso, .06 * e); for (let j = 0; j < 6; j++) { const h = .085 * e * s; m4.compose(pv.set(q.x, q.y + (5 - j) * h, q.z), q4.setFromUnitVectors(EX, vd), sv.set(paso * .75, h * 1.1, h * 1.1)); im.setMatrixAt(c, m4); im.setColorAt(c++, kc.set(d.cinta[j])); } continue; }
        const s = lerp(d.tam[0], d.tam[1], k) * min(1, k * 9 + .3) * min(1, (1 - k) * 3.5) * q.s * e * (d.tumba ? 1 + .15 * sin(q.t * 40 + q.g) : 1); if (d.tumba) q4.setFromUnitVectors(EY, va.copy(vd).multiplyScalar(d.tumba).addScaledVector(EY, .3 + .7 * k).normalize()); else q4.setFromEuler(d.recto ? eu.set(0, .5 * sin(q.t * 4 + q.g), d.recto * sin(q.t * 6 + q.g)) : eu.set(0, d.gira ? q.g * .3 : 0, q.g + q.w * q.t)); if (d.colores) im.setColorAt(c, kc.setRGB(...d.colores[q.n % d.colores.length])); im.setMatrixAt(c++, m4.compose(pv.set(q.x + (d.onda || 0) * .2 * sin(q.t * 7 + q.g), q.y, q.z), q4, sv.setScalar(max(.001, s)))); }
      im.count = c; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }, suelta() { vivo = false; if (im) { o.remove(im); im.dispose(); im = null; } } };
  E.pon(tipo); return E;
}
/* el dibujo de cada estela para el taller */
export const estela = {
  capa: 'mesa', caja: [40, 40], ancla: [20, 20], unidad: 40, clave: par => par, trae: par => traeRopa([par]),
  crea(par) {
    const d = ESTELAS[par] || ESTELAS.polvo, o = new T.Group(), b = par === 'burbujas', m = new T.Mesh(d.g(), b ? cristal('pompa', '#8fe0ff', '#3fb0ff', .62) : d.m()); m.scale.setScalar(d.u / 40); m.position.y = -d.y / 40; o.add(m); let b2 = null; if (b) { m.position.set(-.05, -.02, 0); b2 = new T.Mesh(m.geometry, m.material); b2.scale.setScalar(.11); o.add(b2); }
    return { o, cuadro(dt, t, info) { const f = (info.px || 0) * .02 + t; if (info.foto) { o.rotation.set(-.06, par === 'arcoiris' ? -.25 : -.18, 0); if (b2) b2.position.set(.35, .30, .1); return; } o.rotation.set(-.06, .32 * sin(f * 1.6) - lado(info), .06 * sin(f * 2.1)); m.scale.y = d.u / 40 * (1 + .05 * sin(f * (par === 'fuego' ? 13 : 3))); if (b2) b2.position.set(.35 + .03 * sin(f * 2), .30 + .05 * sin(f * 1.7), .1); } };
  },
};
