import { T, porPartes, cede } from './piezas.js';
import { carga } from './modelos.js';
import { creaKit, Siembra } from './mundos/base.js';
import { NIVELES, dprDe, vigilante, medidor } from './calidad.js';
import { luzDe } from './sencillo.js';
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
/* Se pinta después de lo opaco y al fondo del todo: solo cuesta donde de verdad se ve. */
const CIELO = q => new T.ShaderMaterial({ depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uS: { value: new T.Vector2(...(q.posSol || [.8, .75])) }, uV: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 u; uniform float uT, uA, uV; uniform vec2 uS;\n${q.cieloFunciones || ''}\nvec3 cielo(vec2 u, vec2 p, float t) { ${q.cielo} }\nvoid main(){ gl_FragColor = vec4(cielo(u, (u - uS) * vec2(uA * 1.1, 1.), uT), 1.);\n#include <colorspace_fragment>\n}` });
/* el plató donde se pinta el entorno (una bola de color y tres focos) se guarda: así sus programas solo se compilan una vez */
let plato = null;
const VENTANAS = [[7, 9, 8, 7, 5, 9], [-10, 7, 5, 4, 8, 3.4], [2, 12, -8, 10, 4, 5]]; // x, y, z, ancho, alto, fuerza
function entorno([abajo, medio, arriba]) {
  if (!plato) {
    const s = new T.Scene(), g = new T.SphereGeometry(20, 32, 16); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    for (const [x, y, z, w, h, i] of VENTANAS) { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color('#fff6e0').multiplyScalar(i), side: T.DoubleSide })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }
    plato = { s, g, e: new T.PMREMGenerator(M.r) };
  }
  const { s, g, e } = plato, p = g.attributes.position, c = g.attributes.color, a = new T.Color(abajo), b = new T.Color(medio), d = new T.Color(arriba);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, q = y < 0 ? a.clone().lerp(b, T.MathUtils.smoothstep(y, -.35, .02)) : b.clone().lerp(d, T.MathUtils.smoothstep(y, .0, .7)); c.setXYZ(i, q.r, q.g, q.b); }
  c.needsUpdate = true; return e.fromScene(s, .03, .1, 100, { size: 128 }).texture; // 128 basta: solo da luz y brillos suaves, y ocupa la cuarta parte
}
const entornos = new Map(), cielos = new Map();
const entornoDe = q => { const k = q.entorno.slice(0, 3).join(); if (!entornos.has(k)) entornos.set(k, entorno(q.entorno)); return entornos.get(k); };
/* Pone las luces y el cielo de un ambiente. Un guion puede mezclar dos: M.ambiente(a, b, t). */
M.entornoYa = () => M.amb ? entornoDe(M.amb) : null; let ultAmb = null;
/* sin entorno (aparatos flojos): su luz se suma al relleno */
const alRelleno = (l, [abajo, medio, arriba], k) => { const [ar, ab] = luzDe(VENTANAS, [abajo, medio, arriba]); l.color.multiplyScalar(l.intensity).add(c1.copy(ar).multiplyScalar(k)); l.groundColor.multiplyScalar(l.intensity).add(c1.copy(ab).multiplyScalar(k)); l.intensity = 1; };
const c1 = new T.Color(), c2 = new T.Color(), mezC = (o, a, b, t) => o.copy(c1.set(a)).lerp(c2.set(b), t), mezN = (a, b, t) => a + (b - a) * t;
M.ambiente = (a, b = a, t = 0) => {
  M.amb = t < .5 ? a : b; ultAmb = [a, b, t]; const { sol, contra, relleno, E } = M;
  mezC(sol.color, a.sol.color, b.sol.color, t); sol.intensity = mezN(a.sol.fuerza, b.sol.fuerza, t); M.dirSol.set(...a.sol.dir).normalize().lerp(A.set(...b.sol.dir).normalize(), t).normalize();
  mezC(contra.color, a.contra.color, b.contra.color, t); contra.intensity = mezN(a.contra.fuerza, b.contra.fuerza, t); contra.position.set(...a.contra.dir);
  mezC(relleno.color, a.relleno[0], b.relleno[0], t); mezC(relleno.groundColor, a.relleno[1], b.relleno[1], t); relleno.intensity = mezN(a.relleno[2], b.relleno[2], t);
  mezC(E.fog.color, a.niebla[0], b.niebla[0], t); M.niebla = [mezN(a.niebla[1], b.niebla[1], t), mezN(a.niebla[2], b.niebla[2], t)];
  E.environment = M.sencilla ? null : entornoDe(M.amb); E.environmentIntensity = mezN(a.entorno[3], b.entorno[3], t); if (M.sencilla) alRelleno(relleno, M.amb.entorno, E.environmentIntensity); M.r.toneMappingExposure = mezN(a.exposicion || 1, b.exposicion || 1, t);
  if (!cielos.has(M.amb)) { cielos.set(M.amb, CIELO(M.amb)); nuevas.push(M.ci); } M.ci.material = cielos.get(M.amb);
  const y = M.amb.rayos; M.rayos.visible = !!y; if (y) { M.rm.uniforms.uC.value.set(y[0]); M.rm.uniforms.uF.value = y[1]; }
  const p = M.amb.polvo; M.polvo.visible = !!p; if (p) { const u = M.pm.uniforms; u.uC.value.set(p.color); u.uCae.value = p.cae || 0; u.uDer.value = p.deriva || 0; u.uTam.value = p.tam || 1; u.uOp.value = p.fuerza ?? .9; u.uFor.value = p.forma || 0; u.uC2.value.set(p.color2 || p.color); M.pm.blending = p.solido ? T.NormalBlending : T.AdditiveBlending; M.polvo.geometry.setDrawRange(0, Math.min(200, p.n || 70)); }
};

