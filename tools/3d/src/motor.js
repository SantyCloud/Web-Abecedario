import { T } from './piezas.js';
import { carga } from './modelos.js';
import { creaKit, Siembra } from './mundos/base.js';
/* El motor: un solo lienzo 3D por detrás de toda la página.
   - El juego sigue siendo HTML: decide qué hay, dónde y cuándo. El motor mira cada elemento [data-f3] y dibuja su figura
     justo ahí, siguiendo sus animaciones de CSS («espejo»). Así las reglas del juego no se tocan.
   - Un «guion» se encarga de una pantalla entera cuando aparece su elemento (carrera, mapa, portada…).
   - Un «mundo» es el paisaje. Lo elige J.pintarEscena, igual que con los dibujos. */
const RAD = Math.PI / 180, v3 = (x, y, z) => new T.Vector3(x, y, z), A = v3(), B = v3();
/* encuadre normal: la cámara mira de frente y el plano z = 0 coincide exactamente con la pantalla.
   suelo: a qué altura de la pantalla (0..1 desde abajo) está el suelo · alto: unidades que caben de arriba abajo · ojo: altura de la cámara */
export const ENCUADRE = { tipo: 'plano', suelo: .2, alto: 10, ojo: 6, fov: 32, mesa: 6, sombra: 9 };
/* Dentro de estas zonas de papel no hay 3D en vivo: se pone una foto de la figura. */
const PAPEL = '.hoja, .estante, .cajon, .tablero, .arrastra, #barra, dialog, .menu, .fondos, .codigo, .panel';

export const M = { tipos: {}, guiones: [], mundos: [], temas: {}, tema: 'aventura', alTema: [], listo: false, activa: false, t: 0, dt: 0, W: 0, H: 0, k: 1, d: 10, enc: { ...ENCUADRE }, mundo: null, velo: 0, X: 0, geos: {}, azar: Math.random };

/* ---------- carga de esculturas (una vez cada archivo) ---------- la promesa lleva .hecho cuando ya está, para no esperar un cuadro */
const traidos = new Map();
M.trae = nombre => { if (!traidos.has(nombre)) traidos.set(nombre, carga(M.base + '3d/' + nombre + '.bin' + (globalThis.J?.V || '')).then(g => { traidos.get(nombre).hecho = true; return M.geos[nombre] = g; }, e => { traidos.delete(nombre); if (nombre === 'abc' && M.activa) M.alMorir?.(); /* sin las letras no se puede jugar: se sigue en dibujos */ throw e; })); return traidos.get(nombre); };

/* ---------- cielo, luces y entorno ---------- */
const CIELO = q => new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uS: { value: new T.Vector2(...(q.posSol || [.8, .75])) }, uV: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 u; uniform float uT, uA, uV; uniform vec2 uS;\n${q.cieloFunciones || ''}\nvec3 cielo(vec2 u, vec2 p, float t) { ${q.cielo} }\nvoid main(){ gl_FragColor = vec4(cielo(u, (u - uS) * vec2(uA * 1.1, 1.), uT), 1.);\n#include <colorspace_fragment>\n}` });
function entorno([abajo, medio, arriba]) {
  const s = new T.Scene(), m = (c, i) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }), g = new T.SphereGeometry(20, 32, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new T.Color(abajo), b = new T.Color(medio), d = new T.Color(arriba);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, q = y < 0 ? a.clone().lerp(b, T.MathUtils.smoothstep(y, -.35, .02)) : b.clone().lerp(d, T.MathUtils.smoothstep(y, .0, .7)); c.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, w, h, i] of [[7, 9, 8, 7, 5, 9], [-10, 7, 5, 4, 8, 3.4], [2, 12, -8, 10, 4, 5]]) { const q = new T.Mesh(new T.PlaneGeometry(w, h), m('#fff6e0', i)); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }
  const e = new T.PMREMGenerator(M.r), t = e.fromScene(s, .03, .1, 100, { size: 128 }).texture; e.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t; // 128 basta: solo da luz y brillos suaves, y ocupa la cuarta parte
}
const entornos = new Map(), cielos = new Map();
const entornoDe = q => { const k = q.entorno.slice(0, 3).join(); if (!entornos.has(k)) entornos.set(k, entorno(q.entorno)); return entornos.get(k); };
/* Pone las luces y el cielo de un ambiente. Un guion puede mezclar dos: M.ambiente(a, b, t). */
const c1 = new T.Color(), c2 = new T.Color(), mezC = (o, a, b, t) => o.copy(c1.set(a)).lerp(c2.set(b), t), mezN = (a, b, t) => a + (b - a) * t;
M.ambiente = (a, b = a, t = 0) => {
  M.amb = t < .5 ? a : b; const { sol, contra, relleno, E } = M;
  mezC(sol.color, a.sol.color, b.sol.color, t); sol.intensity = mezN(a.sol.fuerza, b.sol.fuerza, t); M.dirSol.set(...a.sol.dir).normalize().lerp(A.set(...b.sol.dir).normalize(), t).normalize();
  mezC(contra.color, a.contra.color, b.contra.color, t); contra.intensity = mezN(a.contra.fuerza, b.contra.fuerza, t); contra.position.set(...a.contra.dir);
  mezC(relleno.color, a.relleno[0], b.relleno[0], t); mezC(relleno.groundColor, a.relleno[1], b.relleno[1], t); relleno.intensity = mezN(a.relleno[2], b.relleno[2], t);
  mezC(E.fog.color, a.niebla[0], b.niebla[0], t); M.niebla = [mezN(a.niebla[1], b.niebla[1], t), mezN(a.niebla[2], b.niebla[2], t)];
  E.environment = entornoDe(M.amb); E.environmentIntensity = mezN(a.entorno[3], b.entorno[3], t); M.r.toneMappingExposure = mezN(a.exposicion || 1, b.exposicion || 1, t);
  if (!cielos.has(M.amb)) cielos.set(M.amb, CIELO(M.amb)); M.ci.material = cielos.get(M.amb);
  const y = M.amb.rayos; M.rayos.visible = !!y; if (y) { M.rm.uniforms.uC.value.set(y[0]); M.rm.uniforms.uF.value = y[1]; }
  const p = M.amb.polvo; M.polvo.visible = !!p; if (p) { const u = M.pm.uniforms; u.uC.value.set(p.color); u.uCae.value = p.cae || 0; u.uDer.value = p.deriva || 0; u.uTam.value = p.tam || 1; u.uOp.value = p.fuerza ?? .9; u.uFor.value = p.forma || 0; u.uC2.value.set(p.color2 || p.color); M.pm.blending = p.solido ? T.NormalBlending : T.AdditiveBlending; M.polvo.geometry.setDrawRange(0, Math.min(200, p.n || 70)); }
};

