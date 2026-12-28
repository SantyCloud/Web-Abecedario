import { T, mergeGeometries, RoundedBoxGeometry, tinta, hoja, Pieza, mat4, C, TAU, porPartes } from '../piezas.js';
import { plastico } from '../modelos.js';
/* Borrón, la mancha de tinta. par = cara|vida|disfraz.
   - El cuerpo (3d/borron.bin) tiembla como gelatina en su propio material, y la boca es un hueco de verdad: su forma sale de los
     mismos trazos del dibujo pasados a una textura de distancias, así las caras se funden unas en otras.
   - La cara vive sobre un elipsoide que comparten la mancha grande y la gota arrepentida (vida < .15, a escala .56). */
const V = (x, y, z) => new T.Vector3(x, y, z), R = [1.10, 1.0, .95], L = T.MathUtils.lerp, S = T.MathUtils.smoothstep;
const quieto = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? .25 : 1;
const frente = (x, y) => R[2] * Math.sqrt(Math.max(.02, 1 - (x / R[0]) ** 2 - ((y - 1.45) / R[1]) ** 2));
const sv = (X, Y, mas = 0) => { const x = (X - 150) / 100, y = (290 - Y) / 100; return V(x, y, frente(x, y) + mas); }; // punto del dibujo → sobre la piel
const pz = (X, Y, z) => V((X - 150) / 100, (290 - Y) / 100, z);

/* ---------- tubos redondos (brazos, cejas, ojos cerrados) ---------- */
const K = 4, N0 = V(0, 0, 0), T0 = V(0, 0, 0), B0 = V(0, 0, 0), W0 = V(0, 0, 0);
function tuboGeo(n, m = 12) { const g = new T.BufferGeometry(), r = n + 2 * K, i = []; for (const k of ['position', 'normal']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(r * m * 3), 3)); for (let a = 0; a < r - 1; a++) for (let b = 0; b < m; b++) { const c = (b + 1) % m; i.push(a * m + b, a * m + c, a * m + m + b, a * m + c, a * m + m + c, a * m + m + b); } g.setIndex(i); g.userData = { n, m }; return g; }
function ponTubo(g, P, rad) {
  const { n, m } = g.userData, p = g.attributes.position, q = g.attributes.normal; let v = 0; N0.set(.13, .21, 1).normalize();
  const anillo = (c, r, s, k) => { for (let j = 0; j < m; j++) { const a = j / m * TAU; W0.copy(N0).multiplyScalar(Math.cos(a)).addScaledVector(B0, Math.sin(a)); p.setXYZ(v, c.x + W0.x * r * k + T0.x * s * r, c.y + W0.y * r * k + T0.y * s * r, c.z + W0.z * r * k + T0.z * s * r); q.setXYZ(v++, W0.x * k + T0.x * s, W0.y * k + T0.y * s, W0.z * k + T0.z * s); } };
  for (let i = 0; i < n; i++) {
    T0.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); N0.addScaledVector(T0, -N0.dot(T0)).normalize(); B0.crossVectors(T0, N0); const r = rad(i / (n - 1));
    if (!i) for (let k = 0; k < K; k++) { const a = (1 - k / K) * Math.PI / 2 * .98; anillo(P[0], r, -Math.sin(a), Math.cos(a)); }
    anillo(P[i], r, 0, 1);
    if (i === n - 1) for (let k = 1; k <= K; k++) { const a = k / K * Math.PI / 2 * .98; anillo(P[i], r, Math.sin(a), Math.cos(a)); }
  }
  p.needsUpdate = q.needsUpdate = true; return g;
}
const tubo = (P, rad, m) => ponTubo(tuboGeo(P.length, m), P, rad);

/* ---------- bocas ---------- */
const CARAS = ['burlon', 'risa', 'golpe', 'triste', 'feliz', 'preocupado', 'disculpa'], linea = new Set(['triste', 'disculpa']);
const TRAZOS = {
  burlon: 'M92 162C106 176 122 168 138 173C158 179 176 172 196 158C206 150 212 144 220 143C228 143 229 151 226 159C216 184 188 202 154 202C124 202 98 188 86 168C83 160 87 157 92 162Z',
  risa: 'M84 148C98 158 118 150 138 155C160 160 184 150 212 146C222 145 226 152 223 162C214 192 184 210 152 210C116 210 88 192 78 162C75 151 78 144 84 148Z',
  golpe: 'M108 172C114 154 130 168 142 160C154 152 166 166 180 158C194 152 204 164 202 178C200 198 178 206 154 206C128 206 104 194 108 172Z',
  triste: 'M118 188C126 174 134 184 144 176C154 170 162 182 172 176C180 173 186 180 188 188',
  feliz: 'M108 164C120 172 136 166 152 169C168 172 182 166 194 162C201 160 204 166 202 173C196 194 174 204 152 204C130 204 110 194 104 174C101 165 103 161 108 164Z',
  preocupado: 'M106 172C116 162 126 174 138 167C150 161 160 174 172 167C182 161 192 164 194 173C196 184 188 192 178 187C166 182 158 194 146 188C134 183 124 194 114 189C106 185 101 178 106 172Z',
  disculpa: 'M120 172C130 184 142 178 150 180C160 182 170 181 180 170',
};
const aplana = d => { const t = d.match(/[MCLZ]|-?[\d.]+/g), P = []; let i = 0, c = '', x = 0, y = 0; while (i < t.length) { if (/[A-Z]/.test(t[i])) { c = t[i++]; if (c === 'Z') continue; } if (c === 'C') { const [a, b, e, f, g, h] = t.slice(i, i += 6).map(Number); for (let k = 1; k <= 10; k++) { const u = k / 10, v = 1 - u; P.push([v * v * v * x + 3 * v * v * u * a + 3 * v * u * u * e + u * u * u * g, v * v * v * y + 3 * v * v * u * b + 3 * v * u * u * f + u * u * u * h]); } x = g; y = h; } else { x = +t[i++]; y = +t[i++]; P.push([x, y]); } } return P; };
const TW = 112, TH = 56, X0 = -.95, Y0 = .70, AN = 1.9, AL = .95;
/* distancia (con signo) de cada punto al borde de cada boca. Va cara a cara, y los trazos se miran por grupos: el grupo que queda más lejos que lo ya
   encontrado (o que lo del punto de al lado), y que tampoco cruza la fila, ni se mira */