/* ---------- mundos ---------- */
const hechos = new Map(); let pideMundo = null; // último J.pintarEscena vivo
/* El mundo n, por partes (así se puede ir haciendo antes de que haga falta). Se guardan dos como mucho para no llenar la memoria del teléfono. */
M.haceMundo = n => {
  let t = hechos.get(n); if (t) return t; const q = M.mundos[n];
  hechos.set(n, t = porPartes(function* () { let w = q.crea(creaKit({ solVista: v3(...q.ambiente.sol.dir).normalize(), detalle: M.detalle, contraluz: q.ambiente.contraluz })); if (w.next) w = yield* w; yield; if (!M.sencilla) entornoDe(q.ambiente); return w; }));
  const l = [...hechos.keys()].filter(Number.isInteger); /* los de nombre están vacíos: no cuentan */ for (const v of l) { if (l.length <= 2) break; if (v === n || v === M.nMundo) continue; l.splice(l.indexOf(v), 1); hechos.get(v).olvida()?.suelta(); hechos.delete(v); break; } return t;
};
/* Pone el mundo n; si no está acabado, lo acaba. */
M.ponMundo = n => {
  if (M.nMundo === n) return M.mundo;
  if (M.mundo) { M.E.remove(M.mundo.g, M.mundo.lejos); }
  if (n === null || n === undefined) { M.mundo = null; M.nMundo = undefined; return null; }
  const q = M.mundos[n]; M.nMundo = n; const w = M.haceMundo(n).ya();
  w.ligera(!!M.ligera, !!M.sencilla); M.mundo = w; M.E.add(w.g, w.lejos); M.ambiente(q.ambiente); if (M.W) M.colocaSol(); return w;
};
/* Cambia los colores de todo: 'aventura' o 'rosita' (M.temas[id] = los cinco mundos de cada uno). Suelta los mundos hechos, las figuras guardadas y las
   pantallas vivas, y el cuadro siguiente los hace de nuevo. Un guion con tema() sabe cambiar solo; los de alTema (cosas hechas una vez) reciben el aviso. */
M.ponTema = id => {
  if (!M.temas[id]) id = 'aventura'; if (M.tema === id) return; M.tema = id; const otro = new Set(Object.keys(M.temas[id]).map(k => isNaN(k) ? k : +k)); Object.assign(M.mundos, M.temas[id]); if (!M.r) { for (const f of M.alTema) f(id); return; }
  for (const [g, x] of [...vivos]) if (!x.tema) { vivos.delete(g); try { x.cierra?.(); } catch (e) { console.error(e); } } else x.tema(id);
  if (otro.has(M.nMundo)) { M.E.remove(M.mundo.g, M.mundo.lejos); M.mundo = null; M.nMundo = undefined; } for (const [n, w] of [...hechos]) if (otro.has(n)) { hechos.delete(n); w.olvida()?.suelta(); }
  for (const [q, m] of [...cielos]) if (m !== M.ci.material) { cielos.delete(q); m.dispose(); }
  for (const e of espejos.values()) e.cierra(); espejos.clear(); for (const l of libres.values()) for (const f of l) f.suelta?.(); libres.clear(); for (const f of M.alTema) f(id); M.jEnc = null; sucio = true;
};
M.pintarEscena = (el, n, { brillo = 0 } = {}) => { const h = { el, n, brillo, px: 0 }; pideMundo = h; sucio = true; return el._escena = { mover(px) { h.px = px; }, medir() {}, quitar() { if (pideMundo === h) pideMundo = null; delete el._escena; } }; };

/* ---------- cámara ---------- */
/* De píxeles de pantalla a un punto del mundo a distancia D de la cámara. Devuelve cuánto mide allí un píxel. */
M.punto = (px, py, D, sale) => { const p = M.cam.projectionMatrix.elements; sale.set((px / M.W * 2 - 1 + p[8]) / p[0] * D, (1 - py / M.H * 2 + p[9]) / p[5] * D, -D).applyMatrix4(M.cam.matrixWorld); return 2 * D / (M.H * p[5]); };
M.mide = () => {
  const c = M.caja; M.W = c.clientWidth; M.H = c.clientHeight; if (!M.W || !M.H) return; const { r, cam, enc } = M, dpr = M.dpr = dprDe(M.nivel, M.W, M.H);
  if (r.getPixelRatio() !== dpr || M.lienzo.width !== Math.floor(M.W * dpr) || M.lienzo.height !== Math.floor(M.H * dpr)) { r.setPixelRatio(dpr); r.setSize(M.W, M.H, false); } /* tocar el tamaño borra el lienzo: solo si cambia */ M.ap = M.H > M.W;
  if (enc.tipo === 'plano') {
    M.k = enc.alto / M.H; M.d = enc.alto / 2 / Math.tan(enc.fov / 2 * RAD); M.ojo = v3(0, enc.ojo, M.d); cam.rotation.set(0, 0, 0); M.lente(0, 0);
  } else enc.pon(M); // un guion con cámara propia fija cam, M.d y M.vista
  M.colocaSol(); M.pm.uniforms.uP.value = M.H * dpr * .11; for (const g of vivos.values()) g.mide?.();
};
/* balanceo: mueve la cámara sin mover el plano de juego */
M.lente = (dx, dy) => { const { cam, enc, k, d } = M, n = .5, f = d + 70, w = M.W * k / 2, q = n / d; cam.near = n; cam.far = f; cam.position.set(M.ojo.x + dx, M.ojo.y + dy, d); const x = cam.position.x, y = cam.position.y; cam.projectionMatrix.makePerspective((-w - x) * q, (w - x) * q, (enc.alto * (1 - enc.suelo) - y) * q, (-enc.alto * enc.suelo - y) * q, n, f, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true); };
const vistaPlana = { ventana(c, r) { const q = Math.max(.02, (M.d - c) / M.d), w = M.W * M.k / 2 * q; return [M.cam.position.x * (1 - q) - w - r, M.cam.position.x * (1 - q) + w + r]; }, ve(s, y, c, r) { return M.d - c > .6 - r; }, bajo(c) { const y = M.cam.position.y; return y - (y + M.enc.alto * M.enc.suelo) * (M.d - c) / M.d; } };
M.colocaSol = () => { const s = M.sol, e = M.enc, m = Math.min(e.sombra || 9, Math.max(M.W * M.k / 2, e.alto / 2 || 5) + 1.5), c = s.shadow.camera; if (c.right !== m) { Object.assign(c, { left: -m, right: m, top: m, bottom: -m }); c.updateProjectionMatrix(); } const o = e.centro || [0, e.tipo === 'plano' ? Math.min(3, e.alto * .25) : .6, -.6]; s.target.position.set(...o); s.position.copy(s.target.position).addScaledVector(M.dirSol, 18); const q = Siembra.sol; q.d.copy(M.dirSol); q.o.copy(s.target.position); q.a.set(q.d.z, 0, -q.d.x).normalize(); q.b.crossVectors(q.d, q.a); q.m = m; q.v++; M.sombraYa = true; };