/* ---------- mundos ---------- */
const hechos = new Map(); let pideMundo = null; // último J.pintarEscena vivo
/* Construye (o recupera) el mundo n y lo pone. Se guardan dos como mucho para no llenar la memoria del teléfono. */
M.ponMundo = n => {
  if (M.nMundo === n) return M.mundo;
  if (M.mundo) { M.E.remove(M.mundo.g, M.mundo.lejos); }
  if (n === null || n === undefined) { M.mundo = null; M.nMundo = undefined; return null; }
  const q = M.mundos[n]; if (!hechos.has(n)) { M.dirSol.set(...q.ambiente.sol.dir).normalize(); const w = q.crea(creaKit({ solVista: M.dirSol.clone(), detalle: M.detalle, contraluz: q.ambiente.contraluz })); hechos.set(n, w); }
  const w = hechos.get(n); hechos.delete(n); hechos.set(n, w); while (hechos.size > 2) { const [v, x] = hechos.entries().next().value; hechos.delete(v); x.suelta(); }
  w.ligera(!!M.ligera); M.mundo = w; M.nMundo = n; M.E.add(w.g, w.lejos); M.ambiente(q.ambiente); if (M.W) M.colocaSol(); return w;
};
/* Cambia los colores de todo: 'aventura' o 'rosita' (M.temas[id] = los cinco mundos de cada uno). Suelta los mundos hechos, las figuras guardadas y las
   pantallas vivas, y el cuadro siguiente los hace de nuevo. Un guion con tema() sabe cambiar solo; los de alTema (cosas hechas una vez) reciben el aviso. */
M.ponTema = id => {
  if (!M.temas[id]) id = 'aventura'; if (M.tema === id) return; M.tema = id; const otro = new Set(Object.keys(M.temas[id]).map(k => isNaN(k) ? k : +k)); Object.assign(M.mundos, M.temas[id]); if (!M.r) { for (const f of M.alTema) f(id); return; }
  for (const [g, x] of [...vivos]) if (!x.tema) { vivos.delete(g); try { x.cierra?.(); } catch (e) { console.error(e); } } else x.tema(id);
  if (otro.has(M.nMundo)) { M.E.remove(M.mundo.g, M.mundo.lejos); M.mundo = null; M.nMundo = undefined; } for (const [n, w] of [...hechos]) if (otro.has(n)) { hechos.delete(n); w.suelta(); }
  for (const [q, m] of [...cielos]) if (m !== M.ci.material) { cielos.delete(q); m.dispose(); }
  for (const e of espejos.values()) e.cierra(); espejos.clear(); for (const l of libres.values()) for (const f of l) f.suelta?.(); libres.clear(); for (const f of M.alTema) f(id); M.jEnc = null; sucio = true;
};
M.pintarEscena = (el, n, { brillo = 0 } = {}) => { const h = { el, n, brillo, px: 0 }; pideMundo = h; sucio = true; return el._escena = { mover(px) { h.px = px; }, medir() {}, quitar() { if (pideMundo === h) pideMundo = null; delete el._escena; } }; };