const bocas = porPartes(function* () {
  const t = [0, 1].map(() => new Uint16Array(TW * TH * 4)), h = T.DataUtils.toHalfFloat, GR = 8;
  for (let n = 0; n < CARAS.length; n++) {
    const c = CARAS[n], P = aplana(TRAZOS[c]).map(([x, y]) => [(x - 150) / 100, (290 - y) / 100]), ab = linea.has(c), m = P.length, k0 = ab ? 1 : 0, ns = m - k0, g = t[n >> 2], q = n % 4, D = new Float64Array(ns * 6), grupos = Math.ceil(ns / GR), B = new Float64Array(grupos * 5);
    for (let k = 0; k < ns; k++) { const [ax, ay] = P[k + k0], [bx, by] = P[(k + k0 + m - 1) % m], ex = bx - ax, ey = by - ay; D.set([ax, ay, ex, ey, 1 / (ex * ex + ey * ey || 1), by], k * 6); }
    for (let b = 0; b < grupos; b++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = b * GR; k < Math.min(ns, (b + 1) * GR); k++) { const ax = D[k * 6], ay = D[k * 6 + 1], bx = ax + D[k * 6 + 2], by = D[k * 6 + 5]; x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); y0 = Math.min(y0, ay, by); y1 = Math.max(y1, ay, by); } B.set([x0, x1, y0, y1], b * 5); }
    for (let j = 0; j < TH; j++) { const y = Y0 + (j + .5) / TH * AL; let cerca = 9; for (let i = 0; i < TW; i++) { const x = X0 + (i + .5) / TW * AN; let d = cerca * cerca, s = 1;
      for (let b = 0; b < grupos; b++) { const o = b * 5, cx = x < B[o] ? B[o] - x : x > B[o + 1] ? x - B[o + 1] : 0, cy = y < B[o + 2] ? B[o + 2] - y : y > B[o + 3] ? y - B[o + 3] : 0; if (cx * cx + cy * cy > d && (ab || cy > 0 || cx > 0 && x > B[o + 1])) continue;
        for (let k = b * GR, f = Math.min(ns, k + GR); k < f; k++) { const e = k * 6, ay = D[e + 1], ex = D[e + 2], ey = D[e + 3], wx = x - D[e], wy = y - ay; let u = (wx * ex + wy * ey) * D[e + 4]; u = u < 0 ? 0 : u > 1 ? 1 : u; const rx = wx - ex * u, ry = wy - ey * u, r = rx * rx + ry * ry; if (r < d) d = r; if (!ab && ay > y !== D[e + 5] > y && wx < ex * wy / ey) s = -s; } }
      d = Math.sqrt(d); cerca = d + AN / TW * 1.001; g[(j * TW + i) * 4 + q] = h(ab ? d + .004 : d * s); } if (j % 14 === 13) yield; }
  }
  return t.map(a => { const q = new T.DataTexture(a, TW, TH, T.RGBAFormat, T.HalfFloatType); q.magFilter = q.minFilter = T.LinearFilter; q.needsUpdate = true; return q; });
});

/* ---------- materiales ---------- */
const GEL = `uniform float uT, uOnda, uGo, uTapa; vec3 gel(vec3 p) { p.y -= max(0., p.y - 2.1) * uTapa * uGo; float a = atan(p.x, p.z), ab = smoothstep(.9, .1, p.y) * (1. - uGo), ar = smoothstep(1.95, 2.6, p.y), pu = max(0., p.y - 2.1) * uGo;
  p.y += ab * .045 * (1. + sin(uT * 1.5 + a * 3.)); p.xz += ab * (.035 + uOnda * .16) * vec2(sin(uT * 1.9 + p.y * 3. + a), cos(uT * 1.6 + a * 2.)); p.x += ar * (1. - uGo) * (.035 + uOnda * .12) * sin(uT * 1.7 + p.x * 2.5); p.y += ar * (1. - uGo) * .035 * sin(uT * 2.1 + p.x * 4.);
  p.x += pu * pu * (.16 + uOnda * .3) * sin(uT * 2.3 - p.y); p += normalize(p - vec3(0., 1.45, 0.)) * smoothstep(.75, .2, p.z) * .014 * sin(p.y * 5. - uT * 2.4 + p.x * 3.); return p; }`;