/* ---------- figuras en espejo ---------- */
/* Un tipo de figura: { capa: 'mundo' (en el paisaje, con sombra) | 'mesa' (siempre delante), ancla: [x, y] y unidad en la caja del dibujo
   (ancla = dónde cae el 0,0,0 del modelo; unidad = cuánto mide allí 1 unidad), caja: [ancho, alto], clave?(par), trae?(par) → promesa,
   crea(par, M) → { o, cambia?(par), cuadro?(dt, t, info, el), suelta?() } }
   Sobre un <svg data-f3> se siguen posición, tamaño, giro y reflejo; sobre un elemento HTML, posición y tamaño (1 unidad = su ancho). */
const espejos = new Map(), libres = new Map(), vivos = new Map(), porNacer = [], NS = 'http://www.w3.org/2000/svg'; let sucio = true;
const claveDe = (tipo, par) => tipo + '|' + (M.tipos[tipo].clave?.(par) ?? '');
class Espejo {
  constructor(el, tipo, par) { Object.assign(this, { el, tipo, par, def: M.tipos[tipo], vivo: true, info: { op: 1, w: 1, h: 1, izq: false, px: 0, py: 0, esc: 1 } }); porNacer.push(this); }
  async pide() {
    const { def, el } = this; let par = this.par;
    try { const q = def.trae?.(par); if (q && !q.hecho) await q; } catch (e) { console.warn('Sin figura', this.tipo, e); if (this.vivo) { this.falta = true; globalThis.J?.reserva?.(el, this.par); } return; }
    if (!this.vivo) return; par = this.par; const k = claveDe(this.tipo, par), l = libres.get(k); this.k = k;
    this.fig = l?.length ? l.pop() : def.crea(par, M); this.fig.cambia?.(par, true); if (!this.g) { this.g = new T.Group(); this.g.matrixAutoUpdate = false; } this.g.add(this.fig.o); this.g.visible = false; M.E.add(this.g); this.t0 = M.t; this.mesa = (def.capa || 'mundo') === 'mesa' || el.dataset.capa === 'mesa'; if (this.mesa) this.fig.o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = false; } }); /* la niebla empieza mucho más allá: no hace falta quitársela, y así comparten programa con las demás */
    if (el.ownerSVGElement === null && el.tagName.toLowerCase() === 'svg') { const [ax, ay] = def.ancla || [def.caja[0] / 2, def.caja[1] / 2], u = def.unidad; this.sondas = [[ax, ay], [ax + u, ay], [ax, ay - u]].map(([x, y]) => { const q = document.createElementNS(NS, 'rect'); q.setAttribute('x', x - .005); q.setAttribute('y', y - .005); q.setAttribute('width', .01); q.setAttribute('height', .01); q.setAttribute('fill', 'none'); q.setAttribute('class', 'sonda'); el.append(q); return q; }); }
    el.classList.add('viva');
  }
  cambia(par) { if (par === this.par) return; this.par = par; if (!this.fig) { if (this.falta) globalThis.J?.reserva?.(this.el, par); return; } if (claveDe(this.tipo, par) === this.k) this.fig.cambia?.(par); else { this.guarda(); this.pide(); } }
  guarda() { if (!this.fig) return; this.g.remove(this.fig.o); M.E.remove(this.g); const l = libres.get(this.k) || []; if (l.length < (this.def.reserva ?? 3)) { l.push(this.fig); libres.set(this.k, l); } else this.fig.suelta?.(); this.fig = null; }
  cierra() { this.vivo = false; this.guarda(); this.el.classList?.remove('viva'); this.sondas?.forEach(q => q.remove()); }
  /* Primero se mide todo (mide) y luego se mueve (cuadro): así la página no tiene que recolocarse a mitad. Preguntar cuesta: cada cuadro solo se mira la caja; los
     puntos de dentro (giro, reflejo) y la opacidad de los padres, si la caja ha cambiado, si algo de la página acaba de empezar a moverse (atentos) o, por si acaso, uno de cada tres. */
  mide(n) {
    const { el, info, sondas: s } = this, e = el.getBoundingClientRect(), k = this.ca, otro = !k || k.left !== e.left || k.top !== e.top || k.width !== e.width || k.height !== e.height; this.ca = e; if (otro) this.vivo2 = 6; else if (this.vivo2 > 0) this.vivo2--;
    const todo = this.vivo2 > 0 || atentos > 0 || (n + turnoE) % 3 === 0 || info.op < 1 && info.op > 0; if (!todo) return; const a = s ? s[0].getBoundingClientRect() : e, x = a.left + a.width / 2, y = a.top + a.height / 2; this.x = x; this.y = y; this.hay = true;
    if (s) { const b = s[1].getBoundingClientRect(), c = s[2].getBoundingClientRect(), ux = b.left + b.width / 2 - x, uy = b.top + b.height / 2 - y, vx = c.left + c.width / 2 - x, vy = c.top + c.height / 2 - y; if (ux !== this.ux || uy !== this.uy || vx !== this.vx || vy !== this.vy) this.vivo2 = 6; this.ux = ux; this.uy = uy; this.vx = vx; this.vy = vy; if (!ux && !uy && !vx && !vy) { this.hay = false; return; } }
    else { if (!a.width || !el.offsetWidth) { this.hay = false; return; } this.ux = a.width; this.uy = this.vx = 0; this.vy = -a.width; info.prop = a.height / a.width; }
    let op = 1; for (let e = el, n = 0; e && n < 5 && e !== M.caja; e = e.parentElement, n++) { const s = getComputedStyle(e); if (s.visibility === 'hidden' && !n) { op = 0; break; } op *= +s.opacity; } if (op !== info.op) this.vivo2 = 6; info.op = op;
  }
  cuadro(dt) {
    if (!this.fig) return; const { el, info, def, g, mesa, x, y } = this; if (!this.hay || info.op < .04) { g.visible = false; return; } let { ux, uy, vx, vy } = this;
    const izq = ux * -vy + uy * vx < 0; if (izq) { ux = -ux; uy = -uy; } info.izq = izq; info.px = x; info.py = y; info.w = Math.hypot(ux, uy); info.h = Math.hypot(vx, vy); info.t = M.t - this.t0;
    const D = mesa ? M.enc.mesa - (+el.dataset.z || def.z || 0) : M.d - (+el.dataset.z || def.z || 0), u = M.punto(x, y, D, A), e = g.matrix.elements, z = (info.w + info.h) / 2 * u; info.u = u; info.esc = z;
    e[0] = ux * u; e[1] = -uy * u; e[2] = 0; e[3] = 0; e[4] = vx * u; e[5] = -vy * u; e[6] = 0; e[7] = 0; e[8] = 0; e[9] = 0; e[10] = z; e[11] = 0; e[12] = A.x; e[13] = A.y; e[14] = A.z; e[15] = 1;
    if (M.enc.tipo !== 'plano') { g.matrix.extractRotation(M.cam.matrixWorld).multiply(m4.set(ux * u, vx * u, 0, 0, -uy * u, -vy * u, 0, 0, 0, 0, z, 0, 0, 0, 0, 1)).setPosition(A); }
    g.matrixWorldNeedsUpdate = true; g.visible = true; this.fig.cuadro?.(dt, M.t, info, el);
  }
}
/* cuadros que quedan mirándolo todo, y el turno de los que están quietos */
let atentos = 0, turnoE = 0; const atiende = () => { atentos = 5; };
const m4 = new T.Matrix4();
M.espejoDe = el => espejos.get(el)?.fig;
/* Lo que una pantalla nueva necesita y aún no está hecho (su mundo y lo que su guion diga en «antes») se hace a trozos, cuadro a cuadro, sin parar la
   página. Mientras, si la pantalla de antes ya no está, el lienzo se queda quieto. Lo normal es que adelanta.js lo tenga hecho y no se espere nada. */
