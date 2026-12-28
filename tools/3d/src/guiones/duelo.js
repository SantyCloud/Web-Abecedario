import { T, mergeGeometries, mergeVertices, RoundedBoxGeometry, TAU, C, mez, tinta, porPartes, deUna, deUnaEnUna, sube } from '../piezas.js';
import { plastico } from '../modelos.js';
import { caramelo } from '../figuras/letras.js';
import { esRosita, tono, tira } from '../mundos/rosita.js';
import { papel } from '../paleta.js';
/* Comilón, puente y jefe. El juego (js/juegos.js) decide todo; aquí se le da cuerpo:
   - comilón: 'gloton' (dino con la boca de bisagra), 'plato' y 'cartel' (tablero con las dos letras en relieve)
   - puente: un cañón con río entre dos orillas y bloques de madera que caen en su hueco
   - jefe: charco y burbujas de Borrón, la bola lanzada como cometa, salpicaduras de tinta y sacudida de cámara */
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), azar = (a, b) => a + Math.random() * (b - a), sua = T.MathUtils.smoothstep, lim = T.MathUtils.clamp;
const P = V3(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = V3(), eu = new T.Euler(), col = new T.Color();
const juguete = (color, o = {}) => plastico({ color, sombra: false, roughness: .38, brillo: .8, filo: '#ffffff', fuerza: .35, calor: .14, ...o });
const unas = [], una = f => { let v; unas.push(() => { tira(v); v = null; }); return (...a) => v ||= f(...a); }; // lo compartido se hace una sola vez
/* ---------- geometría ---------- */
const suaviza = g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); return g; };
const redondo = (w, h, r, F = T.Shape) => { const s = new F(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
/* placa de bordes redondos centrada, de grueso z, con el canto suave */
const losa = (w, h, r, z, b = z * .4) => { const g = new T.ExtrudeGeometry(redondo(w - 2 * b, h - 2 * b, r - b), { depth: z - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, b - z / 2); return g; };
const marco = (w, h, r, a, z, b = .02) => { const s = redondo(w - 2 * b, h - 2 * b, r); s.holes.push(redondo(w - 2 * a + 2 * b, h - 2 * a + 2 * b, r - a * .7, T.Path)); const g = new T.ExtrudeGeometry(s, { depth: z - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, b); return g; };
const torno = (l, n = 48) => new T.LatheGeometry(l.map(q => new T.Vector2(...q)), n);
const bola = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 20) => { const g = new T.SphereGeometry(r, n, Math.round(n * .7)); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const color = (g, c) => { const k = C(c); return tinta(g, () => k); };
const junta = l => mergeGeometries(l.map(g => { g.deleteAttribute('uv'); return g.index ? g : mergeVertices(g); }));

/* ---------- bolitas: gotas de tinta, astillas y polvo (una sola malla repetida) ---------- */
class Bolitas {
  constructor(n, mat, { sombra = true, geo = new T.SphereGeometry(1, 14, 10) } = {}) { this.n = n; this.l = []; const o = this.o = new T.InstancedMesh(geo, mat, n); o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.count = 0; o.frustumCulled = false; o.castShadow = sombra; }
  /* dura, r (tamaño), g (gravedad), suelo (si cae ahí, se aplasta), crece, c: color */
  echa(q) { if (this.l.length >= this.n) this.l.shift(); this.l.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, r: .1, dura: 1, crece: 0, roza: 0, ...q, c: new T.Color(q.c || '#ffffff'), c2: q.c2 && new T.Color(q.c2) }); }
  cuadro(dt) {
    this.l = this.l.filter(q => (q.t += dt) < q.dura); let i = 0; const o = this.o;
    for (const q of this.l) {
      if (!q.caida) { q.vy -= q.g * dt; const f = 1 - q.roza * dt; q.vx *= f; q.vy *= f; q.vz *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.suelo !== undefined && q.y < q.suelo) { q.y = q.suelo; q.caida = q.t; } }
      const k = q.t / q.dura, e = q.r * (1 + q.crece * k) * Math.min(1, (1 - k) * 3.2), v = Math.hypot(q.vx, q.vy);
      if (q.caida) { const a = Math.min(1, (q.t - q.caida) * 9); e3.set(e * (1 + 1.5 * a), e * (1 - .82 * a), e * (1 + 1.1 * a)); q4.identity(); } else { const l = 1 + Math.min(.8, v * (q.estira || 0)); e3.set(e / Math.sqrt(l), e * l, e / Math.sqrt(l)); q4.setFromEuler(eu.set(0, 0, Math.atan2(-q.vx, q.vy))); }
      o.setMatrixAt(i, m4.compose(P.set(q.x, q.y, q.z), q4, e3)); o.setColorAt(i++, q.c2 ? col.copy(q.c).lerp(q.c2, Math.min(1, k * 1.6)) : q.c);
    }
    o.count = i; o.visible = i > 0; sube(o);
  }
}
/* halo de luz: un disco difuso que suma */
const halos = una(() => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Color('#fff') }, uF: { value: 1 } }, vertexShader: `varying vec2 u; varying vec3 c; uniform vec3 uC; void main(){ u = uv * 2. - 1.; c = uC; vec4 p = vec4(position, 1.);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  #ifdef USE_INSTANCING_COLOR
  c *= instanceColor;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`, fragmentShader: 'varying vec2 u; varying vec3 c; uniform float uF; void main(){ float d = 1. - min(1., length(u)); gl_FragColor = vec4(c * uF * (d * d * .9 + pow(d, 6.) * 1.2), 1.);\n#include <colorspace_fragment>\n}' }));
/* estela: disco de borde blando que tapa, para que se vea también sobre un cielo claro */
const velos = una(() => { const m = halos().clone(); m.blending = T.NormalBlending; m.fragmentShader = 'varying vec2 u; varying vec3 c; uniform float uF; void main(){ float d = 1. - length(u); if (d < 0.) discard; gl_FragColor = vec4(c, smoothstep(0., .4, d) * uF);\n#include <colorspace_fragment>\n}'; m.uniforms.uF.value = .8; return m; });
const sombraMat = una(() => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(.16, .05, .12, .5 * smoothstep(1., .25, length(u))); }' }));
const chispa = una(() => new T.PlaneGeometry(2, 2));

/* =====================================================================================================================
   PUENTE */
