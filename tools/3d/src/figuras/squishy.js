import { T } from '../piezas.js';
import { plastico } from '../modelos.js';
import { taller } from '../guiones/mesa.js';
/* Squishies: muñequitos de espuma que se apachurran con el dedo y vuelven despacito. par = «id», «id|sil» (sombra con «?») o «id|brilla».
   3d/squishies/<id>.bin (hecho con escultura/squishies.py) trae una sola malla; los colores y la cara van en userData; masc = (nacarado, –, –, lo fino que es).
   Todo el apachurre ocurre en el sombreador de vértices: se hunde bajo el dedo, se ensancha alrededor (mismo volumen) y rebota.
   «mochi1..5|color|letra»: los bichitos sin nombre del juego de buscar letras. Los colores salen de J.mochis y la letra, de abc.bin, va pegada a la panza y se aplasta con ella.
   La cara también la pinta el material, sobre la forma en reposo: por eso se arruga con la espuma. 1 unidad = 90 de la caja; centro en 0,0,0. */
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), col = new T.Color(), col2 = new T.Color(), pinza = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- sombreadores ---------- */
const BLANDO = `
uniform vec4 uP[2]; uniform vec3 uD[2]; uniform vec4 uG; uniform vec3 uL; uniform float uAire;
vec3 blando(vec3 p) {
  vec3 q = p; float b = p.y + .95; q.y += uAire * .022 * b; q.xz *= 1. - uAire * .010;
  for (int i = 0; i < 2; i++) { float h = uP[i].w; if (h > .002) { h *= 1. - .3 * length(uD[i].xy); // el hoyo del dedo y el labio que sube alrededor
    vec3 d = uD[i], e = p - uP[i].xyz; float a = dot(e, d); vec3 l = e - d * a; float r = .32 + .10 * h, x2 = dot(l, l) / (r * r), c = exp(-(a > 0. ? .9 : 1.3) * a * a);
    q += d * h * c * (.80 * exp(-x2) - .24 * x2 * exp(-.55 * x2)) + l * h * .42 * exp(-.45 * x2) * (.35 + .65 * smoothstep(0., .5, a)); } }
  // aplastado entero: de frente se ensancha y baja un poco; desde arriba o un lado se chafa en esa dirección. Los pies no se mueven
  vec3 d = uG.xyz; float g = uG.w, s = 1. - .42 * g, i = inversesqrt(s), w = min(1., dot(d.xy, d.xy) * 1.5), ax = 1. + .24 * g, ay = 1. - .09 * g; vec2 e = d.xy * abs(d.xy); e /= length(e) + 1e-5;
  vec3 A = mix(d * .85, vec3(0., -.93, 0.), smoothstep(.5, 0., d.y)), m = q - A; q = A + mix(m * vec3(ax, ay, 1. / (ax * ay)), m * i + vec3(e, 0.) * dot(m.xy, e) * (s - i), w);
  float y = clamp((q.y + 1.) * .5, 0., 1.4); q.xy += uL.xy * y * y; q.y -= dot(uL.xy, uL.xy) * y * .35; return q;
}`;
const NORMAL = p => `vec3 objectNormal = normal, pB = blando(${p}); { vec3 a = normalize(abs(normal.y) < .8 ? cross(normal, vec3(0., 1., 0.)) : cross(normal, vec3(1., 0., 0.))), b = cross(normal, a); objectNormal = normalize(cross(blando(${p} + a * .015) - pB, blando(${p} + b * .015) - pB)); }`;
const CARA = `
uniform vec4 uCara, uOjos, uBoca, uMof; uniform vec3 uGesto, uRosa; uniform vec2 uMira;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float elip(vec2 p, vec2 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
float arco(vec2 p, float g, float r) { vec2 c = vec2(sin(g), cos(g)); p.x = abs(p.x); return c.y * p.x > c.x * p.y ? length(p - c * r) : abs(length(p) - r); } // arco hacia arriba, medio ángulo g
`;
function material(sil) {
  const m = new T.MeshStandardMaterial({ color: '#fff', vertexColors: true, roughness: .52, metalness: 0 });
  const U = m.userData.U = { uP: { value: [new T.Vector4(), new T.Vector4()] }, uD: { value: [V(0, 0, -1), V(0, 0, -1)] }, uG: { value: new T.Vector4(0, 0, -1, 0) }, uL: { value: V() }, uAire: { value: 0 }, uT: { value: 0 }, uBri: { value: 0 }, uPal: { value: 0 }, uSil: { value: 0 },
    uCara: { value: new T.Vector4(0, 0, 1, 1) }, uOjos: { value: new T.Vector4(.34, .1, .125, .24) }, uBoca: { value: new T.Vector4(-.13, .1, 0, 0) }, uMof: { value: new T.Vector4(.52, -.13, .13, .8) }, uGesto: { value: V() }, uRosa: { value: new T.Color('#ff6f95') }, uMira: { value: new T.Vector2() } };
  m.customProgramCacheKey = () => 'squishy';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float sombra; attribute vec4 masc; varying vec4 vR, vMa; varying float vHoyo; ${BLANDO}`)
      .replace('#include <beginnormal_vertex>', `${NORMAL('position')}
        vR = vec4(position, sombra); vMa = masc; vHoyo = 0.; for (int i = 0; i < 2; i++) { vec3 e = position - uP[i].xyz; vHoyo += uP[i].w * exp(-dot(e, e) * 8.); } vHoyo = normal.z < -.1 ? -1. : vHoyo;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = pB;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vR, vMa; varying float vHoyo; uniform float uT, uBri, uSil, uPal; float gFina = 0.; vec3 gCol = vec3(1.); ${CARA}
      float zona(float d) { float w = fwidth(d) * .75 + .002; return smoothstep(-w, w, d); }`)
      .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replaceAll('vec3 irradiance = dotNL * directLight.color;', // la luz da la vuelta a la forma y entra por lo fino
        `float nl = dot(geometryNormal, directLight.direction); vec3 wr = vec3(.60, .50, .48), irradiance = saturate((nl + wr) / (1. + wr)) * directLight.color * .84; reflectedLight.directDiffuse += gCol * gCol * directLight.color * (saturate(-nl) * gFina * .16 + .035);`))
      .replace('#include <color_fragment>', `#include <color_fragment>
        gFina = vMa.w; float bri = 0., ojo = 0., tin = 0.; vec2 oUV = vec2(0.); float hoyo = max(vHoyo, 0.);
        if (vHoyo > -.5 && uCara.w > 0.) { vec2 f = (vR.xy - uCara.xy) / uCara.z; float ap = uGesto.x, fe = uGesto.y, pa = uGesto.z, ld = f.x < 0. ? -1. : 1.;
          if (abs(f.x) < 1.1 && abs(f.y) < .8 && uSil < .5) {
            float mo = smoothstep(1.15, .55, length((vec2(abs(f.x), f.y) - uMof.xy) / (uMof.z * vec2(1.25, .85)))); diffuseColor.rgb = mix(diffuseColor.rgb, uRosa, mo * min(1., uMof.w + .3 * ap));
            vec2 r = uOjos.yz * vec2(1. + .10 * ap, 1.), p = vec2(abs(f.x) - uOjos.x, f.y), pl = vec2(f.x - ld * uOjos.x, f.y); float g = uOjos.y * .27;
            float ce = max(pa, smoothstep(0., .42, max(ap, fe))), al = r.y * .74 * smoothstep(.3, 1., ap); // se cierra y se abre como > <, o como ^ ^
            float d = fe > .42 ? arco(p + vec2(0., .55 * r.x), 1.12, r.x * 1.02) - g : ap > .42 ? min(seg(p, vec2(-.85, 0.) * r.x, vec2(.8 * r.x, al)), seg(p, vec2(-.85, 0.) * r.x, vec2(.8 * r.x, -al))) - g : elip(p - vec2(0., -.3 * r.y * ce), vec2(r.x * (1. + .12 * ce), r.y * (1. - .88 * ce)));
            ojo = zona(-d); oUV = pl / r; float vivo = ojo * (1. - ce) * (1. - ce);
            vec3 cO = mix(vec3(.016, .006, .028), vec3(.12, .035, .13), vivo * smoothstep(.1, -.95, oUV.y)); diffuseColor.rgb = mix(diffuseColor.rgb, cO, ojo); tin = ojo;
            bri = max(zona(-elip(oUV - uMira - vec2(-.24, .36), vec2(.36))), .85 * zona(-elip(oUV - uMira - vec2(.36, -.34), vec2(.17)))) * vivo; ojo = vivo;
            vec2 b = f - vec2(0., uBoca.x); float k = uBoca.y, gb = k * .19, ab = max(ap, uBoca.w), dB = uBoca.z < .5 ? arco(vec2(b.x, -b.y - .35 * k), 1.05, k) - gb : uBoca.z < 1.5 ? arco(vec2(abs(b.x) - k * .62, -b.y + .1 * k), 1.35, k * .62) - gb : length(b) - k * .55, kA = k * mix(.5, 1.05 + .25 * ap, smoothstep(.2, .9, ab)), dD = max(length(b - vec2(0., .28 * kA)) - kA, b.y - .28 * kA + .02) - .02;
            float bo = zona(-(ab < .25 ? dB : dD)), le = zona(kA * .75 - length(b - vec2(0., -1.0 * kA))); bo *= step(.001, k); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.030, .008, .035), mix(vec3(.22, .012, .045), vec3(1., .20, .27), le), step(.25, ab)), bo); tin = max(tin, bo); }
          if (uSil > .5) { vec2 q = f / .72, c = q - vec2(0., .24); float d = min(min(arco(vec2(c.x * .954 - c.y * .301, c.x * .301 + c.y * .954), 2.05, .26), min(seg(q, vec2(.184, .056), vec2(.02, -.10)), seg(q, vec2(.02, -.10), vec2(0., -.24)))) - .09, length(q - vec2(0., -.53)) - .115); bri = zona(-d); } }
        if (uSil > .5) diffuseColor.rgb = vec3(.072, .038, .235);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .57, .74), uPal * .6); diffuseColor.rgb *= 1. - bri; gCol = diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - .22 * uBri - .32 * vMa.x, .14, ojo);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (ojo > 0.) { vec3 tx = normalize(vec3(1., 0., 0.) - normal * normal.x), ty = cross(normal, tx); normal = normalize(mix(normal, normalize(normal * .8 + (tx * oUV.x + ty * oUV.y) * .75), ojo)); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.) * bri;')
      .replace('#include <aomap_fragment>', `float so = vR.w * (1. - .5 * hoyo); reflectedLight.indirectDiffuse *= so; reflectedLight.indirectSpecular *= so * so; reflectedLight.directDiffuse *= mix(1., so, .5);
        float fr = 1. - saturate(dot(normal, normalize(vViewPosition))), pelo = fr * fr * (1. - tin); reflectedLight.indirectDiffuse += sqrt(gCol) * .62 * pelo * (.35 + .65 * saturate(normal.y * .5 + .5)) * so * mix(.62, 1.1, uSil);
        reflectedLight.indirectDiffuse += gCol * gCol * .16;
        if (uBri > .01) { vec3 iris = .5 + .5 * cos(6.283 * (fr * 1.1 + vR.y * .35 + vec3(0., .33, .67)) + uT * .5); reflectedLight.indirectDiffuse += iris * uBri * (1. - tin) * (.08 + .55 * fr * fr) * so;
          vec2 c = vR.xy * 5.6 + vR.z * 1.5; vec2 id = floor(c); float a = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5); vec2 l = fract(c) - .5 - (vec2(a, fract(a * 17.)) - .5) * .5; float par = pow(saturate(sin(uT * (1.4 + a * 1.6) + a * 40.)), 8.) * step(.45, a), es = max(smoothstep(.34, 0., abs(l.x)) * smoothstep(.05, 0., abs(l.y)), smoothstep(.34, 0., abs(l.y)) * smoothstep(.05, 0., abs(l.x))) + smoothstep(.12, 0., length(l)); reflectedLight.indirectDiffuse += vec3(1., .96, .85) * es * par * uBri * step(-.5, vHoyo) * 1.6; }`);
  };
  return m;
}
/* la sombra en el suelo también se apachurra */
function matSombra(U) { const m = new T.MeshDepthMaterial(); m.customProgramCacheKey = () => 'squishysombra'; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BLANDO).replace('#include <begin_vertex>', 'vec3 transformed = blando(position);'); }; return m; }