const TINTAS = [['#4c1794', '#8a4ce2'], ['#8332d2', '#bb82fa'], ['#290a56', '#5d28ae'], ['#6322b4', '#9a5cee'], ['#a56af0', '#dcc0ff']].map(l => l.map(c => new T.Color(c))); // base, claro, hondo, brazos, letras: [llena, desteñida]
function matCuerpo(U) {
  const m = plastico({ color: '#ffffff', zonas: ['#ff5fc4', '#ffd2f0'], roughness: .36, brillo: 1, filo: '#ff8ad8', fuerza: .5, calor: .25 }), antes = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'borron-cuerpo';
  m.onBeforeCompile = s => { antes(s); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GEL} varying vec3 vL;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; transformed = gel(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL; uniform sampler2D uS0, uS1; uniform vec4 uB0, uB1; uniform vec3 uBase, uClaro, uHondo; uniform float uLabio, uMof, uAbre; uniform mat3 normalMatrix;
      float boca(vec2 p) { vec2 q = (p - vec2(${X0}, ${Y0.toFixed(2)})) / vec2(${AN}, ${AL}); return dot(texture2D(uS0, q), uB0) + dot(texture2D(uS1, q), uB1) - uAbre; }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat bo = vL.z > 0. ? boca(vL.xy) : 9.; if (bo < 0.) discard;')
      .replace('#include <color_fragment>', `float al = vL.y - vL.x * .25 + vL.z * .1; diffuseColor.rgb = mix(uBase, uClaro, smoothstep(1.5, 2.7, al) * .8); diffuseColor.rgb = mix(diffuseColor.rgb, uHondo, smoothstep(1.15, .35, vL.y + vL.x * -.12) * .85);
        float mo = max(1. - length((vL.xy - vec2(-.80, 1.27)) / vec2(.17, .125)), 1. - length((vL.xy - vec2(.80, 1.30)) / vec2(.16, .12))) * step(0., vL.z);
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .10, .50), smoothstep(0., .5, mo) * uMof * .75);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .22, .62), uLabio * (1. - smoothstep(.050, .062, bo))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .005, .07), 1. - smoothstep(.0, .022, bo));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        if (bo < .17) { vec2 e = vec2(.018, 0.), g = vec2(boca(vL.xy + e.xy) - boca(vL.xy - e.xy), boca(vL.xy + e.yx) - boca(vL.xy - e.yx)); g /= max(length(g), 1e-4); float k = -1.3 * smoothstep(.055, 0., bo) + .75 * smoothstep(.05, .085, bo) * smoothstep(.165, .09, bo); normal = normalize(normal + normalize(normalMatrix * vec3(g, 0.)) * k); clearcoatNormal = normal; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float bri = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4); totalEmissiveRadiance += vec3(1., .16, .62) * bri * saturate(.30 - normal.x * .75 + normal.y * .35) * .55 + uClaro * bri * saturate(normal.x) * .30 + uClaro * .05;`); };
  return m;
}
function matGel(o, U) { const m = plastico(o), antes = m.onBeforeCompile; m.customProgramCacheKey = () => 'borron-gel'; m.onBeforeCompile = s => { antes(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GEL}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = gel(position);'); }; return m; }
const matOjo = U => { const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .16, clearcoat: 1, clearcoatRoughness: .04 }); m.customProgramCacheKey = () => 'borron-ojo';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec3 uMira; float disco(vec2 p, float r) { float d = length(p) - r, w = fwidth(d) * .8 + .001; return 1. - smoothstep(-w, w, d); }')
      .replace('#include <color_fragment>', `vec2 q = (vL.xy * vec2(1., 1.12) - uMira.xy) / uMira.z; float fre = step(0., vL.z), ir = disco(q, 1.) * fre, d = length(q); vec3 iris = mix(vec3(.14, .50, .01), vec3(.56, .93, .03), smoothstep(-.75, .45, q.y)); iris = mix(iris, vec3(.05, .26, .01), smoothstep(.80, .98, d)); iris += vec3(.25, .22, .02) * smoothstep(.75, .55, length(q - vec2(0., -.25))) * smoothstep(.45, .6, d);
        diffuseColor.rgb = mix(vec3(.97, .96, 1.), iris, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .003, .04), disco(q, .56) * fre); diffuseColor.rgb *= mix(.66, 1., smoothstep(1., .45, vL.y));`)
      .replace('#include <emissivemap_fragment>', 'float luz = max(disco(q - vec2(-.30, .34), .29), disco(q - vec2(.34, -.36), .13)) * fre; totalEmissiveRadiance += vec3(1.) * luz + iris * ir * (1. - disco(q, .56)) * .28; diffuseColor.rgb *= 1. - luz;'); }; return m; };
/* cosas que comparten todos los Borrones: se hacen la primera vez, a ratos y nada más llegar la escultura */
let A = null;
/* en inglés no hay ñ: se quita la que lleva pegada en el costado derecho (las ocho letras tragadas son una sola malla) */
const sinEñe = g => { const p = g.attributes.position; g.setIndex([...g.index.array].filter((_, i, l) => { const v = l[i - i % 3], y = p.getY(v); return !(p.getX(v) > .69 && y > .85 && y < 1.3); })); };
const comun = porPartes(function* (M) {
  while (!bocas.poco()) yield; const [uS0, uS1] = bocas.ya(), A = { G: M.geos.borron, uS0, uS1 }; if (globalThis.J.idioma === 'en') sinEñe(A.G.letras);
  A.rosa = plastico({ color: '#ff4fbc', roughness: .35, brillo: .8, sombra: false, filo: '#ffc4ec', fuerza: .5, calor: .25 }); A.blanco = plastico({ color: '#ffffff', roughness: .3, brillo: .8, sombra: false, fuerza: .1, calor: .15 }); A.lengua = plastico({ color: '#ff4f92', roughness: .4, sombra: false, fuerza: .2, calor: .35 }); yield;
  A.agua = plastico({ color: '#5fd4ff', roughness: .08, brillo: 1, sombra: false, filo: '#ffffff', fuerza: .9, calor: .35 });
  const bo = new T.SphereGeometry(1, 26, 18).scale(1.02, .92, .87), bp = bo.attributes.position; for (let i = 0; i < bp.count; i++) if (bp.getZ(i) < .22) bp.setZ(i, .22 + bp.getZ(i) * .04); bo.translate(0, 1.45, 0); A.fondo = tinta(bo, P => C('#47062f').lerp(C('#a5136a'), S(P.z - P.y * .35, -.35, .40))); A.matFondo = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }); yield;
  A.esf = new T.SphereGeometry(1, 28, 20); A.leng = new T.SphereGeometry(1, 20, 12); A.diente = new RoundedBoxGeometry(.2, .27, .13, 4, .06); A.diente.translate(0, -.075, 0); yield;
  const lid = [new T.SphereGeometry(1, 26, 9, 0, TAU, 0, Math.PI / 2), new T.TorusGeometry(.985, .06, 7, 28).rotateX(Math.PI / 2)]; A.parpado = mergeGeometries(lid); yield;
  const cj = new T.QuadraticBezierCurve3(V(-.25, -.05, -.05), V(-.01, .17, .05), V(.25, .0, -.06)).getPoints(16); A.ceja = tubo(cj, u => .082 - .030 * u, 12); yield;
  const curva = (a, b, c, d) => new T.CubicBezierCurve(...[a, b, c, d].map(q => new T.Vector2(...q))).getPoints(16).map(q => sv(q.x, q.y, .035)), recta = (a, b) => [...Array(7)].map((_, i) => sv(L(a[0], b[0], i / 6), L(a[1], b[1], i / 6), .045));
  A.risa = mergeGeometries([tubo(curva([80, 126], [88, 92], [132, 90], [143, 122]), () => .064), tubo(curva([166, 120], [172, 90], [211, 90], [219, 120]), () => .06)]); yield;
  A.golpe = mergeGeometries([[[86, 96], [134, 118]], [[134, 118], [88, 141]], [[219, 94], [174, 116]], [[174, 116], [217, 139]]].map(([a, b]) => tubo(recta(a, b), () => .064))); yield;
  A.gotita = new T.LatheGeometry([[0, -.13], [.045, -.118], [.078, -.085], [.09, -.04], [.078, .01], [.05, .065], [.022, .12], [0, .16]].map(p => new T.Vector2(...p)), 16); A.goteo = new T.SphereGeometry(.075, 14, 10); yield;
  return A;
});