/* hierba, su sombra, roca (dos vetas), río (hondo, claro, espuma): una fila por mundo */
const TIERRAS = [
  { alfombra: ['#7fd04a', '#4ea93a'], roca: ['#b06c3f', '#7f4529'], rio: ['#0b86a8', '#38cfd6', '#eaffff'] },
  { alfombra: ['#ffe9ae', '#f3c878'], roca: ['#eda95c', '#cf7f43'], rio: ['#0a83c6', '#35c8e8', '#ffffff'] },
  { alfombra: ['#ffb534', '#ef8420'], roca: ['#d98a4c', '#a23f74'], rio: ['#c92f7d', '#ff7db4', '#fff0f7'] },
  { alfombra: ['#ffffff', '#cfe9ff'], roca: ['#8cc4f4', '#4a86d6'], rio: ['#0f4fa3', '#3aa6e6', '#eafcff'] },
  { alfombra: ['#c77dff', '#8a45ec'], roca: ['#5b37b4', '#36207f'], rio: ['#1d0c5a', '#4f25c4', '#5ff7ff'] },
];
const TIERRAS_ROSITA = [
  { alfombra: ['#8fe3c4', '#4fbfa2'], roca: ['#d99ab0', '#a85f86'], rio: ['#7d6be0', '#b8a6ff', '#ffffff'] },
  { alfombra: ['#ffd3df', '#ff9fbd'], roca: ['#f2a3b4', '#c96a90'], rio: ['#7d7be0', '#8fdcef', '#ffffff'] },
  { alfombra: ['#dcc2ff', '#b08cf0'], roca: ['#e58fbf', '#9a5bbf'], rio: ['#ee5f9f', '#ffa3cd', '#fff4fa'] },
  { alfombra: ['#fff6fa', '#ffc4dd'], roca: ['#e79cc8', '#b06bbd'], rio: ['#6f52c4', '#b79af2', '#ffffff'] },
  { alfombra: ['#ffa3d6', '#d95fab'], roca: ['#a04aa6', '#5f2a80'], rio: ['#6b2f96', '#c45fc0', '#ffd0ee'] },
];
/* roca con vetas onduladas que se repiten cada 24 */
const rocaMat = una(() => { const m = new T.MeshStandardMaterial({ roughness: .78 }), U = m.userData.U = { uA: { value: new T.Color() }, uB: { value: new T.Color() } }; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec3 uA, uB;').replace('#include <color_fragment>', `float k = 6.28318 / 24., o = vL.y * 3.4 + .55 * sin(vL.x * k * 5. + vL.z) + .3 * sin(vL.x * k * 13. + vL.z * 2.), ve = smoothstep(.28, .4, sin(o)), pe = smoothstep(.86, .9, sin(vL.x * k * 11. + floor(o * .16) * 2.) * sin(vL.y * 4.1 + vL.x * k * 7.));
    diffuseColor.rgb = mix(uA, uB, ve * .55 + .35 * smoothstep(-.5, -5., vL.y)); diffuseColor.rgb = mix(diffuseColor.rgb, uA * 1.18, pe * .7);`); }; return m; });
const rioMat = una(() => new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uX: { value: 0 }, uH: { value: C('#000') }, uK: { value: C('#000') }, uE: { value: C('#000') }, uL: { value: new T.Vector4() }, uP: { value: new T.Vector3() } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w; uniform float uT, uX; uniform vec3 uH, uK, uE, uP; uniform vec4 uL; /* uL: fondo, orilla izquierda, orilla derecha, frente de las orillas · uP: patas (paso, primera, z) */
  float on(vec2 p, float t){ return sin(p.x * 1.15 + sin(p.y * .9 - t) * 1.3) * sin(p.y * 1.25 - t * 1.7 + sin(p.x * .8 + 1.) * 1.6); }
  void main(){ float s = w.x + uX, t = uT; vec2 p = vec2(s, w.z); float a = on(p, t), b = on(p * 2.1 + 4., t * 1.4);
    vec3 c = mix(uH, uK, .42 + .4 * a + .12 * b); float l = smoothstep(.80, .86, abs(a) + .16 * b) * .55 + smoothstep(.9, .95, b) * .5;
    float bo = min(w.z - uL.x, min(max(w.x - uL.y, w.z - uL.w), max(uL.z - w.x, w.z - uL.w))) + .06 * sin(s * 3.1 + t * 2.) + .05 * sin(w.z * 2.7 - t * 2.2) + .025 * sin((s + w.z) * 7.3 + t * 3.); l = max(l, smoothstep(.34, .28, bo)); l = max(l, .6 * smoothstep(.62, .58, bo) * smoothstep(.48, .52, bo));
    vec2 q = vec2(mod(w.x - uP.y + uP.x * .5, uP.x) - uP.x * .5, min(abs(w.z - uP.z), abs(w.z - uP.z + .75))); float d = length(q) + .03 * sin(atan(q.y, q.x) * 5. + t * 3.); l = max(l, smoothstep(.34, .29, d)); float r = fract(t * .55) ; l = max(l, .7 * (1. - r) * smoothstep(.05, .02, abs(d - .3 - r * .45)));
    gl_FragColor = vec4(mix(c, uE, clamp(l, 0., 1.) * .92), 1.);\n#include <colorspace_fragment>\n}` }));
