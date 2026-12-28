import { T, C, suave } from '../piezas.js';
/* «Escenario de juguete»: cada mundo tiene UN color dominante, limpio y vivo, y detrás de la zona de juego casi no hay contraste: el cielo y el suelo quedan
   lisos, los adornos de en medio se acercan a un mismo color y a una misma claridad (así no hacen ruido, sin quedarse pálidos) y lo de lejos se deshace en el
   color del horizonte. Los colores de los personajes no se tocan: ni niebla ni velo por delante de ellos.
   Es una capa por encima de los mundos: no cambia ninguno, solo lo que piden al kit (K.suelo, K.pon, K.quietas…). Vale para los dos ambientes. Cada color
   va en su tabla (AVENTURA y ROSITA). La fiesta (portada, regalos, final…) usa los mundos sin calmar: conCalma(), del 5 al 9. */

/* dom: horizonte y niebla · alto: arriba del cielo · medio: a qué color se acercan los adornos; si son varios, cada uno al suyo, el más parecido (la hoja al verde, el
   tronco al marrón), y [color, parte] lo acerca menos: queda como acento · agua: el mar · suelo: [en medio, cerca], y lejos si allí cambia · camino y sus flechas · luz: la nube
   k: cuánto se acerca cada zona a su color [camino, delante, en medio, al fondo] · kl: cuánto más se iguala su claridad (× k) · sol, relleno: fuerza de las luces respecto a la publicada
   niebla: [empieza, acaba] detrás del plano de juego · quedan: parte de los adornos de en medio que se queda · fin: más allá no se pone nada · nevado: lo blanco se tiñe solo esta parte · rayos: parte de los rayos de sol · arraiga: cada árbol nace detrás de una mata, que le tapa el pie, y no se ponen los del fondo */