/* ---------- cámara ---------- */
/* De píxeles de pantalla a un punto del mundo a distancia D de la cámara. Devuelve cuánto mide allí un píxel. */
M.punto = (px, py, D, sale) => { const p = M.cam.projectionMatrix.elements; sale.set((px / M.W * 2 - 1 + p[8]) / p[0] * D, (1 - py / M.H * 2 + p[9]) / p[5] * D, -D).applyMatrix4(M.cam.matrixWorld); return 2 * D / (M.H * p[5]); };
M.mide = () => {
  const c = M.caja; M.W = c.clientWidth; M.H = c.clientHeight; if (!M.W || !M.H) return; const { r, cam, enc } = M, dpr = Math.min(M.dpr, devicePixelRatio || 1);
  if (r.getPixelRatio() !== dpr) r.setPixelRatio(dpr); r.setSize(M.W, M.H, false); M.ap = M.H > M.W;
  if (enc.tipo === 'plano') {
    M.k = enc.alto / M.H; M.d = enc.alto / 2 / Math.tan(enc.fov / 2 * RAD); M.ojo = v3(0, enc.ojo, M.d); cam.rotation.set(0, 0, 0); M.lente(0, 0);
  } else enc.pon(M); // un guion con cámara propia fija cam, M.d y M.vista
  M.colocaSol(); M.pm.uniforms.uP.value = M.H * dpr * .11; for (const g of vivos.values()) g.mide?.();
};
/* balanceo: mueve la cámara sin mover el plano de juego */
M.lente = (dx, dy) => { const { cam, enc, k, d } = M, n = .5, f = d + 70, w = M.W * k / 2, q = n / d; cam.near = n; cam.far = f; cam.position.set(M.ojo.x + dx, M.ojo.y + dy, d); const x = cam.position.x, y = cam.position.y; cam.projectionMatrix.makePerspective((-w - x) * q, (w - x) * q, (enc.alto * (1 - enc.suelo) - y) * q, (-enc.alto * enc.suelo - y) * q, n, f, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true); };
const vistaPlana = { ventana(c, r) { const q = Math.max(.02, (M.d - c) / M.d), w = M.W * M.k / 2 * q; return [M.cam.position.x * (1 - q) - w - r, M.cam.position.x * (1 - q) + w + r]; }, ve(s, y, c, r) { return M.d - c > .6 - r; }, bajo(c) { const y = M.cam.position.y; return y - (y + M.enc.alto * M.enc.suelo) * (M.d - c) / M.d; } };
M.colocaSol = () => { const s = M.sol, e = M.enc, m = Math.min(e.sombra || 9, Math.max(M.W * M.k / 2, e.alto / 2 || 5) + 1.5), c = s.shadow.camera; if (c.right !== m) { Object.assign(c, { left: -m, right: m, top: m, bottom: -m }); c.updateProjectionMatrix(); } const o = e.centro || [0, e.tipo === 'plano' ? Math.min(3, e.alto * .25) : .6, -.6]; s.target.position.set(...o); s.position.copy(s.target.position).addScaledVector(M.dirSol, 18); const q = Siembra.sol; q.d.copy(M.dirSol); q.o.copy(s.target.position); q.a.set(q.d.z, 0, -q.d.x).normalize(); q.b.crossVectors(q.d, q.a); q.m = m; q.v++; };

/* ---------- figuras en espejo ---------- */
/* Un tipo de figura: { capa: 'mundo' (en el paisaje, con sombra) | 'mesa' (siempre delante), ancla: [x, y] y unidad en la caja del dibujo
   (ancla = dónde cae el 0,0,0 del modelo; unidad = cuánto mide allí 1 unidad), caja: [ancho, alto], clave?(par), trae?(par) → promesa,
   crea(par, M) → { o, cambia?(par), cuadro?(dt, t, info, el), suelta?() } }
   Sobre un <svg data-f3> se siguen posición, tamaño, giro y reflejo; sobre un elemento HTML, posición y tamaño (1 unidad = su ancho). */