/* ---------- disfraces: una sola pieza con color por vértice cada uno ---------- */
const col = c => { const q = C(c); return () => q; };
const aro = (rx, rz, r, y, inc, n, color, alto = 1) => [...Array(n)].map((_, i) => { const g = new T.TorusGeometry(rx, r, 14, Math.ceil(48 / n), TAU / n); g.rotateZ(i * TAU / n + TAU / n / 2 - Math.PI / 2).rotateX(Math.PI / 2).scale(1, alto, rz / rx).rotateX(inc).translate(0, y, 0); return tinta(g, col(color(i))); });
const conIndice = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const bolita = (x, y, z, r, c) => tinta(new T.SphereGeometry(r, 18, 14).translate(x, y, z), col(c));
const HACE = {
  hojas() {
    const P = new Pieza(), v = ['#27b04f', '#5fe06a', '#b4f596'], w = ['#8ad92e', '#d2f75a', '#f4ffa8'], n = 15;
    for (let i = 0; i < n; i++) for (const f of [0, 1]) { const a = (i + f * .5) / n * TAU, q = (i + f) % 2 ? v : w, e = f ? .74 : 1; hoja(P, mat4(Math.sin(a) * .84, 2.05 + Math.cos(a) * .03, Math.cos(a) * .70 - .06, a, f ? -.92 : -1.12), { l: .84 * e, a: .25 * e, cae: .5, pliegue: .35, n: 6, base: C(q[0]), punta: C(q[1]), nervio: C(q[2]), viento: 0, forma: .72 }); }
    const b = []; for (const [a, c] of [[-.72, '#ff4050'], [0, '#ffcf2e'], [.72, '#ff4050'], [-1.5, '#ffcf2e'], [1.5, '#ffcf2e']]) b.push(bolita(Math.sin(a) * .92, 2.03 + Math.cos(a) * .02, Math.cos(a) * .77 - .04, .105, c));
    return mergeGeometries([P.geo(), ...aro(.86, .73, .075, 2.04, 0, 1, () => '#1c8a40').map(g => g.translate(0, 0, -.05)), ...b]);
  },
  flotador: () => mergeGeometries(aro(1.10, 1.0, .24, .75, .20, 10, i => i % 2 ? '#ffffff' : '#ff5f3c')),
  bufanda() {
    const y = 2.06, inc = -.17, pon = g => g.rotateX(inc).translate(0, y, -.05), l = [];
    l.push(pon(tinta(new T.SphereGeometry(1, 40, 16, 0, TAU, 0, Math.PI / 2).scale(1.02, .84, .90), P => C('#12a89c').lerp(C('#2ee0cc'), S(P.y, 0, .8))))); // gorro
    const z = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, u = i / 6 % 2, h = .29 + .19 * (u < 1 ? u : 2 - u), r = Math.sqrt(1 - (h / .84) ** 2) + .012; z.push(V(Math.sin(a) * r * 1.02, h, Math.cos(a) * r * .90)); } l.push(pon(tinta(tubo(z, () => .042, 7), col('#ffcf2e'))));
    l.push(pon(tinta(new T.TorusGeometry(1.0, .125, 14, 72).rotateX(Math.PI / 2).scale(1.0, 1.15, .885), (P, N) => C('#dfeaff').lerp(C('#ffffff'), .5 + .5 * Math.sin(Math.atan2(P.x, P.z) * 30 + P.y * 14)))));
    { const g = new T.IcosahedronGeometry(.205, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = p.getY(i), c = p.getZ(i), k = 1 + .07 * Math.sin(x * 40) * Math.sin(a * 40 + 1) * Math.sin(c * 40 + 2); p.setXYZ(i, x * k, a * k, c * k); } l.push(pon(tinta(g.translate(0, .93, 0), (P) => C('#ffb822').lerp(C('#ffdf5a'), S(P.y, .8, 1.1))))); }
    l.push(...aro(1.0, .92, .165, .86, .24, 20, i => i % 4 === 1 ? '#ffcf2e' : '#1cc7b4', 1.25)); // bufanda y su punta colgando
    const cabo = (alto, y0, c) => tinta(new RoundedBoxGeometry(.36, alto, .13, 3, .055).translate(0, y0, 0), col(c)), pc = g => g.rotateX(-.10).rotateZ(.10).rotateY(.50).translate(.56, .71, .96);
    for (const [h, a, c] of [[.34, -.12, '#14b3a3'], [.13, -.33, '#ffcf2e'], [.16, -.46, '#14b3a3']]) l.push(pc(cabo(h, a, c))); for (const x of [-.13, 0, .13]) l.push(pc(tinta(new T.CapsuleGeometry(.045, .07, 4, 8).translate(x, -.57, 0), col('#0f9c90'))));
    return mergeGeometries(l.map(conIndice));
  },
  astronauta() {
    const l = aro(1.13, 1.04, .15, .78, .16, 1, () => '#ffffff', .95); l.push(...aro(1.13, 1.04, .10, .66, .16, 1, () => '#b9a8ee')); for (const [a, c] of [[-1.0, '#ff5f3c'], [-.5, '#1cc7b4'], [0, '#ffcf2e'], [.5, '#ff5f3c'], [1.0, '#1cc7b4']]) { const z = Math.cos(a) * 1.18; l.push(bolita(Math.sin(a) * 1.27, .78 - z * .16 + .01, z, .07, c)); }
    l.push(tinta(new T.CylinderGeometry(.035, .05, .24, 10).translate(0, 2.96, 0), col('#ffffff')), tinta(new T.CylinderGeometry(.17, .23, .07, 20).translate(0, 2.865, 0), col('#ffffff')), bolita(0, 3.13, 0, .105, '#ff4050')); return mergeGeometries(l);
  },
};
let telaM, hojaM, copaM, vidrioM; const disfraces = {};
function disfraz(n) { // piezas compartidas; cada figura solo pone sus mallas
  if (disfraces[n]) return disfraces[n].map(([g, m, ord]) => { const o = new T.Mesh(g, m); if (ord) o.renderOrder = ord; else o.castShadow = o.receiveShadow = true; return o; });
  telaM ||= plastico({ color: '#ffffff', vertexColors: true, roughness: .42, brillo: .6, sombra: false, filo: '#ffffff', fuerza: .25, calor: .12, side: T.DoubleSide }); const l = [];
  if (n === 'cocinero') { copaM ||= plastico({ color: '#ffffff', zonas: ['#ff3d4a'], roughness: .6, filo: '#fff0ff', fuerza: .2, calor: .1 }); const g = A.G.cocinero.clone(); g.applyMatrix4(mat4(-.04, 2.27, -.10, 0, -.10, .10)); l.push([g, copaM]); }
  else if (n === 'hojas') { hojaM ||= plastico({ color: '#ffffff', vertexColors: true, roughness: .5, sombra: false, filo: '#f4ffb0', fuerza: .3, calor: .75, side: T.DoubleSide }); l.push([HACE.hojas(), hojaM]); }
  else l.push([HACE[n](), telaM]);
  if (n === 'astronauta') { vidrioM ||= new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 n, v; float arco(vec2 p, float r, float g, float a, float b){ float d = abs(length(p) - r), w = atan(p.y, p.x); return smoothstep(g, g * .55, d) * smoothstep(a, a + .12, w) * smoothstep(b, b - .12, w); } void main(){ vec3 m = normalize(n); float f = pow(1. - min(1., abs(dot(m, normalize(v)))), 2.2); vec2 p = m.xy; float br = arco(p, .80, .055, 1.75, 2.65) + .9 * smoothstep(.06, .045, length(p - vec2(-.79, .16))) + .45 * arco(p, .86, .04, -.75, -.05);
      vec3 c = mix(vec3(.45, .80, 1.), vec3(.86, .97, 1.), f); float a = .10 + f * .55; gl_FragColor = vec4(mix(c, vec3(1.), min(1., br)), max(a, min(1., br) * .9));\n#include <colorspace_fragment>\n}` }); l.push([new T.SphereGeometry(1, 44, 30, 0, TAU, 0, 2.55).scale(1.42, 1.17, 1.28).translate(0, 1.73, 0), vidrioM, 5]); }
  disfraces[n] = l; return disfraz(n);
}
const TRAJES = new Set(['hojas', 'flotador', 'cocinero', 'bufanda', 'astronauta']);

/* ---------- posturas de cada cara ---------- ojos: [mira x, mira y, tamaño del iris, párpado, giro del párpado]; cejas: [X, Y, giro, tamaño];
   brazos: [cuatro puntos del dibujo con su profundidad, mano, giro]; diente y lengua: [X, Y, giro o ancho, saliente o alto] */
const g2 = Math.PI / 180, ojos = (a, b) => [a, b], ABIERTO = -1.15;
const espejo = ([p, m, g]) => [p.map(([X, Y, z]) => [300 - X, Y, z]), m, -g];
const ARRIBA = [[[50, 162, .1], [26, 152, .15], [14, 138, .2], [15, 116, .28]], 'abierta', 20], BARRIGA = [[[50, 166, .15], [6, 184, .35], [16, 224, .72], [62, 212, .80]], 'abierta', -62], JUNTAS = [[[54, 176, .2], [14, 200, .6], [44, 246, 1.05], [102, 216, .86]], 'puno', -12];
const POSE = {
  burlon: { ojos: ojos([8, 6, 21, -.20, -.20], [6, 2, 20, -.66, .10]), cejas: [[108, 86, -14, 1], [197, 64, -2, .95]], brazos: [[[[56, 170, .15], [16, 170, .2], [8, 196, .4], [46, 206, .52]], 'puno', -96], [[[246, 168, .1], [284, 168, .2], [290, 148, .3], [273, 124, .36]], 'dedo', -8]], diente: [118, 170, -4, 0], lengua: [160, 203, .38, .15] },
  risa: { ojos: ojos([3, 1, 24, ABIERTO, 0], [1, 1, 24, ABIERTO, 0]), cejas: [[108, 80, 8, 1], [196, 80, -12, .9]], brazos: [BARRIGA, espejo(BARRIGA)], diente: [126, 154, 4, 0], lengua: [158, 204, .45, .21], cerrados: 'risa', mof: 1, gotas: [[60, 128, .9], [240, 122, .9]] },
  golpe: { ojos: ojos([3, 1, 20, ABIERTO, 0], [1, 1, 20, ABIERTO, 0]), cejas: [[106, 72, -10, 1], [200, 70, 4, .9]], brazos: [ARRIBA, espejo(ARRIBA)], diente: [164, 162, -8, 0], lengua: [156, 202, .32, .16], cerrados: 'golpe' },
  triste: { ojos: ojos([3, 5, 24, -.95, .12], [-1, 5, 24, -.95, -.12]), cejas: [[104, 72, 24, 1], [200, 70, -24, .9]], brazos: [JUNTAS, espejo(JUNTAS)], diente: [150, 184, 0, .05], labio: 1, gotas: [[84, 168, 1]] },
  feliz: { ojos: ojos([3, 1, 24, ABIERTO, 0], [1, 1, 24, ABIERTO, 0]), cejas: [[108, 68, 6, 1], [196, 68, -12, .9]], brazos: [ARRIBA, espejo(ARRIBA)], diente: [140, 166, 2, 0], lengua: [154, 200, .32, .15], mof: 1 },
  preocupado: { ojos: ojos([9, 3, 18, ABIERTO, 0], [9, 3, 18, ABIERTO, 0]), cejas: [[104, 72, 20, 1], [200, 70, -20, .9]], brazos: [JUNTAS, espejo(JUNTAS)], diente: [158, 170, -4, 0], labio: .7, gotas: [[238, 108, 1], [60, 122, .8]] },
  disculpa: { ojos: ojos([5, -4, 27, ABIERTO, 0], [0, -4, 27, ABIERTO, 0]), cejas: [[102, 68, 22, 1], [202, 66, -22, .9]], brazos: [JUNTAS, espejo(JUNTAS)], diente: [142, 184, 0, .04], labio: 1, mof: 1 },
};
for (const p of Object.values(POSE)) for (const [i, b] of p.brazos.entries()) p.brazos[i] = { p: b[0].map(q => pz(...q)), mano: b[1], giro: b[2] * g2 };
/* el golpe: aplastado, estirado y vuelta a su sitio (los mismos tiempos que en el dibujo) */
const GOLPE = [[0, 1, 1, 0], [.14, 1.30, .56, 0], [.32, .82, 1.22, .09], [.5, 1.14, .84, -.07], [.68, .94, 1.07, .035], [.84, 1.03, .97, 0], [1, 1, 1, 0]];
const golpea = u => { let i = 1; while (i < 6 && u > GOLPE[i][0]) i++; const a = GOLPE[i - 1], b = GOLPE[i], k = S(u, a[0], b[0]); return [1, 2, 3].map(j => L(a[j], b[j], k)); };

function creaBorron(M) {
  A ||= comun.ya(M); const G = A.G, U = { uT: { value: 0 }, uOnda: { value: 0 }, uGo: { value: 0 }, uTapa: { value: 0 }, uS0: { value: A.uS0 }, uS1: { value: A.uS1 }, uB0: { value: new T.Vector4(1, 0, 0, 0) }, uB1: { value: new T.Vector4() }, uBase: { value: new T.Color() }, uClaro: { value: new T.Color() }, uHondo: { value: new T.Color() }, uLabio: { value: 0 }, uMof: { value: 0 }, uAbre: { value: 0 } };
  const o = new T.Group(), gel = new T.Group(), F = new T.Group(), sombrero = new T.Group(); o.add(gel); gel.add(F); const mC = matCuerpo(U), mB = plastico({ color: '#6328c4', roughness: .34, brillo: 1, sombra: false, filo: '#ff9ade', fuerza: .7, calor: .25 }), mL = matGel({ color: '#a874f0', roughness: .35, filo: '#ffffff', fuerza: .3, calor: .3 }, U);
  const pon = (g, m, p = F) => { const q = new T.Mesh(g, m); p.add(q); return q; }, cuerpo = pon(G.cuerpo, mC), letras = pon(G.letras, mL), fondo = pon(A.fondo, A.matFondo), lengua = pon(A.leng, A.lengua), diente = pon(A.diente, A.blanco); cuerpo.frustumCulled = false;
  F.add(sombrero);
  const eye = [[112, 118, .35, .39, .25], [191, 116, .30, .34, .23]].map(([X, Y, rx, ry, rz], i) => { const e = new T.Group(), p = sv(X, Y, -.055), uM = { uMira: { value: new T.Vector3(0, 0, .7) } }; e.position.copy(p); e.rotation.set(-(p.y - 1.45) * .32, p.x * .42, 0); F.add(e); const q = new T.Group(); q.scale.set(rx, ry, rz); e.add(q); const bola = pon(A.esf, matOjo(uM), q), pg = new T.Group(); pg.scale.setScalar(1.045); q.add(pg); const par = pon(A.parpado, mB, pg); return { e, q, bola, par, pg, u: uM.uMira.value, esc: [rx, ry, rz] }; });
  const cejas = [0, 1].map(() => pon(A.ceja, A.rosa)), cerr = { risa: pon(A.risa, A.blanco), golpe: pon(A.golpe, A.blanco) }, lagr = [0, 1].map(() => pon(A.gotita, A.agua));
  const br = [0, 1].map(i => { const g = tuboGeo(16, 11), m = pon(g, mB), h = new T.Group(); m.frustumCulled = false; F.add(h); const ma = {}; for (const k of ['abierta', 'dedo', 'puno']) { ma[k] = pon(G[k], mB, h); ma[k].scale.set(i ? -1.12 : 1.12, 1.12, 1.12); ma[k].visible = false; } return { g, m, h, ma, P: [0, 1, 2, 3].map(() => V(0, 0, 0)), giro: 0, pts: [...Array(16)].map(() => V(0, 0, 0)) }; });
  const gts = [0, 1].map(() => pon(A.goteo, mB, gel));
  o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; } }); for (const q of [fondo, lengua, letras, diente, ...lagr, ...gts, ...Object.values(cerr), ...cejas, ...eye.flatMap(q => [q.bola, q.par])]) q.castShadow = false; for (const q of [fondo, lengua, diente]) q.receiveShadow = false;
  return { o, gel, F, U, cuerpo, letras, lengua, diente, eye, cejas, cerr, lagr, br, gts, sombrero, mC, mB, mL };
}