const trozo = () => (M.telon ? 120 : quieto ? 40 : 8); let quieto = true; M.enObras = () => quieto; // milisegundos por cuadro: más si aún no hay nada nuevo que pintar, y más aún con el telón echado (no se ve ni se toca nada: que acabe antes)
function antesala(c) {
  const fin = performance.now() + trozo(), l = []; let suyo = [...vivos].some(([g, x]) => g.isConnected && x.mundo !== undefined);
  for (const q of M.guiones) if (q.antes || q.suMundo !== undefined) for (const el of c.querySelectorAll(q.sel)) { if (vivos.has(el)) continue; if (q.suMundo !== undefined) { suyo = true; const m = typeof q.suMundo === 'function' ? q.suMundo(M) : q.suMundo; if (m) l.push(M.haceMundo(m)); } l.push(...q.antes?.(M, el) || []); }
  if (!suyo && pideMundo?.el.isConnected) l.unshift(M.haceMundo(pideMundo.n));
  for (const t of l) while (!t.hecho) { t.poco(M); if (performance.now() > fin) return l.every(t => t.hecho); } return true;
}
/* acaba un trabajo a ratos y lo da: para lo que se pide con la pantalla ya puesta */
M.aRatos = async t => { let fin = performance.now() + 6; while (!t.poco(M)) if (performance.now() > fin) { await cede(); fin = performance.now() + 6; } return t.ya(); };
/* para el «trae» de una figura: después de su archivo, su trabajo pesado a ratos (una vez) */
const van = new WeakMap(); M.sinPrisa = (obra, antes) => {
  if (obra.hecho && (!antes || antes.hecho)) return antes; let p = van.get(obra); if (p && !p.hecho) return p;
  van.set(obra, p = Promise.resolve(antes).then(() => M.aRatos(obra)).then(() => { p.hecho = true; })); p.catch(() => van.delete(obra)); return p;
};

/* Materiales nuevos: se mandan compilar todos a la vez y no se pinta hasta que la gráfica avisa de que los tiene (la página sigue viva). Preguntar
   antes por ellos lo pararía todo. Pasado un tiempo se pinta igual. */
const nuevas = [], mete = T.Object3D.prototype.add; T.Object3D.prototype.add = function (o) { mete.apply(this, arguments); if (M.E && arguments.length === 1) { let p = this; while (p.parent) p = p.parent; if (p === M.E) nuevas.push(o); } return this; }; // lo que entra en la escena, suelto o en un grupo que ya estaba
const urgen = new Set(), sabidos = new WeakSet(); let espero = 0;
const porVer = [], tarde = [], luego = new Set(), tropa = { l: [], traverse(f) { this.l.forEach(f); }, traverseVisible() {} };
/* Si un mismo material lo llevan mallas de distinta clase (sueltas, copias, con huesos…), three le vuelve a buscar el programa cada vez que pasa de una a otra, en cada
   cuadro: es de lo más caro de pintar. Aquí cada clase tiene su gemelo: lee todo del original (colores, opacidad…) y solo guarda aparte su programa. Se cambia al
   apuntar cada malla para pintarla: ni las figuras ni los guiones se enteran. */
