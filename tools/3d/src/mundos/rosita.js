import { T, C, suave, TAU } from '../piezas.js';
import { M } from '../motor.js';
import { gl } from './superficies.js';
import { detalles, enMapa } from './rosita-detalles.js';
/* Ambiente «Rosita»: los mismos cinco mundos en rosas, lilas, melocotón y menta. No es un filtro: cada color se cambia por el de una gama
   (cerezo, menta, lila…) según su tono y su claridad, y cada pieza puede pedir la suya con { tono: 'menta' } en K.pon. Además cada mundo trae
   sus luces, su cielo, su suelo y sus detalles (rosita-detalles.js). Los guiones piden sus colores con tono('#ff6a45'). */

/* ---------- gamas: del más oscuro al más claro ---------- */
export const GAMAS = Object.fromEntries(Object.entries({
  cerezo: ['#8f2f72', '#cf5597', '#ff8dc0', '#ffbddb', '#ffe8f2'], fresa: ['#94194c', '#dc2f76', '#ff619c', '#ffa3c5', '#ffdfea'], menta: ['#22968c', '#49c9ac', '#82e4c6', '#b9f5dc', '#edfff8'],
  lila: ['#5a42ad', '#8d69df', '#b99af6', '#dac9ff', '#f5efff'], cielo: ['#4155bd', '#6f8bec', '#9cb8ff', '#c8d8ff', '#eff4ff'], madera: ['#7c3f58', '#b06a7a', '#dd9c9f', '#fbd0c6', '#fff2ec'],
  melocoton: ['#b04653', '#ff7a72', '#ff9f80', '#ffc6a2', '#ffe9d8'], manteca: ['#d98652', '#ffb56b', '#ffcf78', '#ffe49c', '#fff8dc'],
}).map(([k, l]) => [k, l.map(c => { const q = C(c); return [q.r, q.g, q.b]; })]));
const cb = Math.cbrt, de = (g, L, o) => { const t = Math.min(3.999, Math.max(0, (L - .30) / .165)), i = Math.floor(t), f = t - i, a = g[i], b = g[i + 1]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; return o; };
/* familias de tono (grados en OKLCH) y la gama que les toca si la pieza no pide otra. null = se queda como está */
const FAMILIA = [['rojo', 22], ['naranja', 58], ['amarillo', 92], ['verde', 138], ['turquesa', 188], ['azul', 250], ['violeta', 298], ['rosa', 350]];
const NORMAL = { rojo: 'fresa', naranja: 'melocoton', marron: 'madera', amarillo: 'manteca', verde: 'menta', turquesa: 'menta', azul: 'lila', violeta: null, rosa: null };
const A = [0, 0, 0], B = [0, 0, 0], Q = [0, 0, 0];
/* cambia el color lineal (r, g, b) escrito en o[i…i+2] */
function pasa(o, i, gama, suma) { // suma: para luz que se suma (brillos): se cambia el tono y queda esta parte de su fuerza
  let r = o[i], g = o[i + 1], b = o[i + 2]; const m = suma ? Math.max(1e-5, r, g, b) : Math.max(1, r, g, b), F = suma ? m * suma : m; r /= m; g /= m; b /= m;
  const l = cb(.4122214708 * r + .5363325363 * g + .0514459929 * b), k = cb(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = cb(.0883024619 * r + .2817188376 * g + .6299787005 * b), L = .2104542553 * l + .793617785 * k - .0040720468 * s, x = 1.9779984951 * l - 2.428592205 * k + .4505937099 * s, y = .0259040371 * l + .7827717662 * k - .808675766 * s, c = Math.hypot(x, y), w = suave(c, .018, .055);
  if (w <= 0) return; let h = Math.atan2(y, x) * 180 / Math.PI; if (h < 0) h += 360; const V = L - Math.max(0, c - .07) * .7; // los colores vivos no se quedan blancuzcos
  let n = FAMILIA.length - 1; for (let j = 0; j < FAMILIA.length; j++) if (h >= FAMILIA[j][1]) n = j; if (h < FAMILIA[0][1]) n = 7; const p = (n + 1) % 8, h0 = FAMILIA[n][1], h1 = FAMILIA[p][1] + (p ? 0 : 360), t = suave(((h < h0 ? h + 360 : h) - h0) / (h1 - h0), .2, .8);
  const una = (q, z) => { let f = gama[q]; if (q === 'naranja') { const v = 1 - suave(c, .115, .165); if (v > .99) f = gama.marron; else if (v > .01 && f && gama.marron) { de(GAMAS[f], V, z); de(GAMAS[gama.marron], V, Q); for (let j = 0; j < 3; j++) z[j] += (Q[j] - z[j]) * v; return; } } if (f) de(GAMAS[f], V, z); else { z[0] = r; z[1] = g; z[2] = b; } };
  una(FAMILIA[n][0], A); if (t > 0) { una(FAMILIA[p][0], B); for (let j = 0; j < 3; j++) A[j] += (B[j] - A[j]) * t; }
  o[i] = (r + (A[0] - r) * w) * F; o[i + 1] = (g + (A[1] - g) * w) * F; o[i + 2] = (b + (A[2] - b) * w) * F;
}
/* repartos con nombre, para piezas que cambian más de una familia */
const todo = (g, o) => ({ rojo: g, naranja: g, marron: g, amarillo: g, verde: g, turquesa: g, azul: g, violeta: g, rosa: g, ...o });
const PROPIAS = { galleta: { naranja: 'cerezo', marron: 'cerezo', amarillo: 'cerezo' }, volcan: todo('lila', { naranja: 'cerezo', rojo: 'cerezo' }), goteo: todo('cerezo', { marron: 'fresa' }), cuarzo: { azul: 'cerezo', turquesa: 'cerezo' }, abeto: { verde: 'cerezo', turquesa: 'cerezo', azul: 'cerezo' }, rosal: todo('fresa'), malva: { verde: 'lila', turquesa: 'lila', azul: 'lila' } };
/* de un nombre ('cerezo') o un reparto ({ verde: 'cerezo', … }) a las ocho familias. Un nombre solo tiñe la familia principal de la pieza: el follaje */
const reparto = (g, base = NORMAL) => PROPIAS[g] ? { ...base, ...PROPIAS[g] } : typeof g === 'string' ? { ...base, verde: g, turquesa: g } : { ...base, ...g };
export const rosea = (c, gama = NORMAL, suma) => { const o = [c.r, c.g, c.b]; pasa(o, 0, gama, suma); return c.setRGB(...o); };

/* ---------- colores para los guiones ---------- */
/* los que se repiten en tableros y pantallas están elegidos a mano; los demás salen de las gamas */
const MANO = Object.fromEntries(Object.entries({
  '#ff7db6': '#ffc21a #ffcf14 #ffcf4a', '#ff9fcb': '#ffc61f', '#fffcfb': '#fbfaff #fffcf5 #fff4dc', '#fff7f4': '#ffe9b4', '#ff6fae': '#ffcb14 #ff5a3d', '#ff82ba': '#ffcb12 #ffd11c', '#ff5f9f': '#ffb800', '#c93f86': '#e58a00', '#ffffff': '#3a1766', // marcos, caras y botones
  '#7a1f62': '#34175a', '#8a2f7e': '#3a1a66', '#9a6cf2': '#ff5b3a', '#ffe0ee': '#fff6c0 #fff0c0 #ffe9a8 #fff2cf #f6deac', '#ffb3d6': '#ffd070 #ffd0a0', '#ffb3d1': '#ff6b4a', // rótulos y cantos de luz
  '#e3a3b8': '#b86a35', '#ffe3ea': '#ffb648', '#ffb3c9': '#d9781c', '#e8709f': '#a04d10', '#e08fae': '#b9691f', '#d97fa5': '#a35a1c', '#e59ab6': '#c4741f', // maderas
  '#e0559a': '#6a35ee', '#ff8cc2': '#8a5cff', '#b06be0': '#7440f2', '#ffd3e6': '#cdbcff #cdbcf5', '#a8548c': '#6b4a9a', // dorso de los naipes y las cartas
  '#b48cf5': '#7a3dff #5b2be0', '#dcaeff': '#7a45ff', '#e0609f': '#5522d6', '#8a2f72': '#2a0f86', '#ffd27a': '#ffc21c', '#ff9cc8': '#8a55ff', '#d25a9c': '#4a1fc0', '#f7b3cf': '#ffd27a', '#c77a95': '#b9702a', '#a85f80': '#9a5a20', '#eeb0bd': '#e8a84a', // escenarios y nido
}).flatMap(([n, l]) => l.split(' ').map(v => [v, n])));
/* suelta de la memoria de vídeo lo que cuelgue de unas piezas guardadas */
export const tira = (x, v = new Set()) => { if (!x || typeof x !== 'object' || v.has(x)) return; v.add(x); if (x.isObject3D) return x.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); o.skeleton?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); }); if (x.isBufferGeometry || x.isMaterial) return x.dispose(); if (x.o?.isObject3D) return tira(x.o, v); for (const y of x instanceof Map ? x.values() : Object.getPrototypeOf(x) === Object.prototype || Array.isArray(x) ? Object.values(x) : []) tira(y, v); };
export const esRosita = () => M.tema === 'rosita';
export const tono = (c, gama) => esRosita() ? MANO[c] || '#' + rosea(C(c), reparto(gama || {})).getHexString() : c;