const espejos = new Map(), libres = new Map(), vivos = new Map(), NS = 'http://www.w3.org/2000/svg'; let sucio = true;
const claveDe = (tipo, par) => tipo + '|' + (M.tipos[tipo].clave?.(par) ?? '');
class Espejo {
  constructor(el, tipo, par) { Object.assign(this, { el, tipo, par, def: M.tipos[tipo], vivo: true, info: { op: 1, w: 1, h: 1, izq: false, px: 0, py: 0, esc: 1 } }); this.pide(); }
  async pide() {
    const { def, el } = this; let par = this.par;
    try { const q = def.trae?.(par); if (q && !q.hecho) await q; } catch (e) { console.warn('Sin figura', this.tipo, e); if (this.vivo) { this.falta = true; globalThis.J?.reserva?.(el, this.par); } return; }
    if (!this.vivo) return; par = this.par; const k = claveDe(this.tipo, par), l = libres.get(k); this.k = k;
    this.fig = l?.length ? l.pop() : def.crea(par, M); this.fig.cambia?.(par, true); if (!this.g) { this.g = new T.Group(); this.g.matrixAutoUpdate = false; } this.g.add(this.fig.o); this.g.visible = false; M.E.add(this.g); this.t0 = M.t; this.mesa = (def.capa || 'mundo') === 'mesa' || el.dataset.capa === 'mesa'; if (this.mesa) this.fig.o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = false; for (const m of [].concat(q.material)) if (m.fog) { m.fog = false; m.needsUpdate = true; } } });
    if (el.ownerSVGElement === null && el.tagName.toLowerCase() === 'svg') { const [ax, ay] = def.ancla || [def.caja[0] / 2, def.caja[1] / 2], u = def.unidad; this.sondas = [[ax, ay], [ax + u, ay], [ax, ay - u]].map(([x, y]) => { const q = document.createElementNS(NS, 'rect'); q.setAttribute('x', x - .005); q.setAttribute('y', y - .005); q.setAttribute('width', .01); q.setAttribute('height', .01); q.setAttribute('fill', 'none'); q.setAttribute('class', 'sonda'); el.append(q); return q; }); }
    el.classList.add('viva');
  }
  cambia(par) { if (par === this.par) return; this.par = par; if (!this.fig) { if (this.falta) globalThis.J?.reserva?.(this.el, par); return; } if (claveDe(this.tipo, par) === this.k) this.fig.cambia?.(par); else { this.guarda(); this.pide(); } }
  guarda() { if (!this.fig) return; this.g.remove(this.fig.o); M.E.remove(this.g); const l = libres.get(this.k) || []; if (l.length < (this.def.reserva ?? 3)) { l.push(this.fig); libres.set(this.k, l); } else this.fig.suelta?.(); this.fig = null; }
  cierra() { this.vivo = false; this.guarda(); this.el.classList?.remove('viva'); this.sondas?.forEach(q => q.remove()); }
  cuadro(dt) {
    if (!this.fig) return; const { el, info, def, g, mesa } = this;
    const r = this.sondas ? this.sondas[0].getBoundingClientRect() : el.getBoundingClientRect(); let ux, uy, vx, vy, x, y;
    if (this.sondas) { const b = this.sondas[1].getBoundingClientRect(), c = this.sondas[2].getBoundingClientRect(), m = q => [q.left + q.width / 2, q.top + q.height / 2]; [x, y] = m(r); const [bx, by] = m(b), [cx, cy] = m(c); ux = bx - x; uy = by - y; vx = cx - x; vy = cy - y; if (!ux && !uy && !vx && !vy) { g.visible = false; return; } }
    else { if (!r.width || !el.offsetWidth) { g.visible = false; return; } x = r.left + r.width / 2; y = r.top + r.height / 2; ux = r.width; uy = vx = 0; vy = -r.width; info.prop = r.height / r.width; }
    let op = 1; for (let e = el, n = 0; e && n < 5 && e !== M.caja; e = e.parentElement, n++) { const s = getComputedStyle(e); if (s.visibility === 'hidden' && !n) { op = 0; break; } op *= +s.opacity; } info.op = op; if (op < .04) { g.visible = false; return; }
    const izq = ux * -vy + uy * vx < 0; if (izq) { ux = -ux; uy = -uy; } info.izq = izq; info.px = x; info.py = y; info.w = Math.hypot(ux, uy); info.h = Math.hypot(vx, vy); info.t = M.t - this.t0;
    const D = mesa ? M.enc.mesa - (+el.dataset.z || def.z || 0) : M.d - (+el.dataset.z || def.z || 0), u = M.punto(x, y, D, A), e = g.matrix.elements, z = (info.w + info.h) / 2 * u; info.u = u; info.esc = z;
    e[0] = ux * u; e[1] = -uy * u; e[2] = 0; e[3] = 0; e[4] = vx * u; e[5] = -vy * u; e[6] = 0; e[7] = 0; e[8] = 0; e[9] = 0; e[10] = z; e[11] = 0; e[12] = A.x; e[13] = A.y; e[14] = A.z; e[15] = 1;
    if (M.enc.tipo !== 'plano') { g.matrix.extractRotation(M.cam.matrixWorld).multiply(m4.set(ux * u, vx * u, 0, 0, -uy * u, -vy * u, 0, 0, 0, 0, z, 0, 0, 0, 0, 1)).setPosition(A); }
    g.matrixWorldNeedsUpdate = true; g.visible = true; this.fig.cuadro?.(dt, M.t, info, el);
  }
}
const m4 = new T.Matrix4();
M.espejoDe = el => espejos.get(el)?.fig;
/* Compara lo que hay en la página con lo que hay en la escena. */
function sincroniza() {
  sucio = false; const c = M.caja;
  for (const [g, x] of [...vivos]) if (!g.isConnected) { vivos.delete(g); try { x.cierra?.(); } catch (e) { console.error(e); } }
  for (const q of M.guiones) for (const el of c.querySelectorAll(q.sel)) if (!vivos.has(el)) { try { vivos.set(el, q.crea(el, M) || {}); } catch (e) { console.error(e); vivos.set(el, {}); } }
  const hay = new Set(); for (const el of c.querySelectorAll('[data-f3]')) if (M.tipos[el.dataset.f3]) hay.add(el);
  for (const [el, e] of [...espejos]) if (!hay.has(el) || el.dataset.f3 !== e.tipo || el.closest('[data-suyo]')) { e.cierra(); espejos.delete(el); }
  for (const el of hay) {
    if (el.closest('[data-suyo]')) continue; // un guion lo lleva por su cuenta
    if (el.closest(PAPEL) && !el.closest('[data-vivo]')) { retrata(el); continue; }
    const par = el.dataset.par || '', e = espejos.get(el); if (e) e.cambia(par); else espejos.set(el, new Espejo(el, el.dataset.f3, par));
  }
  if (!M.jEnc) { M.W = c.clientWidth || M.W; M.H = c.clientHeight || M.H; } // al girar el teléfono, el encuadre se elige ya con la medida nueva
  const g = [...vivos.values()].filter(x => x.encuadre).at(-1), quiere = g ? (typeof g.encuadre === 'function' ? g.encuadre(M) : g.encuadre) : {}, j = JSON.stringify(quiere);
  if (j !== M.jEnc || quiere.pon !== M.ponEnc) { M.jEnc = j; M.ponEnc = quiere.pon; M.enc = { ...ENCUADRE, ...(M.H > M.W ? {} : { alto: 7, ojo: 4.6 }), ...quiere }; M.mide(); }
  const w = [...vivos.values()].filter(x => x.mundo !== undefined).at(-1); if (pideMundo && !pideMundo.el.isConnected) pideMundo = null;
  if (w) { if (w.mundo !== null) M.ponMundo(w.mundo); } else if (pideMundo) M.ponMundo(pideMundo.n);
  M.hayFondo = !!w || !!pideMundo || !!g;
}
M.ensucia = () => { sucio = true; };