let viene = null; // la promesa de tenerlo todo
export const borron = {
  caja: [300, 300], ancla: [150, 290], unidad: 100, reserva: 2,
  trae(_, M = borron.M) { if (!viene) { const p = viene = M.trae('borron').then(() => M.aRatos(comun)).then(() => { p.hecho = true; }); p.catch(() => { viene = null; }); } return viene; },
  crea(par, M) {
    const B = creaBorron(M), { U, eye, br } = B, w = CARAS.map((_, i) => +!i); let cara = 'burlon', vida = 1, vq = 1, traje = '', anillo = 0, tG = -9, tGolpe = false, ult = -9, tTraga = -9, traga = false, e = 0, ve = 0, onda = 0, gota = false, azar = Math.random() * 9;
    const est = { ojos: POSE.burlon.ojos.map(q => [...q]), cejas: POSE.burlon.cejas.map(q => [...q]), diente: [...POSE.burlon.diente], lengua: [...POSE.burlon.lengua], labio: 0, mof: 0, cer: { risa: 0, golpe: 0 }, lag: [0, 0] };
    const ya = { v: true };
    function pinta(v) { const t = 1 - v; [U.uBase.value, U.uClaro.value, U.uHondo.value, B.mB.color, B.mL.color].forEach((c, i) => c.copy(TINTAS[i][0]).lerp(TINTAS[i][1], t * .85)); }
    function viste(n) { if (n === traje) return; traje = n; B.sombrero.clear(); if (TRAJES.has(n)) B.sombrero.add(...disfraz(n)); U.uTapa.value = { cocinero: .6, bufanda: .5, astronauta: .5 }[n] || 0; anillo = +['flotador', 'bufanda', 'astronauta'].includes(n); }
    return { o: B.o, B,
      cambia(p, alEmpezar) { const [c, v, d] = p.split('|'); if (alEmpezar && M.t - ult > .4) ya.v = true; if (c !== cara && !ya.v) ve += c === 'triste' ? -1.6 : 2.2; cara = POSE[c] ? c : 'burlon'; vida = v === '' || v === undefined ? 1 : +v; viste(d || ''); },
      cuadro(dt, t, info, el) {
        ult = M.t; const fijo = ya.v || !!info.foto; if (fijo) azar = Math.ceil(t / 4.1) * 4.1 - t + .7 + Math.random() * 1.4; /* nunca empieza (ni sale en la foto) parpadeando */ const T1 = t + azar, k = fijo ? 1 : 1 - Math.exp(-dt * 13), k2 = fijo ? 1 : 1 - Math.exp(-dt * 5); if (fijo) { e = ve = onda = 0; } ya.v = false;
        // lo que le pasa en la página: el golpe de una letra y, en la historia, tragárselas
        const cl = !!el?.classList?.contains('borron-golpe'); if (cl && !tGolpe) { tG = t; onda = 1; } tGolpe = cl; const tr = !!el && !!el.closest?.('.traga'); if (tr && !traga) tTraga = t; traga = tr;
        const u = (t - tG) / .7, s = t - tTraga, come = s > .55 && s < 2.4; let c = u >= 0 && u < 1 ? 'golpe' : come ? 'risa' : cara; const Q = POSE[c]; if (come && s > .9 && Math.floor(s / .1) !== Math.floor((s - dt) / .1)) ve += .8;
        CARAS.forEach((n, i) => { w[i] += (+(n === c) - w[i]) * k; }); U.uB0.value.set(w[0], w[1], w[2], w[3]); U.uB1.value.set(w[4], w[5], w[6], 0); const mz = (a, b, q) => b.forEach((x, i) => { a[i] += (x - a[i]) * q; });
        vq += (vida - vq) * k2; pinta(vq); const go = vq < .15; if (go !== gota) { gota = go; B.cuerpo.geometry = go ? A.G.gota : A.G.cuerpo; B.letras.visible = !go; if (!fijo) ve += 3; } U.uGo.value = +go; U.uT.value = T1 * (quieto < 1 ? .4 : 1); onda *= Math.exp(-dt * 2.6); U.uOnda.value = onda;
        const f = go ? .56 : (.68 + .22 * Math.max(vq, .15)); B.F.scale.setScalar(f); B.F.position.y = go ? .6 - 1.62 * .56 : 0;
        // gelatina: muelle, temblor y golpe
        ve += (-190 * e - 9 * ve) * dt; e = T.MathUtils.clamp(e + ve * dt, -.3, .3); const a = Math.sin(T1 * 2.4) * .018 * quieto, [gx, gy, gz] = u >= 0 && u < 1 ? golpea(u) : [1, 1, 0], ri = w[1], br2 = go && c === 'feliz' ? Math.abs(Math.sin(T1 * 4.2)) * quieto : 0, tm = w[3] + w[5];
        const sy = (1 + a + e + ri * Math.sin(T1 * 19) * .022 * quieto) * gy * (1 - br2 * .02 + (br2 < .25 ? (br2 - .25) * .35 * +(go && c === 'feliz') : 0)); B.gel.scale.set((1 - a * .8 - e * .6) * gx, sy, (1 - a * .8 - e * .6) * gx); B.gel.position.y = br2 * .22; B.gel.rotation.z = gz + Math.sin(T1 * 1.2) * .018 * quieto + tm * Math.sin(T1 * 23) * .004 * quieto;
        B.o.rotation.y = -.15 + Math.sin(T1 * .8) * .07 * quieto + ri * Math.sin(T1 * 9.5) * .03; B.o.rotation.x = .02 - ri * .05; B.o.scale.setScalar(info.foto && traje === 'cocinero' ? .9 : 1);
        // ojos: miran, parpadean y se cierran del todo al reír o con el golpe
        const cer = Math.min(1, est.cer.risa + est.cer.golpe), m = (T1 % 5.2) / 5.2, mx = (m > .5 && m < .7 ? -5 : m > .78 && m < .9 ? 1 : 0) * quieto, my = m > .78 && m < .9 ? 2 : 0, pt = T1 % 4.1, pp = pt < .17 ? Math.sin(pt / .17 * Math.PI) : 0;
        eye.forEach((q, i) => { const d = est.ojos[i]; mz(d, Q.ojos[i], k); q.u.set(L(q.u.x * 32, d[0] + mx, fijo ? 1 : k) / 32, L(q.u.y * 32, -d[1] + my, fijo ? 1 : k) / 32, d[2] / 32); q.par.rotation.x = L(d[3], 1.25, pp); q.pg.rotation.z = d[4] * (1 - pp); const h = Math.max(.001, 1 - cer * 1.15); q.e.visible = h > .03; q.q.scale.set(q.esc[0] * (.75 + .25 * h), q.esc[1] * h, q.esc[2] * (.3 + .7 * h)); });
        for (const n of ['risa', 'golpe']) { est.cer[n] += (+(Q.cerrados === n) - est.cer[n]) * k; const x = est.cer[n], q = B.cerr[n]; q.visible = x > .5; }
        B.cejas.forEach((q, i) => { const d = est.cejas[i]; mz(d, Q.cejas[i], k); const p = sv(d[0], d[1], .035), y = Math.sin(T1 * 1.7 + i) * .012; q.position.set(p.x, p.y + y + ri * .02 * Math.sin(T1 * 19), Math.max(p.z, .42)); const b = d[3]; q.scale.set(i ? -b : b, b, b); q.rotation.set(-.35, p.x * .5, d[2] * g2); });
        // boca
        est.labio += ((Q.labio || 0) - est.labio) * k; est.mof += ((Q.mof || 0) - est.mof) * k; U.uLabio.value = est.labio; U.uMof.value = est.mof; const ab = ri * .018 * Math.sin(T1 * 19) * quieto + (come ? .03 * Math.sin(s * 20) : 0); U.uAbre.value = ab;
        mz(est.diente, Q.diente, k); { const d = est.diente, p = sv(d[0], d[1]); B.diente.position.set(p.x, p.y + ab, p.z - .045 + d[3]); B.diente.rotation.set(-(p.y - 1.45) * -.1 + .12, p.x * .5, d[2] * g2); }
        mz(est.lengua, Q.lengua || [152, 206, .02, .02], k); { const d = est.lengua, p = pz(d[0], d[1], .47); B.lengua.position.copy(p); B.lengua.position.y += Math.sin(T1 * 3.1) * .01; B.lengua.scale.set(d[2], d[3], .27); B.lengua.rotation.x = -.25; B.lengua.visible = d[2] > .08; }
        B.lagr.forEach((q, i) => { const d = Q.gotas?.[i]; est.lag[i] += (+(!!d && !come) - est.lag[i]) * k; q.visible = est.lag[i] > .05; if (d) { const b = c === 'triste' ? (T1 * .55) % 1 : .5 + .5 * Math.sin(T1 * 4.2 + i), p = c === 'triste' ? sv(d[0] - b * 3, d[1] - 6 + b * 26, .05) : sv(d[0], d[1] + b * 7, .06); q.position.copy(p); q.rotation.set(0, p.x * .6, 0); q.userData.e = d[2] * (c === 'triste' ? S(b, 0, .2) * S(1 - b, 0, .15) : 1); } q.scale.setScalar(Math.max(.001, (q.userData.e || 1) * est.lag[i] * 1.12)); });
        // brazos
        br.forEach((q, i) => { const d = Q.brazos[i], l = i ? 1 : -1, sube = Math.sin(T1 * (c === 'feliz' ? 8 : 2.4) + i * 1.3) * (c === 'feliz' ? .07 : .025) * quieto; const an = anillo * (d.p[3].y < 1.1 ? 1 : 0);
          q.P.forEach((p, j) => { const h = d.p[j], f1 = j / 3; W0.set(h.x + (j > 1 ? an * (c === 'burlon' ? .16 : .04) * l : 0) + (c === 'feliz' && j > 1 ? sube * f1 : 0), h.y + sube * f1 + (j > 1 ? an * .14 : 0) + (c === 'golpe' && j > 1 ? Math.sin(T1 * 30 + i) * .03 * quieto : 0), h.z + (j > 1 ? an * .34 : 0)); p.lerp(W0, k); });
          const [a1, b1, c1, d1] = q.P; q.pts.forEach((p, j) => { const x = j / 15, y = 1 - x; p.set(0, 0, 0).addScaledVector(a1, y * y * y).addScaledVector(b1, 3 * y * y * x).addScaledVector(c1, 3 * y * x * x).addScaledVector(d1, x * x * x); }); ponTubo(q.g, q.pts, x => .092 - .018 * Math.sin(x * Math.PI));
          q.giro += (d.giro - q.giro) * k; q.h.position.copy(d1); q.h.rotation.set(c === 'golpe' || c === 'feliz' ? -.1 : .25, 0, q.giro + (c === 'feliz' ? sube * 3 : sube)); for (const n in q.ma) q.ma[n].visible = n === d.mano; });
        // gotas que caen de los goterones
        B.gts.forEach((q, i) => { const x = ((T1 + i * 1.7) / 3.4) % 1, y0 = i ? .16 : .32; q.visible = !go && x > .3; const n = S(x, .3, .62), cae = S(x, .62, .85) ** 2, y = Math.max(.03, y0 * f - cae * y0 * f), pl = S(x, .85, 1); q.position.set((i ? .30 : -.70) * f, y, (i ? .86 : .62) * f); q.scale.set(n * (1 + pl * .8) * (1 - pl), n * (1 - pl * .7), n * (1 + pl * .8) * (1 - pl)); });
        B.sombrero.rotation.z = Math.sin(T1 * 2.4 - .5) * .012 * quieto; B.sombrero.position.y = -.05 * Math.min(0, e) + (go ? -.06 : 0); B.sombrero.scale.setScalar(go ? .93 : 1);
      },
      suelta() { for (const m of [B.mC, B.mB, B.mL, ...eye.map(q => q.bola.material)]) m.dispose(); br.forEach(q => q.g.dispose()); } };
  },
};
export const tipos = { borron };
export const inicia = M => { borron.M = M; };