/* ---------- un mundo vestido de rosita ---------- */
function viste(mundo, n, { nombres = {}, ambiente, tierra, gama = {}, suelo, nubes = ['#eab6e0', '#fff8fc', '#ffd6ec'], pinta = [], arboles, brillo = .6 }) {
  const base = reparto(gama);
  const taller = K => {
    const hecho = new WeakSet(), nuevos = new Map(), G = o => o ? reparto(o, base) : base;
    const suma = m => m?.blending === T.AdditiveBlending && brillo, geo = (g, q, s) => { if (!g || hecho.has(g)) return g; hecho.add(g); const a = g.attributes.color; if (a) for (let i = 0; i < a.count; i++) pasa(a.array, i * a.itemSize, q, s); return g; };
    const mat = (m, base) => { if (!m || hecho.has(m)) return; hecho.add(m); for (const k of ['color', 'emissive']) if (m[k]?.isColor) rosea(m[k], base); for (const u of Object.values({ ...m.uniforms, ...m.userData?.U })) if (u.value?.isColor && !hecho.has(u.value)) { hecho.add(u.value); rosea(u.value, base); } if (m.isShaderMaterial) for (const [a, b] of pinta) m.fragmentShader = m.fragmentShader.replaceAll(gl(a), gl(b)); };
    const sitio = (d, q, s) => { if (!d.col || hecho.has(d.col)) return d; const x = rosea(d.col.clone(), q, s); hecho.add(x); return { ...d, col: x }; };
    return { hecho, geo, mat, G, sitio, suma };
  };
  return { ambiente, tierra,
    crea(K) {
      const t = taller(K), { pon, suelo: haz, quietas, termina } = K; let suelto = null;
      K.pon = (g, m, sitios, o = {}) => { const q = t.G(o.tono), s = t.suma(m); t.geo(g, q, s); return pon(g, m, sitios.map(d => t.sitio(d, q, s)), o); };
      K.suelo = function* (o) { const f = o.color, c = new T.Color(); return suelto = yield* haz({ ...o, color: (s, a, y, v) => { c.copy(f(s, a, y, v)); return suelo ? suelo(c, s, a, y, v) : rosea(c, base); } }); };
      /* nubes: de la sombra a la luz, según lo claras que fueran */
      K.quietas = (g, m, l, tres = nubes) => { const [n0, n1, n2] = tres.map(C), a = g.attributes.color, c = new T.Color(); t.hecho.add(g).add(m); for (let i = 0; i < a.count; i++) { c.lerpColors(n0, n1, suave(a.getX(i), .25, .95)); a.setXYZ(i, c.r, c.g, c.b); } if (m.emissive) m.emissive.copy(n2); return quietas(g, m, l); };
      /* lo nuevo de este mundo, con sus colores ya buenos */
      const mio = { ...K, pon: (g, m, l, o) => { t.hecho.add(g); if (o?.lejos) t.hecho.add(o.lejos[1]); for (const d of l) if (d.col) t.hecho.add(d.col); return pon(g, m, l, o); }, mio: o => { o.traverse(q => { q.geometry && t.hecho.add(q.geometry); [].concat(q.material || []).forEach(m => t.hecho.add(m)); }); return o; } };
      K.termina = (extra = {}) => {
        const w = termina(extra); for (const r of [K.g, K.lejos]) r.traverse(o => { let q = base; for (let p = o; p; p = p.parent) if (nombres[p.name]) q = t.G(nombres[p.name]); if (o.geometry && o !== suelto) t.geo(o.geometry, q, t.suma(o.material)); [].concat(o.material || []).forEach(m => t.mat(m, q)); });
        mio.alto = K.alto; const mv = w.mueve; w.mueve = (X, V) => { mio.X = X; mv(X, V); }; const c = detalles[n]?.(mio, w), antes = w.cuadro; if (c) w.cuadro = (a, b) => { antes?.(a, b); c(a, b); }; return w;
      };
      return mundo.crea(K);
    },
    adornosMapa(K) { const t = taller(K), l = mundo.adornosMapa(K).map((p, i) => { t.geo(p.geo, t.G(p.tono || (i < 2 && arboles))); t.mat(p.mat, base); return p; }); enMapa[n]?.(l, K); return l; },
  };
}
const onda = (s, c, a, b) => Math.sin(s * TAU / 24 * a + c * b);