const claseDe = (o, g) => (o.isInstancedMesh ? o.instanceColor ? 3 : 1 : 0) + (o.isSkinnedMesh ? 4 : 0) + (g.attributes.color?.itemSize === 4 ? 8 : 0) + (g.morphAttributes.position?.length || 0) * 16;
const gemelo = (o, g, m) => {
  const c = claseDe(o, g); if (m._clase === undefined) m._clase = c; if (m._clase === c || m.transparent && m.side === T.DoubleSide && !m.forceSinglePass) return m;
  if (!m._gemelos) { m._gemelos = []; m.addEventListener('dispose', () => m._gemelos.forEach(q => q.dispose())); }
  return m._gemelos[c] ||= Object.create(m, { id: { value: new T.Material().id }, _listeners: { value: undefined, writable: true } });
};
const alistar = () => { const l = M.r.renderLists.get(M.E, 0); if (l._gemelos) return; l._gemelos = true; const mete3 = l.push; l.push = (o, g, m, orden, z, tramo, cam) => { if (o.count === 0) return; /* copias, y ninguna */ m = gemelo(o, g, m); o._k = (o.userData.hondo || 0) * 1e5 + (M.r.properties.get(m).currentProgram?.id || 0); mete3(o, g, m, orden, z, tramo, cam); }; };
/* y lo mismo con las sombras, que three pinta todas con un solo material: uno por clase de malla y cara */
const deSombra = new Map(), pedidas = new Set(), ponSombra = q => {
  if (!q.isMesh || q.customDepthMaterial) return; const m = Array.isArray(q.material) ? q.material[0] : q.material; if (m.alphaTest > 0 || m.alphaToCoverage || m.displacementMap) return;
  const lado = m.shadowSide ?? [T.BackSide, T.FrontSide, T.DoubleSide][m.side], k = claseDe(q, q.geometry) * 4 + lado; let x = deSombra.get(k); if (!x) { deSombra.set(k, x = new T.MeshDepthMaterial({ side: lado })); Object.defineProperty(x, 'map', { get: () => null, set() {} }); x._sombra = true; } q.customDepthMaterial = x;
};
const pide3 = (l, s) => { tropa.l = l; for (const m of M.r.compile(tropa, M.cam, M.E)) for (const p of M.r.properties.get(m).programs?.values() || []) s.add(p); tropa.l = []; };
/* para compile(): la malla con el material que de verdad se pinta */
const vestida = q => { const m = q.material, x = Array.isArray(m) ? m : gemelo(q, q.geometry, m); return x === m ? q : Object.create(q, { material: { value: x } }); };
/* los programas de la sombra no pasan por compile(): se piden una vez por clase de malla */
const gemela = q => { ponSombra(q); const x = q.customDepthMaterial; if (!q.castShadow || !x?._sombra || pedidas.has(x)) return null; pedidas.add(x); return Object.create(q, { material: { value: x } }); };
/* manda compilar lo de esas mallas y dice con qué programas se pintan */
M.compila = l => {
  const s = new Set(), { r, E, sol } = M, g = sol.shadow.map ? l.map(gemela).filter(q => q) : []; pide3(l.map(vestida), s);
  if (g.length) { const niebla = E.fog, d = r.getRenderTarget(); E.fog = null; r.setRenderTarget(sol.shadow.map); pide3(g, s); r.setRenderTarget(d); E.fog = niebla; } return s;
};
/* Un programa ya compilado se estrena preguntándole por sus datos, que es lo que cuesta la primera vez. Si el navegador no sabe decir cuándo lo está
   (KHR_parallel_shader_compile), se deja una señal detrás de lo mandado y se espera a que la gráfica llegue a ella. */
const cercas = new WeakMap();
const lista = p => { const g = M.r.getContext(); if (M.r.extensions.has('KHR_parallel_shader_compile')) return p.isReady(); let f = cercas.get(p); if (!f) { cercas.set(p, f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0)); g.flush(); return !f; } if (g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED) return false; g.deleteSync(f); return true; };
let otraVida = false; /* la gráfica se perdió y ha vuelto: los programas de antes ya no están ni van a llegar */
M.estrena = p => { if (sabidos.has(p) || !p.program || otraVida && !M.r.getContext().isProgram(p.program)) return true; if (!lista(p)) return false; p.getUniforms(); p.getAttributes(); sabidos.add(p); return true; };
function falta() {
  const mira3 = (o, ve) => { ve = ve && o.visible; ponSombra(o); if (o.material) (ve ? porVer : tarde).push(o); for (const h of o.children) mira3(h, ve); }; for (const o of nuevas.splice(0)) mira3(o, true);
  const ya = performance.now(), fin = ya + trozo(), queda = () => performance.now() < fin; while (porVer.length && queda()) for (const p of M.compila(porVer.splice(0, 2))) if (!sabidos.has(p)) urgen.add(p);
  if (!porVer.length) for (const p of urgen) { if (!queda()) break; if (M.estrena(p)) urgen.delete(p); }
  if (porVer.length || urgen.size) { if (ya - (espero ||= ya) < 4000) return true; porVer.length = 0; urgen.clear(); } espero = 0;
  if (tarde.length) for (const p of M.compila(tarde.splice(0, 1))) if (!sabidos.has(p)) luego.add(p); /* lo que aún no se ve, sin esperarlo */ if (queda()) for (const p of luego) { if (M.estrena(p)) luego.delete(p); break; } return false;
}

/* ---------- preparar antes de tiempo (adelanta.js) ---------- */
/* Una figura hecha de antemano, que se queda en la reserva para quien la pida. guarda() la deja allí. */
M.prepara = async (tipo, par) => {
  const def = M.tipos[tipo], k = claveDe(tipo, par); await def.trae?.(par, M); const f = libres.get(k)?.pop() || def.crea(par, M); f.cambia?.(par, true);
  return { o: f.o, guarda() { const l = libres.get(k) || []; if (l.length < (def.reserva ?? 3)) { l.push(f); libres.set(k, l); } else f.suelta?.(); } };
};
/* Pinta algo una vez sin que se vea (a tamaño cero, delante de la cámara): sus datos suben ya a la gráfica. */
const estrenos = [], rincon = new T.Group(); rincon.scale.setScalar(0); rincon.position.z = -12;
M.pintaYa = o => new Promise(ok => estrenos.push({ o, ok }));
function estreno() {
  const x = estrenos.shift(), l = []; if (x.o.parent) { x.ok(); return null; } /* ya está en la escena */ if (rincon.parent !== M.cam) mete.call(M.cam, rincon); x.o.traverse(q => { if (q.isMesh && q.frustumCulled) { l.push(q); q.frustumCulled = false; } });
  mete.call(rincon, x.o); return () => { rincon.remove(x.o); for (const q of l) q.frustumCulled = true; x.ok(); };
}
/* ---------- telón ----------
   Mientras se prepara una pantalla nueva el lienzo sigue enseñando la de antes. Para que no se vean mezcladas, lo de la nueva espera escondido (al arrancar, con la
   pantalla de carga puesta) y su tiempo parado: sale todo junto y desde el principio, con su primer cuadro pintado. Las listas de papel tapan lo de detrás: esas salen
   ya. Nunca dura más de cinco segundos. Con M.telon echado, el juego tampoco corre (p.cuadro, en nucleo.js). */