/* la letra de la panza: el mismo apachurre que el cuerpo. uSalto: de dónde crece (la panza) y cuánto */
function matLetra(U, uSalto, o) { const m = plastico({ color: '#ffffff', roughness: .36, brillo: .7, filo: '#ffffff', fuerza: .2, calor: .16, ...o }), antes = m.onBeforeCompile; m.fog = false; m.customProgramCacheKey = () => 'mochiletra';
  m.onBeforeCompile = s => { antes(s); Object.assign(s.uniforms, U, { uSalto }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uSalto;\n' + BLANDO).replace('#include <beginnormal_vertex>', 'vec3 pR = uSalto.xyz + (position - uSalto.xyz) * uSalto.w;\n' + NORMAL('pR')).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = pB;'); }; return m; }

/* ---------- las esculturas ---------- */
const traidos = new Map(), hechos = new Map();
/* Si una escultura falta, la promesa no falla: saldrá una bolita con cara. */
export function traeSquishy(id, M) { if (!traidos.has(id)) { const p = M.trae('squishies/' + id).catch(() => { traidos.delete(id); }).then(() => { p.hecho = true; }); traidos.set(id, p); } return traidos.get(id); }
/* un mochi sin su escultura o sin las letras no sale: se queda la foto con la letra que ya hay en el HTML */
const mochis = new Map(), esMochi = id => id.startsWith('mochi'), tinta = c => globalThis.J.mochis[c] || globalThis.J.mochis.rosa;
function traeMochi(id, M) { if (!mochis.has(id)) { const p = Promise.all([M.trae('squishies/' + id), M.trae('abc')]).then(() => { p.hecho = true; }, e => { mochis.delete(id); throw e; }); mochis.set(id, p); } return mochis.get(id); }
function pinta(g, t = {}) { // color de cada trozo, con su degradado de arriba abajo
  const p = g.attributes.position, c = new Float32Array(p.count * 3); let i = 0;
  for (const [n, a, b] of g.userData.col) { let lo = 1e9, hi = -1e9; for (let j = i; j < i + n; j++) { const y = p.getY(j); lo = Math.min(lo, y); hi = Math.max(hi, y); } col.set(t[a] || a); col2.set(t[b] || b || t[a] || a);
    for (let j = i; j < i + n; j++) { const k = T.MathUtils.smoothstep(1 - (p.getY(j) - lo) / (hi - lo), .15, 1); c[j * 3] = col.r + (col2.r - col.r) * k; c[j * 3 + 1] = col.g + (col2.g - col.g) * k; c[j * 3 + 2] = col.b + (col2.b - col.b) * k; } i += n; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
function bolita(id) { const g = new T.SphereGeometry(1, 44, 30), n = g.attributes.position.count, h = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) * 47 % 360; g.scale(.98, .86, .8); g.setAttribute('sombra', new T.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('masc', new T.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 === 3 ? .1 : 0), 4)); const c = l => '#' + col.setHSL(h / 360, .85, l).getHexString(); g.userData = { col: [[n, c(.74), c(.64)]], cara: [0, -.02, 1, 1] }; return g; }
function geoMochi(id, c, M) { const k = id + '|' + c; if (!hechos.has(k)) { const G = M.geos['squishies/' + id].cuerpo, g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'sombra', 'masc']) g.setAttribute(a, G.attributes[a]); g.setIndex(G.index); g.userData = G.userData; hechos.set(k, pinta(g, tinta(c))); } return hechos.get(k); }
/* la letra sobre la panza: su relieve es un polinomio que trae la escultura */
const relieve = ([x0, y0, w, h, ...c]) => (x, y) => { const a = ((x - x0) / w) ** 2, b = (y - y0) / h; let z = 0; for (let i = 2; i >= 0; i--) z = z * a + c[i * 4] + b * (c[i * 4 + 1] + b * (c[i * 4 + 2] + b * c[i * 4 + 3])); return z + .02; };
const letraMochi = (id, c, pa) => taller.letraEn(c, id, { alto: .80, ancho: 1.03, diag: 1.13, y0: pa[1], sup: relieve(pa), borde: .034 });
function geoDe(id, M) { if (!hechos.has(id)) { const G = M.geos['squishies/' + id], g = G?.cuerpo || bolita(id); pinta(g); if (!G) return g; hechos.set(id, g); } return hechos.get(id); }

/* ---------- el muñeco ---------- */
const muelle = (o, k, meta, w, z, dt) => { o['v' + k] += (w * w * (meta - o[k]) - 2 * z * w * o['v' + k]) * dt; o[k] += o['v' + k] * dt; };
export function creaSquishy(id, M, { sil = false, brilla = false, color, letra } = {}) {
  const mochi = esMochi(id), g = mochi ? geoMochi(id, color, M) : geoDe(id, M), u = g.userData, mat = material(), U = mat.userData.U, o = new T.Group(), malla = new T.Mesh(g, mat); o.add(malla); malla.castShadow = true; malla.receiveShadow = false; malla.frustumCulled = false; malla.customDepthMaterial = matSombra(U);
  if (u.cara) U.uCara.value.fromArray(u.cara); if (u.ojos) U.uOjos.value.fromArray(u.ojos); if (u.boca) U.uBoca.value.fromArray(u.boca); if (u.mof) U.uMof.value.fromArray(u.mof); if (u.rosa) U.uRosa.value.set(u.rosa);
  const pa = u.panza, uSalto = { value: new T.Vector4(0, pa?.[1] || 0, pa?.[4] || 0, 1) }, dice = { color, letra, animo: '', t: 0 }, letras = mochi ? [matLetra(U, uSalto), matLetra(U, uSalto, { brillo: .3 })].map(m => { const q = new T.Mesh(taller.vacia, m); q.frustumCulled = false; malla.add(q); return q; }) : [];
  const viste = () => { const c = dice.animo === 'contento' ? '#0fa65c' : dice.animo === 'palido' ? '#8c80a8' : tinta(dice.color).letra; letras[0].material.color.set(c); letras[1].material.color.set(taller.honda(c)); U.uPal.value = dice.animo === 'palido' ? 1 : 0; };
  const p = g.attributes.position, n = g.attributes.normal, P = U.uP.value, D = U.uD.value, G = U.uG.value, fase = Math.random() * 6.3, cada = 2.8 + Math.random() * 2;
  /* e: estado. s aplastado; lx, ly inclinación (muelles); ap carita apretada; feliz al soltar; suelto: segundos desde que se soltó */
  const e = { s: 0, vs: 0, lx: 0, vlx: 0, ly: 0, vly: 0, feliz: 0, ap: 0, t: fase, suelto: 9 }, a = V(), b = V(), eje = V(0, 0, -1);
  /* dos dedos como mucho. F fuerza que se pide, C punto de la piel, d hacia dónde empuja. Un hoyo sin dedo se va llenando solo */
  const Q = [0, 1].map(() => ({ on: false, F: 0, x: 0, y: 0, x0: 0, y0: 0, C: V(), d: V(0, 0, -1) }));
  /* el punto de la piel bajo (x, y); fuera de la silueta, el más cercano */
  function busca(q) { let mejor = 0, dm = 1e9; for (let i = 0; i < p.count; i++) { if (n.getZ(i) < -.05) continue; const d = Math.max(0, Math.hypot(p.getX(i) - q.x, p.getY(i) - q.y) - .07) * 4 - p.getZ(i); if (d < dm) { dm = d; mejor = i; } }
    q.C.fromBufferAttribute(p, mejor); a.set(0, 0, 0); for (let i = 0; i < p.count; i++) { const d = b.fromBufferAttribute(p, i).distanceToSquared(q.C); if (d < .12) a.addScaledVector(b.fromBufferAttribute(n, i), 1 - d / .12); } a.normalize(); q.d.set(-a.x * .8, -a.y * .8 - .16, -a.z * .8 - .55).normalize(); }
  const empuja = () => { eje.copy(Q[0].on || !Q[1].on ? Q[0].d : Q[1].d); if (Q[0].on && Q[1].on) { a.copy(Q[0].d); b.copy(Q[1].d); a.dot(b) < .3 ? eje.subVectors(a, b).normalize() : eje.addVectors(a, b).normalize(); } return eje; }; // con dos dedos, pellizco
  const yo = { o, malla, U, get hundido() { return Math.max(P[0].w, P[1].w); },
    /* k: qué dedo (0 o 1) */
    aprieta(x, y, f = 1, k = 0) {
      const q = Q[k]; f = pinza(f, 0, 1); if (q.on && Math.hypot(x - q.x, y - q.y) < .004) { q.F = f; return; } q.x = x; q.y = y; busca(q);
      if (!q.on) { q.x0 = x; q.y0 = y; e.vs += 2.2 * f; const lejos = q.C.distanceTo(a.set(P[k].x, P[k].y, P[k].z)) > .22;
        if (lejos && P[k].w > .06 && !Q[1 - k].on) { P[1 - k].copy(P[k]); D[1 - k].copy(D[k]); } if (lejos) { P[k].set(q.C.x, q.C.y, q.C.z, 0); D[k].copy(q.d); } if (Math.abs(e.s) < .1) G.set(q.d.x, q.d.y, q.d.z, G.w); q.on = true; }
      q.F = f;
    },
    suelta(k) { for (const q of k === undefined ? Q : [Q[k]]) if (q.on) { q.on = false; q.F = 0; if (!Q[0].on && !Q[1].on) { e.suelto = 0; e.vs -= 3 * yo.hundido; } } },
    cambia(q = {}) {
      U.uSil.value = q.sil ? 1 : 0; U.uBri.value = q.brilla ? 1 : 0; if (!mochi) return;
      Object.assign(dice, { color: q.color, letra: q.letra, animo: '', t: 0 }); malla.geometry = geoMochi(id, q.color, M); const r = q.letra && letraMochi(id, q.letra, pa); letras[0].geometry = r ? r.l : taller.vacia; letras[1].geometry = r ? r.b : taller.vacia; viste();
    },
    /* cómo le va a la letra: '' | 'contento' (verde y da un saltito) | 'palido' */
    animo(a) { if (mochi && a !== dice.animo) { dice.animo = a; dice.t = 0; viste(); } },
    limpia() { Object.assign(e, { s: 0, vs: 0, lx: 0, vlx: 0, ly: 0, vly: 0, feliz: 0, ap: 0, suelto: 9 }); for (const q of Q) { q.on = false; q.F = 0; } P[0].w = P[1].w = 0; },
    cuadro(dt, t, quieto) {
      U.uT.value = t; if (mochi) { dice.t += dt; uSalto.value.w = 1 + (dice.animo === 'contento' ? .22 * taller.brinco(dice.t / .7) : 0); }
      if (quieto) { yo.limpia(); U.uAire.value = 0; U.uGesto.value.set(0, 0, 0); G.w = 0; U.uL.value.set(0, 0, 0); return; }
      dt = Math.min(dt, .05); e.t += dt; e.suelto += dt; const on = Q[0].on || Q[1].on, v = 1 - Math.exp(-dt * 16); let mx = 0, my = 0;
      Q.forEach((q, i) => { const c = P[i], h = c.w; if (!q.on) { c.w = Math.max(0, h - (h * (h > .72 ? 2.6 : .8) + .12) * dt); return; } // vuelve deprisa al principio y luego despacito, como la espuma
        c.x += (q.C.x - c.x) * v; c.y += (q.C.y - c.y) * v; c.z += (q.C.z - c.z) * v; D[i].lerp(q.d, v).normalize(); c.w += (q.F - h) * (1 - Math.exp(-dt * (h < q.F * .6 ? 17 : 5))); mx += (q.x - q.x0) * .45; my += (q.y - q.y0) * .3; });
      const h = yo.hundido; if (on) { a.set(G.x, G.y, G.z).lerp(empuja(), v); if (a.lengthSq() > .01) { a.normalize(); G.set(a.x, a.y, a.z, G.w); } }
      const pasos = 1 + Math.floor(dt / .012), q = dt / pasos; mx = pinza(mx, -.4, .4); my = pinza(my, -.25, .25);
      for (let i = 0; i < pasos; i++) { muelle(e, 's', h * (on ? .95 : .62), on ? 20 : 17, on ? .5 : .15, q); muelle(e, 'lx', mx, 15, on ? .6 : .13, q); muelle(e, 'ly', my, 15, on ? .6 : .16, q); }
      G.w = pinza(e.s, -.5, 1.15); U.uL.value.set(e.lx, e.ly, 0); U.uAire.value = Math.sin(e.t * 2.1) * (1 - h);
      const ap = on && Math.max(Q[0].F, Q[1].F) > .3 && h > .24 ? 1 : 0, fe = !on && e.suelto < 1.5 ? 1 : 0; e.ap += (ap - e.ap) * (1 - Math.exp(-dt * (ap ? 34 : 12))); e.feliz += (fe - e.feliz) * (1 - Math.exp(-dt * (fe ? 34 : 16)));
      const c = e.t % cada, pa = on || e.suelto < 2 || c > .18 ? 0 : Math.sin(c / .18 * Math.PI); U.uGesto.value.set(e.ap, e.feliz, pa); U.uMira.value.set(Math.sin(e.t * .6) * .05, Math.sin(e.t * .9 + 1) * .03);
      malla.rotation.set(Math.sin(e.t * .8 + 1) * .025, Math.sin(e.t * .65) * .10, Math.sin(e.t * 1.05) * .022);
    },
    libera() { mat.dispose(); letras.forEach(q => q.material.dispose()); malla.customDepthMaterial.dispose(); } };
  yo.cambia({ sil, brilla, color, letra }); return yo;
}

/* ---------- la figura ---------- lee data-dedo="x,y,fuerza" (o data-dedos="x,y,f;x,y,f", dos dedos) de su elemento o del más cercano que lo tenga */
const partes = par => { const [id, que, letra] = par.split('|'); return [id, esMochi(id) ? { color: que, letra } : { sil: que === 'sil', brilla: que === 'brilla' }]; };
export const squishy = { capa: 'mundo', caja: [200, 200], ancla: [100, 100], unidad: 90, reserva: 1, clave: par => par.split('|')[0], trae: par => (esMochi(par) ? traeMochi : traeSquishy)(par.split('|')[0], squishy.M),
  crea(par, M) { const [id, q0] = partes(par), s = creaSquishy(id, M, q0), mochi = esMochi(id); let antes = ''; return { o: s.o, s, cambia(q, al) { s.cambia(partes(q)[1]); if (al) { s.limpia(); antes = ''; } },
    cuadro(dt, t, info, el) { const k = info.prop ? .47 * Math.min(1, info.prop) : 1, q = el?.closest?.('[data-dedo]')?.dataset, d = q ? q.dedos || q.dedo : ''; s.o.scale.setScalar(k);
      if (d !== antes) { antes = d; const l = d ? d.split(';').slice(0, 2) : []; for (const i of [0, 1]) if (l[i]) { const [x, y, f] = l[i].split(',').map(Number); s.aprieta(x * 1.11, y * 1.11, f || 0, i); } else s.suelta(i); }
      if (mochi && el) { const c = el.parentElement?.classList; s.animo(c?.contains('contento') ? 'contento' : c?.contains('palido') ? 'palido' : ''); taller.deFrente(s.o, info, .8); }
      s.cuadro(dt, t, info.foto); }, suelta() { s.libera(); } }; } };
export const tipos = { squishy };
export const inicia = M => { squishy.M = M; };