/* glaseado que cuelga de los bordes: hierba, arena, caramelo o nieve, según el color */
function goteo(L, z, semilla = 1) {
  let k = semilla * 7919; const az = (a, b) => { k = (k * 16807) % 2147483647; return a + k / 2147483647 * (b - a); }, l = []; let s = 0; while (s < L - .5) { const d = { w: az(.42, .85), h: az(.45, 1.25), g: az(.16, .34) }; l.push(d); s += d.w + d.g; } const e = L / s, f = new T.Shape(); let x = 0; f.moveTo(L, .02); f.lineTo(0, .02); f.lineTo(0, -.2);
  for (const d of l) { const w = d.w * e, g = d.g * e; f.bezierCurveTo(x - .02, -d.h * 1.22, x + w + .02, -d.h * 1.22, x + w, -.24); f.quadraticCurveTo(x + w + g / 2, -.08, x + w + g, -.2); x += w + g; } f.lineTo(L, .02);
  const g = new T.ExtrudeGeometry(f, { depth: z, bevelSize: .07, bevelThickness: .09, bevelSegments: 3, curveSegments: 7 }); g.translate(0, -.07, 0); return suaviza(g);
}
const FONDO = -3.5, CUBO = .84; // dónde acaba el paisaje y empieza el cañón; fondo de un bloque
const alfombraMat = una(() => juguete('#ffffff', { roughness: .62, brillo: 0, vertexColors: true, fuerza: .3 }));
/* madera con veta, dibujada en el propio material */
const maderaMat = una(() => { const m = plastico({ color: '#ffffff', sombra: false, vertexColors: true, roughness: .5, brillo: .35, filo: tono('#fff0c0'), fuerza: .4, calor: .14 }), de = m.onBeforeCompile; m.onBeforeCompile = s => { de(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat ho = sin(vL.y * 34. + sin(vL.x * 3.1 + vL.z * 2.) * 2.4 + sin(vL.x * 9.) * .5); diffuseColor.rgb *= mix(1., .87, smoothstep(.45, .85, ho) * step(min(diffuseColor.g, diffuseColor.b), .8));'); }; m.customProgramCacheKey = () => 'madera'; return m; });
const piezasPuente = una(() => {
  const cara = C(tono('#ffb648')), canto = C(tono('#d9781c')), blanca = C('#fffdf8'), b = tinta(new RoundedBoxGeometry(1, 1, CUBO, 4, .075), (p, n) => n.z > .9 ? blanca : mez(canto, cara, .3 + .7 * Math.max(n.z, n.y * .9))); b.translate(0, 0, -CUBO / 2);
  const m = color(marco(.985, .985, .11, .095, .055, .018), tono('#a04d10')), cl = []; m.translate(0, 0, -.012); for (const x of [-1, 1]) for (const y of [-1, 1]) cl.push(color(bola(.026, x * .443, y * .443, .045, 1, 1, .6, 10), tono('#ffe9a8')));
  const bloque = junta([b, m, ...cl]); const luz = marco(1, 1, .13, .085, .1, .03); luz.translate(0, 0, -.05); const hueco = marco(.92, .92, .12, .05, .04, .012);
  const poste = junta([color(new T.CylinderGeometry(.075, .09, 1.25, 12).translate(0, .42, 0), tono('#b9691f')), color(bola(.125, 0, 1.08, 0, 1, .85, 1, 14), tono('#ffcf4a')), color(new T.TorusGeometry(.085, .03, 8, 14).rotateX(Math.PI / 2).translate(0, .84, 0), tono('#fff2cf'))]);
  return { bloque, luz, hueco, poste, vidrio: losa(.9, .9, .1, .02, .005), oro: juguete('#ffd23f', { emissive: '#ff9d1a', emissiveIntensity: .5 }), cristal: new T.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: .3, depthWrite: false }), vacio: new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 }), cuerda: juguete(tono('#f6deac'), { roughness: .8, brillo: 0 }), letra: juguete(papel('tinta'), { roughness: .3, brillo: 1, filo: '#b48bff', fuerza: .4, calor: .16 }) };
});
/* la pared del fondo: baja desde el borde del paisaje hasta el río */
function pared(alto, hondo) { const nx = 144, nz = 14, p = [], ix = [], k = TAU / 24; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -36 + i / 2, v = Math.max(0, j - 1) / (nz - 1), y0 = alto(x, FONDO); p.push(x, j ? y0 - .06 - v * (hondo + 1.5) : y0 - .02, FONDO + (j ? .1 + v * .5 + .22 * Math.sin(x * k * 7 + v * 5) * Math.sin(v * 3.1) + .14 * Math.sin(x * k * 17 + v * 9) * Math.sin(v * 3.1) : -.5)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; ix.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

const puente = { sel: '.puente', antes: () => [puenteYa], crea(el, M) {
  const fila = el.querySelector('.fila'), corre = fila.querySelector('.corredor'), tablas = [...fila.querySelectorAll('.tabla')].map(t => ({ el: t, x: 0, t0: -1, puesta: false })), G = new T.Group(), cañon = new T.Group(), propias = [], Z = piezasPuente(), polvo = new Bolitas(40, juguete('#ffffff', { brillo: 0, roughness: .9 }), { sombra: false });
  let W = 0, k = 1, w = 1, rio = -5, alto = 12, ojo = 3, suelo = .6, mundo = null, cortado = null, abc = null, vivo = true, ultima = -1, golpe = -9, paso = 1, fx = 0, xi = 0, xd = 0, obra = null;
  const suelta = () => { propias.splice(0).forEach(g => g.dispose()); }, mia = g => (propias.push(g), g);
  const malla = (g, m, en = G, som = true) => { const o = new T.Mesh(g, m); o.castShadow = som; o.receiveShadow = true; en.add(o); return o; };
  M.E.add(G, cañon, polvo.o); M.trae('abc').then(g => { abc = g; if (vivo) letras(); }, () => {});
  for (const t of tablas) { const g = t.g = new T.Group(); g.visible = false; t.b = malla(Z.bloque, maderaMat(), g); G.add(g); t.h = malla(Z.hueco, Z.vacio, G, false); t.h.receiveShadow = false; }
  const luz = malla(Z.luz, Z.oro, G, false), cristal = malla(Z.vidrio, Z.cristal, luz, false); cristal.receiveShadow = false; const pisada = new T.Mesh(chispa(), sombraMat()); pisada.rotation.x = -Math.PI / 2; M.E.add(pisada);
  function letras() { for (const t of tablas) { const c = J.may(J.alfabeto[+t.el.dataset.i]), geo = abc['l_' + c]; if (!geo) continue; geo.boundingBox || geo.computeBoundingBox(); const b = geo.boundingBox, s = Math.min(.64 / (b.max.y - b.min.y), .66 / (b.max.x - b.min.x)), o = malla(geo, Z.letra, t.g); o.castShadow = false; o.scale.set(s, s, s * 1.15); o.position.set(-(b.max.x + b.min.x) / 2 * s, -(b.max.y + b.min.y) / 2 * s, .03); } }
  function mide() {
    const { cam, enc } = M, H = M.H; W = M.W; if (!W || !tablas.length) return; const pr = corre.offsetWidth / 260 * 94 || 60;
    alto = H / pr; suelo = 1 - (sitio(fila, M)[1] + 3) / H; Object.assign(enc, { alto, suelo, ojo: ojo = lim((1 - suelo) * alto * .62, 1.6, 3.6) }); M.k = k = alto / H; M.d = alto / 2 / Math.tan(enc.fov / 2 * Math.PI / 180); M.ojo = V3(0, ojo, M.d); cam.rotation.set(0, 0, 0); M.lente(0, 0);
    M.vista = { ventana(c, rr) { const q = Math.max(.02, (M.d - c) / M.d), h = W * k / 2 * q; return [cam.position.x * (1 - q) - h - rr, cam.position.x * (1 - q) + h + rr]; }, ve: (s, y, c) => c < FONDO - .15 };
    obra = porPartes(function* () { if (M.mundo && M.mundo !== mundo) { corta(M.mundo); yield; } yield* monta(); });
  }
  function* monta() { // por partes: al abrir se hace a ratos (obra)
    suelta(); for (const o of [...G.children]) if (o.userData.suyo) { G.remove(o); o.dispose?.(); } cañon.clear(); w = tablas[0].el.offsetWidth * k; rio = -lim(suelo * alto * .56, w * 1.7, 5.2);
    const l = esRosita() ? TIERRAS_ROSITA : TIERRAS, q = l[M.nMundo % 5] || l[0], n = tablas.length, U = rocaMat().userData.U, ru = rioMat().uniforms, mio = (g, m, som) => { const o = malla(mia(g), m, G, som); o.userData.suyo = true; return o; }; U.uA.value.set(q.roca[0]); U.uB.value.set(q.roca[1]); ru.uH.value.set(q.rio[0]); ru.uK.value.set(q.rio[1]); ru.uE.value.set(q.rio[2]);
    for (const t of tablas) { t.x = (t.el.offsetLeft + t.el.offsetWidth / 2) * k; t.g.scale.setScalar(w); t.h.scale.setScalar(w); t.h.position.set(t.x, -w / 2, -.02); t.giro = ((t.el.dataset.i * 37) % 7 - 3) * .006; }
    paso = n > 1 ? tablas[1].x - tablas[0].x : w; xi = tablas[0].x - paso / 2; xd = tablas[n - 1].x + paso / 2; const z0 = -CUBO * w - .08, tinte = (g, f = .5) => tinta(g, (p, nn) => mez(C(q.alfombra[1]), C(q.alfombra[0]), f + nn.y * .5 + p.y * .25));
    /* orillas: bloque de roca, tapa y glaseado colgando por delante y por el canto */
    const LA = 16, prof = -FONDO + 1.1, hondo = -rio + 1.5, zc = (FONDO + 1.1) / 2;
    for (const [x, d] of [[xi - LA / 2 - .06, 1], [xd + LA / 2 + .06, -1]]) {
      const r = new RoundedBoxGeometry(LA, hondo, prof, 5, .4); r.deleteAttribute('uv'); const o = mio(r, rocaMat()); o.position.set(x, -hondo / 2 - .1, zc);
      const tapa = new RoundedBoxGeometry(LA + .12, .3, prof + .16, 4, .14), fr = goteo(LA, .1, d > 0 ? 3 : 8), ca = goteo(prof - .3, .1, 5); fr.translate(-LA / 2, -.08, prof / 2 - .03); ca.rotateY(Math.PI / 2); if (d < 0) ca.scale(-1, 1, 1); ca.translate(d * (LA / 2 - .03), -.08, prof / 2 - .15); if (d < 0) { const ix = ca.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; ca.computeVertexNormals(); }
      const a = mio(tinte(junta([tapa.translate(0, -.13, 0), fr, ca])), alfombraMat()); a.position.set(x, 0, zc); yield;
    }
    /* cuerdas y postes por detrás, y patas hasta el río */
    const cuerda = (y, com, z, g = .045) => { const pt = []; for (let i = -1; i <= n; i++) for (let j = 0; j < 5; j++) { const u = j / 5; pt.push(V3(xi + (i + u) * paso, y - com * 4 * u * (1 - u), z)); } pt.push(V3(xi + (n + 1) * paso, y, z)); return new T.TubeGeometry(new T.CatmullRomCurve3(pt), pt.length * 2, g, 6); };
    const viga = new T.CylinderGeometry(.13, .13, (n + 2) * paso + 1, 12).rotateZ(Math.PI / 2).translate(xi + n * paso / 2, -.24, z0); mio(color(viga, tono('#a35a1c')), maderaMat());
    mio(junta([cuerda(.86, .2, z0), cuerda(.45, .12, z0), cuerda(-w * .3, .03, -CUBO * w * .5, .07), cuerda(-w * .78, .03, -CUBO * w * .5, .07)]), Z.cuerda); yield;
    const ps = new T.InstancedMesh(Z.poste, maderaMat(), n + 3); for (let i = -1; i <= n + 1; i++) ps.setMatrixAt(i + 1, m4.makeTranslation(xi + i * paso, 0, z0)); ps.castShadow = true; ps.frustumCulled = false; ps.userData.suyo = true; G.add(ps);
    const hp = -rio - w * .2 + .4, zp = -.24 * w, palo = (x0, y0, x1, y1, z, g = .1) => { const l = Math.hypot(x1 - x0, y1 - y0), c = new T.CylinderGeometry(g, g * 1.08, l, 10); c.rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); c.translate((x0 + x1) / 2, (y0 + y1) / 2, z); return c; };
    const pata = junta([...[zp, zp - .75].flatMap(z => [color(palo(0, -w * .2, 0, -w * .2 - hp, z, .13), tono('#a35a1c')), color(new T.TorusGeometry(.15, .045, 8, 16).rotateX(Math.PI / 2).translate(0, -w - .28, z), tono('#f6deac'))]), color(palo(0, 0, 0, 1, 0, .1).rotateX(Math.PI / 2).translate(0, -w - .16, zp - .85), tono('#c4741f'))]), np = Math.floor(n / 2) + 1, pa = new T.InstancedMesh(mia(pata), maderaMat(), np); for (let i = 0; i < np; i++) pa.setMatrixAt(i, m4.makeTranslation(xi + (i * 2 + 1) * paso, 0, 0)); pa.count = Math.floor(n / 2); pa.castShadow = true; pa.frustumCulled = false; pa.userData.suyo = true; G.add(pa); ru.uP.value.set(paso * 2, 0, zp); ru.uL.value.x = FONDO + .75; ru.uL.value.w = 1.1; yield;
    /* meta: banderines y bandera de rayo en la orilla de llegada */
    const mastil = color(new T.CylinderGeometry(.07, .09, 3, 12).translate(0, 1.5, 0), '#ffffff'), tela = new T.PlaneGeometry(1.25, .8, 14, 4); tela.translate(.66, 2.5, 0); { const p = tela.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .13 * Math.sin(p.getX(i) * 5)); tela.computeVertexNormals(); }
    const bandera = mio(junta([mastil, color(bola(.15, 0, 3.05, 0, 1, 1, 1, 14), '#ffd23f'), color(tela, tono('#ff5a3d'))]), banderaMat()); bandera.position.set(xd + 1.5, 0, -1.5); yield;
    /* pared del fondo y río */
    const a = M.mundo?.alto || (() => 0), pa2 = pared(a, -rio), go = goteo(24, .12, 11), go3 = [0, 1, 2].map(i => { const g = go.clone().translate(-36 + i * 24, 0, 0), p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j), p.getY(j) + a(p.getX(j), FONDO) + .05, p.getZ(j) + FONDO + .12); return g; }); go.dispose(); yield;
    const m = malla(mia(pa2), rocaMat(), cañon, false), gg = malla(mia(tinte(junta(go3), .55)), alfombraMat(), cañon, false); m.frustumCulled = gg.frustumCulled = false; const ag = malla(mia(new T.PlaneGeometry(80, 30).rotateX(-Math.PI / 2)), rioMat(), cañon, false); ag.position.set(0, rio, FONDO + 15); ag.userData.quieto = true;
  }
  /* el paisaje se corta donde empieza el cañón */
  function corta(m) {
    cortado?.forEach(([g, ix]) => { g.setIndex(ix); }); cortado = null; mundo = m; if (!m) return; cortado = [];
    m.g.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !g.index) return; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.max.x - b.min.x < 80 || b.max.z < FONDO) return; const ix = g.index, p = g.attributes.position, l = []; for (let i = 0; i < ix.count; i += 3) { const q = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (q.every(v => p.getZ(v) <= FONDO - .2)) l.push(...q); } g.setIndex(l); cortado.push([g, ix]); });
  }
  return { encuadre: { tipo: 'puente', sombra: 10, centro: [0, 0, -.8], pon: mide }, get obra() { return obra; },
    cuadro(dt, t) {
      if (!W) return; if (M.mundo && M.mundo !== mundo) { corta(M.mundo); deUna(monta()); } const su = 1 - (sitio(fila, M)[1] + 3) / M.H; if (Math.abs(su - M.enc.suelo) > .002) { M.enc.suelo = suelo = su; } M.lente(Math.sin(t * .35) * .16, Math.sin(t * .27) * .05);
      fx = (fila.getBoundingClientRect().left - W / 2) * k; G.position.x = fx; M.X = -fx; const u = rioMat().uniforms; u.uT.value = t; u.uX.value = M.X; u.uL.value.y = fx + xi; u.uL.value.z = fx + xd; u.uP.value.y = fx + xi + paso; for (const o of cañon.children) if (!o.userData.quieto) o.position.x = -(M.X % 24);
      let espera = null; const medio = W * k / 2 + w; tablas.forEach((q, i) => {
        const si = q.el.classList.contains('puesta'); if (q.el.classList.contains('espera')) espera = q;
        if (si && !q.puesta) { q.puesta = true; q.t0 = t + (ultima < 0 ? .1 + i * .16 : 0); if (ultima >= 0 && corre.firstElementChild?.animate) corre.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-30%) rotate(-7deg)', offset: .45 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); }
        const cerca = Math.abs(q.x + fx) < medio; q.h.visible = !si && cerca && q !== espera; q.g.visible = q.puesta && cerca && t > q.t0; if (!q.g.visible) return;
        /* cae desde el lado de la cámara, rebota y mueve a las vecinas */
        const e = (t - q.t0) / .3, r = Math.min(1, e), a = 1 - r * r; if (e >= 1 && !q.dio) { q.dio = true; golpe = t; ultima = i; for (let j = 0; j < 9; j++) polvo.echa({ x: q.x + fx + azar(-.5, .5) * w, y: -w + azar(-.1, .2), z: azar(-.4, .3), vx: azar(-1.6, 1.6), vy: azar(-.6, 1.4), vz: azar(0, 1.2), r: azar(.035, .09), crece: .8, dura: azar(.3, .6), roza: 2.4, c: j % 4 ? '#fff1cf' : '#ffb648' }); }
        const s = t - golpe - Math.abs(i - ultima) * .05, on = s > 0 && s < 1.4 ? Math.exp(-4.2 * s) * Math.sin(15 * s) : 0, f = 1 / (1 + Math.abs(i - ultima) * .55), re = e > 1 ? Math.max(0, Math.exp(-5 * (e - 1)) * Math.abs(Math.sin((e - 1) * 6)) * .22) : 0;
        q.g.position.set(q.x, -w / 2 + a * 4.6 + re * w * .5 - on * .16 * f, a * 3.4); q.g.rotation.set(-a * 1.5 + on * .06 * f, a * .5, q.giro + a * .7 + on * .05 * f * Math.sign(i - ultima));
      }); if (ultima < 0 && tablas.every(q => !q.puesta || q.dio)) ultima = Math.max(0, tablas.findLastIndex?.(q => q.puesta) ?? 0);
      luz.visible = !!espera; if (espera) { const p = .5 + .5 * Math.sin(t * 5); luz.position.set(espera.x, -w / 2, .02); luz.scale.setScalar(w * (1.0 + .05 * p)); Z.oro.emissiveIntensity = .2 + .45 * p; Z.cristal.opacity = .18 + .22 * p; }
      const s = corre.firstElementChild; if (s?.dataset) { const z = -CUBO * w * .5; if (s.dataset.z !== z.toFixed(2)) { s.dataset.z = z.toFixed(2); corre.style.marginTop = (2.5 - ojo * (1 - M.d / (M.d - z)) / k).toFixed(1) + 'px'; } const cr = corre.getBoundingClientRect(), sr = s.getBoundingClientRect(), al = Math.max(0, cr.bottom - sr.bottom) * k, f = 1 - Math.min(.7, al * .5); pisada.position.set(((cr.left + cr.width * .5) - W / 2) * k * (M.d - z) / M.d, .012, z); pisada.scale.set(.62 * f, .30 * f, 1); }
      polvo.cuadro(dt);
    },
    cierra() { vivo = false; corta(null); M.E.remove(G, cañon, polvo.o, pisada); suelta(); for (const o of G.children) o.dispose?.(); polvo.o.dispose(); },
  };
} };
const banderaMat = una(() => juguete('#ffffff', { vertexColors: true, side: T.DoubleSide, brillo: 0, roughness: .6 }));