/* ---------- los cinco ---------- */
const PETALO = C('#ff8dbe'), PRADO = [C('#3aa892'), C('#7ad8b6')];
const SELVA = {
  ambiente: {
    sol: { color: '#fff0dc', fuerza: 3.7, dir: [5.2, 7.4, 3.2] }, contra: { color: '#ffb0d8', fuerza: 1.8, dir: [-4, 5, -7] }, relleno: ['#ffeaf6', '#e59ac6', .42],
    niebla: ['#ffcfe2', 3.5, 34], entorno: ['#e58fbb', '#fff3ee', '#cdb6ff', .5], exposicion: 1.02,
    cielo: `vec3 c = mix(${gl('#ffe6cf')}, ${gl('#ffc0dc')}, smoothstep(.44,.70,u.y)); c = mix(c, ${gl('#b99cf5')}, smoothstep(.66,1.08,u.y));
      float d = length(p), a = atan(p.y, p.x); float r = .5 + .5 * sin(a * 9. + t * .10) * sin(a * 23. - t * .07); c += vec3(1.,.74,.58) * (.46 * exp(-d * 3.6) + .20 * r * exp(-d * 1.7)); return mix(c, vec3(1.,.985,.93), smoothstep(.095,.075,d) * .85);`,
    posSol: [.86, .70], rayos: ['#ffd0de', .26], polvo: { color: '#ff9ec8', color2: '#ffe3ef', n: 80, tam: 2.1, cae: .55, deriva: .55, fuerza: .95, solido: true, forma: 1 }, contraluz: [1, .86, .88],
  },
  tierra: { a: '#7fdcc0', b: '#c4f4de', camino: '#fff3ea', borde: '#d98aa6', arena: '#ffe0ea', agua: '#b9a4ff', hondo: '#8a6be6', espuma: '#ffffff', nube: '#ffe6f1' },
  gama: { violeta: 'lila', azul: 'lila' }, arboles: 'cerezo',
  /* prado de menta con pétalos caídos a montones */
  suelo: (c, s, a) => { c.lerpColors(PRADO[0], PRADO[1], suave(c.g, .22, .58)); return Math.abs(a) < 1.15 ? c.lerp(PETALO, .5) : c.lerp(PETALO, .85 * suave(onda(s, a, 2, 1.1) * .5 + onda(s, a, 5, -1.7) * .35 + onda(s, a, 9, 2.3) * .2, .1, .62)); },
};
const PLAYA = {
  ambiente: {
    sol: { color: '#fff0da', fuerza: 3.2, dir: [5.4, 7.6, 4.4] }, contra: { color: '#d9b8ff', fuerza: 1.6, dir: [-5, 5, -7] }, relleno: ['#ffeaf8', '#ffb0b8', .42],
    niebla: ['#f3d3f2', 10, 74], entorno: ['#f5a9b8', '#fff5fa', '#b9a8ff', .5], exposicion: 1,
    cielo: `vec3 c = mix(${gl('#ffe3d2')}, ${gl('#ffbfe0')}, smoothstep(.46,.66,u.y)); c = mix(c, ${gl('#b48cf2')}, smoothstep(.60,1.04,u.y));
      float d = length(p); c += vec3(1.,.70,.52) * (.46 * exp(-d * 5.) + .18 * exp(-d * 1.6)); return mix(c, vec3(1.,.97,.90), smoothstep(.078,.066,d) * .95);`,
    posSol: [.80, .80], polvo: { color: '#ffffff', n: 46, tam: .9, cae: -.22, deriva: .12, fuerza: .7 }, contraluz: [.85, 1, .95],
  },
  tierra: { a: '#ffb3cc', b: '#ffdbe4', camino: '#fff4ec', borde: '#e07ba6', arena: '#fff0f2', agua: '#8fdcef', hondo: '#9a86ec', espuma: '#ffffff', nube: '#ffeaf5' },
  gama: { verde: 'menta', turquesa: 'menta', azul: 'cielo' }, nubes: ['#e2b2f0', '#fff6fb', '#ffd3ee'],
  suelo: (() => { const a = C('#f58cae'), b = C('#ffc4d2'), h = C('#d9679a'); return (c, s, z) => { const k = c.g; return c.lerpColors(a, b, suave(k, .42, .74)).lerp(h, 1 - suave(k, .30, .46)); }; })(),
  pinta: [['#a4f5dd', '#d9fbf4'], ['#45dccb', '#8ce6ea'], ['#12b3c6', '#86b4f5'], ['#0b82c4', '#8f7be8'], ['#16b6c4', '#8fd4f2']],
};
const VOLCAN = {
  ambiente: {
    sol: { color: '#fff2ea', fuerza: 3.3, dir: [5.6, 7.2, 4.6] }, contra: { color: '#a9d8ff', fuerza: 2.1, dir: [-5, 4.5, -7] }, relleno: ['#f6f0ff', '#ffb6d8', .6],
    niebla: ['#ffd0ea', 1, 36], entorno: ['#f59cc6', '#fff6fb', '#b8c4ff', .55], exposicion: 1,
    cielo: `vec3 c = mix(${gl('#ffeedd')}, ${gl('#ffb4d8')}, smoothstep(.48,.66,u.y)); c = mix(c, ${gl('#bfa8ff')}, smoothstep(.62,.84,u.y)); c = mix(c, ${gl('#7fd0f2')}, smoothstep(.80,1.06,u.y));
      float d = length(p); c += vec3(1.,.72,.66) * (.32 * exp(-d * 4.) + .14 * exp(-d * 1.7)); vec2 g = u * vec2(26., 44.); vec2 q = fract(g) - .5; float h = fract(sin(dot(floor(g), vec2(12.99, 78.23))) * 43758.5); c += vec3(1.) * step(.90, h) * smoothstep(.10, .0, length(q)) * (.5 + .5 * sin(t * 1.7 + h * 90.)) * smoothstep(.72, .95, u.y) * .8; return c;`,
    posSol: [.27, .70], polvo: { color: '#ff6fae', color2: '#ffffff', n: 46, tam: 2.0, cae: -.34, deriva: .16, fuerza: .95, solido: true, forma: 2 }, contraluz: [1, .8, .85],
  },
  tierra: { a: '#c3a2f7', b: '#e8d8ff', camino: '#ffeef5', borde: '#e0609f', arena: '#ffd9ea', agua: '#ff9ccb', hondo: '#ee5f9f', espuma: '#fff3f9', nube: '#dff8f1' },
  gama: { naranja: 'melocoton', marron: 'madera', verde: 'menta', turquesa: 'menta', azul: 'cielo' }, nombres: { volcan: 'volcan', goteo: 'goteo' }, nubes: ['#a9dfe0', '#f4fffc', '#c9f2ee'],
  /* lomas de crema de violeta con vetas de nata; la orilla del río, de fresa */
  suelo: (() => { const a = C('#a982ee'), b = C('#d9bdff'), f = C('#e2558f'), n = C('#fff4ff'); return (c, s, z, y) => { const o = 1 - suave(c.r, .45, .72), k = suave(onda(s, z, 3, 1.3) * .5 + onda(s, z, 4, 2.3) * .4, -.7, .8); return c.lerpColors(a, b, k).lerp(f, o).lerp(n, suave(y, .75, 1.5) * .6); }; })(),
};
/* cambia trozos de texto de un sombreador: [viejo, nuevo]… */
export const cose = (t, l) => l.reduce((s, [a, b]) => s.replaceAll(a, b), t);
const NIEVE = m => ({
  ambiente: { ...m.ambiente,
    sol: { color: '#fff0e6', fuerza: 2.7, dir: [-5, 6.4, 5.6] }, contra: { color: '#d59cff', fuerza: 1.8, dir: [5, 4, -7] }, relleno: ['#ffe2f2', '#ffd0e4', 1.0], niebla: ['#f0b4e0', 9, 50], entorno: ['#ffc6de', '#ffd9ee', '#a98af0', .5],
    cieloFunciones: cose(m.ambiente.cieloFunciones, [['vec3(.46,1.,.62)', 'vec3(1.,.62,.84)'], ['vec3(.06,.72,.66)', 'vec3(.30,.95,.80)'], ['vec3(.70,.36,.98)', 'vec3(.78,.52,1.)']]),
    cielo: cose(m.ambiente.cielo, [['vec3(.70,.90,1.)', 'vec3(1.,.82,.86)'], ['vec3(.25,.50,.88)', 'vec3(.93,.56,.84)'], ['vec3(.13,.13,.45)', 'vec3(.42,.27,.74)']]),
    polvo: { color: '#ffffff', color2: '#ffe0ee', n: 190, tam: 1.25, cae: .55, deriva: .3, fuerza: 1, solido: true }, contraluz: [1, .7, .9] },
  tierra: { a: '#ffbcd9', b: '#fff6fa', camino: '#ff9fca', borde: '#d9629f', arena: '#ffffff', agua: '#b79af2', hondo: '#8462d6', espuma: '#ffffff', nube: '#fff0f7' },
  gama: { azul: 'lila', turquesa: 'lila', amarillo: 'manteca' }, brillo: .3,
  suelo: (() => { const a = C('#ee9cc6'), b = C('#fff2f7'); return c => { const k = suave(c.r, .36, 1); return c.lerpColors(a, b, k); }; })(),
});
const ESPACIO = m => ({
  ambiente: { ...m.ambiente,
    sol: { color: '#fff0f0', fuerza: 2.7, dir: [-4.6, 7, 5.4] }, contra: { color: '#ff9be0', fuerza: 2.3, dir: [5, 3.5, -6] }, relleno: ['#ffe2f4', '#ff9ccf', 1.0], niebla: ['#f07cc4', 8, 50], entorno: ['#e060ac', '#ffb8e0', '#8f7cf5', .55],
    cielo: cose(m.ambiente.cielo, [['vec3(.98,.50,.90)', 'vec3(1.,.74,.80)'], ['vec3(.55,.24,.90)', 'vec3(.94,.44,.78)'], ['vec3(.22,.12,.62)', 'vec3(.44,.20,.66)'], ['vec3(.10,.55,.95)', 'vec3(1.,.55,.62)'], ['vec3(1.,.30,.80)', 'vec3(.62,.45,1.)'], ['vec3(.55,1.,1.)', 'vec3(1.,.82,.92)']]),
    polvo: { color: '#fff0f8', color2: '#ffb0dc', n: 60, tam: 1.9, cae: -.10, deriva: .15, fuerza: .95, solido: true, forma: 3 }, contraluz: [1, .7, .9] },
  tierra: { a: '#d9559f', b: '#ff9fd2', camino: '#aef2dc', borde: '#8a2f7a', arena: '#ffd6ec', agua: '#7d3f9e', hondo: '#52256f', espuma: '#ffb0dc', nube: '#ffc4e4' },
  gama: { verde: 'menta', turquesa: 'menta', azul: 'cielo', violeta: 'lila' }, nombres: { resplandor: 'rosal' }, brillo: .3,
  suelo: (() => { const a = C('#a83c94'), b = C('#f09ad0'), r = C('#ffd0e8'); return (c, s, z) => { const k = suave(c.g, .03, .27); return c.lerpColors(a, b, k).lerp(r, .4 * suave(-z, 7, 14)); }; })(),
});
export const rosita = ([selva, playa, volcan, nieve, espacio]) => [viste(selva, 0, SELVA), viste(playa, 1, PLAYA), viste(volcan, 2, VOLCAN), viste(nieve, 3, NIEVE(nieve)), viste(espacio, 4, ESPACIO(espacio))];