let pagina = null, pintada = null, harta = null, carga1 = null, barra = null, sinBarra = true; M.telon = null; /* la de carga, para quitarla al salir la portada */ M.guardaCarga = el => !!el && !pintada && !!(carga1 = el);
const alzaTelon = () => { const q = M.telon; if (!q) return; M.telon = null; clearInterval(q.iv); q.el.style.clipPath = barra.style.clipPath = ''; };
const echaTelon = () => {
  const q = M.telon, el = pagina; if (q?.el === el) { q.sale = false; return; } alzaTelon(); if (!el || el === pintada || el === harta || el.querySelector('.hoja')) return;
  const t = performance.now(), nada = 'inset(50%)'; barra ||= document.querySelector('#barra'); el.style.clipPath = nada; if (sinBarra) barra.style.clipPath = nada;
  M.telon = { el, t, sale: false, iv: setInterval(() => { if (M.activa && !M.perdido && performance.now() - t < 5000) return; harta = el; salio(); }, 250) };
};
/* lo que ha entrado con una animación de CSS mientras esperaba, otra vez desde el principio. Dice si hay que dejar pasar un cuadro para que se note */
const deNuevo = () => { const q = M.telon; if (!q || q.sale || performance.now() - q.t < 120) return false; q.sale = true; for (const a of q.el.getAnimations?.({ subtree: true }) || []) a.currentTime = 0; return true; };
const salio = () => { if (pagina !== harta && pagina?.classList.contains('espera3d')) return; /* la portada, sin sus letras todavía */ pintada = pagina; if (barra ||= document.querySelector('#barra')) sinBarra = barra.hidden; alzaTelon(); carga1?.remove(); carga1 = null; };
/* Compara lo que hay en la página con lo que hay en la escena. */
function sincroniza() {
  const c = M.caja; pagina = [...c.querySelectorAll('.pantalla, .etapa')].at(-1); let cae = pagina !== pintada; for (const [g, x] of vivos) if (!g.isConnected && x.encuadre) cae = true; if (M.nMundo !== undefined && pideMundo && pideMundo.n !== M.nMundo) cae = true;
  if (!antesala(c)) { M.aguarda ||= cae; return; } M.aguarda = false; sucio = false;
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
  M.hayFondo = !!w || !!pideMundo || !!g; M.papel = !espejos.size && [...vivos.values()].some(x => x.papel);
}
M.ensucia = () => { sucio = true; };

/* ---------- fotos: la misma figura, quieta, para las listas ---------- */
const fotos = new Map(), listas = new Map(), cola = []; let F = null;
M.foto = (tipo, par = '', px = M.tipos[tipo]?.px || 256, el = null) => { const k = tipo + '|' + par + '|' + px; if (!fotos.has(k)) fotos.set(k, new Promise(ok => cola.push({ tipo, par, px, ok, el })).then(u => { if (u) listas.set(k, u); else fotos.delete(k); return u; })); else if (el) { const c = cola.find(c => c.tipo === tipo && c.par === par && c.px === px); if (c) c.el = el; } return fotos.get(k); };
M.fotoYa = (tipo, par = '') => listas.get(tipo + '|' + par + '|' + (M.tipos[tipo]?.px || 256)) || ''; // la foto, si ya está hecha
function retrata(el) { const def = M.tipos[el.dataset.f3], par = el.dataset.par || '', im = el.querySelector('image'); if (!def.caja || !im || el.dataset.hecha === par || im.getAttribute('href') && !el.dataset.hecha && im.dataset.fija !== undefined) return; el.dataset.hecha = par; M.foto(el.dataset.f3, par, undefined, el).then(u => { if (el.dataset.par !== par && par) return; if (u) im.setAttribute('href', u); else globalThis.J?.reserva?.(el, par); }); }
async function revela() {
  if (!cola.length || revela.va) return; revela.va = true; const pide = cola.splice(Math.max(0, cola.findIndex(c => c.el?.isConnected)), 1)[0], { tipo, par, px, ok } = pide, def = M.tipos[tipo];
  try {
    const q = !pide.traido && def.trae?.(par); if (q && !q.hecho) { await q; pide.traido = true; cola.unshift(pide); return; } /* la foto se hace sobre el lienzo de verdad: siempre justo antes de pintar el cuadro, que la tapa */ const { r } = M; if (!F) { F = { E: new T.Scene(), cam: new T.PerspectiveCamera(16, 1, .5, 60) }; F.E.environmentIntensity = .6; F.E.fog = new T.Fog('#fff', 1e4, 2e4); /* niebla que no llega y sol con sombra de fuerza 0: se ve igual, y sirve el mismo programa que en la escena */ const s = new T.DirectionalLight('#fff2d8', 3.2), c = new T.DirectionalLight('#ffe0b0', 1.4); s.position.set(3, 5, 6); c.position.set(-4, 3, -5); s.castShadow = true; s.shadow.intensity = 0; const l = new T.HemisphereLight('#ffffff', '#c9b8e8', .5); F.E.add(s, c, l); if (M.sencilla) alRelleno(l, M.mundos[0].ambiente.entorno, .6); else F.E.environment = entornoDe(M.mundos[0].ambiente); r.compile(new T.Group(), F.cam, F.E); }
    const [w, h] = def.caja, [ax, ay] = def.ancla || [w / 2, h / 2], n = Math.min(px, M.lienzo.width), al = Math.round(n * h / w); if (al > M.lienzo.height || !n) { cola.push({ tipo, par, px, ok }); return; }
    const fig = def.crea(par, M); fig.cambia?.(par, true); const g = new T.Group(); g.add(fig.o); g.position.set((ax - w / 2) / def.unidad, (h / 2 - ay) / def.unidad, 0); F.E.add(g); for (let i = 0; i < 6; i++) fig.cuadro?.(.05, 1.2, { op: 1, w: 1, h: 1, esc: 1, foto: true, t: 9 }, null);
    const hu = h / def.unidad; F.cam.aspect = w / h; F.cam.position.set(0, 0, hu / 2 / Math.tan(8 * RAD)); F.cam.updateProjectionMatrix();
    const v = new T.Vector4(), pr = r.getPixelRatio(), ex = r.toneMappingExposure; r.getViewport(v); r.toneMappingExposure = 1; r.setViewport(0, 0, n / pr, al / pr); r.setScissor(0, 0, n / pr, al / pr); r.setScissorTest(true); r.setClearColor(0, 0); r.clear(); const sh = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.render(F.E, F.cam); r.shadowMap.needsUpdate = sh;
    const c = document.createElement('canvas'); c.width = n; c.height = al; c.getContext('2d').drawImage(M.lienzo, 0, M.lienzo.height - al, n, al, 0, 0, n, al); r.setScissorTest(false); r.setViewport(v); r.toneMappingExposure = ex; F.E.remove(g); fig.suelta?.(); if (r.getContext().isContextLost()) { cola.unshift(pide); return; } /* se la han quitado justo ahora: saldría en blanco */ c.toBlob(b => ok(b ? URL.createObjectURL(b) : ''), 'image/png'); // sin parar a esperar a que se escriba
  } catch (e) { console.warn('Sin foto', tipo, par, e); ok(''); } finally { revela.va = false; }
}

