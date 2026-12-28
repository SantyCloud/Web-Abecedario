import { T } from '../piezas.js';
import { plastico } from '../modelos.js';
import { posa, creaEstela } from '../figuras/rapi.js';
import { traePuesto, altoDe, protagonista } from '../figuras/heroes.js';
import { tono, tira } from '../mundos/rosita.js';
import { papel } from '../paleta.js';
/* Portada: cámara propia, en diagonal sobre el camino. El logo, las letras, el personaje elegido y el botón se colocan donde los pone el CSS. */
const V3 = (x, y, z) => new T.Vector3(x, y, z), RAD = Math.PI / 180, GIRO = 47 * RAD, CAB = 8 * RAD, FOV = 27, tan = Math.tan(FOV / 2 * RAD), VEL = 2.5, Q = V3();
const COL = ['#ff5a38', '#10bdaa', '#7a48ff', '#ff4f9a', '#ff9410', '#1f92ff'];
const caramelo = c => plastico({ color: c, roughness: .3, brillo: 1, filo: '#ffffff', fuerza: .55, calor: .12 });
export const rotulo = () => 'letras' + (globalThis.J.idioma === 'en' ? '-en' : ''); // el título esculpido de cada idioma: 3d/letras.bin y 3d/letras-en.bin
const rebote = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

