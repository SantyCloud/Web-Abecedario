import { T, mergeVertices, porPartes } from '../piezas.js';
import { plastico } from '../modelos.js';
import { esRosita, tira } from '../mundos/rosita.js';
import { papel } from '../paleta.js';
/* Conocer y trazar la letra. Las reglas siguen en js/juegos.js: aquí solo se lee lo que dice la página y se pinta en 3D.
   - conoce: tablero con las dos letras en relieve, la tinta de Borrón que las tapa y las cartas sorpresa que se dan la vuelta.
   - traza: tablero con el surco de la letra; una canica marca dónde va el dedo y detrás crece un tubo de caramelo.
     Medidas en unidades del trazo (100 = alto de una mayúscula). El plano del dedo es z = 0: coincide exactamente con la pantalla. */
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, { clamp, smoothstep: suave } = T.MathUtils, P = V3(), O = new T.Object3D();
const rebote = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2), seno = x => .5 - .5 * Math.cos(PI * clamp(x, 0, 1));

/* ---------- piezas compartidas ---------- */
const lisa = g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, .0005); g.computeVertexNormals(); return g; };
const redondo = (K, w, h, r) => { const a = w / 2, b = h / 2, f = new K(); f.moveTo(-a + r, -b); f.lineTo(a - r, -b); f.absarc(a - r, -b + r, r, -PI / 2, 0); f.lineTo(a, b - r); f.absarc(a - r, b - r, r, 0, PI / 2); f.lineTo(-a + r, b); f.absarc(-a + r, b - r, r, PI / 2, PI); f.lineTo(-a, -b + r); f.absarc(-a + r, -b + r, r, PI, PI * 1.5); return f; };
/* losa redondeada (centrada, grosor z, canto e); con hueco = ancho del marco queda un marco */
const losa = (w, h, r, z, e, hueco = 0) => { const f = redondo(T.Shape, w - 2 * e, h - 2 * e, r - e); if (hueco) f.holes.push(redondo(T.Path, w - 2 * hueco + 2 * e, h - 2 * hueco + 2 * e, Math.max(e, r - hueco + e))); const g = new T.ExtrudeGeometry(f, { depth: z - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 10 }); g.translate(0, 0, e - z / 2); return lisa(g); };
const mat = (color, { luz = 0, ...o } = {}) => { const m = plastico({ color, roughness: .34, brillo: .8, sombra: false, filo: '#ffffff', fuerza: .4, calor: .18, ...o }); m.emissive.set(color).multiplyScalar(luz); m.fog = false; return m; }; // luz: brillo propio, para que el color no se apague en ningún mundo
/* lo que no cambia entre letras se hace una vez; a ratos si se pide con tiempo */
const fija = porPartes(function* () {
  const m = { oro: mat(papel('marco'), { luz: .30, filo: '#ffffff' }), rayo: mat('#ffd81c', { roughness: .25, luz: .42, filo: '#ffffff' }), nata: mat('#ffffff', { roughness: .6, brillo: 0, calor: .4, luz: .42 }), palo: mat('#ffffff', { filo: '#ffffff' }), coral: mat(papel('tinta'), { sombra: true, roughness: .28, brillo: 1 }), viol: mat(papel('tinta'), { sombra: true, roughness: .28, brillo: 1 }), dorso: mat(papel('tocar'), { calor: .25 }), verde: mat(papel('bien'), { roughness: .22, brillo: 1, calor: .5 }), blanco: mat('#ffffff', { roughness: .3 }), negro: mat('#1c0b33', { roughness: .15, brillo: 1, calor: 0 }), lima: mat('#9be015', { calor: .6 }), rosa: mat('#ff5fc0', { calor: .5 }) };
  const f = new T.Shape(); [[1.5, 6], [-4.2, -1], [-.7, -1], [-1.5, -6], [4.2, 1], [.7, 1]].forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](x, y)); f.closePath(); const rayo = lisa(new T.ExtrudeGeometry(f, { depth: 1.2, bevelSize: .9, bevelThickness: .9, bevelSegments: 4, curveSegments: 2 })); rayo.translate(0, 0, -.6); yield;
  const a = new T.Shape(); [[-9, -3.6], [1, -3.6], [1, -9], [12, 0], [1, 9], [1, 3.6], [-9, 3.6]].forEach(([x, y], i) => a[i ? 'lineTo' : 'moveTo'](x, y)); a.closePath(); const flecha = lisa(new T.ExtrudeGeometry(a, { depth: 2, bevelSize: 1.5, bevelThickness: 1.6, bevelSegments: 5, curveSegments: 2 }));
  yield; return { m, rayo, flecha, esf: new T.SphereGeometry(1, 28, 18), aro: new T.TorusGeometry(1, .16, 10, 36), raya: new T.CapsuleGeometry(.95, 5, 3, 8), palo: new T.CylinderGeometry(1, 1, 1, 18), onda: new T.RingGeometry(.86, 1, 40) };
}), fijas = () => fija.ya(), antes = () => [fija];
const pieza = (g, m, padre, sombra = true) => { const o = new T.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; padre?.add(o); return o; };
/* material de caramelo con una franja de luz que lo recorre al acabar */
function conDestello(m) { const u = { value: -999 }, a = m.onBeforeCompile, k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + 'destello'; m.onBeforeCompile = s => { a(s); s.uniforms.uDes = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDe = (modelMatrix * vec4(position, 1.)).xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDe; uniform float uDes;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fd = vDe.x + vDe.y * .5 - uDes; totalEmissiveRadiance += vec3(1., 1., .85) * .95 * smoothstep(.55, 0., abs(fd));'); }; m.userData.des = u; return m; }

/* ---------- trazar ---------- */
/* Recorre un trazo del dibujo y lo devuelve como puntos {x, y, s}, con las esquinas exactas. */
function recorre(via, punto) {
  const L = via.getTotalLength(), n = Math.max(1, Math.round(L / 1.6)), q = [], esq = []; if (punto) { const p = via.getPointAtLength(0); return { L, q: [{ x: p.x, y: p.y, s: 0 }], esq }; }
  const c = []; for (let i = 0; i <= n; i++) { const p = via.getPointAtLength(L * i / n); c.push({ x: p.x, y: p.y, s: L * i / n }); }
  for (let i = 0; i <= n; i++) { q.push(c[i]); if (i > 0 && i < n - 1) { const [a, b, d, e] = [c[i - 1], c[i], c[i + 1], c[i + 2]], ux = b.x - a.x, uy = b.y - a.y, vx = e.x - d.x, vy = e.y - d.y, cr = ux * vy - uy * vx, giro = Math.abs(Math.atan2(cr, ux * vx + uy * vy)); if (giro > .32) { const t = Math.abs(cr) < .08 ? .5 : ((d.x - b.x) * vy - (d.y - b.y) * vx) / cr, z = { x: b.x + ux * clamp(t, 0, 1.5), y: b.y + uy * clamp(t, 0, 1.5), s: b.s + (d.s - b.s) * clamp(t, 0, 1), esq: true }; if (Math.hypot(z.x - (esq.at(-1)?.x ?? 1e3), z.y - (esq.at(-1)?.y ?? 1e3)) > 3) { q.push(z); esq.push(z); } } } }
  return { L, q, esq };
}
/* Tubo a lo largo de los puntos; se enseña poco a poco con setDrawRange. Devuelve en qué s cae cada anillo. */
function tubo(q, r, X, Y, M = 16) {
  const p = [], n = [], ix = [], s = []; const anillo = (c, dx, dy) => { for (let j = 0; j <= M; j++) { const a = j / M * PI * 2, k = Math.cos(a), h = Math.sin(a); p.push(X(c.x) - dy * k * r, Y(c.y) + dx * k * r, h * r * .92); n.push(-dy * k, dx * k, h); } s.push(c.s); };
  const dir = (a, b) => { const x = b.x - a.x, y = a.y - b.y, l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  q.forEach((c, i) => { const a = q[i - 1], b = q[i + 1]; if (c.esq) { anillo(c, ...dir(a, c)); anillo(c, ...dir(c, b)); } else anillo(c, ...dir(a && !a.esq ? a : c, b && !b.esq || !a ? b : c)); });
  for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < M; j++) { const o = i * (M + 1) + j; ix.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); g.userData = { s, k: M * 6 }; return g;
}
/* Placa con el surco tallado: una rejilla hundida según la distancia al trazo, con un labio alrededor. Cada punto lleva esa
   distancia y hacia dónde queda el trazo (dg); el relieve, la sombra y los colores se calculan por píxel: siempre nítidos. */
const fondo = R => R * .62;
function matPlaca(R) {
  const m = plastico({ color: '#ffffff', roughness: .45, brillo: .5, sombra: false, filo: '#ffffff', fuerza: .25 }), a = m.onBeforeCompile; m.fog = false; m.customProgramCacheKey = () => 'placa' + R + esRosita();
  m.onBeforeCompile = s => { a(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 dg; varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = dg;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform mat3 normalMatrix; varying vec3 vG; const float R = ${R.toFixed(2)}; float hondo(float d) { float q = clamp((d - R + 1.) / 5.4, 0., 1.); return -${fondo(R).toFixed(2)} * (1. - smoothstep(R * .5, R, d)) + 1.7 * pow(sin(q * 3.14159), 2.); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dS = vG.x; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), zona(2.7 - abs(dS - R - 1.7))); diffuseColor.rgb = mix(diffuseColor.rgb, ' + (esRosita() ? 'vec3(.050, .006, .085)' : 'vec3(.022, .014, .125)') + ', zona(R - .7 - dS)); float soS = dS < R ? mix(.95, .5, smoothstep(R * .25, R * .95, dS)) : 1. - .3 * smoothstep(R + 3.4, R + 4.6, dS) * (1. - smoothstep(R + 4.6, R + 10., dS)); diffuseColor.rgb *= soS;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .32;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(normalMatrix * vec3(-(hondo(vG.x + .15) - hondo(vG.x - .15)) / .3 * vG.yz, 1.)); nonPerturbedNormal = normal;'); };
  return m;
}
function* placa(w, h, ts, R, X, Y) { // por filas: se hace a ratos al abrir
  const paso = 1.25, nx = Math.ceil(w / paso), ny = Math.ceil(h / paso), N = (nx + 1) * (ny + 1), p = new Float32Array(N * 3), n = new Float32Array(N * 3), dg = new Float32Array(N * 3), ix = [], tr = [], hon = fondo(R), K = 3.5;
  for (const { q } of ts) { let a = q[0], sg = []; tr.push(sg); if (q.length < 2) sg.push([X(a.x), Y(a.y), 0, 0, 1]); for (let i = 1; i < q.length; i++) { const b = q[i], c = q[i + 1]; if (c && Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) < .012 * Math.hypot(b.x - a.x, b.y - a.y) && !b.esq) continue; const x = X(b.x) - X(a.x), y = Y(b.y) - Y(a.y); sg.push([X(a.x), Y(a.y), x, y, x * x + y * y || 1]); a = b; if (b.esq) tr.push(sg = []); } }
  for (let j = 0, k = 0; j <= ny; j++) { if (j % 6 === 5) yield; for (let i = 0; i <= nx; i++, k++) {
    const x = (i / nx - .5) * w, y = (j / ny - .5) * h; let d = 1e9, gx = 0, gy = 0;
    for (const sg of tr) { let d2 = 1e9, ux = 0, uy = 0; for (let z = 0; z < sg.length; z++) { const s = sg[z], bx = s[2], by = s[3], px = x - s[0], py = y - s[1], t = Math.max(0, Math.min(1, (px * bx + py * by) / s[4])), dx = px - bx * t, dy = py - by * t, e = dx * dx + dy * dy; if (e < d2) { d2 = e; ux = dx; uy = dy; } }
      const e = Math.sqrt(d2) || 1e-4, kk = K * Math.min(1, 1.5 * (1 - (gx * ux + gy * uy) / e)) + .001, f = Math.max(0, kk - Math.abs(d - e)) / kk, m = e < d ? 1 - f / 2 : f / 2; gx += (ux / e - gx) * m; gy += (uy / e - gy) * m; d = Math.min(d, e) - f * f * kk / 4; } // los trazos se funden donde se juntan
    const o = k * 3; p[o] = x; p[o + 1] = y; p[o + 2] = -hon * (1 - suave(d, R * .5, R)); n[o + 2] = 1; dg[o] = d; dg[o + 1] = gx; dg[o + 2] = gy;
    if (i < nx && j < ny) ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
  } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('dg', new T.BufferAttribute(dg, 3)); g.setIndex(ix); return g;
}
const traza = { sel: '.traza', antes, crea(el, M) {
  const f = fijas(), svg = el.querySelector('svg'), vb = svg.viewBox.baseVal, cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2, X = x => x - cx, Y = y => cy - y, fina = el.classList.contains('fina'), R = fina ? 11 : 16.5, r = R * .82, W = vb.width + 8, H = vb.height + 8;
  const vias = [...svg.querySelectorAll('.hecho')], ts = vias.map(v => recorre(v, v.getTotalLength() < 1)), g = new T.Group(), tab = new T.Group(), let3 = new T.Group(), suelta = []; g.add(tab, let3); M.E.add(g); el.classList.add('en3d');
  const mp = matPlaca(R), hueco = new T.BufferGeometry(), tabla = pieza(hueco, mp, tab, false), marco = pieza(hueco, f.m.oro, tab); marco.position.z = -1; suelta.push(mp);
  const obra = porPartes(function* () { suelta.push(tabla.geometry = yield* placa(W - 8, H - 8, ts, R, X, Y)); yield; suelta.push(marco.geometry = losa(W, H, 17, 15, 3, 7.5)); });
  const palos = [-.3, .3].map(k => { const o = pieza(f.palo, f.m.palo, tab); o.position.set(k * W, 0, -9); return o; });
  /* letra de caramelo, trazo a trazo */
  const cara = conDestello(mat(papel('bien'), { roughness: .2, brillo: 1, calor: .34, filo: '#d8ffe8', fuerza: .7 })); suelta.push(cara);
  const trs = ts.map((t, i) => { const o = new T.Group(); let3.add(o); const bola = e => { const b = pieza(f.esf, cara, o); b.scale.set(r * .992, r * .992, r * .912); if (e) b.position.set(X(e.x), Y(e.y), 0); return b; }; const q = { ...t, punto: t.q.length < 2, o, s: 0, ini: bola(t.q[0]), esqs: t.esq.map(e => Object.assign(bola(e), { s: e.s })) }; if (q.punto) q.ini.scale.set(r * 1.08, r * 1.08, r); else { q.cab = bola(); const gt = tubo(t.q, r, X, Y); suelta.push(gt); q.tubo = pieza(gt, cara, o); } o.visible = false; return q; });
  const en = (t, s, v) => { const { q } = t; if (s <= 0 || q.length < 2) return v.set(X(q[0].x), Y(q[0].y), 0); let a = 0, b = q.length - 1; if (s >= q[b].s) return v.set(X(q[b].x), Y(q[b].y), 0); while (b - a > 1) { const m = a + b >> 1; if (q[m].s <= s) a = m; else b = m; } const k = (s - q[a].s) / (q[b].s - q[a].s || 1); return v.set(X(q[a].x + (q[b].x - q[a].x) * k), Y(q[a].y + (q[b].y - q[a].y) * k), 0); };
  const A = V3(), B = V3(), rumbo = (t, s) => { en(t, Math.max(0, s - 2), A); en(t, Math.min(t.L, s + 2), B); return Math.atan2(B.y - A.y, B.x - A.x); };
  /* raya discontinua en el fondo del surco: la del trazo que toca, bien blanca */
  const rs = ts.flatMap((t, i) => t.q.length < 2 ? [] : Array.from({ length: Math.floor((t.L - 4) / 12) + 1 }, (_, j) => [i, 4 + j * 12])).filter(([i, s]) => s < ts[i].L), mr = new T.MeshBasicMaterial({ fog: false }), rayas = new T.InstancedMesh(f.raya, mr, Math.max(1, rs.length)); tab.add(rayas); suelta.push(mr); const clara = new T.Color('#ffffff'), apagada = new T.Color('#8a86c0'); rs.forEach(([i, s], k) => { en(ts[i], s, O.position); O.position.z = -fondo(R) + .7; O.rotation.set(0, 0, rumbo(ts[i], s) - PI / 2); O.scale.setScalar(fina ? .8 : 1); O.updateMatrix(); rayas.setMatrixAt(k, O.matrix); });
  /* canica, flecha, onda, rayitos y chispa guía */
  const canica = new T.Group(), bol = pieza(f.esf, f.m.verde, canica), aro = pieza(f.aro, f.m.blanco, canica); bol.scale.setScalar(R * .78); aro.scale.setScalar(R * .88); aro.position.z = 1.5; const flecha = pieza(f.flecha, f.m.verde, g), mo = new T.MeshBasicMaterial({ color: '#d8ffe6', transparent: true, depthWrite: false, fog: false }), onda = new T.Mesh(f.onda, mo); suelta.push(mo); g.add(canica, onda);
  const rayitos = new T.InstancedMesh(f.rayo, f.m.rayo, 24); rayitos.castShadow = true; rayitos.count = 0; rayitos.frustumCulled = rayas.frustumCulled = false; g.add(rayitos); const chispas = Array.from({ length: 6 }, (_, i) => { const o = pieza(f.esf, i ? f.m.rayo : f.m.blanco, g, false); o.visible = false; return o; });
  const mano = J.n(`<i class="mano-g">${J.ic.mano}</i>`, el), corredor = el.querySelector('.corredor');
  let gemas = [], primera = null, act = -1, t0 = M.t, tMueve = M.t, tLista = 0, desde = V3(), tSalta = -9, u = 1, cola = [], xr = null, zR = .9, pose = '';
  const pon = V3(), ojo = V3(), alza = (v, z) => v.lerp(ojo, z / ojo.z); // alza algo hacia la cámara sin que se mueva de debajo del dedo
  return { obra, encuadre: () => { zR = M.H > M.W ? .9 : 0; const C = svg.getScreenCTM(); return { suelo: zR ? .08 : C ? +clamp(1 - (C.d * (vb.y + vb.height + 4) + C.f) / M.H - .015, .03, .1).toFixed(2) : .05 }; }, // tumbado, el camino queda justo debajo del tablero
    cuadro(dt, t) {
      const C = svg.getScreenCTM(); if (!C || !C.a) return; u = M.punto(C.a * cx + C.e, C.d * cy + C.f, M.d, P) * C.a; const e0 = rebote((t - t0) / .45); g.position.copy(P); ojo.copy(M.cam.position).sub(P).divideScalar(u); g.scale.setScalar(u * (.75 + .25 * e0)); g.rotation.x = -.5 * (1 - Math.min(1, (t - t0) / .35));
      for (const o of palos) { const al = P.y / u + 4, y0 = H / 2 - 4; o.visible = al > y0; o.scale.set(4.2, Math.max(1, al - y0), 4.2); o.position.y = -(al + y0) / 2; }
      const lista = svg.classList.contains('lista'); let n = -1;
      trs.forEach((q, i) => { const of = parseFloat(vias[i].style.strokeDashoffset) || 0, m = of < .001 ? q.L : clamp(q.L + 1 - of, 0, q.L), hecho = of < .001; if (!hecho && n < 0) n = i; if (m > q.m + .01 || hecho && !q.fin) tMueve = t; q.m = m; q.fin = hecho; q.s += (m - q.s) * Math.min(1, dt * (hecho ? 14 : 34)); if (hecho && q.L - q.s < .3) q.s = q.L;
        q.o.visible = q.punto ? hecho : m > .5; if (!q.o.visible) return; if (q.punto) { q.t ??= t; q.ini.scale.setScalar(r * 1.08 * rebote((t - q.t) / .35)); return; }
        const { s, k } = q.tubo.geometry.userData; let a = 0, b = s.length - 1; while (a < b) { const c = a + b + 1 >> 1; if (s[c] <= q.s) a = c; else b = c - 1; } q.tubo.geometry.setDrawRange(0, a * k); en(q, q.s, q.cab.position); for (const x of q.esqs) x.visible = x.s <= q.s; });
      /* cambia de trazo: la canica salta al siguiente comienzo */
      if (n !== act) { if (act >= 0) { desde.copy(canica.position); tSalta = t; } act = n; rs.forEach(([i], k) => rayas.setColorAt(k, i === n ? clara : apagada)); if (rayas.instanceColor) rayas.instanceColor.needsUpdate = true; tMueve = t; }
      const G0 = svg.querySelector('.gema'); if (G0 !== primera) { primera = G0; gemas = [...svg.querySelectorAll('.gema')].slice(0, 24).map(e => { const [x, y] = e.getAttribute('transform').match(/-?[\d.]+/g).map(Number); return { e, x: X(x), y: Y(y), n: t, f: 0 }; }); }
      const q = trs[n], quieta = t - tMueve, hayF = q && !q.punto && (q.m < .5 || quieta > 1.1); flecha.userData.k = (flecha.userData.k || 0) + ((hayF ? 1 : 0) - (flecha.userData.k || 0)) * Math.min(1, dt * 14);
      canica.visible = onda.visible = !!q && !lista; flecha.visible = !!q && flecha.userData.k > .03 && !lista;
      if (q) { const j = clamp((t - tSalta) / .4, 0, 1), la = .5 + .5 * Math.sin(t * 6.5); en(q, q.s, pon); canica.position.copy(pon); alza(canica.position, R * .75); if (j < 1) { canica.position.lerp(desde, 1 - seno(j)); canica.position.z += 34 * 4 * j * (1 - j); } const e = q.m < .5 || quieta > .8 ? 1 + .13 * la : 1.04; canica.scale.setScalar(e); bol.rotation.y = t;
        const w = t * .9 % 1; alza(onda.position.copy(pon), 5); onda.scale.setScalar(R * (.9 + w)); mo.opacity = j < 1 || quieta < .5 && q.m > .5 ? 0 : .75 * (1 - w);
        if (flecha.visible) { const av = Math.min(q.L, q.s + R * .8 + (fina ? 9 : 13) + 5 * (.5 + .5 * Math.sin(t * 5))); en(q, av, flecha.position); alza(flecha.position, 8); flecha.rotation.set(.25 * Math.sin(t * 2.5), 0, rumbo(q, av)); flecha.scale.setScalar(Math.max(.01, (fina ? .8 : 1.05) * flecha.userData.k)); } }
      gemas.forEach((o, i) => { if (!o.f && o.e.classList.contains('fuera')) o.f = t; const ya = o.f ? (t - o.f) / .4 : 0, tapa = flecha.visible && Math.hypot(o.x - flecha.position.x, o.y - flecha.position.y) < (fina ? 13 : 20) ? 0 : 1; o.k = (o.k ?? 0) + (tapa - (o.k ?? 0)) * Math.min(1, dt * 12); const e = (fina ? .85 : 1.35) * (o.f ? ya < 1 ? (1 + 1.2 * ya) * (1 - ya * ya) : 0 : rebote((t - o.n - i * .05) / .35) * o.k); O.position.set(o.x, o.y + (o.f ? ya * 16 : 0), 2 + Math.sin(t * 3 - i * .7) * 1.2 + (o.f ? ya * 26 : 0)); O.rotation.set(0, o.f ? ya * 6 : .55 * Math.sin(t * 2.4 - i * .6), .06 * Math.sin(t * 2 + i)); O.scale.setScalar(Math.max(.0001, e)); O.updateMatrix(); rayitos.setMatrixAt(i, O.matrix); }); rayitos.count = lista ? 0 : gemas.length; rayitos.instanceMatrix.needsUpdate = true;
      /* la chispa que enseña el camino, con una mano que la acompaña */
      const G = svg.querySelector('.guia'), gx = G && +G.getAttribute('cx'); if (gx) { const c = [X(gx), Y(+G.getAttribute('cy'))]; if (!cola.length) cola = [c]; cola[0] = c; if (cola.length < 2 || Math.hypot(c[0] - cola[1][0], c[1] - cola[1][1]) > R * .62) cola.splice(1, 0, c); cola.length = Math.min(cola.length, 6); } else cola.pop(); chispas.forEach((o, i) => { const c = cola[i]; o.visible = !!c && !lista && i !== 1; if (c) { alza(o.position.set(c[0], c[1], 0), i ? 2 : 14); o.scale.setScalar(R * (i ? .2 - i * .025 : .4)); } });
      const ver = gx && !lista; if (ver) mano.style.transform = `translate(${C.a * gx + C.e - M.caja.getBoundingClientRect().left}px,${C.d * +G.getAttribute('cy') + C.f - el.getBoundingClientRect().top}px)`; if (mano.dataset.v !== String(+!!ver)) mano.dataset.v = +!!ver;
      /* letra terminada: sube, gira y brilla */
      if (lista && !tLista) { tLista = t; rayas.visible = false; } if (tLista) { const s = (t - tLista) / 1.25, sube = suave(s, 0, .22) * (1 - suave(s, .78, 1)); let3.position.z = 62 * sube; let3.position.y = 4 * sube; let3.rotation.y = PI * 2 * T.MathUtils.smootherstep(s, .1, .92); let3.scale.setScalar(1 + .04 * sube); const an = W * u; cara.userData.des.value = P.x - an + an * 2 * ((t - tLista) * 1.1 % 1.6); }
      /* Rapi acompaña: en vertical patina por debajo del tablero siguiendo el dedo; tumbado, a la izquierda */
      const b = el.getBoundingClientRect(), ap = M.H > M.W, w = ap ? Math.min(M.W * .37, M.H * .19, 230) : Math.min(M.H * .5, (C.e + C.a * vb.x) * .74, 300), hd = q ? C.a * (canica.position.x + cx) + C.e : M.W / 2, izq = parseFloat(getComputedStyle(el).getPropertyValue('--izq')) || 10, mx = ap ? clamp(hd, w * .5, M.W - w * .5) : (izq * .6 + C.e + C.a * vb.x) / 2; xr = xr === null ? mx : xr + (mx - xr) * Math.min(1, dt * 3.5);
      const oj = M.enc.ojo, py = M.H * (1 - M.enc.suelo) + (oj * M.d / (M.d - zR) - oj) / M.k; el.style.setProperty('--rw', w + 'px'); el.style.setProperty('--rx', (xr - b.left - w * 133 / 260).toFixed(1) + 'px'); el.style.setProperty('--ry', (py - b.top - w * 229 / 260).toFixed(1) + 'px');
      const h = corredor.firstElementChild; if (h && h.dataset.f3 && !lista) { h.dataset.z = zR; const [po, ...ro] = h.dataset.par.split('|'), quiere = quieta < .45 && n === act && (q?.m > .5) || Math.abs(mx - xr) > 14 ? 'correr' : 'quieto'; if (po !== quiere) h.dataset.par = [quiere, ...ro].join('|'); if (Math.abs(mx - xr) > 10 && ap) corredor.dataset.izq = mx < xr ? 1 : 0; else if (!ap) corredor.dataset.izq = 0; } else if (h) h.dataset.z = zR;
    },
    cierra() { M.E.remove(g); rayas.dispose(); rayitos.dispose(); suelta.forEach(x => x.dispose()); } };
} };

/* ---------- conocer ---------- */
/* Tinta: manchas que se funden entre sí (12 círculos), con volumen y brillo calculados en el propio material. */
const CHARCO = [[-.62, .16, .36], [-.3, .30, .36], [.05, .24, .40], [.42, .30, .34], [.72, .12, .32], [-.72, -.18, .30], [-.36, -.18, .40], [.06, -.2, .42], [.46, -.2, .38], [.76, -.24, .24], [-.18, -.52, .20], [.3, -.56, .17]];
const RESTO = [[[-.86, .1, .05], [-.34, .2, .30], [.04, .22, .34], [.36, .24, .28], [.66, .04, .24], [-.8, -.3, .06], [-.36, -.16, .32], [.04, -.18, .36], [.42, -.18, .32], [.74, -.34, .08], [-.16, -.46, .17], [.28, -.5, .15]], [[-.9, .1, -.3], [-.2, .1, .1], [.06, .10, .20], [.26, .12, .16], [.52, .3, .07], [-.8, -.3, -.3], [-.3, -.1, .06], [.08, -.12, .25], [.3, -.14, .18], [.7, -.3, -.3], [-.4, -.4, .07], [.2, -.4, .12]]];
function tinta() {
  const U = { uB: { value: CHARCO.map(b => V3(...b)) }, uT: { value: 0 } }, m = mat('#3b1670', { roughness: .16, brillo: 1, calor: .5, filo: '#b06bff', fuerza: 1.3 }), a = m.onBeforeCompile, k = m.customProgramCacheKey(); m.alphaToCoverage = true; m.customProgramCacheKey = () => k + 'tinta';
  const campo = 'uniform vec3 uB[12]; uniform float uT; varying vec2 vTi; float campo(vec2 p) { p += .02 * vec2(sin(p.y * 8. + uT * 2.1), cos(p.x * 7. + uT * 1.7)); float s = 0.; for (int i = 0; i < 12; i++) s += exp((uB[i].z - length(p - uB[i].xy)) * 13.); return -log(s + 1e-9) / 13.; } float bulto(vec2 p) { float q = 1. - clamp(-campo(p) / .19, 0., 1.); return .24 * sqrt(max(0., 1. - q * q)) + .012 * (1. - q) * sin(p.x * 6. + uT * .9) * sin(p.y * 7. - uT * .7); }';
  m.onBeforeCompile = s => { a(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + campo).replace('#include <begin_vertex>', '#include <begin_vertex>\nvTi = position.xy; transformed.z = bulto(vTi);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;\n' + campo).replace('#include <color_fragment>', '#include <color_fragment>\nfloat dT = campo(vTi); if (dT > 0.) discard; diffuseColor.a = smoothstep(0., -fwidth(dT) * 1.2, dT);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nvec2 eT = vec2(.012, 0.); normal = normalize(normalMatrix * normalize(vec3(bulto(vTi - eT) - bulto(vTi + eT), bulto(vTi - eT.yx) - bulto(vTi + eT.yx), .024))); nonPerturbedNormal = normal;'); };
  return { m, U, g: new T.PlaneGeometry(2.8, 2.4, 72, 60) };
}
let TI = null;
const conoce = { sel: '.conoce', antes, crea(el, M) {
  const f = fijas(), duo = el.querySelector('.duo'), gota = el.querySelector('.gota'), cajaC = el.querySelector('.cartas'), g = new T.Group(), suelta = []; let vivo = true, m = null, cartas = [], t0 = M.t, prop = 0, n = 0, tN = -9, tL = 0, geoC = null, propC = 0;
  M.trae('abc').then(abc => { if (!vivo) return; M.E.add(g); el.classList.add('en3d'); t0 = M.t; TI ||= tinta();
    const [a, b] = [...duo.getAttribute('aria-label').split(' ')], cj = [J.caja(a), J.caja(b)]; m = { cj, tab: new T.Group(), ls: [a, b].map((c, i) => { const o = pieza(abc['l_' + c], i ? f.m.viol : f.m.coral, null), e = new T.Group(); e.add(o); g.add(e); return e; }) }; g.add(m.tab);
    m.palos = [-.5, .5].map(k => { const o = pieza(f.palo, f.m.palo, g); o.position.set(k, 0, -.3); return o; }); m.ti = new T.Mesh(TI.g, TI.m); m.ti.frustumCulled = false; g.add(m.ti); m.bs = CHARCO.map(b => V3(...b)); m.bs.forEach((b, i) => TI.U.uB.value[i].copy(b));
    m.ojos = [-1, 1].map(l => { const o = new T.Group(); pieza(f.esf, f.m.blanco, o, false).scale.set(.115, .145, .07); const p = pieza(f.esf, f.m.lima, o, false); p.scale.set(.074, .086, .03); p.position.z = .048; const ne = pieza(f.esf, f.m.negro, p, false); ne.scale.set(.6, .6, .5); ne.position.z = .72; const br = pieza(f.esf, f.m.blanco, o, false); br.scale.setScalar(.022); const c = pieza(f.esf, f.m.rosa, o, false); c.scale.set(.026, .115, .026); c.position.set(0, .15, .05); c.rotation.z = PI / 2 - l * -.42; o.userData = { p, br, l }; g.add(o); return o; });
  }, () => {});
  const arma = () => { const w = duo.offsetWidth, h = duo.offsetHeight; if (!w || Math.abs(h / w - prop) < .004) return; prop = h / w; const H = 2 * prop; m.tab.children.forEach(o => o.geometry.dispose()); m.tab.clear(); pieza(losa(1.9, H - .1, .16, .08, .02), f.m.nata, m.tab).position.z = -.06; pieza(losa(2, H, .2, .2, .04, .1), f.m.oro, m.tab).position.z = -.06;
    /* las dos letras, a su tamaño de verdad y sobre la misma línea, tan grandes como quepan */
    const [a, b] = m.cj, gr = .2, hueco = .24, an = (a.w + b.w) / 100 + hueco + gr, y0 = Math.min(a.y0, b.y0) / 100, y1 = Math.max(a.y1, b.y1) / 100, e = Math.min(1.68 / an, (H - .34) / (y1 - y0 + gr)), my = (y0 + y1) / 2 - .5; m.e = e; m.lx = [(-an / 2 + gr / 2 + a.w / 200) * e, (an / 2 - gr / 2 - b.w / 200) * e]; m.ls.forEach((o, i) => o.position.set(m.lx[i], my * e, 0)); };
  const armaC = (h) => { if (Math.abs(h - propC) < .01) return; propC = h; geoC?.forEach(x => x.dispose()); geoC = [losa(1, h, .17, .1, .035), losa(.87, h - .13, .12, .1, .014)]; cartas.forEach(c => { c.o.children[0].geometry = geoC[0]; c.o.children[1].geometry = c.o.children[2].geometry = geoC[1]; }); };
  const COL = [f.m.dorso, f.m.dorso, f.m.dorso]; // se tocan: las tres del color de tocar

  return { encuadre: () => { const q = el.parentElement?.querySelector('.rapi-lado')?.getBoundingClientRect(); return { suelo: q?.height ? +clamp(1 - (q.bottom - q.height * 11 / 240) / M.H, .02, .2).toFixed(3) : .035 }; },
    cuadro(dt, t) {
      if (!m) return; arma(); const b = duo.getBoundingClientRect(); if (!b.width) return; const u = M.punto(b.left + b.width / 2, b.top + b.height / 2, M.d, P), k = b.width / 2 * u, e = t - t0; g.position.copy(P); g.scale.setScalar(k * rebote(e / .5)); g.rotation.set(-.04 + .02 * Math.sin(t * .9), .035 * Math.sin(t * .7), 0);
      for (const o of m.palos) { const al = P.y / k + .1; o.scale.set(.05, Math.max(.01, al - prop + .1), .05); o.position.y = -(al + prop - .1) / 2; }
      /* tinta: tres toques */
      const q = +gota.dataset.n || 0, libre = !!el.querySelector('.tinta.libre'); if (q !== n) { n = q; tN = t; if (n > 2 && !tL) tL = t; } if (libre && !tL) tL = t; const go = t - tN, hi = Math.exp(-go * 5) * Math.sin(go * 26) * .16, meta = n ? RESTO[n - 1] : CHARCO; TI.U.uT.value = t;
      m.ti.visible = !tL || t - tL < .5; m.bs.forEach((c, i) => { const [x, y, r] = tL ? [c.x * 1.02, c.y - dt * .4, -.4] : meta[i], v = Math.min(1, dt * (tL ? 9 : 11)); c.x += (x - c.x) * v; c.y += (y - c.y) * v; c.z += (r - c.z) * v; TI.U.uB.value[i].set(c.x * (1 + hi * .5), c.y * (1 - hi) + (i > 9 ? -.05 * (1 + Math.sin(t * 1.1 + i)) : 0), c.z * (1 + .03 * Math.sin(t * 2 + i))); });
      const os = [1, .86, .6][Math.min(2, n)], par = t % 3.1 < .13 ? .12 : 1; m.ojos.forEach(o => { const { l, p, br } = o.userData; o.visible = !tL; o.position.set((n > 1 ? .13 : .04) + l * .15 * os, (n > 1 ? -.02 : .07) + hi * .3, .235); o.scale.set(os * (1 - hi), os * (1 + hi) * par, os); p.position.x = .035 * Math.sin(t * 1.3); p.position.y = -.03 + .02 * Math.sin(t * .9); br.position.set(p.position.x + .022, p.position.y + .036, .085); });
      const dx = (M.cam.position.x - P.x) / M.d * .15; m.ls.forEach((o, i) => { o.position.x = m.lx[i] + dx; /* sobresalen: con el tablero a un lado (tumbado) se irían contra el marco */ const s = tL ? (t - tL - .1 - i * .18) / .8 : 0, en = s > 0 && s < 1, h = en ? 4 * s * (1 - s) : 0, v = tL ? suave(t - tL, 1, 1.6) : 0; o.scale.setScalar(m.e * (1 + h * .08)); o.position.z = .075 + h * .5 + v * .05; o.rotation.set(0, (en ? PI * 2 * suave(s, 0, 1) : 0) + v * .22 * Math.sin(t * 1.6 - i * .9), v * .03 * Math.sin(t * 1.9 + i)); });
      /* cartas */
      const cs = cajaC.children; if (cs.length !== cartas.length) { cartas = [...cs].map((c, i) => { const o = new T.Group(); pieza(undefined, COL[i % 3], o); pieza(undefined, f.m.nata, o).position.z = .014; pieza(undefined, f.m.dorso, o).position.z = -.014; const ra = pieza(f.rayo, f.m.rayo, o); ra.scale.setScalar(.04); ra.position.z = -.08; ra.rotation.y = PI; M.E.add(o); return { e: c, o, a: 0, i, t: t }; }); propC = 0; }
      for (const c of cartas) { const b = c.e.getBoundingClientRect(); c.o.visible = b.width > 2; if (!c.o.visible) continue; armaC(c.e.offsetHeight / c.e.offsetWidth); const u = M.punto(b.left + b.width / 2, b.top + b.height / 2, M.d, P), vi = c.e.classList.contains('vista'); if (vi && !c.v) c.v = t; const s = c.v ? clamp((t - c.v) / .35, 0, 1) : 0, z = vi ? 0 : 1; c.o.position.copy(P); c.o.position.z += Math.sin(s * PI) * .5; c.o.scale.setScalar(b.width * u); c.o.rotation.set(0, PI * (1 - seno(s)) + z * .16 * Math.sin(t * 1.8 - c.i * .9), z * .035 * Math.sin(t * 2.3 - c.i)); }
    },
    cierra() { vivo = false; M.E.remove(g); if (m) m.tab.children.forEach(o => o.geometry.dispose()); cartas.forEach(c => M.E.remove(c.o)); geoC?.forEach(x => x.dispose()); } };
} };
export const guiones = [conoce, traza];
const placas = []; // para que sus programas no se suelten entre lección y lección
export const previas = antes, ensaya = () => { const f = fija.ya(); TI ||= tinta(); if (!placas.length) for (const r of [11, 16.5]) placas.push(matPlaca(r)); return [...Object.values(f.m), ...placas, TI.m].map(m => new T.Mesh(m === TI.m ? TI.g : f.esf, m)); };
export const inicia = M => M.alTema.push(() => { tira([fija.olvida(), placas]); placas.length = 0; });