/* =====================================================================================================================
   CARTEL DE LETRAS: va en la capa de mesa, pegado a su caja de HTML (1 = su ancho) */
const oroMat = una(() => juguete(tono('#ffcb12'), { roughness: .3, brillo: 1, filo: tono('#fff6c0'), fuerza: .6, calor: 0, emissive: tono('#ffb800'), emissiveIntensity: .30 })), cremaMat = una(() => juguete('#ffffff', { roughness: .6, brillo: .3, fuerza: .1, calor: 1.4, envMapIntensity: .7 }));
/* tablero blanco de marco tranquilo, con las dos letras en tinta en el sitio de los trazos del HTML. par: 'N|n' */
const marcoMat = una(() => juguete(papel('marco'), { roughness: .4, brillo: .6, fuerza: .3, calor: .24 }));
const cartel = { capa: 'mesa', caja: [100, 100], ancla: [50, 50], unidad: 100, reserva: 1, clave: par => par, trae: () => cartel.M.trae('abc'), crea(par, M) {
  const o = new T.Group(), a = new T.Mesh(new T.BufferGeometry(), marcoMat()), b = new T.Mesh(new T.BufferGeometry(), cremaMat()), ls = par.split('|').map((c, i) => new T.Mesh(M.geos.abc['l_' + c], caramelo(papel('tinta')))); a.position.z = -.05; b.position.z = -.02; o.add(a, b, ...ls); let prop = 0;
  const mide = (el, w) => { const r = el.getBoundingClientRect(), g = [...el.querySelectorAll('.gl')], q = r.width || 1; ls.forEach((m, i) => { const s = g[i]; if (!s) return; const v = s.viewBox.baseVal, c = s.getBoundingClientRect(), e = c.width / v.width; m.position.set((c.left + ((v.x + v.width / 2) - v.x) * e - r.left - q / 2) / q, -(c.top + (50 - v.y) * e - r.top - r.height / 2) / q, .05); m.scale.setScalar(e * 100 / q); }); };
  return { o, cuadro(dt, t, info, el) { const p = info.prop || .6; if (Math.abs(p - prop) > .004) { prop = p; a.geometry.dispose(); b.geometry.dispose(); a.geometry = losa(1, p, .16, .1, .035); b.geometry = losa(.92, p - .08, .125, .09, .03); } if (el) mide(el); o.rotation.set(-.06, .08 * Math.sin(t * .8), 0); ls.forEach((m, i) => { m.rotation.set(0, .22 * Math.sin(t * 1.3 - i), .05 * Math.sin(t * 1.7 + i * 2)); }); }, suelta() { a.geometry.dispose(); b.geometry.dispose(); } };
} };