const AVENTURA = [
  { dom: '#c9f293', alto: '#34bd95', medio: ['#74cb58', '#c58f5a', '#f3dfb4'], suelo: ['#4fae48', '#62bf55'], camino: '#eeb673', flecha: '#ffe3b4', luz: '#eeffd0', k: [.5, .30, .58, .62], kl: 1.5, sol: .86, relleno: 1.7, niebla: [2.5, 30], fin: -19, rayos: .3, arraiga: 1 },
  { dom: '#8fdcf8', alto: '#2f8ff5', medio: ['#f3bb7e', '#5fc26c', '#ff9f88', '#8fb4f5'], agua: '#45c3dc', suelo: ['#f5bb62', '#ffcf80'], camino: '#f7c795', flecha: '#ffeacd', luz: '#d6f1ff', k: [.6, .34, .68, .78], kl: 1.6, quedan: .5 },
  { dom: '#ffcf96', alto: '#ff6660', medio: '#ff9b7c', suelo: ['#ff84a0', '#ff9cb2'], camino: '#ffcf8c', flecha: '#fff1cf', luz: '#ffeacb' },
  { dom: '#a6d2ff', alto: '#2f7cf4', medio: '#84bbff', suelo: ['#9ccaff', '#dcedff'], camino: '#6fb0ff', flecha: '#e4f2ff', luz: '#ffffff', k: [.5, .14, .36, .5], kl: 1.2, niebla: [3, 30], quedan: .7 },
  { dom: '#9aa6ff', alto: '#3a1fb4', medio: ['#8a63f2', ['#ff6fc8', .45], ['#45c6ea', .5], ['#3ddcc0', .6]], suelo: ['#7450e6', '#8c69f5'], camino: '#c3aeff', luz: '#cdb8ff', estrellas: 1 },
];
const ROSITA = [
  { dom: '#ffb6d6', alto: '#ee6db4', medio: ['#ff9ecb', '#7bdcbd', '#ffe3cf'], suelo: ['#5fcfac', '#7bdcbd'], lejos: '#ffc6dc', camino: '#ffb3cc', flecha: '#ffe3ec', luz: '#fff0f6', k: [.5, .30, .56, .60], kl: 1.5, sol: .9, relleno: 1.4, niebla: [2.5, 30], fin: -19, rayos: .3, arraiga: 1 },
  { dom: '#ffc6e6', alto: '#9d74f7', medio: ['#f7a3c6', '#7bd9bd', '#b9a4fa'], agua: '#93a8ff', suelo: ['#fb9dbd', '#ffb4cb'], camino: '#ffd0dc', flecha: '#f285b2', luz: '#ffdff1', k: [.6, .34, .68, .78], kl: 1.6, quedan: .5 },
  { dom: '#ffd6c6', alto: '#ff62a8', medio: '#ff9dba', suelo: ['#fb86ae', '#ff9fc0'], camino: '#ffc9ad', flecha: '#fff0e6', luz: '#fff0ea' },
  { dom: '#ffcdea', alto: '#b77be8', medio: '#ff94c9', suelo: ['#ffc6e3', '#fff4f9'], camino: '#ff9ccb', flecha: '#f763ab', luz: '#ffffff', k: [.5, .14, .36, .5], kl: 1.2, niebla: [3, 34], quedan: .7, nevado: .35 },
  { dom: '#ee93ee', alto: '#7c26bd', medio: '#cf6fdf', suelo: ['#b957d6', '#cf74e4'], camino: '#ffc4f0', luz: '#ffc9f4', estrellas: 1 },
];
/* el mapa: la tierra de cada mundo, del mismo color que su suelo; el camino, claro, para que mande */
const TIERRAS = {
  aventura: [
    { a: '#58b840', b: '#7ed058', camino: '#ffe9b8', borde: '#b9783c', arena: '#f3dc8c', agua: '#4fd0c4', hondo: '#1fa3ae', espuma: '#ffffff', nube: '#ffffff' },
    { a: '#ffc968', b: '#ffdb92', camino: '#fff3dc', borde: '#d98a4e', arena: '#ffedbd', agua: '#4fbdf8', hondo: '#1f8fe6', espuma: '#ffffff', nube: '#ffffff' },
    { a: '#ff8fa4', b: '#ffabb4', camino: '#fff0d2', borde: '#d9593f', arena: '#ffd9a0', agua: '#ffa25e', hondo: '#ff7a3c', espuma: '#ffd9a8', nube: '#fff0dc' },
    { a: '#a9cffb', b: '#e2f0ff', camino: '#6fb0ff', borde: '#3f7fd6', arena: '#f2f9ff', agua: '#5c9cf2', hondo: '#3474d8', espuma: '#ffffff', nube: '#ffffff' },
    { a: '#7f5bee', b: '#a07fff', camino: '#e2d6ff', borde: '#4427a8', arena: '#c0a6ff', agua: '#4a2fc0', hondo: '#2c1888', espuma: '#a98cff', nube: '#d6c8ff' }],
  rosita: [
    { a: '#6fd6b4', b: '#98e8cb', camino: '#fff2f0', borde: '#e0789f', arena: '#ffd7e4', agua: '#b58cff', hondo: '#8f62ee', espuma: '#ffffff', nube: '#ffeaf4' },
    { a: '#ffaac6', b: '#ffc4d6', camino: '#fff6f2', borde: '#dd6a9a', arena: '#ffe2ea', agua: '#a98af8', hondo: '#8560ea', espuma: '#ffffff', nube: '#fff0f8' },
    { a: '#ff86b2', b: '#ffa6c6', camino: '#fff4ee', borde: '#d84a84', arena: '#ffd3c4', agua: '#ff9fd0', hondo: '#e86cba', espuma: '#ffe6f4', nube: '#f4e4ff' },
    { a: '#fdb6d6', b: '#ffe6f1', camino: '#ff8fc2', borde: '#d9508f', arena: '#fff5fa', agua: '#c08cf2', hondo: '#9a60da', espuma: '#ffffff', nube: '#fff4fa' },
    { a: '#c963da', b: '#e08af0', camino: '#ffe0f8', borde: '#8a2f9a', arena: '#f7b8f5', agua: '#8a35c0', hondo: '#5f1f94', espuma: '#f2a8f2', nube: '#ffd6f7' }],
};
const COMUN = { k: [.55, .22, .56, .68], kl: 1.45, niebla: [1.5, 20], quedan: .6 };
export const CALMA = { aventura: AVENTURA, rosita: ROSITA };