/* ---------- fotos: la misma figura, quieta, para las listas ---------- */
const fotos = new Map(), listas = new Map(), cola = []; let F = null;
M.foto = (tipo, par = '', px = M.tipos[tipo]?.px || 256, el = null) => { const k = tipo + '|' + par + '|' + px; if (!fotos.has(k)) fotos.set(k, new Promise(ok => cola.push({ tipo, par, px, ok, el })).then(u => { if (u) listas.set(k, u); else fotos.delete(k); return u; })); else if (el) { const c = cola.find(c => c.tipo === tipo && c.par === par && c.px === px); if (c) c.el = el; } return fotos.get(k); };
M.fotoYa = (tipo, par = '') => listas.get(tipo + '|' + par + '|' + (M.tipos[tipo]?.px || 256)) || ''; // la foto, si ya está hecha
function retrata(el) { const def = M.tipos[el.dataset.f3], par = el.dataset.par || '', im = el.querySelector('image'); if (!def.caja || !im || el.dataset.hecha === par || im.getAttribute('href') && !el.dataset.hecha && im.dataset.fija !== undefined) return; el.dataset.hecha = par; M.foto(el.dataset.f3, par, undefined, el).then(u => { if (el.dataset.par !== par && par) return; if (u) im.setAttribute('href', u); else globalThis.J?.reserva?.(el, par); }); }
async function revela() {
  if (!cola.length || revela.va) return; revela.va = true; const { tipo, par, px, ok } = cola.splice(Math.max(0, cola.findIndex(c => c.el?.isConnected)), 1)[0], def = M.tipos[tipo];
  try {
    const q = def.trae?.(par), tarde = q && !q.hecho; if (tarde) await q; const { r } = M; if (!F) /* si ya está todo traído, la foto sale justo antes de pintar el cuadro y no cuesta más */ { F = { E: new T.Scene(), cam: new T.PerspectiveCamera(16, 1, .5, 60) }; F.E.environment = entornoDe(M.mundos[0].ambiente); F.E.environmentIntensity = .6; const s = new T.DirectionalLight('#fff2d8', 3.2), c = new T.DirectionalLight('#ffe0b0', 1.4); s.position.set(3, 5, 6); c.position.set(-4, 3, -5); F.E.add(s, c, new T.HemisphereLight('#ffffff', '#c9b8e8', .5)); }
    const [w, h] = def.caja, [ax, ay] = def.ancla || [w / 2, h / 2], n = Math.min(px, M.lienzo.width), al = Math.round(n * h / w); if (al > M.lienzo.height || !n) { cola.push({ tipo, par, px, ok }); return; }
    const fig = def.crea(par, M); fig.cambia?.(par, true); const g = new T.Group(); g.add(fig.o); g.position.set((ax - w / 2) / def.unidad, (h / 2 - ay) / def.unidad, 0); F.E.add(g); for (let i = 0; i < 6; i++) fig.cuadro?.(.05, 1.2, { op: 1, w: 1, h: 1, esc: 1, foto: true, t: 9 }, null);
    const hu = h / def.unidad; F.cam.aspect = w / h; F.cam.position.set(0, 0, hu / 2 / Math.tan(8 * RAD)); F.cam.updateProjectionMatrix();
    const v = new T.Vector4(), pr = r.getPixelRatio(), ex = r.toneMappingExposure; r.getViewport(v); r.toneMappingExposure = 1; r.setViewport(0, 0, n / pr, al / pr); r.setScissor(0, 0, n / pr, al / pr); r.setScissorTest(true); r.setClearColor(0, 0); r.clear(); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(F.E, F.cam); r.shadowMap.autoUpdate = sh;
    const c = document.createElement('canvas'); c.width = n; c.height = al; c.getContext('2d').drawImage(M.lienzo, 0, M.lienzo.height - al, n, al, 0, 0, n, al); r.setScissorTest(false); r.setViewport(v); r.toneMappingExposure = ex; if (tarde && M.lienzo.style.visibility !== 'hidden' && !M.sinPintar && M.W) r.render(M.E, M.cam); /* la foto se hizo sobre este mismo lienzo: se vuelve a pintar la escena para que no se vea un instante en la esquina */ F.E.remove(g); fig.suelta?.(); ok(c.toDataURL('image/png'));
  } catch (e) { console.warn('Sin foto', tipo, par, e); ok(''); } finally { revela.va = false; }
}

