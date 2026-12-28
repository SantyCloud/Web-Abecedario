import { T } from '../piezas.js';
import { plastico } from '../modelos.js';
/* Los 27 dinos amigos. par = «id» o «id|sil» (sombra misteriosa con un «?»). El id es siempre la letra; en inglés, J.fig dice qué escultura lleva.
   Cada uno se descarga solo cuando hace falta: 3d/dinos/<id>.bin, hecho con escultura/dinos/<id>.py. El archivo trae la malla con huesos
   y, en userData, los colores de cada trozo, las zonas, los ojos y el sitio de la letra. 1 unidad = 100 del dibujo; los pies en y = 0. */
const V = (x, y, z) => new T.Vector3(x, y, z), col = new T.Color(), col2 = new T.Color(), archivo = id => 'dinos/' + (globalThis.J.fig?.(id) || id);

/* ---------- lo que se prepara una vez por dino ---------- */
/* color de cada trozo (con su degradado de arriba abajo) como color por vértice */
function pinta(g) {
  if (g.attributes.color) return; const p = g.attributes.position, c = new Float32Array(p.count * 3); let i = 0;
  for (const [n, a, b] of g.userData.col) { let lo = 1e9, hi = -1e9; if (b) for (let j = i; j < i + n; j++) { const y = p.getY(j); if (y < lo) lo = y; if (y > hi) hi = y; } col.set(a); if (b) col2.set(b);
    for (let j = i; j < i + n; j++) { const k = b ? 1 - (p.getY(j) - lo) / (hi - lo) : 0; c[j * 3] = col.r + (b ? (col2.r - col.r) * k : 0); c[j * 3 + 1] = col.g + (b ? (col2.g - col.g) * k : 0); c[j * 3 + 2] = col.b + (b ? (col2.b - col.b) * k : 0); } i += n; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
}
/* los dos ojos en una sola malla; «loc» es el punto en la esfera de radio 1 mirando a +z: con él se dibuja el iris */
function geoOjos(ojos, o) {
  const e = new T.SphereGeometry(1, 26, 18), n = e.attributes.position.count, P = [], N = [], L = [], I = [], m = new T.Matrix4(), q = V(), x = V(), y = V(), z = V();
  ojos.forEach(([a, b, c, rx, ry, rz, dx, dy, dz], k) => { z.set(dx, dy, dz).normalize(); x.set(0, 1, 0).cross(z).normalize(); y.copy(z).cross(x); m.makeBasis(x, y, z);
    for (let i = 0; i < n; i++) { q.fromBufferAttribute(e.attributes.position, i); L.push(q.x, q.y, q.z); const u = q.clone().set(q.x * rx, q.y * ry, q.z * rz).applyMatrix4(m); P.push(u.x + a - o.x, u.y + b - o.y, u.z + c - o.z); q.set(q.x / rx, q.y / ry, q.z / rz).normalize().applyMatrix4(m); N.push(q.x, q.y, q.z); }
    for (const i of e.index.array) I.push(i + k * n); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('loc', new T.Float32BufferAttribute(L, 3)); g.setIndex(I); return g;
}
/* ojos como los de Rapi: blanco brillante, iris que se aclara hacia abajo, pupila grande y dos luces. El párpado también lo pinta el material. */
function matOjos(iris, piel) {
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .18, clearcoat: 1, clearcoatRoughness: .04 }), U = { uMira: { value: new T.Vector2() }, uCierra: { value: 0 }, uIris: { value: new T.Color(iris) }, uPiel: { value: new T.Color(piel) } }; m.userData.U = U; m.customProgramCacheKey = () => 'ojodino';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 loc; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = loc;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec2 uMira; uniform float uCierra; uniform vec3 uIris, uPiel; float disco(vec2 p, float r) { float d = length(p) - r, w = fwidth(d) * .8 + .001; return 1. - smoothstep(-w, w, d); }')
      .replace('#include <color_fragment>', `vec2 q = vL.xy - uMira; float fre = step(0., vL.z), ir = disco(q, .77) * fre; vec3 iris = mix(vec3(.022, .006, .055), uIris * 1.15 + .02, smoothstep(.30, -.52, q.y)); iris = mix(iris, vec3(.022, .006, .055), smoothstep(.62, .77, length(q)));
        diffuseColor.rgb = mix(vec3(.96, .97, 1.), iris, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .004, .032), disco(q - vec2(0., .05), .47) * fre); diffuseColor.rgb *= mix(.66, 1., smoothstep(1., .55, vL.y));`)
      .replace('#include <emissivemap_fragment>', `float luz = max(disco(q - vec2(-.24, .36), .245), disco(q - vec2(.30, -.30), .115)) * fre; float bp = 1. - 1.42 * uCierra - .22 * (1. - vL.x * vL.x) * uCierra, wp = fwidth(vL.y) + .001, raya = 1. - smoothstep(.05, .05 + wp * 2., abs(vL.y - bp)), tapa = uCierra < .01 ? 0. : max(smoothstep(bp - wp, bp + wp, vL.y), step(.8, uCierra)); // cerrado del todo: piel con la raya de las pestañas
        diffuseColor.rgb *= 1. - luz; diffuseColor.rgb = mix(diffuseColor.rgb, uPiel * mix(1., .22, raya), tapa); totalEmissiveRadiance += vec3(1.) * luz * (1. - tapa);`); };
  return m;
}
/* la letra de caramelo, doblada para que siga la barriga: z = q0 + q1 u + q2 v + q3 u² + q4 uv + q5 v² */
function geoLetra(G, l) {
  const g = G['l_' + l.c].clone(); g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, k = Math.min(l.h / h, l.h * 1.12 / w), cx = (b.max.x + b.min.x) / 2, cy = (b.max.y + b.min.y) / 2, p = g.attributes.position, a = new Float32Array(p.count * 3), q = l.q;
  for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - cx) * k, y = (p.getY(i) - cy) * k; a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = p.getZ(i) * k * 1.15 + q[1] * x + q[2] * y + q[3] * x * x + q[4] * x * y + q[5] * y * y; }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); g.deleteAttribute('normal'); g.computeVertexNormals(); return g;
}
let signo; const geoSigno = () => signo ||= (() => { // el «?» de los que aún no han nacido
  const c = new T.CatmullRomCurve3([[-.137, .16], [-.10, .27], [0, .315], [.115, .265], [.15, .15], [.085, .05], [.01, -.02], [0, -.12]].map(([x, y]) => V(x, y, 0))), P = [new T.TubeGeometry(c, 28, .056, 10), ...[c.getPoint(0), c.getPoint(1), V(0, -.29, 0)].map((q, i) => new T.SphereGeometry(i > 1 ? .066 : .056, 14, 10).translate(q.x, q.y, q.z))], v = [], n = [], I = [];
  for (const g of P) { const o = v.length / 3; v.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(I); return g;
})();
const hechos = new Map(), matLetra = new Map(); let matSil, matSigno, matPiso, geoPiso;
function prepara(id, M) {
  if (hechos.has(id)) return hechos.get(id); const G = M.geos[archivo(id)], u = G.cuerpo.userData; pinta(G.cuerpo); if (G.brillo) pinta(G.brillo);
  const cab = u.hu.find(h => h[0] === 'cabeza') || u.hu[1], l = u.letra, d = { G, u, cab, geoOjos: u.ojos.length ? geoOjos(u.ojos, V(...cab.slice(2))) : null, letra: l ? geoLetra(M.geos.abc, { ...l, c: globalThis.J.L?.[id]?.may || l.c }) : null, // la letra de quien lo pide: el archivo trae la española
    piel: plastico({ color: '#fff', vertexColors: true, zonas: u.zon, roughness: .46, filo: u.filo, fuerza: .55, calor: .35, shadowSide: T.DoubleSide }), brillo: G.brillo && plastico({ color: '#fff', vertexColors: true, roughness: .25, brillo: 1, filo: '#fff6d8', fuerza: .5, calor: .35, shadowSide: T.DoubleSide }) };
  if (l && !matLetra.has(l.col)) matLetra.set(l.col, plastico({ color: l.col, roughness: .3, brillo: .9, sombra: false, filo: '#b9a4ff', fuerza: .35, calor: .1 })); hechos.set(id, d); return d;
}

/* ---------- la figura ---------- */
function creaDino(par, M) {
  const [id, sil] = par.split('|'), d = prepara(id, M), { u, G } = d, o = new T.Group(), salto = new T.Group(), H = {}, lista = [], pos = {}; o.add(salto);
  for (const [n, pa, x, y, z] of u.hu) { const b = new T.Bone(); pos[n] = V(x, y, z); b.position.copy(pos[n]); if (pa) { b.position.sub(pos[pa]); H[pa].add(b); } H[n] = b; lista.push(b); }
  matSil ||= plastico({ color: '#4a3585', roughness: .6, filo: '#c3adff', fuerza: 1.5, calor: .1, shadowSide: T.DoubleSide }); const esq = new T.Skeleton(lista);
  for (const k of ['cuerpo', 'brillo']) if (G[k]) { const m = new T.SkinnedMesh(G[k], sil ? matSil : d[k === 'cuerpo' ? 'piel' : 'brillo']); if (k === 'cuerpo') m.add(H.base); salto.add(m); m.updateMatrixWorld(true); m.bind(esq); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; }
  let ojos = null, letra = null, U = null;
  if (sil) { matSigno ||= new T.MeshStandardMaterial({ color: '#fff', roughness: .4, emissive: '#fff', emissiveIntensity: .35 }); const s = new T.Mesh(geoSigno(), matSigno); s.position.set(...u.sig).sub(pos.cabeza || pos.cuerpo); (H.cabeza || H.cuerpo).add(s); letra = s; }
  else {
    if (d.geoOjos) { ojos = new T.Mesh(d.geoOjos, matOjos(u.iris, u.piel)); U = ojos.material.userData.U; H[d.cab[0]].add(ojos); ojos.receiveShadow = true; }
    if (d.letra) { const l = u.letra; letra = new T.Mesh(d.letra, matLetra.get(l.col)); letra.position.set(l.x, l.y, l.q[0]).sub(pos.cuerpo); H.cuerpo.add(letra); letra.receiveShadow = true; }
  }
  const f = Math.random() * 6.3, cada = 3 + Math.random() * 1.6; let ale = 0;
  return { o, H, u, U, salto, cuadro(dt, t, info, el) {
    const foto = !!info.foto, vivo = !foto && !!el?.classList?.contains('dino-vivo'), sal = !foto && !!el?.classList?.contains('dino-salta'), T_ = foto ? 0 : t + f; ale += ((vivo ? 1 : .35) - ale) * Math.min(1, dt * 5); if (foto) ale = 0;
    const s = Math.sin, r = s(T_ * 2.3), e = info.izq ? -1 : 1; salto.scale.set(e, 1, 1); if (letra) letra.scale.x = e;
    if (sal) { const j = T_ % .62 / .62, a = Math.sin(Math.min(1, Math.max(0, (j - .14) / .72)) * Math.PI), q = j < .14 ? 1 - j / .14 : j > .86 ? (j - .86) / .14 : 0; salto.position.y = a * .26; salto.scale.set(e * (1 + .07 * q - .03 * a), 1 - .1 * q + .05 * a, 1 + .07 * q); } else salto.position.y = 0;
    o.rotation.y = foto ? 0 : s(T_ * .8) * .10 * ale;
    H.cuerpo.scale.set(1 + .010 * r, 1 + .016 * r, 1 + .016 * r); H.cuerpo.rotation.z = .022 * s(T_ * 1.15) * ale; H.cuerpo.position.x = (pos.cuerpo.x - pos.base.x) + .012 * s(T_ * 1.15) * ale;
    if (H.cabeza) H.cabeza.rotation.set(.05 * s(T_ * 1.7 + 1) * ale, .12 * s(T_ * .9 + .5) * ale, .07 * s(T_ * 1.35) * ale);
    if (H.cola) { const v = 1.2 + 1.6 * ale; H.cola.rotation.set(0, .16 * s(T_ * v) * ale, .10 * s(T_ * v + .6) * ale); H.cola2?.rotation.set(0, .24 * s(T_ * v - .8) * ale, .16 * s(T_ * v - .5) * ale); }
    const sa = sal ? s(T_ * 20) * .4 : 0, [bI, bD] = u.brio || [1, 1]; H.brazoI?.rotation.set(0, 0, -(.10 * s(T_ * 2.6) * ale + sa) * bI); H.brazoD?.rotation.set(0, 0, (.10 * s(T_ * 2.6 + .7) * ale + sa) * bD);
    const al = s(T_ * (3 + 3 * ale)) * .22 * ale + sa; H.alaI?.rotation.set(0, al * .9, -al * .35); H.alaD?.rotation.set(0, -al * .9, al * .35);
    H.capa?.rotation.set(0, .16 * s(T_ * 3.1) * ale, .09 * s(T_ * 2.2 + 1) * ale); H.planta?.rotation.set(.03 * s(T_ * 1.3) * ale, 0, .06 * s(T_ * 1.6) * ale); H.cosaI?.rotation.set(0, 0, .09 * s(T_ * 2) * ale); H.cosaD?.rotation.set(0, 0, .09 * s(T_ * 2 + 1.4) * ale);
    if (U) { const c = (T_ + 1) % cada, b = foto ? 0 : c < .17 ? s(c / .17 * Math.PI) : 0; U.uCierra.value = b; U.uMira.value.set(.06 + (foto ? 0 : .09 * s(T_ * .55)), -.03 + (foto ? 0 : .04 * s(T_ * .8 + 1))); }
  }, suelta() { ojos?.material.dispose(); esq.dispose(); } };
}
export const ensaya = M => { const id = globalThis.J.siguiente() || 'a'; return M.geos[archivo(id)] && M.geos.abc ? [creaDino(id, M).o] : []; };
export const dino = { capa: 'mundo', caja: [200, 200], ancla: [100, 188], unidad: 96, reserva: 1, clave: par => par, trae: par => Promise.all([dino.M.trae(archivo(par.split('|')[0])), dino.M.trae('abc')]), crea: creaDino };
export const tipos = { dino };
export const inicia = M => { dino.M = M; };