/* ---------- mezcla en OKLab: el tono y la viveza se acercan (k) al color de su zona, y la claridad (k · kl), más: así baja el ruido sin perder el color ---------- */
const cb = Math.cbrt, lab = (r, g, b) => { const l = cb(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = cb(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = cb(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const labDe = c => { const q = C(c); return lab(q.r, q.g, q.b); }, tonos = l => [].concat(l).map(c => Array.isArray(c) ? [...labDe(c[0]), c[1]] : [...labDe(c), 1]), sube = x => Math.max(0, x);
function calmar(o, i, D, k, kl = .85) {
  if (k <= 0) return; const m = Math.max(1, o[i], o[i + 1], o[i + 2]), [L, a, b] = lab(o[i] / m, o[i + 1] / m, o[i + 2] / m), c0 = Math.hypot(a, b); let d = D[0], me = -2;
  if (D.length > 1 && c0 > .02) for (const q of D) { const e = (a * q[1] + b * q[2]) / Math.hypot(q[1], q[2]) / c0 - Math.abs(L - q[0]); if (e > me) { me = e; d = q; } } k *= d[3] * (1 - (1 - (D.nevado ?? 1)) * (1 - suave(c0, .02, .06))); const x = L + (d[0] - L) * Math.min(.9, k * kl), c1 = Math.hypot(d[1], d[2]);
  const h = k * (c0 < .02 ? 1 : suave((a * d[1] + b * d[2]) / (c0 * c1), -.55, .55)); let y = a + (d[1] - a) * h, z = b + (d[2] - b) * h; const f = Math.min(1.7, (c0 + (c1 - c0) * k) / Math.max(1e-4, Math.hypot(y, z))); y *= f; z *= f; // un tono contrario (menta entre rosas) no se mezcla, que daría gris: se queda, solo que igual de claro
  const l = (x + .3963377774 * y + .2158037573 * z) ** 3, n = (x - .1055613458 * y - .0638541728 * z) ** 3, s = (x - .0894841775 * y - 1.291485548 * z) ** 3;
  o[i] = sube(4.0767416621 * l - 3.3077115913 * n + .2309699292 * s) * m; o[i + 1] = sube(-1.2684380046 * l + 2.6097574011 * n - .3413193965 * s) * m; o[i + 2] = sube(-.0041960863 * l - .7034186147 * n + 1.707614701 * s) * m;
}
const suma = m => m?.blending === T.AdditiveBlending; // un brillo suma luz: aclararlo, o ponerle niebla, lo volvería un disco blanco: se queda como está
const v3 = c => { const k = C(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
/* cielo liso: del horizonte a su tono de arriba. Sin mirar al sol: solo un resplandor muy suave */
const cielo = q => `vec3 c = mix(${v3(q.dom)}, ${v3(q.alto)}, smoothstep(.44, 1.06, u.y)); c += vec3(.08) * exp(-length(p) * 3.2);
  ${q.estrellas ? 'vec2 g = u * vec2(13., 22.), f = fract(g) - .5; float h = fract(sin(dot(floor(g), vec2(12.99, 78.23))) * 43758.5); c += vec3(.55) * step(.86, h) * smoothstep(.10, .03, length(f)) * smoothstep(.62, .80, u.y);' : ''} return c;`;

function calma(mundo, q, tierra) {
  q = { ...COMUN, ...q }; const D = tonos(q.dom), VIA = tonos(q.camino), MED = Object.assign(tonos(q.medio), { nevado: q.nevado }), AGUA = q.agua || q.dom, S = q.suelo.map(C), LEJOS = C(q.lejos || q.dom), [kv, kd, km, kf] = q.k, kl = q.kl, tope = q.fin || -q.niebla[1] - 2.5;
  const FLECHA = C(q.flecha || q.camino), lejos = (a, b) => { const d = Math.abs(a - b) % 48; return Math.min(d, 48 - d); }, cuanto = c => c > 1.05 ? kd : km + (kf - km) * suave(-c, 2.5, 9), a = mundo.ambiente;
  const taller = () => { const vistos = new WeakSet(); return {
    vistos, lisa(g, c) { const p = g.attributes.color; for (let i = 0; i < p.count; i++) p.setXYZ(i, c.r, c.g, c.b); vistos.add(g); }, color(c, d, k) { const o = [c.r, c.g, c.b]; calmar(o, 0, d, k, kl); return c.setRGB(...o); },
    geo(g, d, k) { if (!g || vistos.has(g)) return; vistos.add(g); const t = g.attributes.color; if (t && !t.isInterleavedBufferAttribute) for (let i = 0; i < t.count; i++) calmar(t.array, i * t.itemSize, d, k, kl); },
    mat(m, d, k) { if (!m || vistos.has(m)) return; vistos.add(m); if (k <= 0) return; if (m.color?.isColor && !m.vertexColors) this.color(m.color, d, k); if (m.emissive?.isColor && m.emissive.getHex()) this.color(m.emissive, d, k); for (const u of Object.values({ ...m.uniforms, ...m.userData?.U })) if (u.value?.isColor && !vistos.has(u.value)) { vistos.add(u.value); this.color(u.value, d, k); } if (m.isShaderMaterial && m.fragmentShader.includes('#include <colorspace_fragment>')) m.fragmentShader = m.fragmentShader.replace('#include <colorspace_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, ${v3(AGUA)}, ${(k * .8).toFixed(2)});\n#include <colorspace_fragment>`); } }; };
  return { ...mundo, tierra: { ...mundo.tierra, ...tierra },
    /* en el mapa, menos adornos y más tranquilos: mandan los pedestales con su letra */
    adornosMapa(K) { const t = taller(); return mundo.adornosMapa(K).map(p => { t.geo(p.geo, MED, .55); return { ...p, n: Math.max(2, Math.round((p.n || 10) * .45)) }; }); },
    ambiente: { ...a, sol: { ...a.sol, fuerza: a.sol.fuerza * (q.sol || 1) }, relleno: [a.relleno[0], a.relleno[1], a.relleno[2] * (q.relleno || 1)], niebla: [q.dom, ...q.niebla], cielo: cielo(q), cieloFunciones: '', rayos: q.rayos && a.rayos && [a.rayos[0], a.rayos[1] * q.rayos], polvo: a.polvo && { ...a.polvo, n: Math.min(26, Math.round((a.polvo.n || 60) * .35)), fuerza: (a.polvo.fuerza ?? .9) * .7 } }, // las luces, casi las de siempre: los personajes se ven igual
    crea(K) {
      const t = taller(), { pon, suelo: haz, quietas, termina } = K; let piso = null, matas = null;
      K.pon = (g, m, sitios, o = {}) => {
        const via = sitios.every(d => Math.abs(d.c) < 1.05); let l = sitios.filter(d => d.c > tope); if (!l.length) l = sitios.slice(0, 1);
        if (!via) l = l.filter((d, i) => (d.c > 1.05 && !o.menuda) || i * .618034 % 1 < (o.menuda ? q.quedan * .6 : l.length > 6 ? q.quedan : 1)); // en medio, más claros
        const c = via ? 0 : l.reduce((s, d) => s + Math.min(0, d.c), 0) / Math.max(1, l.filter(d => d.c < 0).length), d = via ? VIA : MED, k = via ? kv : cuanto(c || 2);
        if (q.arraiga && !via) { g.boundingBox || g.computeBoundingBox(); const y = g.boundingBox.max.y; if (y > 4 && c < -11) return; if (y > 4) l = l.map((d, i) => { const n = matas?.filter(m => !m.arbol && m.c > d.c + .6).sort((a, b) => lejos(a.s, d.s) - lejos(b.s, d.s))[0]; if (!n) return d; n.arbol = 1; return { ...d, s: n.s + .15, c: n.c - .9 }; }); else if (y > .9 && y < 1.6 && c < -5) matas = l.filter(d => d.e > 1.25).map(d => ({ ...d })); }
        if (via && o.sombra === false && l.length === 24 && l[0].ry === 0 && m.vertexColors) t.lisa(g, FLECHA); // las flechas del camino, de su mismo color: guían sin llamar más que lo que se toca
        if (!suma(m)) t.geo(g, d, k); if (o.lejos) t.geo(o.lejos[1], d, cuanto(-7)); t.mat(m, d, 0); l = l.map(s => s.col ? { ...s, col: t.color(s.col.clone(), d, k) } : s);
        return pon(g, m, l, o);
      };
      K.suelo = o => { const f = o.color, c = new T.Color(), e = new T.Color(), p = haz({ ...o, color: (s, w, y, n) => { c.copy(f(s, w, y, n)); e.lerpColors(S[0], S[1], suave(w, -5, 2)); if (q.lejos) e.lerp(LEJOS, 1 - suave(w, -7, -2.5)); return c.lerp(e, .82); } }); return p.next ? (function* () { return piso = yield* p; })() : piso = p; };
      K.quietas = (g, m, l) => { const p = g.attributes.color, x = C(q.dom), y = C(q.luz), c = new T.Color(); t.vistos.add(g).add(m); for (let i = 0; i < p.count; i++) { c.lerpColors(x, y, suave(p.getX(i) * .3 + p.getY(i) * .7, .3, 1)); p.setXYZ(i, c.r, c.g, c.b); } if (m.emissive) { m.emissive.set(q.dom); m.emissiveIntensity = Math.min(.3, m.emissiveIntensity); } return quietas(g, m, l.filter((_, i) => i % 5 < 3)); };
      K.termina = (extra = {}) => { const w = termina(extra); for (const r of [K.g, K.lejos]) r.traverse(o => { if (suma(o.material)) return; if (o !== piso) t.geo(o.geometry, MED, km); [].concat(o.material || []).forEach(m => t.mat(m, r === K.lejos ? D : MED, r === K.lejos ? kf : km)); }); return w; };
      const fin = w => { for (const r of [K.g, K.lejos]) r.traverse(o => { if (suma(o.material)) o.material.fog = false; }); return w; }, w = mundo.crea(K); return w.next ? (function* () { return fin(yield* w); })() : fin(w); // vale igual si el mundo se construye a trozos (function*)
    },
  };
}
/* los diez mundos de un ambiente: de 0 a 4, calmados, para jugar; de 5 a 9, los mismos sin tocar, para la fiesta (portada, cuento y «Mi mundo»: J.pintarEscena con viva: true) */
export const conCalma = (mundos, tema) => [...mundos.map((m, i) => calma(m, CALMA[tema][i], TIERRAS[tema][i])), ...mundos];