let P = null; // las piezas se hacen una vez y se reutilizan
function piezas(M) {
  if (P) return P; const L = M.geos[rotulo()], pj = new T.Group(), yo = protagonista(pj, () => P?.mide?.()), E = creaEstela(M, J.E.puesto.estela); pj.add(E.o); pj.rotation.y = GIRO;
  // rótulo, letras y botón: van pegados a la cámara
  const hud = new T.Group(); const sinNiebla = o => { o.traverse(q => { if (q.isMesh) { q.material.fog = false; q.castShadow = q.receiveShadow = false; } }); return o; };
  const logo = new T.Group(), amarillo = plastico({ color: tono('#ffd11c'), roughness: .32, brillo: 1, filo: tono('#fff6c0'), fuerza: .7, calor: .34 }), oscuro = plastico({ color: tono('#34175a'), roughness: .5, filo: '#9a6bff', fuerza: .8 }); logo.add(new T.Mesh(L.rapi, amarillo), new T.Mesh(L.rapi_f, oscuro));
  const lema = new T.Group(), placa = new T.Mesh(new T.BufferGeometry(), plastico({ color: M.tema === 'rosita' ? '#7a3fe0' : '#e23c1c', roughness: .38, brillo: .8, sombra: false, filo: tono('#ffd0a0'), fuerza: .3 })), placaF = new T.Mesh(new T.BufferGeometry(), plastico({ color: tono('#34175a'), roughness: .5, sombra: false, filo: '#9a6bff', fuerza: .6 })), lt = new T.Mesh(L.lema, plastico({ color: '#ffffff', roughness: .5, sombra: false, fuerza: .1, calor: .4 })); lema.add(placa, placaF, lt);
  const vuelan = [...(J.vuelan || 'ABCÑMZ')].map((c, i) => { const g = new T.Group(); g.add(new T.Mesh(L['l_' + c], caramelo(COL[i]))); return g; });
  const boton = new T.Group(), perfil = (r0, h, b) => { const p = [new T.Vector2(0, h)]; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; p.push(new T.Vector2(r0 - b + Math.sin(a) * b, h - b * .8 + Math.cos(a) * b * .8 - .0)); } p.push(new T.Vector2(r0, 0)); return new T.LatheGeometry(p.reverse(), 64); }, cap = new T.Group(), disco = new T.Mesh(perfil(1, .34, .26), plastico({ color: papel('accion'), toneMapped: M.tema === 'rosita', roughness: .28, brillo: 1, sombra: false, filo: tono('#fff6c0'), fuerza: M.tema === 'rosita' ? .4 : .7, calor: M.tema === 'rosita' ? .1 : .32 })), pie = new T.Mesh(perfil(1.045, .24, .08), plastico({ color: papel('accion2'), roughness: .4, sombra: false, filo: tono('#ffd070'), fuerza: .4 })), aro = new T.Mesh(new T.RingGeometry(1.0, 1.15, 64), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 })), tri = new T.Mesh(L.tri, plastico({ color: papel('accionT'), roughness: .35, brillo: .6, sombra: false, filo: '#a070ff', fuerza: .5 }));
  for (const m of [disco, pie]) m.rotation.x = Math.PI / 2; tri.position.z = .37; tri.scale.setScalar(.72); aro.position.z = -.02; cap.add(disco, tri); cap.position.z = .10; boton.add(cap, pie, aro); hud.add(logo, lema, boton, ...vuelan); sinNiebla(hud);
  return P = { yo, E, pj, hud, logo, lema, placa, placaF, lt, vuelan, boton, cap };
}
/* qué parte del mundo entra en cámara: mira de frente, inclinada CAB hacia abajo */
const vista = M => ({
  ventana(c, r) { const { position: p, aspect } = M.cam, w = Math.max(.5, (p.z - c) * Math.cos(CAB) + (p.y + 1.5) * Math.sin(CAB)) * tan * aspect + r; return [p.x - w, p.x + w]; },
  ve(s, y, c, r) { return M.cam.position.z - c > .6 - r; }, bajo(c) { const p = M.cam.position; return p.y - (p.z - c) * Math.tan(CAB + FOV / 2 * RAD); },
});
export const inicia = M => M.alTema.push(() => { tira(P); P = null; });
export const titulo = { sel: '.p-titulo', crea(el, M) {
  let m = null, W = 0, H = 0, u = 1, D = 4, vivo = true, t0 = 0, cam0 = V3(), sitios = {}, salto = -9, mira = V3(0, 0, 0), quiere = V3(0, 0, 0), pulsa = 0, hund = 0, X = 0, fase = 0;
  const uno = q => el.querySelector(q), cam = M.cam; el.classList.add('en3d', 'espera3d');
  const caja = e => { const b = e.getBoundingClientRect(), o = el.getBoundingClientRect(); return { x: b.left - o.left + b.width / 2, y: b.top - o.top + b.height / 2, w: e.offsetWidth, h: e.offsetHeight, f: parseFloat(getComputedStyle(e).fontSize) }; }, aHud = (o, x, y, z = 0) => o.position.set((x - W / 2) * u, (H / 2 - y) * u, z);
  function mide() {
    W = M.W; H = M.H; if (!m || !W || !H) return; cam.fov = FOV; cam.aspect = W / H; cam.rotation.set(-CAB, 0, 0); M.vista = vista(M);
    const rp = caja(uno('.corre-t')), ap = H > W, suelo = parseFloat(el.style.getPropertyValue('--suelo')) || 20, pies = H * (1 - suelo / 100 + (ap ? .006 : -.015));
    const vs = [...el.querySelectorAll('.vuelan i')].map(caja), techo = uno('.quien') || uno('.logo span'), tb = caja(techo), hueco = Math.min(...vs.map(c => c.w ? c.y - c.w * .75 : 1e4)) - (tb.y + tb.h / 2) - 12, sube3 = ap ? Math.max(0, Math.min(hueco, H * .055)) : 0; vs.forEach(c => { c.y -= sube3; });
    const encima = vs.filter(c => c.w && Math.abs(c.x - rp.x) < rp.w * .42).map(c => c.y + c.w * .62); // que ninguna letra le pise el casco
    const alto = Math.min(rp.h * (ap ? 1.22 : 1.05), encima.length ? pies - Math.max(...encima) : 1e4), px = alto / Math.max(2.26, altoDe(J.E.puesto) + .04), HU = H / px, d = HU / 2 / tan;
    const nx = (rp.x + rp.w * .035) / W * 2 - 1, ny = -1 + 2 * (suelo / 100 + (ap ? -.012 : .03)); // dónde caen los pies
    const der = V3(1, 0, 0), arr = V3(0, Math.cos(CAB), -Math.sin(CAB)), atr = V3(0, Math.sin(CAB), Math.cos(CAB)); cam0 = atr.multiplyScalar(d).addScaledVector(der, -nx * d * tan * cam.aspect).addScaledVector(arr, -ny * d * tan); cam.position.copy(cam0); cam.near = .5; cam.far = d + 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); M.d = d;
    D = Math.min(4.5, d * .34); u = 2 * D * tan / H; m.hud.position.z = -D; m.hud.updateMatrixWorld(true);
    const b = caja(uno('.logo h1 b')), s = caja(uno('.logo span')), pl = caja(uno('.play')); sitios.logo = b; m.logo.scale.setScalar(b.f * u * .985); sitios.lema = s; m.lt.scale.setScalar(s.f * u); m.lt.position.z = .13 * s.f * u; const g = (w, h, z, k) => { const a = w * u / 2 - k * u * .3, b = h * u / 2 - k * u * .3, q = Math.min(b, s.f * .42 * u), f = new T.Shape(); f.moveTo(-a + q, -b); f.lineTo(a - q, -b); f.absarc(a - q, -b + q, q, -Math.PI / 2, 0); f.lineTo(a, b - q); f.absarc(a - q, b - q, q, 0, Math.PI / 2); f.lineTo(-a + q, b); f.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); f.lineTo(-a, -b + q); f.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5); const e = k * u * .3, x = new T.ExtrudeGeometry(f, { depth: z * u - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 12 }); x.translate(0, 0, -z * u / 2 + e); return x; }; m.placa.geometry.dispose(); m.placaF.geometry.dispose(); m.placa.geometry = g(s.w, s.h, s.f * .34, Math.min(s.h * .45, s.f * .16)); m.placaF.geometry = g(s.w + 6, s.h + 6, s.f * .3, Math.min(s.h * .45, s.f * .14)); m.placaF.position.set(0, -s.f * .20 * u, -s.f * .16 * u);
    sitios.vuelan = vs; m.vuelan.forEach((o, i) => { const c = sitios.vuelan[i]; o.visible = !!c.w; o.userData.e = c.w * 1.0 * u; }); sitios.play = pl; m.boton.userData.e = pl.w / 2 * u;
  }
  const toca = e => { const o = el.getBoundingClientRect(); quiere.set((e.clientX - o.left) / W * 2 - 1, 1 - (e.clientY - o.top) / H * 2, 0); const rp = caja(uno('.corre-t')); if (e.type === 'pointerdown' && Math.abs(e.clientX - o.left - rp.x) < rp.w * .5 && Math.abs(e.clientY - o.top - rp.y) < rp.h * .6 && M.t - salto > 1.1) { salto = M.t; J.fx.rizo(); J.chispas(e.clientX, e.clientY, { n: 26, vel: 460 }); } };
  el.addEventListener('pointerdown', toca); el.addEventListener('pointermove', toca); const bp = uno('.play'), baja = () => { pulsa = 1; }, sube = () => { pulsa = 0; }; bp.addEventListener('pointerdown', baja); addEventListener('pointerup', sube);
  /* si el rótulo no llega en un rato, la portada sale con el de papel y se puede jugar ya */
  Promise.race([Promise.all([M.trae(rotulo()), traePuesto(J.E.puesto)]), new Promise((_, no) => setTimeout(no, 9000))]).then(() => { if (!vivo) return; m = piezas(M); m.yo.mira(J.E.puesto); m.mide = mide; m.E.pon(J.E.puesto.estela); M.E.add(m.pj); cam.add(m.hud); mide(); t0 = M.t; el.classList.remove('espera3d'); }, () => { el.classList.remove('en3d', 'espera3d'); guion.encuadre = guion.cuadro = undefined; M.ensucia(); /* sin cámara propia: el paisaje de frente y quien juega, como figura suelta */ });
  document.fonts?.ready.then(() => vivo && mide());
  const guion = { encuadre: { tipo: 'titulo', mesa: 4, sombra: 7, alto: 6, centro: [.4, .6, -.6], pon: mide }, salta() { salto = M.t; },
    cuadro(dt, t) {
      if (!m || !W) return; const R = m.yo.mira(J.E.puesto); if (!R) return; X += dt * VEL; M.X = X; fase += dt * 4.6; const e = t - t0; mira.lerp(quiere, 1 - Math.exp(-dt * 6)); hund += (pulsa - hund) * Math.min(1, dt * 18);
      const s = (t - salto) / .85, en = s >= 0 && s < 1, h = en ? 4 * s * (1 - s) : 0; posa(R, 'correr', fase, t, dt, { x: mira.x * .8, y: -mira.y * .5, salto: h * .85, alza: h * .8, brio: .3 }); m.E.cuadro(dt, en ? null : Q.set(0, .16, -.34), { v: [0, 0, -VEL], e: .75 }); R.yo.rotation.y = en ? T.MathUtils.smootherstep(s, .05, .95) * Math.PI * 2 : 0; R.mira.value.set(-.10 + mira.x * .16 + .03 * Math.sin(t * .7), .02 + mira.y * .12); for (const w of R.ruedas) w.rotation.x += dt * VEL / .092;
      cam.position.copy(cam0).add(Q.set(Math.sin(t * .35) * .10 + mira.x * .16, Math.sin(t * .27) * .05 + mira.y * .08, 0)); cam.updateMatrixWorld(true);
      const L = sitios.logo, k = rebote(e / .7), z = rebote((e - .25) / .6); aHud(m.logo, L.x, L.y + 1.5); m.logo.scale.setScalar(Math.max(.001, L.f * u * .985 * k)); m.logo.rotation.set(-.10 + .03 * Math.sin(t * .8), -.10 + .10 * Math.sin(t * .55) + mira.x * .10, 3 * RAD); aHud(m.lema, sitios.lema.x, sitios.lema.y, .02); m.lema.scale.setScalar(Math.max(.001, z)); m.lema.rotation.set(-.06, -.08 + .08 * Math.sin(t * .55 + .4) + mira.x * .08, -1.5 * RAD);
      m.vuelan.forEach((o, i) => { const c = sitios.vuelan[i]; if (!c.w) return; aHud(o, c.x, c.y + Math.sin(t * 1.9 - i * .8) * c.w * .10); o.scale.setScalar(Math.max(.001, o.userData.e * rebote((e - .45 - i * .08) / .5))); o.rotation.set(.08 * Math.sin(t * 1.3 + i), .42 * Math.sin(t * 1.1 - i * .7), .10 * Math.sin(t * 1.5 + i * 1.3)); });
      const la = 1 + .035 * Math.sin(t * 4.2); aHud(m.boton, sitios.play.x, sitios.play.y); m.boton.scale.setScalar(Math.max(.001, m.boton.userData.e * la * rebote((e - .7) / .6))); m.boton.rotation.set(-.30, -.16 + mira.x * .12, 0); m.cap.position.z = .10 - hund * .16;
    },
    cierra() { vivo = false; removeEventListener('pointerup', sube); if (m) { M.E.remove(m.pj); cam.remove(m.hud); } } };
  return guion;
} };