/* ---------- arranque y bucle ---------- */
/* Los escalones y quién los decide están en calidad.js; aquí, lo que cambia en cada uno. El radio de la sombra se encoge con su mapa: el borde queda igual de suave. */
const ponNivel = n => {
  const q = NIVELES[n], s = M.sol.shadow, otra = !!q.sencilla !== !!M.sencilla; M.nivel = n; M.ligera = !!q.ligera; M.sencilla = !!q.sencilla; M.mundo?.ligera(M.ligera, M.sencilla);
  if (otra) { F = null; if (ultAmb) { const c = M.ci.material; M.ambiente(...ultAmb); M.ci.material = c; } }
  if (s.mapSize.x !== q.som) { s.mapSize.set(q.som, q.som); s.radius = 3.2 * q.som / 2048; s.map?.dispose(); s.map = null; } M.sombraYa = true; try { localStorage.setItem('rapi-3d-nivel', n); } catch { /* sin memoria */ } M.mide();
};
/* Cielo cocido (aparatos flojos): el mismo cielo, pintado en una foto pequeña que se renueva cada seis cuadros (o si el guion lo mueve); en la pantalla solo se copia. */
let coc = null; const cuece = () => {
  const { r, ci } = M, u = ci.material.uniforms, w = Math.ceil(M.W * .3), h = Math.ceil(M.H * .3); if (!coc) { const t = new T.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: T.SRGBColorSpace }), E = new T.Scene(), m = new T.Mesh(ci.geometry); m.frustumCulled = false; E.add(m); coc = { t, E, m, n: 0, k: '' }; ciF.material = new T.ShaderMaterial({ depthWrite: false, uniforms: { uF: { value: t.texture } }, vertexShader: ci.material.vertexShader, fragmentShader: 'varying vec2 u; uniform sampler2D uF; void main(){ gl_FragColor = vec4(texture2D(uF, u).rgb, 1.);\n#include <colorspace_fragment>\n}' }); }
  const k = ci.material.id + '|' + u.uS?.value.x + '|' + u.uS?.value.y + '|' + u.uV?.value + '|' + w + '|' + h; if (k === coc.k && ++coc.n < 6) return; coc.k = k; coc.n = 0; coc.t.setSize(w, h); coc.m.material = ci.material; const s = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(coc.t); r.render(coc.E, M.cam); r.setRenderTarget(null); r.shadowMap.needsUpdate = s;
};
let ciF = null; M.pinta = () => { alistar(); const { ci } = M, ve = ci.visible; ciF.visible = !!(M.sencilla && ve && ci.material.uniforms); if (ciF.visible) { cuece(); ci.visible = false; } M.r.render(M.E, M.cam); ci.visible = ve; };
/* La sombra se rehace en cada cuadro si algo de lo que la echa se ha movido con el camino; si solo respiran las figuras, cada dos (según el escalón). */
let nSom = 0, xSom = 0, camSom = v3(); const tocaSombra = () => { const c = M.cam.position, corre = !M.sencilla && Math.abs(M.X - xSom) > 1e-4 || M.enc.tipo === 'mapa' && c.distanceToSquared(camSom) > 1e-5, si = M.sombraYa || corre || ++nSom >= NIVELES[M.nivel].cada; if (si) { nSom = 0; M.sombraYa = false; xSom = M.X; camSom.copy(c); } M.r.shadowMap.needsUpdate = si; };
/* Lo opaco, de delante a atrás por grupos (hondo: 0 las figuras, 1… el paisaje según lo lejos que está): así casi nada se pinta para taparlo después. Dentro de cada grupo, juntos los
   que llevan el mismo programa y luego el mismo material: cada cambio cuesta. «_k» lo apunta alistar() al meter cada malla en la lista. */
