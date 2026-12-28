import { T, mergeGeometries, tinta, C, mez, TAU, porPartes } from '../piezas.js';
import { plastico } from '../modelos.js';
import { caramelo } from '../figuras/letras.js';
import { piezaEstela } from '../figuras/prendas.js';
import { tono, tira, cose } from '../mundos/rosita.js';
/* Los momentos de emoción: regalo, nacimiento, trofeo y final (guion «fiesta», sobre un escenario redondo), la historia, la siesta,
   el probador del taller y «Mi mundo». Las figuras las ponen los espejos; aquí están el escenario, las luces, el confeti y los trozos.
   También la figura «pega»: una pegatina de las del juego recortada con volumen y borde blanco. */
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), A = V3(), B = V3(), O = new T.Object3D(), col = new T.Color(), az = (a, b) => a + Math.random() * (b - a), lima = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TONOS = ['#ffd23f', '#ff5a3c', '#12cdb6', '#8a5bff', '#ff4f9a', '#ffffff', '#2fa8ff'].map(c => C(c));
const rebote = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
/* sitio de una caja en la pantalla sin contar sus animaciones */
const caja = (e, M) => { let x = 0, y = 0; for (let q = e; q && q !== M.caja; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
/* dónde pisa la figura de esa caja: ancla de su tipo sobre un dibujo de vw × vh */
const pisa = (e, M, tipo, vw, vh, ancla) => { const c = caja(e, M), [ax, ay] = M.tipos[tipo]?.ancla || ancla; return { x: c.x + ax / vw * c.w, y: c.y + ay / vw * c.w + (c.h - c.w * vh / vw) / 2, w: c.w }; };
const aPx = (v, M) => { v.project(M.cam); return [(v.x + 1) / 2 * M.W, (1 - v.y) / 2 * M.H]; };

/* ---------- piezas ---------- */
const disco = (r, h, b, y0, c, seg = 72) => { const p = [new T.Vector2(.0001, h)]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push(new T.Vector2(r - b + Math.sin(a) * b, h - b + Math.cos(a) * b)); } p.push(new T.Vector2(r, 0)); const g = new T.LatheGeometry(p.reverse(), seg); g.translate(0, y0, 0); return tinta(g, typeof c === 'function' ? c : () => c); };
const aro = (r, g, y, c, seg = 72) => { const q = new T.TorusGeometry(r, g, 10, seg); q.rotateX(Math.PI / 2); q.translate(0, y, 0); return tinta(q, () => c); };
const bolita = (r, x, y, z, c, w = 16, h = 12, ey = 1) => { const g = new T.SphereGeometry(r, w, h); g.scale(1, ey, 1); g.translate(x, y, z); return tinta(g, typeof c === 'function' ? c : () => c); };
function perfilEstrella(R = 1, r = .56) { const s = new T.Shape(), p = [...Array(10)].map((_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), k = .3; p.forEach(([x, y], i) => { const [ax, ay] = p[(i + 9) % 10], [bx, by] = p[(i + 1) % 10], a = [x + (ax - x) * k, y + (ay - y) * k], b = [x + (bx - x) * k, y + (by - y) * k]; i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(x, y, ...b); }); return s; }
const gorda = (s, h = .22, b = .16, seg = 3, cs = 3) => { const g = new T.ExtrudeGeometry(s, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: cs, bevelOffset: -b * .6 }); g.translate(0, 0, -h / 2); return g; };
const rayo = () => { const s = new T.Shape(); [[.10, 1], [.62, 1], [.26, .28], [.66, .28], [-.34, -1.02], [-.08, -.12], [-.52, -.12]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return gorda(s, .22, .12, 3); };
const nube = () => mergeGeometries([[0, .02, 0, .42], [-.40, -.05, .02, .30], [.42, -.04, 0, .32], [-.17, .12, -.12, .32], [.20, .13, -.10, .30], [.05, -.07, .22, .32], [-.68, -.12, 0, .18], [.72, -.12, 0, .19]].map(([x, y, z, r]) => bolita(r, x, y, z, (p, n) => mez(C('#b9c6ff'), C('#ffffff'), .55 + n.y * .6), 20, 14, .72)));

/* Enjambre: muchos trozos iguales que salen volando, caen y (si tienen suelo) rebotan y se quedan. */
class Enjambre {
  constructor(geo, mat, n, { sombra = false } = {}) { this.o = new T.InstancedMesh(geo, mat, n); this.o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.o.frustumCulled = false; this.o.castShadow = sombra; this.o.receiveShadow = false; this.n = n; this.i = 0; this.q = Array.from({ length: n }, () => ({ v: 0 })); this.limpia(); }
  limpia() { O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < this.n; i++) { this.q[i].v = 0; this.o.setMatrixAt(i, O.matrix); } this.o.instanceMatrix.needsUpdate = true; this.o.visible = false; }
  lanza(x, y, z, vx, vy, vz, { e = .1, v = 2, g = 9, r = .6, c = null, suelo = null, giro = 7, vaiven = 0 } = {}) { const i = this.i = (this.i + 1) % this.n, q = this.q[i]; Object.assign(q, { x, y, z, vx, vy, vz, e, v, v0: v, g, r, suelo, vaiven, f: az(0, 6), a: az(0, 6), b: az(0, 6), c: az(0, 6), wa: az(-giro, giro), wb: az(-giro, giro), wc: az(-giro, giro) }); const k = c || TONOS[Math.floor(Math.random() * TONOS.length)]; this.o.setColorAt(i, k); this.o.instanceColor.needsUpdate = true; this.o.visible = true; }
  cuadro(dt, t) {
    if (!this.o.visible) return; let hay = false;
    this.q.forEach((q, i) => { if (q.v <= 0) return; hay = true; q.v -= dt; const f = 1 - Math.min(1, q.r * dt); q.vy -= q.g * dt; q.vx *= f; q.vy *= f; q.vz *= f; q.x += (q.vx + (q.vaiven && Math.sin(t * 3 + q.f) * q.vaiven)) * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.wa * dt; q.b += q.wb * dt; q.c += q.wc * dt;
      if (q.suelo) { const y = q.suelo(q.x, q.z) + q.e * .3; if (q.y < y && q.vy < 0) { q.y = y; q.vy *= -.42; q.vx *= .6; q.vz *= .6; q.wa *= .45; q.wb *= .45; q.wc *= .45; if (Math.abs(q.vy) < .5) q.vy = 0; } }
      O.position.set(q.x, q.y, q.z); O.rotation.set(q.a, q.b, q.c); O.scale.setScalar(q.v <= 0 ? 0 : q.e * Math.min(1, q.v * 3, (q.v0 - q.v) * 14 + .2)); O.updateMatrix(); this.o.setMatrixAt(i, O.matrix); });
    this.o.instanceMatrix.needsUpdate = true; if (!hay) this.o.visible = false;
  }
}

/* ---------- escenarios (se eligen como un mundo más) ---------- */
const PURPURINA = 'vec2 h2(float i){ return fract(sin(vec2(i * 12.99, i * 78.23)) * 43758.5); }';
const fiestaAmb = { sol: { color: '#fff1da', fuerza: 3.3, dir: [3.4, 8, 7] }, contra: { color: '#ff9be8', fuerza: 2.6, dir: [-5, 4, -6] }, relleno: ['#e6d6ff', '#6a2fd8', .55], niebla: ['#6a35f2', 9, 60], entorno: ['#5a25c8', '#d7b8ff', '#fff2ff', .55], exposicion: 1.02, posSol: [.5, .5], polvo: { color: '#ffe59a', n: 90, tam: 1.2, cae: -.18, deriva: .05, fuerza: .9 }, cieloFunciones: PURPURINA,
  cielo: `float d = length(p), a = atan(p.y, p.x); vec3 c = mix(vec3(.30,.055,.86), vec3(.036,.006,.25), smoothstep(.05, 1.0, d)); c = mix(c, vec3(.60,.07,.62), .45 * smoothstep(.55, 1.2, d) * smoothstep(1., 0., u.y));
    float r1 = smoothstep(-.10, .10, sin(a * 11. + t * .28)), r2 = smoothstep(-.3, .3, sin(a * 7. - t * .19 + 1.)); c += (vec3(.10,.045,.30) + vec3(.20,.09,.04) * uV) * (r1 * .8 + r2 * .35) * exp(-d * .9);
    c += vec3(1.,.48,.16) * exp(-d * (6. - 2.2 * uV)) * (.20 + .62 * uV); c += vec3(1.,.9,.62) * exp(-d * 14.) * uV * .6;
    for (float i = 1.; i < 13.; i++) { vec2 h = h2(i), q = vec2(h.x + .03 * sin(t * .4 + i), fract(h.y + t * (.012 + .012 * h.x))) - u; q.x *= uA; float s = .018 + .040 * h2(i + 40.).x, l = length(q); vec3 k = mod(i, 3.) < 1. ? vec3(1.,.75,.25) : mod(i, 3.) < 2. ? vec3(1.,.35,.75) : vec3(.35,.8,1.); c += k * smoothstep(s, s * .86, l) * (.05 + .06 * smoothstep(s * .5, s, l)) * (.6 + .4 * sin(t + i * 2.)); }
    return c;` };
const tallerAmb = { sol: { color: '#fff3de', fuerza: 3.4, dir: [2.6, 8, 7] }, contra: { color: '#ffb6ee', fuerza: 2.6, dir: [-5, 4, -6] }, relleno: ['#efe6ff', '#8a5bff', .6], niebla: ['#7d4df5', 12, 70], entorno: ['#7a4de0', '#e2ccff', '#ffffff', .55], exposicion: 1.02, posSol: [.5, .8], polvo: { color: '#fff0b8', n: 40, tam: .9, cae: .08, deriva: .1, fuerza: .7 },
  cielo: `float x = u.x * uA; float f = sin(x * 34. + sin(u.y * 5. + x * 3.) * .5), g = .5 + .5 * f; vec3 c = mix(vec3(.13,.035,.50), vec3(.36,.16,.95), g * .75 + .10); c += vec3(.35,.25,.6) * pow(g, 9.) * .45; float d = length(p * vec2(1., 1.15)); c *= .55 + 1.05 * exp(-d * d * 7.); c += vec3(1.,.80,.98) * .52 * smoothstep(.36, .30, d) * (.55 + .45 * g) * .6; c += vec3(1.,.8,.5) * .25 * exp(-d * 5.); return c;` };
/* los mismos escenarios en «Rosita» */
const fiestaRosa = { ...fiestaAmb, contra: { color: '#ffc4ee', fuerza: 2.4, dir: [-5, 4, -6] }, relleno: ['#ffeaf5', '#e85fa8', .55], niebla: ['#e07ac0', 9, 60], entorno: ['#e85fa0', '#ffd6ea', '#fff6fb', .55], polvo: { color: '#ffffff', color2: '#ffb3d6', n: 60, tam: 1.9, cae: -.18, deriva: .05, fuerza: .9, solido: true, forma: 2 },
  cielo: cose(fiestaAmb.cielo, [['vec3(.30,.055,.86)', 'vec3(1.,.36,.62)'], ['vec3(.036,.006,.25)', 'vec3(.40,.12,.56)'], ['vec3(.60,.07,.62)', 'vec3(.62,.20,.80)'], ['vec3(.10,.045,.30)', 'vec3(.16,.13,.13)'], ['vec3(1.,.48,.16)', 'vec3(1.,.55,.42)'], ['vec3(1.,.75,.25)', 'vec3(1.,.85,.70)'], ['vec3(.35,.8,1.)', 'vec3(.75,.60,1.)']]) };
const tallerRosa = { ...tallerAmb, contra: { color: '#ffd0f0', fuerza: 2.4, dir: [-5, 4, -6] }, relleno: ['#fff0f8', '#f07cb8', .6], niebla: ['#ff9cc8', 12, 70], entorno: ['#f080b4', '#ffe0ee', '#ffffff', .55], polvo: { color: '#ffffff', n: 40, tam: .9, cae: .08, deriva: .1, fuerza: .7 },
  cielo: cose(tallerAmb.cielo, [['vec3(.13,.035,.50)', 'vec3(.70,.14,.42)'], ['vec3(.36,.16,.95)', 'vec3(1.,.42,.70)'], ['vec3(.35,.25,.6)', 'vec3(.30,.35,.35)'], ['c *= .55', 'c *= .84']]) };
const vacio = K => K.termina({});

/* las piezas se hacen una vez y se reutilizan; a ratos si se piden con tiempo (motor.js, «antes») */
const obra = porPartes(function* (M) {
  const oro = C(tono('#ffc21c')), bril = o => plastico({ color: '#ffffff', vertexColors: true, roughness: .3, brillo: .9, sombra: false, filo: '#ffffff', fuerza: .4, calor: .12, ...o }); yield;
  const est = perfilEstrella(), estG = gorda(est), estP = gorda(est, .22, .16, 1, 1), bajo = (a, b) => p => mez(C(b), C(a), lima((p.y + 1.6) / 1.3)), g0 = new T.Group(); yield;
  // escenario redondo de tres pisos: la figura pisa en y = 0
  const starsLado = [...Array(18)].map((_, i) => { const a = (i + .5) / 18 * TAU, g = estP.clone(); g.scale(.052, .052, .052); g.rotateY(a); g.translate(Math.sin(a) * 1.155, -.345, Math.cos(a) * 1.155); return tinta(g, () => oro); }); yield;
  const tarima = new T.Mesh(mergeGeometries([disco(.60, .10, .035, -.10, C('#fff6e0')), aro(.60, .020, -.085, oro), disco(.84, .13, .04, -.23, C('#ff4f93')), aro(.845, .020, -.215, oro), disco(1.15, .26, .05, -.49, C(tono('#7a3dff'))), aro(1.15, .028, -.245, oro), aro(1.15, .028, -.475, oro), disco(1.05, 2.2, .04, -2.68, bajo(tono('#5522d6'), tono('#2a0f86'))), ...starsLado].map(q => q.index ? q.toNonIndexed() : q)), bril()); yield;
  const focos = new T.InstancedMesh(new T.SphereGeometry(.031, 10, 6), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), 60); focos.instanceColor = new T.InstancedBufferAttribute(new Float32Array(180).fill(1), 3); focos.frustumCulled = false; yield;
  for (let i = 0; i < 60; i++) { const f = i < 36, a = f ? (i + .5) / 36 * TAU : (i - 36 + .5) / 24 * TAU, r = f ? 1.155 : .85; O.position.set(Math.sin(a) * r, f ? -.425 : -.155, Math.cos(a) * r); O.rotation.set(0, 0, 0); O.scale.setScalar(f ? 1.05 : .8); O.updateMatrix(); focos.setMatrixAt(i, O.matrix); } yield;
  const palos = []; for (let i = 0; i < 74; i++) { const a = i / 74 * TAU * 5 + az(-.1, .1), n = i / 74, g = new T.CapsuleGeometry(.014, az(.24, .4), 3, 6); g.rotateZ(Math.PI / 2 + az(-.28, .28)); g.rotateX(az(-.2, .2)); g.rotateY(a + az(-.35, .35)); const r = .37 + .07 * Math.sin(n * Math.PI) + az(-.025, .025); g.translate(Math.sin(a) * r, .015 + n * .10, Math.cos(a) * r); const c = mez(C(tono('#b9702a')), C(tono('#ffd27a')), Math.random()); palos.push(tinta(g, () => c)); } yield;
  const paja = tinta(new T.TorusGeometry(.37, .085, 10, 40).rotateX(Math.PI / 2).translate(0, .05, 0), (p, n) => mez(C(tono('#9a5a20')), C(tono('#e8a84a')), .5 + n.y * .5)), nido = new T.Mesh(mergeGeometries([paja, ...palos].map(q => q.index ? q.toNonIndexed() : q)), bril({ roughness: .7, brillo: 0 })); yield;
  g0.add(tarima, focos, nido); for (const m of [tarima, nido]) m.castShadow = m.receiveShadow = true;
  // estrellas gordas que flotan alrededor
  const flotan = new T.InstancedMesh(estG, plastico({ color: '#ffffff', roughness: .25, brillo: 1, sombra: false, filo: '#ffffff', fuerza: .6, calor: .35 }), 14); flotan.frustumCulled = false; flotan.instanceColor = new T.InstancedBufferAttribute(new Float32Array(42).fill(1), 3); [...Array(14)].forEach((_, i) => flotan.setColorAt(i, [C('#ffc91f'), C('#ff5fa2'), C('#ffc91f'), C('#35d6ff'), C('#ffc91f'), C('#ff8a2b')][i % 6])); yield;
  // confeti, chispas, rayitos y cáscara
  const cinta = new T.PlaneGeometry(1, .56, 4, 1), cp = cinta.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, .22 * Math.cos(cp.getX(i) * 3)); cinta.computeVertexNormals(); yield;
  const suelto = o => new T.MeshStandardMaterial({ color: '#ffffff', roughness: .35, side: T.DoubleSide, emissive: '#3a2060', emissiveIntensity: .25, ...o }), confeti = new Enjambre(cinta, suelto(), 170), chispas = new Enjambre(estP, plastico({ color: '#ffffff', roughness: .3, brillo: .8, sombra: false, filo: '#ffffff', fuerza: .6, calor: .5 }), 70), rayos = new Enjambre(rayo(), plastico({ color: '#ffc91f', roughness: .25, brillo: 1, sombra: false, filo: '#fff3b0', fuerza: .7, calor: .4 }), 26, { sombra: true }); yield;
  const casG = r => { const g = new T.SphereGeometry(r, 5, 4, 0, 1.1, .95, 1.0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.floor(i / 6), b = i % 6, k = (a === 0 || a === 4 || b === 0 || b === 5) && (a + b) % 2 ? .16 : 0; A.fromBufferAttribute(p, i); B.set(Math.cos(.55 + Math.PI) * -1, 0, Math.sin(.55)).normalize(); A.lerp(B.multiplyScalar(r), k); p.setXYZ(i, A.x - .72, A.y, A.z - .45); } g.computeVertexNormals(); return g; }; yield;
  const casco = new Enjambre(casG(1), plastico({ color: '#ffffff', roughness: .35, brillo: .7, sombra: false, filo: '#ffffff', fuerza: .5, calor: .2, side: T.DoubleSide }), 34, { sombra: true }), dentroC = new T.InstancedMesh(casG(.95), new T.MeshStandardMaterial({ color: '#fff6e2', roughness: .6, side: T.DoubleSide }), 34); dentroC.instanceMatrix = casco.o.instanceMatrix; dentroC.frustumCulled = false; yield;
  // destello y haz de luz
  const luz = f => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uE: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; uniform float uE, uT; void main(){ ${f} }` }); yield;
  const flash = new T.Mesh(new T.PlaneGeometry(1, 1), luz('vec2 p = u * 2. - 1.; float d = length(p), a = atan(p.y, p.x), q = 1. - uE, r = .16 + .80 * (1. - q * q * q); float l = smoothstep(.07, 0., abs(d - r)) * q * q * .55 + exp(-d * (7. + 8. * uE)) * q * 1.3 + pow(.5 + .5 * sin(a * 9. + 1.), 6.) * exp(-d * 3.6) * q * .6; gl_FragColor = vec4(vec3(1., .86, .55) * l * smoothstep(1., .85, d), 1.);')); flash.renderOrder = 6; flash.material.depthTest = false; flash.visible = false; yield;
  const haz = new T.Mesh(new T.CylinderGeometry(.62, .26, 1, 32, 1, true, Math.PI / 2, Math.PI).translate(0, .5, 0), luz('float s = .55 + .45 * sin(u.x * 44. + uT * 1.4) * sin(u.x * 25. - uT); gl_FragColor = vec4(mix(vec3(1., .62, .20), vec3(1., .90, .55), 1. - u.y) * pow(max(0., 1. - u.y), 1.5) * s * uE, 1.);')); haz.renderOrder = 5; haz.visible = false; yield;
  // gradas del coro final: escalones redondeados
  const paso = new T.ExtrudeGeometry((() => { const s = new T.Shape(), a = .5, b = .5, r = .08; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; })(), { depth: 1, bevelEnabled: false, curveSegments: 5 }).rotateX(Math.PI / 2).translate(0, 0, 0); yield;
  // probador: peana con luces y arco de bombillas
  const peana = new T.Mesh(mergeGeometries([disco(1.18, .10, .04, -.10, C('#fff0cf')), aro(1.18, .03, -.075, oro), disco(1.34, .22, .05, -.32, C('#ff4f93')), aro(1.34, .03, -.30, oro)].map(q => q.toNonIndexed())), bril()), marcas = new T.Mesh(mergeGeometries([...Array(8)].map((_, i) => { const a = i / 8 * TAU, g = estP.clone(); g.scale(.11, .11, .03); g.rotateX(-Math.PI / 2); g.rotateY(a); g.translate(Math.sin(a) * .95, .004, Math.cos(a) * .95); return tinta(g, () => i % 2 ? C('#8a5bff') : C('#ffb81c')); })), bril()), piso = new T.Mesh(disco(9, .3, .05, -.62, p => mez(C(tono('#8a55ff')), C(tono('#4a1fc0')), lima(Math.hypot(p.x, p.z) / 7)), 64), bril({ roughness: .42, brillo: .4 })); for (const m of [peana, marcas, piso]) m.receiveShadow = true; peana.castShadow = true; yield;
  const arcoG = [], N = 40; { const cv = new T.CatmullRomCurve3([[-1.75, -.4], [-1.78, .9], [-1.62, 1.75], [-1.1, 2.45], [0, 2.78], [1.1, 2.45], [1.62, 1.75], [1.78, .9], [1.75, -.4]].map(([x, y]) => V3(x, y, 0))); arcoG.push(tinta(new T.TubeGeometry(cv, 60, .13, 14), () => C(tono('#ffc21c'))), tinta(new T.TubeGeometry(cv, 60, .085, 12).translate(0, 0, .075), () => C('#ff5fa2'))); arcoG.cv = cv; const e = estG.clone(); e.scale(.34, .34, .34); e.translate(0, 2.86, .1); arcoG.push(tinta(e, () => C('#ffd23f'))); } yield;
  const arco = new T.Mesh(mergeGeometries(arcoG.map(q => { const g = q.index ? q.toNonIndexed() : q; return g; })), bril()); arco.castShadow = true; const bomb = new T.InstancedMesh(new T.SphereGeometry(.058, 12, 10), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), 27); bomb.instanceColor = new T.InstancedBufferAttribute(new Float32Array(81).fill(1), 3); bomb.frustumCulled = false; for (let i = 0; i < 27; i++) { arcoG.cv.getPointAt((i + .5) / 27, O.position); O.position.z = .17; O.scale.setScalar(1); O.rotation.set(0, 0, 0); O.updateMatrix(); bomb.setMatrixAt(i, O.matrix); } yield;
  const lecho = new T.Mesh(nube(), bril({ roughness: .75, brillo: 0 })); lecho.castShadow = lecho.receiveShadow = true;
  return { g0, tarima, focos, nido, flotan, confeti, chispas, rayos, casco, dentroC, flash, haz, paso, peana, marcas, piso, arco, bomb, lecho, estG };
}), piezas = M => obra.ya(M);
const luces = (o, t, n, vel = 5) => { for (let i = 0; i < n; i++) { const e = Math.pow(.5 + .5 * Math.sin(t * vel - i * Math.PI * 2 / 3), 2); o.setColorAt(i, col.setRGB(1, .50 + .42 * e, .10 + .62 * e).multiplyScalar(.75 + .45 * e)); } o.instanceColor.needsUpdate = true; };

/* ---------- fiesta: regalo, nacimiento, trofeo y final ---------- */
let abierta = null, guardado = 0; // la fiesta que está en pantalla: recibe el confeti y las chispas del juego
const coloresHuevo = id => { const s = J.originales?.huevo?.(id, 0) || '', l = [...new Set([...s.matchAll(/(?:fill|stop-color)="(#[0-9a-f]{6})"/gi)].map(m => m[1]))].filter(c => { const q = C(c).getHSL({}); return q.l > .16 && q.s > .25; }); return (l.length ? l : ['#ffd23f', '#ff8a5a']).slice(0, 3).map(c => C(c)); };
const antes = () => [obra], fiesta = { sel: '.premio', antes, suMundo: 'fiesta', crea(el, M) {
  const m = piezas(M), G = new T.Group(), uno = q => el.querySelector(q), nace = el.classList.contains('nace'), trofeo = el.classList.contains('trofeo'), fin = el.classList.contains('fin'), foco = V3(), S = { U: 3, x: 0, y: 0 }; let W = 0, H = 0, t0 = M.t, ya = false, golpe = 0, luzV = 0, quiereL = fin ? .3 : trofeo ? .75 : .06, eFlash = 9, sitios = [], gradas = [], cola = 0, yaR = 0, idHuevo = '', zBebe = 0;
  G.add(m.g0, m.flotan, m.confeti.o, m.chispas.o, m.rayos.o, m.casco.o, m.dentroC, m.flash, m.haz); M.E.add(G); m.nido.visible = nace; m.haz.visible = m.flash.visible = false; for (const q of [m.confeti, m.chispas, m.rayos, m.casco]) q.limpia(); m.g0.visible = false;
  const nivel = (x, z) => { const r = Math.hypot(x - S.x, z) / S.U; return S.y + S.U * (r < .6 ? 0 : r < .84 ? -.1 : r < 1.15 ? -.23 : -9); };
  const mide = () => {
    W = M.W; H = M.H; const nom = uno('.nombre-d'), base = uno(nace ? '.nido' : '.podio'), aLado = H < 500 && W > H; // el nombre va debajo de la figura (en el móvil tumbado, a un lado)
    if (nom && base) { base.style.top = '0px'; const letra = parseFloat(getComputedStyle(nom).fontSize), n = caja(nom, M), q = caja(base, M), sobra = q.y + q.h * (nace ? 1.09 : 1.0) - (n.y + n.h - letra * 1.16); if (!aLado && sobra > 0) base.style.top = -Math.min(sobra, q.y + q.h - q.w * (nace ? 1.62 : 1) - 52) + 'px'; }
    const F = fin ? pisa(uno('.podio'), M, '', 100, 0, [50, 0]) : null, f = fin ? { ...F, y: caja(uno('.podio'), M).y + caja(uno('.podio'), M).h, w: F.w * .86 } : nace ? pisa(uno('.huevo-g'), M, 'huevo', 160, 190, [80, 182]) : trofeo ? pisa(uno('.copa'), M, 'trofeo', 160, 160, [80, 150]) : pisa(uno('.caja'), M, 'regalo', 200, 200, [100, 184]); if (!f.w) { W = 0; return; }
    let u = M.punto(f.x, f.y, M.d, A); S.U = f.w * u * (nace ? 1.12 : trofeo ? .92 : 1);
    if (fin) { const [, y] = aPx(B.set(A.x, A.y, .3 * S.U), M), sobra = y - (H - (aLado ? 30 : W > H && H < 620 ? 104 : 128)); if (sobra > 0) u = M.punto(f.x, f.y - sobra, M.d, A); } // que el botón no les tape los pies
    S.x = A.x; S.y = A.y; m.g0.position.copy(A); m.g0.scale.setScalar(S.U); m.g0.visible = true;
    foco.set(S.x, S.y + S.U * (nace ? .5 : .46), 0); B.copy(foco); const [px, py] = aPx(B, M); S.px = px; S.py = py; const q = M.ci.material.uniforms?.uS; if (q && M.nMundo === 'fiesta') q.value.set(px / W, 1 - py / H);
    const cn0 = nom && !aLado ? caja(nom, M) : null, tope = cn0 ? cn0.y + cn0.h - parseFloat(getComputedStyle(nom).fontSize) * 1.02 : uno('.trio') && H > W ? caja(uno('.trio'), M).y + 6 : H - 14; // las pegatinas no tapan a quien lo celebra
    // los que acompañan pisan en el escalón de abajo, delante
    const pon = (e, x, z, vw, vh, an) => { if (!e) return; const s = e.querySelector('svg'), w = e.offsetWidth, c = w * an[0] / vw, U = S.U; let a, b; for (;; z -= .06) { let X = S.x + Math.sign(x) * Math.sqrt(1 - z * z) * Math.abs(x) * 1.42 * U; [a] = aPx(B.set(X, S.y, z * U), M); X += (lima(a, c + 4, W - w + c - 4) - a) * u * (M.d - z * U) / M.d; const r = Math.hypot(X - S.x, z * U) / U; [a, b] = aPx(B.set(X, S.y - U * (r < .64 ? 0 : r < .88 ? .10 : .23), z * U), M); if (b < tope || z < .1) break; } e.style.left = a - c + 'px'; e.style.top = b - w * an[1] / vw + 'px'; if (s) s.dataset.z = (z * S.U).toFixed(2); };
    const rap = M.tipos.rapi?.ancla || [133, 229]; pon(uno('.rapi-lado'), -.74, .72, 260, 240, rap); if (nace) { const b = uno('.bebe'), w = b.offsetWidth, [, ay] = M.tipos.dino?.ancla || [100, 188], z = .50; B.set(S.x, S.y, z * S.U); const [, py] = aPx(B, M), cn = caja(b.parentElement, M); b.style.bottom = cn.y + cn.h - py - w * (200 - ay) / 200 + 'px'; zBebe = (z * S.U).toFixed(2); } if (fin) for (const [q, tipo, vw, vh, x, z] of [['.rapi-p', 'rapi', 260, 240, -.33, .14], ['.v-borron', 'borron', 300, 300, .32, .26]]) { const e = uno(q), s = e.querySelector('svg'), p = pisa(e, M, tipo, vw, vh, [vw / 2, vh * .95]), [px, py] = aPx(B.set(S.x + x * S.U, S.y, z * S.U), M); e.style.translate = `${px - p.x}px ${py - p.y}px`; if (s) s.dataset.z = (z * S.U).toFixed(2); } // los dos, bien plantados en el podio
    if (trofeo) pon(uno('.rapi-p'), -.70, .74, 260, 240, rap); // a la izquierda siempre: a la derecha, en el móvil tumbado, el botón le tapaba lo que estrena
    // estrellas alrededor, sin tapar la figura
    const fr = x => x - Math.floor(x), lado = Math.min(W, H), hb = Math.min(W * .40, S.U / u * .60); sitios = [...Array(14)].map((_, i) => { const l = i % 2 ? 1 : -1, j = i >> 1, z = -2 - i * 37 % 5, y = H * (.13 + .68 * (j + (l > 0 ? .8 : .3)) / 7), x = W / 2 + l * (hb + 14 + fr(j * .618 + l * .2 + .3) * Math.max(W * .06, Math.min(lado * .55, W / 2 - hb - 30))), s = M.punto(x, y, M.d - z, A); return { p: A.clone(), e: lado * (.028 + .030 * fr(i * .43)) * s, f: i * 1.7 }; });
    gradas.forEach(g => G.remove(g)); gradas = []; if (fin) { const c = uno('.coro'), cc = caja(c, M), f = cc.h / 3; [0, 1, 2].forEach(i => { const z = -3.4 + i * .5, s = M.punto(cc.x + cc.w / 2, cc.y + f * (i + 1) - 3, M.d - z, A), w = (cc.w + 18 + i * 10) * s; for (const [mt, y, h, p] of [[gradaMat[i], 0, f * s * (i > 1 ? 1.15 : 1), 1.1], [gradaMat[3], -.035, .07, 1.16], ...(i > 1 ? [[gradaMat[3], -f * s * 1.08, .09, 1.16]] : [])]) { const g = new T.Mesh(m.paso, mt); g.position.set(A.x, A.y + y, z); g.scale.set(w + (p > 1.1 ? .05 : 0), h, p); g.receiveShadow = true; G.add(g); gradas.push(g); } if (i > 1) for (let k = 0; k < 11; k++) { const g = new T.Mesh(m.estG, gradaMat[3]), e = f * s * .24; g.position.set(A.x + ((k + .5) / 11 - .5) * w * .97, A.y - f * s * .58, z + .58); g.scale.set(e, e, e * .7); G.add(g); gradas.push(g); } }); }
  };
  const estalla = () => { eFlash = 0; golpe = 1; luzV = fin ? .7 : 1.5; quiereL = fin ? .32 : .85; };
  const f = { mundo: 'fiesta', encuadre: { suelo: .2, sombra: 8 }, mide: () => { W = 0; },
    confeti(n = 110) { // dos cañones a los lados y lluvia desde arriba
      const k = J.quieto ? .25 : Math.min(1, n / 110) * .8, a = M.W * M.k / 2, b = M.enc.alto; for (let i = 0; i < 110 * k; i++) { const l = i % 2 ? 1 : -1; if (i % 5 < 3) m.confeti.lanza(l * a * 1.05, S.y - .3, az(-1.5, 2.5), -l * az(.4, 1) * a * 1.7, az(6, 12.5) * b / 10, az(-1, 1.4), { e: az(.13, .24) * b / 10, v: az(2.6, 4.6), g: 5.2, r: .9, giro: 9, vaiven: .8 }); else m.confeti.lanza(az(-a, a), b * (1 - M.enc.suelo) + az(0, 3), az(-3, 2.5), 0, az(-2, 0), 0, { e: az(.13, .24) * b / 10, v: az(3, 5), g: 2.6, r: 1.1, giro: 7, vaiven: 1 }); } },
    chispas(x, y, { n = 16, vel = 320, colores } = {}) { const u = M.punto(x, y, M.d - 1.4, A), c = colores?.map(q => C(q)); n = Math.min(26, J.quieto ? n / 3 : n); for (let i = 0; i < n; i++) { const a = az(0, TAU), v = az(.35, 1) * vel * u * 1.15; m.chispas.lanza(A.x, A.y, A.z, Math.cos(a) * v, Math.sin(a) * v + 1.6, az(-1, 1.6), { e: az(.07, .15) * M.enc.alto / 10, v: az(.5, 1), g: 8, r: 1.4, c: c ? c[i % c.length] : null }); } golpe = Math.max(golpe, .7); luzV = Math.max(luzV, .45); },
    cuadro(dt, t) {
      if (W !== M.W || H !== M.H) mide(); if (!W) return; const e = t - t0; golpe *= Math.exp(-dt * 7);
      if (guardado && e > .15) { f.confeti(guardado); guardado = 0; }
      if (!ya && (trofeo || fin ? e > .15 : uno(nace ? '.huevo-g.roto' : '.caja.abierta'))) { ya = true; estalla(); yaR = t; const b = M.enc.alto / 10;
        if (nace) { const c = coloresHuevo(idHuevo); for (let i = 0; i < 34; i++) { const a = az(0, TAU), h = az(-.3, .45), v = az(2, 5.4) * b; m.casco.lanza(S.x + Math.cos(a) * .18 * S.U, foco.y + h * S.U * .7, Math.sin(a) * .18 * S.U, Math.cos(a) * v, az(2.5, 8) * b, Math.sin(a) * v * .8 + .8, { e: az(.13, .30) * S.U / 2.9, v: i < 16 ? 1e4 : az(1.6, 2.6), g: 15 * b, r: .25, c: c[i % c.length], suelo: nivel, giro: 9 }); } }
        else if (uno('.monton')) for (let i = 0; i < 20; i++) { const a = az(0, TAU), v = az(.6, 2.7) * b; m.rayos.lanza(S.x + az(-.2, .2), S.y + S.U * .6, az(-.3, .6), Math.cos(a) * v, az(6, 10.5) * b, Math.sin(a) * v * .7 + .5, { e: az(.16, .27) * b, v: 1e4, g: 13 * b, r: .2, suelo: nivel, giro: 6 }); } }
      if (ya && !nace) { for (const d of el.querySelectorAll('.dentro [data-f3], .trio [data-f3]')) if (!d.dataset.z) d.dataset.z = (S.U * (d.closest('.trio') ? 1.25 : .32)).toFixed(2); } if (nace && ya) { const s = uno('.bebe svg'); if (s && s.dataset.z !== zBebe) s.dataset.z = zBebe; } if (nace && !ya) { const s = uno('.huevo-g svg'); if (s?.dataset.par) { idHuevo = s.dataset.par.split('|')[0]; quiereL = .08 + .16 * +s.dataset.par.split('|')[1]; } }
      if (ya && fin && t - cola > 2.2) { cola = t; f.confeti(60); }
      luzV += (quiereL + .05 * Math.sin(t * 2.4) - luzV) * Math.min(1, dt * 3); const q = M.ci.material.uniforms?.uV; if (q && M.nMundo === 'fiesta') { q.value = luzV; M.ci.material.uniforms.uS.value.set(S.px / W, 1 - S.py / H); }
      const k = rebote(e / .55), z = golpe * Math.sin(t * 34) * .05; m.g0.scale.set(S.U * k * (1 + z * .5), S.U * k * (1 - z), S.U * k * (1 + z * .5)); m.nido.scale.set(1, 1, 1); luces(m.focos, t, 60, 5 + 7 * lima(luzV));
      sitios.forEach((s, i) => { O.position.copy(s.p); O.position.y += Math.sin(t * 1.1 + s.f) * .16; O.rotation.set(.25 * Math.sin(t * .9 + s.f), Math.sin(t * .7 + s.f) * .9 + (ya ? TAU * rebote((t - yaR) / 1.4) : 0), .25 * Math.sin(t * .8 + s.f * 2)); O.scale.setScalar(Math.max(.001, s.e * rebote((e - .1 - i * .04) / .5) * (1 + .10 * Math.sin(t * 2 + s.f)))); O.updateMatrix(); m.flotan.setMatrixAt(i, O.matrix); }); m.flotan.instanceMatrix.needsUpdate = true;
      eFlash += dt / .85; m.flash.visible = eFlash < 1; if (m.flash.visible) { m.flash.material.uniforms.uE.value = eFlash; m.flash.position.set(foco.x, foco.y, 1.2); m.flash.scale.setScalar(S.U * 2.7); }
      m.haz.visible = ya && !nace && !trofeo && !fin; if (m.haz.visible) { m.haz.position.set(S.x, S.y + S.U * .40, -.05); m.haz.scale.set(S.U, S.U * 1.5 * rebote((t - yaR) / .4), S.U); m.haz.material.uniforms.uT.value = t; m.haz.material.uniforms.uE.value = .55 + .1 * Math.sin(t * 3); }
      for (const s of [m.confeti, m.chispas, m.rayos, m.casco]) s.cuadro(dt, t); m.dentroC.visible = m.casco.o.visible;
      if (trofeo) { const x = M.espejoDe(uno('.copa svg')); if (x && !x.gira) x.o.rotation.y = t * .9; }
    },
    cierra() { M.E.remove(G); G.remove(...G.children); if (abierta === f) abierta = null; },
  };
  if (fin) uno('.coro')?.querySelectorAll('svg[data-f3]').forEach(s => fotoDe(M, s)); return abierta = f;
} };
const GRADAS = ['#5b2be0', '#7a45ff', '#ff5fa2', '#ffc21c'], gradaMat = GRADAS.map(c => plastico({ color: c, roughness: .4, sombra: false, filo: '#e2ccff', fuerza: .7 }));
/* foto fija de una figura dentro de su hueco, por si el archivo de la foto no está */
const fotoDe = (M, s) => { const im = s.querySelector('image'), par = s.dataset.par || ''; if (!im || !M.tipos[s.dataset.f3] || s.dataset.mia === par) return; s.dataset.mia = par; const pon = () => M.foto(s.dataset.f3, par, 320).then(u => { if (u) { im.setAttribute('href', u); im.dataset.fija = ''; } }), u = im.getAttribute('href'); if (!u) pon(); else if (!u.startsWith('data:')) { const q = new Image(); q.onerror = pon; q.src = u; } };

/* ---------- historia: las letras llegan bailando y Borrón se las traga ---------- */
const historia = { sel: '.vineta', crea(el, M) {
  const G = new T.Group(), ls = []; let vivo = true, t0 = 0, tr = 0; M.E.add(G); const cont = el.querySelector('.v-letras'), is = [...cont.querySelectorAll('i')];
  M.trae('abc').then(() => { if (!vivo) return; is.forEach((e, i) => { const g = M.geos.abc['l_' + e.dataset.l]; if (!g) return; const o = new T.Mesh(g, caramelo(getComputedStyle(e).getPropertyValue('--c').trim())); o.castShadow = false; G.add(o); ls.push({ o, e, i }); }); t0 = M.t; el.classList.add('letras3d'); });
  const boca = V3();
  return { cuadro(dt, t) {
    if (!ls.length) return; if (!tr && el.classList.contains('traga')) tr = t; const b = el.querySelector('.v-borron').getBoundingClientRect(), D = M.d - 1.6; M.punto(b.left + b.width * .46, b.top + b.height * .56, D, boca);
    for (const { o, e, i } of ls) { const c = caja(e, M), u = M.punto(lima(c.x + c.w / 2, c.w * .8, M.W - c.w * .8), c.y + c.h / 2, D, A), z = c.w * u * 1.12, l = lima((t - t0 - i * .07) / .9), k = 1 - Math.pow(1 - l, 3), x = tr ? lima((t - tr - i * .10) / .95) : 0, s = x * x * (3 - 2 * x), g = i * 1.7;
      A.x += (1 - k) * Math.cos(g) * 7; A.y += (1 - k) * (4 + 2 * Math.sin(g)) + Math.sin(t * 2 + g) * .12; if (x) { const a = s * 7 + g, r = Math.sin(s * Math.PI) * .9; A.lerp(boca, s); A.x += Math.cos(a) * r; A.y += Math.sin(a) * r * .8; }
      o.position.copy(A); o.scale.setScalar(Math.max(.001, z * rebote(l * 1.2) * (x > .8 ? (1 - x) / .2 : 1))); o.rotation.set(.12 * Math.sin(t * 1.3 + g), .45 * Math.sin(t * 1.1 + g) + (1 - k) * 6 + s * 9, .16 * Math.sin(t * 1.5 + g) + s * 5); o.visible = x < 1; }
  }, cierra() { vivo = false; M.E.remove(G); } };
} };

/* ---------- siesta: Rapi duerme en una nube ---------- */
const siesta = { sel: '.siesta', antes, crea(el, M) {
  const m = piezas(M), G = new T.Group(), cama = m.lecho; G.add(cama); M.E.add(G); el.classList.add('siesta3d');
  return { cuadro(dt, t) {
    const c = pisa(el.firstElementChild, M, 'rapi', 260, 240, [133, 229]), u = M.punto(c.x, c.y, M.d, A), U = c.w * u; cama.position.set(A.x + U * .0, A.y - U * .13 + Math.sin(t * .9) * .03, -.05); cama.scale.set(U * .74, U * .5 * (1 + .03 * Math.sin(t * 1.8)), U * .62);
  }, cierra() { M.E.remove(G); G.remove(cama); } };
} };

/* ---------- taller: Rapi en su peana, que gira (y se puede girar con el dedo) ---------- */
const taller = { sel: '.taller', antes, suMundo: 'taller', crea(el, M) {
  const m = piezas(M), G = new T.Group(), peana = new T.Group(), yo = new T.Group(), mod = el.querySelector('.modelo'), hueco = el.querySelector('.rapi-t'), est = el.querySelector('.estela-t'); let fig = null, clave = '', par = '', W = 0, H = 0, giro = .65, vel = .5, dedo = null, U = 1, info = { op: 1, w: 1, h: 1, esc: 1, izq: false, t: 0 }, t0 = M.t, brinco = -9, estelas = [], eId = '';
  peana.add(m.peana, m.marcas); G.add(peana, m.piso, m.arco, m.bomb, yo); M.E.add(G); el.classList.add('en3d');
  const quita = () => { if (fig) { yo.remove(fig.o); fig.suelta?.(); fig = null; } };
  const viste = async p => { par = p; const d = M.tipos.rapi, k = d.clave?.(p) ?? ''; if (fig && k === clave) { fig.cambia?.(p); brinco = M.t; return; } try { await d.trae?.(p); } catch { return; } if (par !== p || !el.isConnected) return; const n = d.crea(p, M); n.cambia?.(p, true); const habia = !!fig; quita(); fig = n; clave = k; yo.add(fig.o); fig.o.traverse(q => { if (q.isMesh) q.castShadow = !q.userData.som; }); if (habia) brinco = M.t; };
  const ponEstela = async id => { eId = id; const l = await piezaEstela(id).catch(() => null); if (!l || eId !== id || !el.isConnected) return; estelas.forEach(o => G.remove(o)); estelas = [...Array(5)].map((_, i) => { const o = new T.Group(), q = new T.Mesh(l.geo, l.mats[i % l.mats.length]); q.scale.setScalar(l.e); q.position.y = l.y; q.castShadow = id !== 'burbujas'; o.add(q); G.add(o); return o; }); };
  const baja = e => { dedo = { id: e.pointerId, x: e.clientX }; }, mueve = e => { if (dedo?.id !== e.pointerId) return; const d = (e.clientX - dedo.x) * .012; dedo.x = e.clientX; giro += d; vel = lima(d / Math.max(.008, M.dt), -9, 9); }, sube = e => { if (dedo?.id === e.pointerId) dedo = null; };
  mod.addEventListener('pointerdown', baja); addEventListener('pointermove', mueve); addEventListener('pointerup', sube); addEventListener('pointercancel', sube);
  const mide = () => { W = M.W; H = M.H; const c = pisa(hueco, M, 'rapi', 260, 240, [133, 229]), mc = caja(mod, M), u = M.punto(mc.x + mc.w / 2, c.y, M.d, A); U = c.w * u * 94 / 260; for (const g of [peana, m.piso, m.arco, m.bomb, yo]) { g.position.copy(A); g.scale.setScalar(U); } for (const g of [m.arco, m.bomb]) { g.position.z = -1.35 * U; if (H > W) g.scale.set(U * .92, U * .80, U); } const s = M.ci.material.uniforms?.uS; if (s && M.nMundo === 'taller') s.value.set((mc.x + mc.w / 2) / W, 1 - (c.y - c.w * .42) / H); };
  return { mundo: 'taller', encuadre: M => ({ suelo: M.H > M.W ? .68 : .22, sombra: 6, ojo: M.H > M.W ? 5 : 4 }), mide: () => { W = 0; }, cuadro(dt, t) {
    if (W !== M.W || H !== M.H) mide(); const s = hueco.querySelector('svg[data-f3=rapi]'); if (s && s.dataset.par !== par) viste(s.dataset.par); if (J.E.puesto.estela !== eId) ponEstela(J.E.puesto.estela);
    if (!dedo) { vel += (.78 - .55 * Math.cos(giro - .35) - vel) * Math.min(1, dt * 1.6); giro += vel * dt; } peana.rotation.y = giro; const b = lima((t - brinco) / .6), h = 4 * b * (1 - b); if (hueco.classList.contains('brinca') && t - brinco > .6) brinco = t; yo.position.y = peana.position.y + h * .45 * U; yo.rotation.y = giro + b * b * (3 - 2 * b) * TAU * (brinco > 0 ? 1 : 0);
    if (fig) { info.t = t - t0; fig.cuadro?.(dt, t, info, null); fig.o.rotation.y = 0; } luces(m.bomb, t, 27, 4);
    estelas.forEach((o, i) => { const a = -t * 1.1 + i * TAU / 5; o.position.set(peana.position.x + Math.sin(a) * 1.42 * U, peana.position.y + (.28 + .14 * Math.sin(t * 2.2 + i * 2)) * U, Math.cos(a) * 1.25 * U); o.scale.setScalar(U * (.40 + .07 * Math.sin(t * 3 + i))); o.rotation.set(0, .3 * Math.sin(t * 1.4 + i), .16 * Math.sin(t * 1.9 + i)); });
  }, cierra() { quita(); estelas = []; eId = 'x'; M.E.remove(G); G.remove(...G.children); peana.remove(...peana.children); removeEventListener('pointermove', mueve); removeEventListener('pointerup', sube); removeEventListener('pointercancel', sube); } };
} };

/* ---------- Mi mundo: lo que se pone abajo pisa el suelo; los dinos que se quedan arriba, en una nube ---------- */
const VIVOS = 9, miMundo = { sel: '.p-mundo', antes, crea(el, M) {
  const m = piezas(M), nubes = new T.InstancedMesh(m.lecho.geometry, m.lecho.material, VIVOS); nubes.castShadow = true; nubes.frustumCulled = false; nubes.count = 0; M.E.add(nubes); const tab = el.querySelector('.tablero'); let toca = 0; const puestos = new Set(), vistos = new WeakSet(), delante = si => m => { m.polygonOffset = si; m.polygonOffsetUnits = si ? -200000 : 0; };
  return { encuadre: M => ({ suelo: M.H < 500 ? .46 : .40, alto: M.H > M.W ? 10 : 7.4, ojo: M.H > M.W ? 7.4 : 5.4, sombra: 9 }), mide() { toca = 0; }, cuadro(dt, t) {
    const l = [...tab.children]; if ((toca -= dt) < 0) { toca = .25; l.forEach((e, i) => { const viejo = i < l.length - VIVOS; if (viejo !== e.hasAttribute('data-suyo')) e.toggleAttribute('data-suyo', viejo); if (viejo) { const s = e.querySelector('svg[data-f3]'); if (s) fotoDe(M, s); } }); const a = document.querySelector('body > .arrastra svg[data-f3]'); if (a) fotoDe(M, a); }
    const a = document.querySelector('body > .arrastra svg[data-f3]'); if (a && !a.dataset.mia) fotoDe(M, a);
    let n = 0; const ojo = M.enc.ojo, d = M.d, w = M.mundo; for (const e of l) { if (e.hasAttribute('data-suyo')) continue; const f = e.dataset.f3 ? e : e.querySelector('svg[data-f3]'); if (!f) continue; const dino = f !== e, c = caja(e, M), an = dino ? M.tipos.dino?.ancla || [100, 190] : null, px = c.x, py = c.y - c.h * .6 + (dino ? an[1] / 200 * c.w : c.w * .97), u = M.punto(px, py, d, A); let z = 0, y = 0;
      for (let k = 0; k < 4; k++) { const q = (ojo - y) / (ojo - A.y); z = lima(d * (1 - q), -9, 5.4); y = Math.abs(z) < 1.1 ? 0 : w?.alto ? w.alto(M.X + A.x * (d - z) / d, z) : 0; }
      const g = M.espejoDe(f); if (g && !vistos.has(g)) { vistos.add(g); g.o.traverse(q => { if (q.isMesh) for (const m of [].concat(q.material)) if (!puestos.has(m)) { puestos.add(m); delante(true)(m); } }); } const aire = z < -1.15; if (aire) z = 0; f.dataset.z = z.toFixed(2); if (aire && dino && n < VIVOS && e.style.opacity !== '0.25') { const U = c.w * u; O.position.set(A.x, A.y - U * .10 + Math.sin(t * 1.2 + n) * .02, 0); O.rotation.set(0, 0, 0); O.scale.set(U * .52, U * .46, U * .5); O.updateMatrix(); nubes.setMatrixAt(n++, O.matrix); } }
    nubes.count = n; nubes.instanceMatrix.needsUpdate = true;
  }, cierra() { M.E.remove(nubes); nubes.dispose(); puestos.forEach(delante(false)); } };
} };

/* ---------- figura «pega»: el dibujo recortado, con grosor y borde blanco ---------- par = nombre del dibujo */
const hechas = new Map();
/* contorno de una mancha (n × n, 0..1) siguiendo sus celdas; solo los bordes de fuera */
function contornos(a, n) {
  const va = new Map(), L = (x, y) => a[y * n + x], S = [[], ['LB'], ['BR'], ['LR'], ['RT'], ['LB', 'RT'], ['BT'], ['LT'], ['TL'], ['TB'], ['TL', 'BR'], ['TR'], ['RL'], ['RB'], ['BL'], []], sale = [];
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const k = (L(x, y) > .5) * 8 + (L(x + 1, y) > .5) * 4 + (L(x + 1, y + 1) > .5) * 2 + (L(x, y + 1) > .5) * 1, id = q => q === 'T' ? `h${x},${y}` : q === 'B' ? `h${x},${y + 1}` : q === 'L' ? `v${x},${y}` : `v${x + 1},${y}`; for (const s of S[k]) va.set(id(s[0]), id(s[1])); }
  const pt = k => { const [x, y] = k.slice(1).split(',').map(Number), h = k[0] === 'h', p = L(x, y), q = h ? L(x + 1, y) : L(x, y + 1), f = (.5 - p) / (q - p || 1); return h ? [x + f, y] : [x, y + f]; };
  while (va.size) { const ini = va.keys().next().value, r = []; let k = ini; while (va.has(k)) { const s = va.get(k); va.delete(k); r.push(pt(k)); k = s; } let ar = 0; r.forEach(([x, y], i) => { const [u, v] = r[(i + 1) % r.length]; ar += x * v - u * y; }); if (ar > n * .5) { // quita puntos casi en línea
      const q = []; r.forEach((p, i) => { const a0 = q.at(-1) || r.at(-1), b = r[(i + 1) % r.length], d = Math.abs((b[0] - a0[0]) * (p[1] - a0[1]) - (b[1] - a0[1]) * (p[0] - a0[0])) / (Math.hypot(b[0] - a0[0], b[1] - a0[1]) || 1); if (d > .10 || Math.hypot(p[0] - a0[0], p[1] - a0[1]) > n * .06) q.push(p); }); if (q.length > 5) sale.push(q); } }
  return sale;
}
export function pegaGeo(par) {
  if (!hechas.has(par)) hechas.set(par, (async () => {
    const svg = `<svg viewBox="0 0 32 32">${J.dibujos[par] || ''}</svg>`, N = 384, mg = 34, lado = N - 2 * mg, im = new Image(); plano = () => { im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" `)); return im.decode(); }; im.src = `img/cosas/${par}.webp`; await im.decode().catch(plano);
    const nuevo = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; }, [c, x] = nuevo(N), [s, y] = nuevo(N), r = 20; for (let i = 0; i < 28; i++) y.drawImage(im, mg + Math.cos(i / 28 * TAU) * r, mg + Math.sin(i / 28 * TAU) * r, lado, lado); y.drawImage(im, mg, mg, lado, lado);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, N, N); x.drawImage(im, mg, mg, lado, lado);
    const n = 96, [p, w] = nuevo(n); w.imageSmoothingQuality = 'high'; w.drawImage(s, 0, 0, n, n); const d = w.getImageData(0, 0, n, n).data, a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = d[i * 4 + 3] / 255; const E = N / lado, h = .075, b = .022, gs = contornos(a, n).map(l => { const f = new T.Shape(l.map(([x, y]) => new T.Vector2(((x + .5) / n - .5) * E, (.5 - (y + .5) / n) * E))); return new T.ExtrudeGeometry(f, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: 2, bevelOffset: -b }); }); if (!gs.length) throw Error('sin contorno ' + par);
    const geo = gs.length > 1 ? mergeGeometries(gs) : gs[0]; geo.translate(0, 0, -h / 2); const q = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / E + .5, q.getY(i) / E + .5); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const mat = plastico({ color: '#ffffff', map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .15, roughness: .36, brillo: .7, sombra: false, filo: '#ffffff', fuerza: .25, calor: .10 }); return { geo, mat };
  })().catch(e => { hechas.delete(par); throw e; })); return hechas.get(par);
}
const listas = new Map(), pega = { capa: 'mundo', caja: [32, 32], ancla: [16, 16], unidad: 32, reserva: 2, clave: par => par, trae: par => pegaGeo(par).then(l => listas.set(par, l)),
  crea(par) { const { geo, mat } = listas.get(par), o = new T.Group(), q = new T.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; o.add(q); return { o, cuadro(dt, t, info, el) { if (info.foto) return; const e = info.t, pr = el?.closest('.dentro, .trio'); q.rotation.set(pr ? .06 * Math.sin(t * 1.3) : -.04, pr ? .55 * Math.sin(t * 1.2) + (1 - rebote(e / 1.1)) * TAU * 1.5 : .28 * Math.sin(t * .9 + info.px * .02), pr ? .05 * Math.sin(t * 1.7) : .05 * Math.sin(t * 1.3 + info.px * .03)); } }; } };