/* =====================================================================================================================
   COMILÓN */
const PLATOS = ['tocar']; // se tocan: todos del mismo color, y los distingue lo que llevan
const platoGeo = una(c => { const k = {}; for (const c of PLATOS) { const p = [[0, .02], [.2, .02], [.30, .022], [.345, .034], [.385, .058], [.386, .0585], [.465, .098], [.466, .0985], [.497, .112], [.512, .108], [.515, .096], [.50, .082], [.36, .01], [.31, -.03], [0, -.03]].reverse(), g = torno(p, 72).rotateX(Math.PI / 2), a = C(papel(c)), b = C('#ffffff'), s = C('#e9e2f4'); k[c] = tinta(g, q => { const r = Math.hypot(q.x, q.y); return q.z < .015 && r > .1 ? a.clone().multiplyScalar(.8) : r > .3855 && r < .4655 ? a : r > .30 && r < .385 ? mez(b, s, .55) : b; }); } return { k, aro: new T.TorusGeometry(.535, .035, 12, 64) }; });
const plato = { capa: 'mesa', caja: [100, 100], ancla: [50, 50], unidad: 100, reserva: 3, clave: par => String(par % PLATOS.length), crea(par) {
  const Z = platoGeo(), o = new T.Group(), g = new T.Group(), m = new T.Mesh(Z.k[PLATOS[par % PLATOS.length]], platoMat()), aro = new T.Mesh(Z.aro, juguete('#ffd23f', { emissive: '#ffa51a', emissiveIntensity: .8 })); g.add(m, aro); o.add(g); let x = -.3;
  return { o, cambia(p, nuevo) { if (nuevo) x = -1.4; }, cuadro(dt, t, info, el) { const im = el?.querySelector(':scope > svg, :scope > img'); if (im) { const a = im.getBoundingClientRect(), b = el.getBoundingClientRect(), q = b.width || 1; g.position.set((a.left + a.width / 2 - b.left - q / 2) / q, -(a.top + a.height / 2 - b.top - b.height / 2) / q, -.12); }
    const no = el?.classList.contains('gastado'), si = el?.classList.contains('brilla'); x += ((no ? -1.02 : -.3) - x) * Math.min(1, dt * 7); const e = 1.05 - (no ? .14 : 0); g.scale.setScalar(e); g.rotation.set(x + .04 * Math.sin(t * 1.5 + par * 2), .10 * Math.sin(t * 1.1 + par * 1.7), 0); aro.visible = !!si; if (si) aro.scale.setScalar(1 + .04 * Math.sin(t * 7)); } };
} };
const platoMat = una(() => juguete('#ffffff', { vertexColors: true, roughness: .22, brillo: 1, fuerza: .15, calor: .4 }));