/* ---------- arranque y bucle ---------- */
const NIVELES = [{ dpr: 2 }, { dpr: 1.6 }, { dpr: 1.3 }, { dpr: 1.3, ligera: true }, { dpr: 1, ligera: true }, { dpr: 1, ligera: true, som: 1024 }, { dpr: .8, ligera: true, som: 1024 }];
const ponNivel = n => { M.nivel = n; const q = NIVELES[n]; M.dpr = q.dpr; M.ligera = !!q.ligera; M.mundo?.ligera(M.ligera); const som = q.som || 2048; if (M.sol.shadow.mapSize.x !== som) { M.sol.shadow.mapSize.set(som, som); M.sol.shadow.map?.dispose(); M.sol.shadow.map = null; } try { localStorage.setItem('rapi-3d-nivel', n); } catch {} M.mide(); };
export async function arranca({ base = '', caja, detalle = 1 }) {
  Object.assign(M, { base, caja, detalle }); const lienzo = M.lienzo = document.createElement('canvas'); lienzo.className = 'tresd'; lienzo.setAttribute('aria-hidden', 'true');
  const r = M.r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.setClearColor(0, 0);
  const E = M.E = new T.Scene(), cam = M.cam = new T.PerspectiveCamera(32, 1, .5, 90); E.add(cam); E.fog = new T.Fog('#bfe6a6', 10, 40);
  M.dirSol = v3(1, 1, 1); const sol = M.sol = new T.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.normalBias = .035; sol.shadow.bias = -.0004; sol.shadow.radius = 3.2; Object.assign(sol.shadow.camera, { near: 1, far: 42 }); sol.shadow.camera.layers.enable(1); /* capa 1: piezas que solo hacen sombra */ M.contra = new T.DirectionalLight(); M.relleno = new T.HemisphereLight(); E.add(sol, sol.target, M.contra, M.relleno);
  const ci = M.ci = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial()); ci.frustumCulled = false; ci.renderOrder = -10; E.add(ci);
  // rayos de sol
  const rm = M.rm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new T.Color() }, uF: { value: .3 } }, vertexShader: 'attribute float fa; varying vec2 u; varying float f; void main(){ u = uv; vec4 p = modelMatrix * vec4(position, 1.); f = fa * 3.; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec2 u; varying float f; uniform float uT, uF; uniform vec3 uC; void main(){ float s = sin(u.x * 3.1416), a = s * s * smoothstep(0., .45, u.y) * smoothstep(1., .8, u.y); gl_FragColor = vec4(uC * a * uF * (1. + .4 * sin(uT * .5 + f)), 1.); }' });
  const pr = [], fa = [], ur = [], ir = []; for (const [x, y, z, w, h] of [[-3.2, 3.4, -5, 1.1, 13], [-1.2, 3.2, -6.5, 1.9, 14], [1.2, 3.6, -4.2, .8, 12], [3.4, 3, -6, 2.2, 14], [5.6, 3.4, -5, 1.2, 13]]) { const n = fa.length, c = Math.cos(-.52), s = Math.sin(-.52); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const X = (a - .5) * w, Y = (b - .5) * h; pr.push(x + X * c - Y * s, y + X * s + Y * c, z); ur.push(a, b); fa.push(x); } ir.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const rg = new T.BufferGeometry(); for (const [n, l, k] of [['position', pr, 3], ['uv', ur, 2], ['fa', fa, 1]]) rg.setAttribute(n, new T.Float32BufferAttribute(l, k)); rg.setIndex(ir); E.add(M.rayos = new T.Mesh(rg, rm)); // los cinco, de un solo dibujo
  // polvo: polen, burbujas, chispas o nieve, según el mundo
  const np = 200, pp = new Float32Array(np * 3), pf = new Float32Array(np); for (let i = 0; i < np; i++) { pp.set([Math.random() * 16 - 8, Math.random() * 10 - .5, Math.random() * 9 - 5], i * 3); pf[i] = Math.random() * 6.3; } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('f', new T.BufferAttribute(pf, 1));
  const pm = M.pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uP: { value: 20 }, uC: { value: new T.Color() }, uCae: { value: 0 }, uDer: { value: 0 }, uTam: { value: 1 }, uOp: { value: 1 }, uX: { value: 0 }, uFor: { value: 0 }, uC2: { value: new T.Color() } }, vertexShader: 'attribute float f; uniform float uT, uP, uCae, uDer, uTam, uX; varying float a, h; void main(){ h = f; vec3 p = position; p.x = mod(p.x + 8. - uT * uDer - uX * .7, 16.) - 8.; p.y = mod(p.y + .5 - uT * uCae * (.7 + .3 * sin(f * 5.)), 10.) - .5; p.y += sin(uT * .7 + f) * .3; p.z += cos(uT * .5 + f * 2.) * .3; vec4 q = modelViewMatrix * vec4(p, 1.); a = .45 + .55 * sin(uT * 1.6 + f * 3.); gl_PointSize = uP * uTam * (1. + .8 * sin(f)) / -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: `varying float a, h; uniform vec3 uC, uC2; uniform float uOp, uFor, uT; void main(){ vec2 q = gl_PointCoord - .5; float o;
    if (uFor < .5) o = a * smoothstep(.5, .1, length(q)) * uOp;
    else { /* 1 pétalo · 2 corazón · 3 estrella: dan vueltas mientras caen */ float g = h * 4. + sin(uT * (.5 + .2 * sin(h * 7.)) + h * 9.) * (uFor > 1.5 ? .5 : 2.2), s = sin(g), c = cos(g), v = uFor > 1.5 ? 1. : .45 + .55 * abs(sin(uT * .9 + h * 5.)); q = mat2(c, -s, s, c) * q * 2.3; q.x /= v; float d;
      if (uFor < 1.5) { d = length(q * vec2(1.5 + .55 * q.y, 1.)) - .92; d = max(d, .20 - length(q - vec2(0., 1.02))); } else if (uFor < 2.5) { vec2 k = vec2(abs(q.x), .28 - q.y * 1.05); d = k.x + k.y > 1. ? length(k - vec2(.25, .75)) - .3535 : sqrt(min(dot(k - vec2(0., 1.), k - vec2(0., 1.)), dot(k - .5 * max(k.x + k.y, 0.), k - .5 * max(k.x + k.y, 0.)))) * sign(k.x - k.y); }
      else { float e = atan(q.x, -q.y), r = .66 + .17 * cos(e * 5.); d = length(q) - r; }
      o = smoothstep(.06, -.06, d) * uOp; }
    gl_FragColor = vec4(mix(uC, uC2, step(0., sin(h * 11.))) * (o > 0. ? 1. : 0.), o); }` }); const polvo = M.polvo = new T.Points(pg, pm); polvo.frustumCulled = false; E.add(polvo);
  /* El teléfono puede quitarle la memoria gráfica al ir a otra aplicación. Se espera a que la devuelva: cuatro segundos, contados solo con el juego a la vista. Lo pintado aparte (los entornos, el estudio de las fotos) se rehace. */
  const aguanta = () => { clearTimeout(M.tPerdido); if (M.perdido && !document.hidden) M.tPerdido = setTimeout(() => M.perdido && !document.hidden && M.alMorir?.(), 4000); };
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); M.perdido = true; aguanta(); }); document.addEventListener('visibilitychange', () => { aguanta(); tope = 1 / 60; mirado = -99; /* al volver puede haber cambiado el modo de bajo consumo */ }); lienzo.addEventListener('webglcontextrestored', () => { M.perdido = false; aguanta(); entornos.clear(); F = null; if (M.amb) M.ambiente(M.amb); });
  caja.prepend(lienzo); let nv = 0; try { nv = Math.max(0, Math.min(4, (+localStorage.getItem('rapi-3d-nivel') || 0) - 1)); } catch {} M.dpr = 2; ponNivel(nv);
  new MutationObserver(l => { if (l.some(m => m.type === 'attributes' || [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1 && !n.classList.contains('sonda')))) sucio = true; }).observe(caja, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-f3', 'data-par', 'data-suyo'] });
  addEventListener('resize', () => { M.jEnc = null; sucio = true; }); new ResizeObserver(() => { if (caja.clientWidth !== M.W || caja.clientHeight !== M.H) { M.jEnc = null; sucio = true; } }).observe(caja);
  await M.trae('rapi'); M.listo = true; M.activa = true; requestAnimationFrame(bucle); return M;
}
let ant = 0, cuenta = 0, lento = 0, flojo = 0, tope = 1 / 60, mira = 0, mirado = -99, libre = 9; const tramos = new Float32Array(45);
const baja = () => { flojo = 0; ponNivel(M.nivel + 1); M.r.render(M.E, M.cam); /* cambiar el tamaño borra el lienzo: sin esto se ve un destello */ };
/* El siguiente cuadro se pide justo después de este, para ir detrás del juego: primero mueve él las cosas y luego se pintan. */
const canal = new MessageChannel(); canal.port1.onmessage = () => requestAnimationFrame(bucle);
function bucle(ahora) { canal.port2.postMessage(0); const real = (ahora - ant) / 1000; ant = ahora; if (!M.activa || M.perdido || globalThis.J?.enPausa?.()) return; try { M.cuadro(Math.min(.05, real), real); } catch (e) { if (!bucle.dicho) { bucle.dicho = true; console.error(e); } } }
M.cuadro = (dt, real = dt) => {
  M.t += dt; M.dt = dt; const t = M.t; if (sucio) sincroniza(); if (!M.W) return;
  const plano = M.enc.tipo === 'plano'; if (plano) M.lente(M.enc.quieta ? 0 : Math.sin(t * .35) * .18, M.enc.quieta ? 0 : Math.sin(t * .27) * .06);
  for (const g of vivos.values()) g.cuadro?.(dt, t);
  M.velo += ((pideMundo?.brillo || 0) - M.velo) * Math.min(1, dt * 4);
  const w = M.mundo; if (w) { if (pideMundo && plano) M.X = pideMundo.px * M.k; w.T0.value = t; const V = plano ? vistaPlana : M.vista; if (V) w.mueve(M.X, V); w.cuadro?.(t, dt); }
  if (M.niebla) { const f = M.E.fog, v = Math.min(1, M.velo * 2.2); f.near = M.d + M.niebla[0] - v * 3; f.far = M.d + M.niebla[1] * (1 - v * .45); }
  for (const e of espejos.values()) e.cuadro(dt);
  M.ci.visible = !!w; const u = M.ci.material.uniforms; if (u) { u.uT.value = t; u.uA.value = M.W / M.H; } M.rm.uniforms.uT.value = M.pm.uniforms.uT.value = t; M.pm.uniforms.uX.value = M.X;
  const algo = M.hayFondo || espejos.size > 0; M.lienzo.style.visibility = algo ? '' : 'hidden'; if (cola.length && !revela.va && !mira) revela();
  if (!algo || M.sinPintar) { mira = 0; return; }
  if (mira) { if (--mira < 5) libre = Math.min(libre, real); if (mira) return; tope = libre > .026 ? libre : 1 / 60; if (tope < .02) baja(); }
  M.r.render(M.E, M.cam);
  /* Si el aparato va justo, baja la finura antes que perder fluidez: dos medidas seguidas de 45 cuadros (una, si va muy lento) sin contar sus 5 peores, que son el tirón de abrir una pantalla.
     Pero si es el navegador el que no pasa de 30 (modo de bajo consumo del iPhone, teléfono caliente), bajar no arregla nada: antes de la primera bajada se dejan 8 cuadros sin pintar y, si ni así corre más, ese es el tope del aparato. */
  if (t > 2 && real < .25) { tramos[cuenta] = real; if (++cuenta === 45) {
    cuenta = 0; const q = tramos.sort().subarray(0, 40).reduce((a, b) => a + b) / 40; if (q < .02) tope = 1 / 60;
    if (q > tope * 1.41 && M.nivel < NIVELES.length - 1) { if ((flojo += q > tope * 2.4 ? 2 : 1) > 1) { if (t - mirado < 20) baja(); else { mira = 8; mirado = t; libre = 9; flojo = 0; } } }
    else { flojo = 0; if (q > .06 && ++lento > 4) { M.alAtascarse?.(); lento = 0; } else if (q < .05) lento = 0; }
  } }
};
M.ponNivel = ponNivel; M.vivos = vivos; M.espejos = espejos;