export const tipos = { pega };
export const guiones = [fiesta, historia, siesta, taller, miMundo];
export const previas = antes, ensaya = M => Object.values(piezas(M)).map(q => (q?.isObject3D ? q : q?.o)).filter(q => q?.isObject3D);
export const inicia = M => {
  M.mundos.fiesta = { ambiente: fiestaAmb, crea: vacio }; M.mundos.taller = { ambiente: tallerAmb, crea: vacio }; const { fiesta: f, taller: t } = M.mundos; Object.assign(M.temas.aventura, { fiesta: f, taller: t }); Object.assign(M.temas.rosita, { fiesta: { ambiente: fiestaRosa, crea: vacio }, taller: { ambiente: tallerRosa, crea: vacio } });
  M.alTema.push(() => { tira(obra.olvida()); gradaMat.forEach((m, i) => m.color.set(tono(GRADAS[i]))); });
  // en una fiesta el confeti y las chispas del juego tienen volumen; en el resto, como siempre
  const n = globalThis.J?.nuevas3d; if (!n) return; n.confeti = k => { if (abierta) abierta.confeti(k); else if (document.querySelector('.premio')) guardado = k; else J.originales.confeti(k); }; n.chispas = (x, y, o) => abierta ? abierta.chispas(x, y, o) : J.originales.chispas(x, y, o);
};