/* Glotón: dino de juguete con la boca de bisagra. Mira de frente; 1 unidad = 100 del dibujo. par: color */
const BIS = [0, 1.17, -.78]; // bisagra de la boca
const curva = (l, n) => new T.SplineCurve(l.map(q => new T.Vector2(...q))).getPoints(n).map(p => [Math.max(0, p.x), p.y]);
const sonrie = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x, y + .15 * x * x * sua(y, .5, 1.1) * (1 - sua(y, 1.4, 2)), z * (z > 0 ? 1.04 : .9)); } g.computeVertexNormals(); return g; };
const punta = (r, h, x, y, z, rx = 0, rz = 0) => { const g = new T.SphereGeometry(1, 16, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i), f = yy > 0 ? 1 - .62 * yy : 1; p.setXYZ(i, p.getX(i) * r * f, yy * h * (yy < 0 ? .4 : 1), p.getZ(i) * r * f); } g.computeVertexNormals(); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
const glotones = new Map(), piezasGloton = c => { if (!glotones.has(c)) glotones.set(c, porPartes(() => hazGloton(c))); return glotones.get(c); };
function* hazGloton(c) {
  comunG(); yield; const a = C(c), osc = mez(a, C('#3a0f4a'), .28), cla = mez(a, C('#fff6c8'), .62), rosa = mez(a, C('#ff4f8a'), .55), bis = g => g.translate(-BIS[0], -BIS[1], -BIS[2]);
  const manchas = [[.75, 1.75, -.1, .17], [-.82, 1.62, -.05, .14], [-.55, 2.08, -.1, .13], [.98, .8, .1, .14], [-1.0, .62, .12, .12], [.5, 2.12, -.3, .12]];
  const piel = p => { const m = mez(osc, a, sua(p.y, -.1, .75)); if (p.z > .2) m.lerp(cla, .95 * sua(1 - (p.x * p.x / .46 + (p.y - .42) ** 2 / .30), 0, .22) * (p.y < 1.12 ? 1 : 0)); for (const [x, y, z, r] of manchas) m.lerp(osc, .8 * sua(r - Math.hypot(p.x - x, p.y - y, (p.z - z) * .6), 0, .03)); for (const d of [-1, 1]) m.lerp(rosa, .75 * sua(.24 - Math.hypot(p.x - d * .84, (p.y - 1.42) * 1.2, (p.z - .62) * .8), 0, .16)); return m; };
  const bajo = tinta(sonrie(torno(curva([[0, .1], [.5, .1], [.83, .2], [1.02, .5], [1.10, .86], [1.09, 1.07], [1.03, 1.15], [.95, 1.13]], 34), 80)), piel), alto = tinta(sonrie(torno(curva([[.95, 1.2], [1.04, 1.19], [1.10, 1.3], [1.07, 1.62], [.92, 1.93], [.64, 2.14], [.3, 2.24], [0, 2.25]], 34), 80)), piel); yield;
  const patas = [-1, 1].flatMap(d => [tinta(bola(.35, d * .54, .13, .5, 1.05, .52, 1.25), () => a), ...[-1, 0, 1].map(i => color(bola(.085, d * .54 + i * .2, .1, .9 - Math.abs(i) * .07, 1, .85, 1, 12), '#fff3d6'))]); yield;
  const cola = new T.TubeGeometry(new T.CatmullRomCurve3([V3(.4, .45, -.6), V3(1.05, .3, -.55), V3(1.5, .42, -.35), V3(1.62, .82, -.2)]), 26, 1, 16), cp = cola.attributes.position, cv = cola.parameters.path; for (let i = 0; i <= 26; i++) { const q = cv.getPointAt(i / 26), r = .40 * (1 - i / 26) + .05; for (let j = 0; j <= 16; j++) { const n = i * 17 + j; cp.setXYZ(n, q.x + (cp.getX(n) - q.x) * r, q.y + (cp.getY(n) - q.y) * r, q.z + (cp.getZ(n) - q.z) * r); } } cola.computeVertexNormals(); yield;
  const morro = tinta(bola(.46, 0, 1.53, .82, 1.3, .60, .72, 28), () => a), nariz = [-1, 1].map(d => color(bola(.052, d * .2, 1.66, 1.10, 1, .75, .5, 12), '#5a1030')); yield;
  const cuerpo = junta([bajo, ...patas, tinta(cola, () => a), color(bola(.09, 1.62, .84, -.2, 1, 1, 1, 12), c)]), cabeza = bis(junta([alto, morro, ...nariz])), cresta = bis(color(junta([punta(.17, .46, 0, 2.18, .16, -.05), punta(.14, .34, -.46, 2.05, .05, 0, .5), punta(.14, .34, .46, 2.05, .05, 0, -.5), punta(.16, .4, 0, 2.12, -.32, -.45)]), '#ffd23f')); yield;
  const dientes = (n, y, h, d, ab) => junta(Array.from({ length: n }, (_, i) => { const u = (i / (n - 1) * 2 - 1) * ab, x = Math.sin(u) * .99; return bola(.135, x, y + .15 * x * x, Math.cos(u) * .99 * 1.0, 1, h / .135, .8, 16); })); // romos y redonditos: que haga gracia, no miedo
  const r = { cuerpo, cabeza, cresta, dA: bis(dientes(6, 1.21, .15, -1, .95)), dB: dientes(4, 1.13, .12, 1, .62), mano: tinta(junta([punta(.155, .42, 0, -.1, 0, Math.PI), ...[-1, 0, 1].map(i => bola(.075, i * .09, -.5, .04, 1, 1, 1, 12))]), () => a), mats: juguete('#ffffff', { vertexColors: true, roughness: .42, brillo: .6, fuerza: .4, calor: .18 }), parp: juguete(mez(a, C('#ffffff'), .08), { side: T.DoubleSide }), ceja: juguete(mez(a, C('#2a0838'), .7), { brillo: 0 }) };
  return r;
}
const comunG = una(() => { const tapa = (r, a) => new T.SphereGeometry(r, 28, 10, 0, TAU, 0, a).rotateX(Math.PI / 2); return { dentro: sonrie(torno(curva([[.965, 1.13], [.93, 1.0], [.8, .78], [.45, .62], [0, .58]], 16), 48)), techo: sonrie(torno(curva([[.965, 1.2], [.93, 1.3], [.75, 1.45], [.4, 1.53], [0, 1.55]], 16), 48)).translate(-BIS[0], -BIS[1], -BIS[2]), boca: juguete('#7a1240', { side: T.DoubleSide, brillo: .3, fuerza: .1, roughness: .6 }), lengua: junta([bola(.56, 0, .93, .42, 1.1, .34, 1.0, 26)]), garganta: bola(1, 0, 1.24, -.48, .97, .74, .34, 28), fondo: new T.MeshBasicMaterial({ color: '#4a0b2d' }), rosa: juguete('#ff5f8f', { roughness: .35 }), marfil: juguete('#ffffff', { roughness: .25, brillo: 1 }), oro: oroMat(), ojo: bola(.33, 0, 0, 0, 1, 1.08, 1, 32), iris: tapa(.336, .72).scale(1, 1.08, 1), pupila: tapa(.340, .47).scale(1, 1.08, 1), luz: tapa(.346, .17).scale(1, 1.08, 1), lucecita: tapa(.346, .09).scale(1, 1.08, 1), tapa: new T.SphereGeometry(.352, 28, 14, 0, TAU, 0, Math.PI / 2), mIris: juguete('#7a3df5', { roughness: .3, brillo: 1 }), mPup: juguete('#1c0830', { roughness: .15, brillo: 1 }), mLuz: new T.MeshBasicMaterial({ color: '#ffffff' }) }; });
const gloton = { capa: 'mundo', caja: [300, 260], ancla: [150, 250], unidad: 100, reserva: 1, clave: par => par, trae: par => gloton.M?.sinPrisa(piezasGloton(par || '#5cc94f')), crea(par) {
  const Z = piezasGloton(par || '#5cc94f').ya(), K = comunG(), o = new T.Group(), yo = new T.Group(), sube = new T.Group(), pon = (g, m, en = yo) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; en.add(q); return q; }; o.add(yo); sube.position.set(...BIS); yo.add(sube);
  pon(Z.cuerpo, Z.mats); pon(K.dentro, K.boca).castShadow = false; const ga = pon(K.garganta, K.fondo); ga.castShadow = ga.receiveShadow = false; pon(Z.dB, K.marfil); const len = pon(K.lengua, K.rosa); pon(Z.cabeza, Z.mats, sube); pon(K.techo, K.boca, sube).castShadow = false; pon(Z.dA, K.marfil, sube); pon(Z.cresta, K.oro, sube);
  const ojos = [-1, 1].map(d => { const g = new T.Group(), m = new T.Group(); g.position.set(d * .42 - BIS[0], 1.99 - BIS[1], .68 - BIS[2]); g.scale.setScalar(1.14); g.rotation.set(-.05, d * .10, 0); sube.add(g); g.add(m); pon(K.ojo, K.marfil, g); pon(K.iris, K.mIris, m); pon(K.pupila, K.mPup, m); const l = pon(K.luz, K.mLuz, m), l2 = pon(K.lucecita, K.mLuz, m); l.rotation.set(-.30, .26, 0); l2.rotation.set(.34, -.26, 0); m.children.forEach(q => { q.castShadow = false; }); const pa = pon(K.tapa, Z.parp, g), ce = pon(new T.CapsuleGeometry(.045, .3, 4, 10).rotateZ(Math.PI / 2), Z.ceja, g); ce.position.set(0, .40, .16); ce.castShadow = false; return { g, m, pa, ce, d }; });
  const brazos = [-1, 1].map(d => { const g = new T.Group(); g.position.set(d * 1.02, .84, .30); yo.add(g); pon(Z.mano, Z.mats, g); return { g, d }; });
  let ab = .1, mx = 0, my = 0, te = 0;
  return { o, cuadro(dt, t, info, el) {
    const g = el?.closest('.dino-g'), hay = c => !!g?.classList.contains(c), come = hay('abre'), mas = hay('mastica'), puaj = hay('puaj'); te = come ? 1 : Math.max(0, te - dt * 2);
    const quiere = come ? .74 : mas ? .06 + .24 * Math.abs(Math.sin(t * 13)) : puaj ? .30 : info.foto ? .3 : .27 + .08 * Math.sin(t * 2.3); ab += (quiere - ab) * Math.min(1, dt * (come ? 16 : 20)); sube.rotation.x = -ab; len.position.y = .05 * Math.sin(t * 2.3) + (puaj ? .16 : 0); len.position.z = puaj ? .32 : .05; len.rotation.x = -.02;
    const ha = el && document.querySelector('.plato.habla'); if (ha) { const r = ha.getBoundingClientRect(); mx += (lim((r.left + r.width / 2 - info.px) / (info.w * 1.2), -.5, .5) - mx) * Math.min(1, dt * 8); my += (-.32 - my) * Math.min(1, dt * 8); } else { mx += (.16 * Math.sin(t * .8) - mx) * Math.min(1, dt * 4); my += ((come ? -.1 : -.12) - my) * Math.min(1, dt * 4); }
    const c = t % 3.9, par = c < .17 ? Math.sin(c / .17 * Math.PI) : 0, ci = mas ? 1.12 : puaj ? .55 : par; for (const e of ojos) { e.m.rotation.set(my, mx, 0); e.pa.rotation.x = -.95 + 1.5 * ci + ab * .2; e.ce.rotation.z = e.d * (puaj ? .35 : -.16); e.ce.position.y = .40 - .10 * ci + (come ? .07 : 0); }
    const bo = mas ? Math.abs(Math.sin(t * 13)) * .05 : .018 * Math.sin(t * 2.3); yo.scale.set(1 - bo * .5, 1 + bo, 1 - bo * .5); yo.rotation.set(0, .10 * Math.sin(t * .7) + mx * .25 + (puaj ? .25 * Math.sin(t * 26) : 0), .02 * Math.sin(t * 1.1)); for (const b of brazos) b.g.rotation.set(-.55 - te * .9 - (mas ? .4 * Math.sin(t * 13) : .08 * Math.sin(t * 2.3 + b.d)), 0, b.d * (.62 + te * .5 + .06 * Math.sin(t * 2.3)));
  } };
} };
const comilon = { sel: '.comilon', crea(el, M) {
  const q = s => el.querySelector(s), pide = q('.pide'), dino = q('.dino-g'), migas = new Bolitas(36, juguete('#ffffff', { brillo: 0, roughness: .8 })); pide.dataset.f3 = 'cartel'; pide.dataset.par = letrasDe(pide); M.E.add(migas.o);
  return { encuadre: M => { const [, y] = sitio(dino, M), p = 1 - (y + dino.offsetHeight * .955) / M.H; return { suelo: +lim(p, .03, .4).toFixed(3) }; },
    cuadro(dt) { for (const b of el.querySelectorAll('.plato:not(.comido)')) { if (b.offsetWidth && b.getBoundingClientRect().width < b.offsetWidth * .28 && b.getAnimations().some(suelta)) { b.classList.add('comido'); const [px, py] = J.centroDe(dino); M.punto(px, py, M.d - 1.6, P); const x = P.x, y = P.y; for (let i = 0; i < 22; i++) migas.echa({ x, y, z: 1.6, vx: azar(-2.4, 2.4), vy: azar(1, 4.4), vz: azar(0, 1.5), g: 12, r: azar(.04, .1), dura: azar(.6, 1.1), suelo: .02, c: papel(i % 3 ? 'blanco' : 'tocar') }); } } migas.cuadro(dt); },
    cierra() { M.E.remove(migas.o); migas.o.dispose(); } };
} };
/* ¿la mueve el juego con animate()? (las de CSS no cuentan) */
const suelta = a => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition);
/* sitio de un elemento en la pantalla sin contar sus animaciones */
const sitio = (e, M) => { let x = 0, y = 0; for (let q = e; q && q !== M.caja; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return [x, y]; };
/* las letras de un cartel: se reconocen por su trazo */
const letrasDe = el => { const de = new Map(); for (const l of J.letras) for (const c of [l.may, l.min]) de.set(J.originales.glifo(c, { linea: true }).match(/ d="([^"]*)"/)[1] + (c === l.may ? 'M' : 'm'), c); return [...el.querySelectorAll('.gl')].map((g, i) => de.get(g.querySelector('.gl-t').getAttribute('d') + (i ? 'm' : 'M')) || 'A').join('|'); };

/* =====================================================================================================================
   JEFE */
const TINTA = ['#3a1a5e', '#5a2a9c', '#2b1046', '#7a3fd0', '#4a2080'];
const mancha = una(() => [3, 8, 14].map(se => { let k = se * 7919; const az = (a, b) => { k = (k * 16807) % 2147483647; return a + k / 2147483647 * (b - a); }, n = 7, br = Array.from({ length: n }, (_, i) => ({ a: (i + az(-.28, .28)) * TAU / n, l: az(.14, .55), w: az(.15, .24) })), pt = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; let r = .8 + .05 * Math.sin(a * 3 + se); for (const b of br) { const d = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a)) / b.w; r += b.l * Math.exp(-(d ** 4)); } pt.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  const g = suaviza(new T.ExtrudeGeometry(new T.Shape(pt), { depth: .02, bevelSize: .10, bevelThickness: .13, bevelSegments: 5 })); return junta([color(g, '#ffffff'), ...br.filter(b => b.l > .3).map(b => { const r = 1.02 + b.l + .22; return color(bola(b.w * .75, Math.cos(b.a) * r, Math.sin(b.a) * r, .04, 1, 1, .6, 14), '#ffffff'); })]); }));
const tintaMat = una(() => juguete('#5a28a6', { roughness: .16, brillo: 1, filo: '#b98cff', fuerza: .9, calor: .2 }));
const jefe = { sel: '.jefe', antes: () => [jefeYa], crea(el, M) {
  const q = s => el.querySelector(s), malo = q('.borron-j'), rapi = q('.rapi-j'), ops = q('.opciones'), man = q('.mancha-p'), vida = q('.vida i'), G = new T.Group(), hud = new T.Group();
  M.E.add(G); M.cam.add(hud);
  const gotas = new Bolitas(64, juguete('#ffffff', { roughness: .18, brillo: 1, filo: '#b98cff', fuerza: .6 })), luces = new Bolitas(90, halos(), { sombra: false, geo: chispa() }); const estela = new Bolitas(70, velos(), { sombra: false, geo: chispa() }); G.add(gotas.o, estela.o, luces.o);
  const charco = new T.Mesh(mancha()[0], tintaMat()); charco.rotation.x = -Math.PI / 2; charco.receiveShadow = true; charco.visible = false; G.add(charco);
  const com = new T.Group(), nucleo = new T.Mesh(new T.SphereGeometry(1, 32, 22), juguete('#ffffff', { roughness: .25, brillo: 1, fuerza: .7, calor: .3 })), halo = new T.Mesh(chispa(), halos().clone()), aro = new T.Mesh(new T.TorusGeometry(1, .06, 10, 60), new T.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })), bl = caramelo(papel('tinta')); let letra = null; com.visible = aro.visible = false; com.add(nucleo); G.add(com, halo, aro); halo.visible = false; nucleo.castShadow = true; M.trae('abc').catch(() => {});
  const splat = mancha().map((g, i) => { const m = new T.Mesh(g, tintaMat2()); m.visible = false; hud.add(m); return m; });
  let tiro = null, sac = -9, fallo = null, tf = -9, burb = 0, aroT = -9, cx = 0, cy = 0, van = 1;
  const enMundo = (px, py, z) => { const u = M.punto(px, py, M.d - z, P); return u; }, base = () => M.amb?.exposicion || 1;
  function impacto(x, y, t) {
    sac = t; aroT = t; aro.position.set(x, y, 2); for (let i = 0; i < 40; i++) { const a = azar(-.5, 3.4), v = azar(2, 7.5); gotas.echa({ x: x + azar(-.3, .3), y: y + azar(-.3, .3), z: azar(1.3, 1.9), vx: Math.cos(a) * v * .8 + .4, vy: Math.sin(a) * v + 1.5, vz: azar(-.6, 2.6), g: 15, r: azar(.07, i % 4 ? .17 : .34), dura: azar(1.1, 2), suelo: .02, estira: .10, c: TINTA[i % TINTA.length] }); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = azar(3, 6); luces.echa({ x, y, z: 2.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: azar(.16, .34), dura: azar(.3, .55), roza: 3, c: i % 2 ? '#ffd23f' : '#ff5fa2' }); } luces.echa({ x, y, z: 2.05, r: 3, dura: .24, c: '#ffd890' });
    malo.animate?.([{ transform: 'none' }, { transform: 'translate(7%,-5%) rotate(7deg)', offset: .22 }, { transform: 'translate(-2%,0) rotate(-3deg)', offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }
  return { encuadre: M => { const [, y] = sitio(rapi, M), w = rapi.offsetWidth, alto = lim(M.H / (w * 94 / 260), 6, 12.5); return { suelo: +lim(1 - (y + w * 229 / 260) / M.H, .05, .5).toFixed(3), alto: +alto.toFixed(2), ojo: +(alto * .56).toFixed(2) }; },
    cuadro(dt, t) {
      if (!M.W) return;
      /* charco bajo Borrón, más pequeño según pierde fuerza, con burbujas de tinta */
      const r = malo.getBoundingClientRect(); enMundo(r.left + r.width / 2, r.bottom, 0); cx = P.x; const v = (parseFloat(vida.style.width) || (vida.style.width === '0%' ? 0 : 100)) / 100, rad = r.width * M.k * .5; van += (v - van) * Math.min(1, dt * 3); charco.visible = r.width > 0 && van > .04; charco.position.set(cx, .025, .05); charco.scale.set(rad * (.45 + .45 * van) * (1 + .03 * Math.sin(t * 2.1)), rad * .62 * (.45 + .45 * van) * (1 + .03 * Math.sin(t * 2.7)), .3);
      if ((burb -= dt) < 0 && charco.visible) { burb = azar(.16, .34); gotas.echa({ x: cx + azar(-.9, .9) * rad, y: .05, z: azar(-.5, .7), vy: azar(.7, 1.5), vx: azar(-.12, .12), r: azar(.045, .11), dura: azar(.8, 1.6), crece: .4, c: TINTA[Math.floor(azar(0, 5))] }); }
      /* la ficha acertada sale convertida en cometa: la misma letra en tinta sobre blanco, con la estela dorada */
      if (!tiro) for (const b of ops.querySelectorAll('.bola:not(.tiro)')) { const an = b.getAnimations().find(suelta); if (!an) continue; const c = papel('sol'), g = M.geos.abc?.['l_' + b.getAttribute('aria-label')]; tiro = { b, an, c, r: b.offsetWidth / 2 * M.k, t: 0 }; b.classList.add('tiro'); if (letra) com.remove(letra); letra = g && new T.Mesh(g, bl); if (letra) com.add(letra); halo.material.uniforms.uC.value.set(c).lerp(col.set('#ffe9a0'), .5); halo.material.uniforms.uF.value = .55; break; }
      if (tiro) {
        const { b, an } = tiro, p = an.effect?.getComputedTiming().progress ?? 1, [px, py] = b.isConnected ? J.centroDe(b) : [0, 0], fin = p >= 1 || !b.isConnected || b.style.visibility === 'hidden', z = .6 + 1.4 * Math.min(1, p * 1.3), u = enMundo(px, py, z), s = p < .4 ? 0 : (p - .4) / .6, x = P.x, y = P.y + Math.sin(s * Math.PI) * .55, e = tiro.r * u / M.k * (1 - .3 * Math.min(1, p * 1.6));
        com.visible = halo.visible = !fin; com.position.set(x, y, z); com.scale.setScalar(e); com.rotation.set(0, 0, -p * TAU * 1.5); if (letra) { letra.position.set(0, 0, .97); letra.scale.setScalar(1.0); } halo.position.set(x, y, z - .3); halo.scale.setScalar(e * (2.9 + .3 * Math.sin(t * 40)));
        if (!fin) { const n = tiro.x === undefined ? 1 : Math.min(6, Math.ceil(Math.hypot(x - tiro.x, y - tiro.y) / (e * .35))); for (let i = 0; i < n; i++) { const f = (i + 1) / n, xx = n > 1 ? tiro.x + (x - tiro.x) * f : x, yy = n > 1 ? tiro.y + (y - tiro.y) * f : y; estela.echa({ x: xx, y: yy, z: z - .3, r: e * 1.12, crece: -.8, dura: .34, c: '#fff3b0', c2: tiro.c }); } luces.echa({ x: x + azar(-.3, .3), y: y + azar(-.3, .3), z: z - .1, vx: azar(-1, 1), vy: azar(-1.4, .6), r: azar(.12, .26), dura: azar(.3, .6), c: Math.random() < .5 ? '#ffe27a' : '#ffffff' }); tiro.x = x; tiro.y = y; }
        else { if (b.isConnected) impacto(tiro.x ?? x, tiro.y ?? y, t); tiro.b = null; tiro = null; ops.querySelectorAll('.tiro').forEach(q => { q.style.visibility = 'hidden'; }); }
      }
      const ea = (t - aroT) / .42; aro.visible = ea >= 0 && ea < 1; if (aro.visible) { aro.scale.setScalar(.4 + 3 * (1 - (1 - ea) ** 3)); aro.material.opacity = 1 - ea; }
      gotas.cuadro(dt); luces.cuadro(dt); estela.cuadro(dt);
      /* golpe de cámara: el fondo da un tirón y todo se enciende un instante */
      const s = t - sac, g = s < .7 ? Math.exp(-6 * s) : 0; M.lente(Math.sin(t * .35) * .18 + g * .9 * Math.cos(s * 46), Math.sin(t * .27) * .06 + g * .55 * Math.sin(s * 58)); if (g || jefe.luz) { M.r.toneMappingExposure = base() * (1 + g * .5); jefe.luz = g > .01; if (!jefe.luz) M.r.toneMappingExposure = base(); }
      /* fallo: Borrón escupe tinta contra el cristal */
      const af = man.getAnimations()[0]; if (af && af !== fallo) { fallo = af; tf = t; } const f = t - tf, D = 4, L = Math.min(M.W, M.H * .8); splat.forEach((m, i) => { const [ax, ay, ar, re] = [[.5, .47, .235, 0], [.22, .28, .12, .07], [.79, .63, .14, .11]][i], h = f - re; m.visible = h > 0 && f < 1.25; if (!m.visible) return; const k = Math.min(1, h / .13), u = M.punto(0, 0, D, P), bx = (r.left + r.width / 2) / M.W, by = (r.top + r.height * .55) / M.H, x = (bx + (ax - bx) * k) * M.W, y = (by + (ay - by) * k) * M.H + sua(f, .5, 1.25) * L * .16; M.punto(x, y, D, P); M.cam.worldToLocal(P); m.position.copy(P); const e = L * ar * u * (k < 1 ? .25 + .85 * k : 1 + .10 * Math.exp(-9 * (h - .13)) * Math.cos((h - .13) * 30)) * (1 - sua(f, 1.0, 1.25)); m.scale.set(e, e * (1 + .22 * sua(f, .5, 1.2)), e * .8); m.rotation.z = i * 1.3; });
    },
    cierra() { M.E.remove(G); M.cam.remove(hud); gotas.o.dispose(); luces.o.dispose(); estela.o.dispose(); if (jefe.luz) { jefe.luz = false; M.r.toneMappingExposure = base(); } },
  };
} };
const tintaMat2 = una(() => { const m = tintaMat().clone(); m.onBeforeCompile = tintaMat().onBeforeCompile; m.customProgramCacheKey = tintaMat().customProgramCacheKey; m.fog = false; return m; });

export const tipos = { cartel, plato, gloton };
export const guiones = [puente, comilon, jefe];
/* lo compartido, de una cosa en una (adelanta.js), y una malla de cada material para tener sus programas */
const comunes = [piezasPuente, maderaMat, alfombraMat, banderaMat, oroMat, rocaMat, rioMat, chispa, sombraMat, halos, velos, platoGeo, platoMat, comunG, mancha, tintaMat, tintaMat2], previa = deUnaEnUna(...comunes), puenteYa = deUnaEnUna(piezasPuente, maderaMat, alfombraMat, rocaMat, rioMat), jefeYa = deUnaEnUna(mancha, tintaMat, tintaMat2);
export const previas = () => [previa], ensaya = () => { const Z = piezasPuente(), g = new T.BoxGeometry(1, 1, 1), l = []; tinta(g, () => C('#fff')); for (const m of new Set([maderaMat(), alfombraMat(), banderaMat(), oroMat(), rocaMat(), rioMat(), sombraMat(), platoMat(), tintaMat(), tintaMat2(), ...Object.values(Z).filter(m => m?.isMaterial)])) l.push(new T.Mesh(g, m)); l.push(new T.InstancedMesh(g, maderaMat(), 1)); return l; };
export const inicia = M => { cartel.M = gloton.M = M; M.alTema.push(() => { unas.forEach(f => f()); for (const p of [previa, puenteYa, jefeYa]) p.olvida(); }); };