const orden = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.object._k - b.object._k || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
export async function arranca({ base = '', caja, detalle = 1 }) {
  Object.assign(M, { base, caja, detalle }); const lienzo = M.lienzo = document.createElement('canvas'); lienzo.className = 'tresd'; lienzo.setAttribute('aria-hidden', 'true');
  const r = M.r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = T.PCFShadowMap; r.setOpaqueSort(orden); r.toneMapping = T.NeutralToneMapping; r.setClearColor(0, 0); r.debug.checkShaderErrors = false; // comprobarlos obliga a esperar a cada uno
  const E = M.E = new T.Scene(), cam = M.cam = new T.PerspectiveCamera(32, 1, .5, 90); E.add(cam); E.fog = new T.Fog('#bfe6a6', 10, 40);
  M.dirSol = v3(1, 1, 1); const sol = M.sol = new T.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.normalBias = .035; sol.shadow.bias = -.0004; sol.shadow.radius = 3.2; Object.assign(sol.shadow.camera, { near: 1, far: 42 }); sol.shadow.camera.layers.enable(1); /* capa 1: piezas que solo hacen sombra */ M.contra = new T.DirectionalLight(); M.relleno = new T.HemisphereLight(); E.add(sol, sol.target, M.contra, M.relleno);
  r.render(E, cam); /* aún vacío: deja las luces contadas y la sombra creada; si no, lo del primer cuadro se compila dos veces */
  const ci = M.ci = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial()); ciF = new T.Mesh(ci.geometry); for (const q of [ci, ciF]) { q.frustumCulled = false; q.renderOrder = 90; E.add(q); } ciF.visible = false;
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
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); M.perdido = true; aguanta(); }); document.addEventListener('visibilitychange', () => { aguanta(); V?.olvida(); /* al volver puede haber cambiado el modo de bajo consumo */ }); lienzo.addEventListener('webglcontextrestored', () => { M.perdido = false; otraVida = true; urgen.clear(); luego.clear(); porVer.length = tarde.length = 0; pedidas.clear(); aguanta(); entornos.clear(); plato = F = null; coc?.t.dispose(); coc = null; M.sombraYa = true; if (ultAmb) { const c = M.ci.material; M.ambiente(...ultAmb); M.ci.material = c; } });
  caja.prepend(lienzo); V = M.vigila = vigilante(M, ponNivel); etiqueta = medidor(M, V); tactil = matchMedia('(pointer: coarse)').matches; ponNivel(V.empieza());
  new MutationObserver(l => { if (l.some(m => m.type === 'attributes' || [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1 && !n.classList.contains('sonda')))) sucio = true; }).observe(caja, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-f3', 'data-par', 'data-suyo'] });
  new MutationObserver(atiende).observe(caja, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); for (const q of ['animationstart', 'transitionrun', 'animationend', 'transitionend']) caja.addEventListener(q, atiende, { passive: true });
  addEventListener('resize', () => { M.jEnc = null; sucio = true; }); new ResizeObserver(() => { if (caja.clientWidth !== M.W || caja.clientHeight !== M.H) { M.jEnc = null; sucio = true; } }).observe(caja);
  await M.trae('rapi'); M.listo = true; M.activa = true; requestAnimationFrame(bucle); return M;
}
let ant = 0, antS = 0, V = null, etiqueta = null, tactil = false, sinc = 0, fallos = 0;
/* Cuánto hay que esperar entre cuadro y cuadro. En las listas de papel el mundo solo asoma por los bordes: basta con 15 por segundo (si hay fotos por hacer o algo ha cambiado, a toda marcha).
   Si el aparato no llega a 60, 30 justos. Y en un móvil de 120, con 60 sobra: la mitad de calor. */
const espera = () => sucio ? 0 : M.papel && !cola.length && !estrenos.length && !sucio && M.t - sinc > .6 ? .06 : V.sujeta ? .027 : tactil ? .0105 : 0;
/* El siguiente cuadro se pide justo después de este, para ir detrás del juego: primero mueve él las cosas y luego se pintan. */
const canal = new MessageChannel(); canal.port1.onmessage = () => requestAnimationFrame(bucle);
function bucle(ahora) { canal.port2.postMessage(0); const real = (ahora - ant) / 1000; if (real < espera()) return; ant = ahora; const s = globalThis.J?.reloj?.(ahora) ?? ahora, suave = Math.max(0, s - antS) / 1000; antS = s; /* el mismo reloj que el juego */ if (!M.activa || M.perdido || globalThis.J?.enPausa?.()) return; try { M.cuadro(Math.min(M.papel ? .08 : .05, suave), real); fallos = 0; } catch (e) { if (!bucle.dicho) { bucle.dicho = true; console.error(e); } if (++fallos === 90) M.alMorir?.(); /* segundo y medio sin un cuadro bueno: no se va a arreglar, se sigue en dibujos */ } }
M.cuadro = (dt, real = dt) => {
  const antes = performance.now(); if (M.telon) dt = 0; M.t += dt; M.dt = dt; const t = M.t; if (sucio) { sincroniza(); sinc = t; } if (M.aguarda || !M.W) { quieto = true; if (M.W) echaTelon(); return; }
  if (porNacer.length) { const fin = performance.now() + trozo(); do { const e = porNacer.shift(); if (e.vivo && !e.fig) e.pide(); } while (porNacer.length && performance.now() < fin); }
  const plano = M.enc.tipo === 'plano'; if (plano) M.lente(M.enc.quieta ? 0 : Math.sin(t * .35) * .18, M.enc.quieta ? 0 : Math.sin(t * .27) * .06);
  for (const g of vivos.values()) if (g.obra && !g.obra.hecho) { if (!M.activa) { g.obra.ya(); continue; } /* un cuadro pedido a mano (las fotos de prueba): todo de una vez */ const fin = performance.now() + trozo(); while (!g.obra.poco() && performance.now() < fin); quieto = true; echaTelon(); return; } // aún se está haciendo: no se pinta
  for (const g of vivos.values()) g.cuadro?.(dt, t);
  M.velo += ((pideMundo?.brillo || 0) - M.velo) * Math.min(1, dt * 4);
  const w = M.mundo; if (w) { if (pideMundo && plano) M.X = pideMundo.px * M.k; w.T0.value = t; const V = plano ? vistaPlana : M.vista; if (V) w.mueve(M.X, V); w.cuadro?.(t, dt); }
  if (M.niebla) { const f = M.E.fog, v = Math.min(1, M.velo * 2.2); f.near = M.d + M.niebla[0] - v * 3; f.far = M.d + M.niebla[1] * (1 - v * .45); }
  turnoE++; if (atentos > 0) atentos--; let i = 0; for (const e of espejos.values()) if (e.fig) e.mide(i++); for (const e of espejos.values()) e.cuadro(dt);
  M.ci.visible = !!w; const u = M.ci.material.uniforms; if (u) { u.uT.value = t; u.uA.value = M.W / M.H; } M.rm.uniforms.uT.value = M.pm.uniforms.uT.value = t; M.pm.uniforms.uX.value = M.X;
  const algo = M.hayFondo || espejos.size > 0; M.lienzo.style.visibility = algo ? '' : 'hidden'; 
  if (!algo || M.sinPintar) { quieto = false; salio(); V.calla(); if (cola.length && !revela.va) revela(); return; }
  if (quieto = M.activa && falta()) { echaTelon(); V.calla(); return; } if (deNuevo()) return; if (M.papel) V.calla(); else if (!V.cuadro(real)) return;
  if (cola.length && !revela.va) revela(); const fin = estrenos.length && !cola.length && estreno(); tocaSombra(); V.pinta(); if (pagina !== pintada || M.telon) salio(); if (fin) fin(); etiqueta?.cuadro(antes);
};
M.ponNivel = n => { V.fijo = true; ponNivel(n); }; /* para probar: lo deja fijo */ M.vivos = vivos; M.espejos = espejos;
