import { T } from '../piezas.js';
import { plastico } from '../modelos.js';
import { taller } from './mesa.js';
/* Squishies y pop it. El HTML manda (sitio, clases y toques); aquí se dibujan:
   repisas «mundo»: el mueble de juguetería, hecho a la medida de su caja (data-cols dice cuántos muñecos por balda) ·
   chapita «letra|color»: la plaquita de delante de cada muñeco · popit «figura|v/h»: la silicona con sus doce burbujas (la silueta sale de js/moldes.js).
   Los muñecos son la figura squishy (figuras/squishy.js). */
const { tope, muelle, rebote, brinco, guarda, viva, honda, pasta, mate, mancha, velo, pinta, une, barre, canto, losa, caja, comba, letraEn, malla, vacia, abc, deFrente, VERDE, GRIS } = taller;
const PI = Math.PI, C = c => new T.Color(c), V2 = (x, y) => new T.Vector2(x, y), BLANCO = C('#ffffff');
let M = null; export const inicia = m => { M = m; };
const sombraDe = (g, o = .42) => { const m = new T.Mesh(g, velo('#1a0c33', o, 0)); m.renderOrder = 2; return m; };

/* ---------- el mueble ---------- */
const ESTILO = [
  { marco: '#ffab4a', tabla: '#ffc77d', fondo: '#fff9ea', toldo: ['#3fc95c', '#ffffff'] }, { marco: '#1fc0d0', tabla: '#7fe0e8', fondo: '#effcff', toldo: ['#ff7a6b', '#ffffff'] },
  { marco: '#ff6fa8', tabla: '#ffa9cb', fondo: '#fff5fa', toldo: ['#ffb63f', '#ffffff'] }, { marco: '#5a8dff', tabla: '#a3c1ff', fondo: '#f3f7ff', toldo: ['#6fd0ff', '#ffffff'] },
  { marco: '#8f55ff', tabla: '#bfa0ff', fondo: '#f5efff', toldo: ['#ff62cf', '#ffffff'] }, { marco: '#ff7eb8', tabla: '#ffb8d7', fondo: '#fff7fb', toldo: ['#ff9bcb', '#ffffff'] },
];
/* w, h: medidas en píxeles · s: lado de un muñeco · c, r: columnas y filas · f: alto de una balda */
const TOLDO = .2; // lo que ocupa el toldo por arriba: el mismo que en css/tres-blandos.css
function mueble({ w, h, s, c, r, f, q }) {
  const m = s * .085, W = w + 2 * m, g = -s * .52, z = s * .34, l = [], F = C(q.fondo), som = C(q.fondo).lerp(C(q.marco), .5).multiplyScalar(.82), alto = h + m * 1.4, yb = -h / 2 - m * .9, cor = s * TOLDO;
  /* fondo: la luz entra por delante, así que cada hueco se oscurece hacia arriba y hacia los lados */
  const pared = new T.PlaneGeometry(w, h, 32, 10 * r).translate(0, 0, g); pinta(pared, (x, y) => { const v = ((h / 2 - cor - y) / f % 1 + 1) % 1, a = Math.exp(-v * 6) * .7, b = Math.exp(-(w / 2 - Math.abs(x)) / s * 7) * .55, d = Math.exp(-(1 - v) * 9) * .35; return F.clone().lerp(som, tope(1 - (1 - a) * (1 - b) * (1 - d) * (.955 + .045 * Math.cos(x / w * PI * 16)))); }); l.push(pared); // papel de rayas muy suaves
  /* costados, base y trasera: un marco gordo con el canto redondo */
  const lado = losa(m * 2.1, alto, m * .95, z - g + s * .05, m * .8, q.marco, z); for (const x of [-1, 1]) l.push(lado.clone().translate(x * (w / 2 + m * .1), yb + alto / 2, 0));
  /* baldas: canto redondo delante y cara de arriba lisa, con la sombra del rincón */
  const gr = s * .12, T1 = C(q.tabla), T2 = T1.clone().lerp(BLANCO, .35), T3 = T1.clone().lerp(C(q.marco), .55).multiplyScalar(.86);
  for (let i = 0; i < r; i++) { const y = h / 2 - cor - f * (i + 1), t = losa(w + m * .4, gr, gr * .46, z - g, gr * .42, '#ffffff', z + s * .04).translate(0, y + gr / 2, 0); pinta(t, (x, yy, zz) => { const k = tope((zz - g) / (z - g)); return (yy > y + gr * .8 ? T3.clone().lerp(T2, Math.sqrt(k)) : yy < y + gr * .2 ? T3.clone().multiplyScalar(.8) : T1.clone()); }); l.push(t); }
  /* patas y toldo de ondas */
  for (const x of [-1, 1]) { const p = new T.SphereGeometry(m * 1.25, 18, 12).scale(1.1, .75, 1).translate(x * (w / 2 - m * .4), yb - m * .15, z - m * 1.4); l.push(pinta(p, '#' + C(q.toldo[0]).getHexString())); }
  const n = Math.max(5, Math.round(W / s / .3) | 1), an = W / n, ys = h / 2 + m * .7;
  for (let i = 0; i < n; i++) { const x = -W / 2 + an * (i + .5), t = losa(an * 1.01, cor * 1.7, an * .5, s * .07, s * .035, q.toldo[i % 2], 0).translate(0, -cor * .75, 0).rotateX(-.5).translate(x, ys + m * .3, z + s * .03), a = C(q.toldo[i % 2]), b = a.clone().lerp(C(q.marco), .22).multiplyScalar(.9); l.push(pinta(t, (_, y) => a.clone().lerp(b, tope((y - ys + cor * .55) / cor * 1.4)))); }
  l.push(losa(W + m * .9, m * 2, m * .95, z - g, m * .8, q.marco, z + s * .07).translate(0, ys + m * .55, 0));
  return une(l);
}
const repisas = {
  capa: 'mesa', z: 0, caja: [120, 120], ancla: [60, 60], unidad: 100, clave: par => par, reserva: 1,
  crea(par) {
    const o = new T.Group(), g = malla(null, mate(1)), atras = sombraDe(vacia, .4), pies = new T.Group(), en = []; g.frustumCulled = false; o.add(atras, g, pies); let k = '';
    const mide = el => {
      const w = el.offsetWidth, h = el.offsetHeight, c = +el.dataset.cols || 2, tema = M.tema || globalThis.J.E.tema, n = [w, h, c, tema].join(); if (!w || n === k) return; k = n; const e = getComputedStyle(el), s = parseFloat(e.getPropertyValue('--s')), f = parseFloat(e.getPropertyValue('--f')), r = Math.ceil(el.children.length / c), q = ESTILO[tema === 'rosita' ? 5 : +par] || ESTILO[0], u = 1 / w;
      for (const x of [g, atras]) if (x.geometry !== vacia) x.geometry.dispose(); g.geometry = mueble({ w, h, s, c, r, f, q }).scale(u, u, u); atras.geometry = mancha(w * 1.1, h * 1.04, s * .2, s * .16).translate(0, -s * .14, -s * .56); atras.geometry.scale(u, u, u); for (const x of atras.geometry.attributes.a.array.keys()) atras.geometry.attributes.a.array[x] *= u;
      pies.children.forEach(x => x.geometry.dispose()); pies.clear(); // sombra de cada muñeco en su balda
      for (let i = 0; i < el.children.length; i++) { const x = ((i % c + .5) / c - .5) * w, y = h / 2 - s * TOLDO - f * (Math.floor(i / c) + 1) + s * .124, m = sombraDe(mancha(s * .74, s * .46, s * .23, s * .13).rotateX(-PI / 2).translate(x, y, -s * .02).scale(u, u, u), .5), a = m.geometry.attributes.a.array; for (const j of a.keys()) a[j] *= u; pies.add(m); }
    };
    return { o, cambia(_, nuevo) { if (nuevo) k = ''; }, cuadro(dt, t, info, el) {
      if (!el) return; mide(el); deFrente(o, info, .5);
      pies.children.forEach((m, i) => { const b = el.children[i]?.firstElementChild, c = b?.classList; en[i] = !b?.firstElementChild || c.contains('sale') ? 0 : c.contains('llega') ? (en[i] || 0) + dt : 1; m.visible = en[i] > .22; }); // la sombra, solo cuando ya ha caído
    }, suelta() { g.geometry.dispose(); atras.geometry.dispose(); pies.children.forEach(x => x.geometry.dispose()); } };
  },
};

/* ---------- la chapita con la letra ---------- */
const gChapa = guarda(c => caja(1, .9, { r: .27, m: .085, d: .05, g: .13, marco: c, cara: '#fffdf6' }));
const chapita = {
  capa: 'mesa', caja: [120, 110], ancla: [60, 55], unidad: 100, clave: () => '', reserva: 6, trae: abc,
  crea() {
    const o = new T.Group(), g = new T.Group(), a = malla(null, mate(1)), l = malla(null), b = malla(null, pasta('#ffffff', 1)), s = sombraDe(mancha(.98, .88, .27, .12), .4), halo = malla(mancha(1.06, .96, .3, .2), velo('#7dffb8', .9, 1)); halo.position.z = -.12; halo.renderOrder = 3; s.position.set(0, -.07, -.14); g.add(s, halo, a, l, b); o.add(g);
    let color = '', puesto = '', si = 0, mal = 0; const viste = c => { if (c === puesto) return; puesto = c; a.geometry = gChapa(c); l.material = pasta(c, 1); };
    return { o,
      cambia(par, nuevo) { const [c, q] = par.split('|'), r = letraEn(c, 'k', { alto: .56, ancho: .62, diag: .78, borde: .03, y0: .005 }); if (r) { l.geometry = r.l; b.geometry = r.b; } b.visible = false; color = viva(q); if (nuevo) si = mal = 0; viste(color); },
      cuadro(dt, t, info, el) {
        const k = el?.parentElement.classList, feliz = k?.contains('contento'), gris = k?.contains('palido'); if (feliz) si += dt; else si = 0; mal = k?.contains('niega') ? mal + dt : 0; viste(feliz ? VERDE : gris ? GRIS : color); halo.visible = !!feliz;
        g.position.z = 1.2; g.scale.setScalar(.965 + .3 * brinco(si / .7)); g.rotation.set(-.12 + .03 * Math.sin(t * 1.3 + info.px), .05 * Math.sin(t * 1.1 + info.py) + (mal ? .4 * Math.sin(mal * 30) * tope(1 - mal * 1.8) : 0), .015 * Math.sin(t * .9 + info.px)); deFrente(o, info);
      } };
  },
};

/* ---------- pop it ---------- */
/* la silicona: el borde barrido con canto redondo, un cordón por dentro y la cara de delante con doce agujeros. En pasos, con el centro en 0,0 */
const tono = guarda(c => '#' + C(c).lerp(C(viva(c)), /^#ffd/.test(c) ? .25 : .6).getHexString()); // el amarillo, sin ensuciarlo
const R0 = .425, G = .26; // radio del agujero y grosor
function silicona(m) {
  const P = m.borde.map(([x, y]) => V2(x - m.w / 2, m.h / 2 - y)); if (T.ShapeUtils.isClockWise(P)) P.reverse(); const n = P.length, N = P.map((_, i) => { const a = P[(i + n - 2) % n], b = P[(i + 2) % n]; return V2(b.y - a.y, a.x - b.x).normalize(); }), p = [], q = [], c = [], ix = [];
  const pon = (x, y, z, nx, ny, nz, k = 1) => { p.push(x, y, z); q.push(nx, ny, nz); c.push(k, k, k); return p.length / 3 - 1; };
  /* perfil: [metido, z, normal hacia fuera, normal z, oscuro] */
  const per = [[.02, -G, 1, 0, .55], [0, -G * .8, 1, 0, .7]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; per.push([.12 - .12 * Math.cos(a), -.12 + .12 * Math.sin(a), Math.cos(a), Math.sin(a), .82 + .18 * i / 5]); }
  for (let i = 1; i <= 3; i++) { const a = i / 3 * PI / 2; per.push([.12 + .03 * Math.sin(a), -.05 + .05 * Math.cos(a), -Math.sin(a) * .8, Math.cos(a) + .2, 1 - .16 * i / 3]); } per.push([.158, -.05, 0, 1, .92]); // más metido, el borde pisaría los agujeros
  for (const [d, z, a, b, k] of per) P.forEach((v, i) => pon(v.x - N[i].x * d, v.y - N[i].y * d, z, N[i].x * a, N[i].y * a, b, k));
  for (let f = 0; f < per.length - 1; f++) for (let i = 0; i < n; i++) { const a = f * n + i, b = f * n + (i + 1) % n; ix.push(a, b, b + n, a, b + n, a + n); }
  const u = (per.length - 1) * n, S = 28, hoyos = m.hoyos.map(([x, y]) => Array.from({ length: S }, (_, i) => { const a = -i / S * PI * 2; return V2(x - m.w / 2 + Math.cos(a) * (R0 + .012), m.h / 2 - y + Math.sin(a) * (R0 + .012)); })), dentro = P.map((_, i) => V2(p[(u + i) * 3], p[(u + i) * 3 + 1])), tapa = p.length / 3;
  dentro.forEach(v => pon(v.x, v.y, -.05, 0, 0, 1, .95)); hoyos.forEach(h => h.forEach(v => pon(v.x, v.y, -.05, 0, 0, 1, .74))); for (const t of T.ShapeUtils.triangulateShape(dentro, hoyos)) ix.push(...t.map(i => i + tapa));
  const g = new T.BufferGeometry(); for (const [t, a] of [['position', p], ['normal', q], ['color', c]]) g.setAttribute(t, new T.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => [.5, .5 + p[i * 3 + 1] / m.h]).flat(), 2)); g.setIndex(ix); return g;
}
/* arcoíris del molde: una textura de 4 × 128 con las bandas de colores */
const bandas = guarda(clave => { const [n, a] = clave.split('|'), m = globalThis.J.molde(n, a === 'v'), H = 256, k = Object.assign(document.createElement('canvas'), { width: 4, height: H }), g = k.getContext('2d'); for (let y = 0; y < H; y++) { const v = (y / H * m.h - m.y0) / (m.y1 - m.y0) * (m.colores.length - 1), i = Math.max(0, Math.min(m.colores.length - 1, Math.floor(v))), f = T.MathUtils.smoothstep(v - i, .34, .66); g.fillStyle = '#' + C(tono(m.colores[i])).lerp(C(tono(m.colores[Math.min(m.colores.length - 1, i + 1)])), v < 0 ? 0 : f).getHexString(); g.fillRect(0, y, 4, 1); } const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; });
const mSilicona = guarda(clave => { const m = plastico({ color: '#ffffff', vertexColors: true, map: bandas(clave), roughness: .4, brillo: .6, sombra: false, filo: '#ffffff', fuerza: .3, calor: .27 }); m.fog = false; return m; });
const mBurb = guarda(c => { const m = plastico({ color: c, vertexColors: true, roughness: .3, brillo: 1, sombra: false, filo: '#ffffff', fuerza: .5, calor: .34 }); m.fog = false; return m; });
/* la burbuja hacia fuera y la misma, hundida */
const D0 = .25, sube = comba(R0, D0, 2.3), hundida = (x, y) => -.05 - .72 * sube(x * 1.04, y * 1.04), torno = (l, colores) => { const g = new T.LatheGeometry(l, 32).rotateX(PI / 2), k = l.length, c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) c.fill(colores[i % k], i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
const gFuera = guarda(() => { const l = [V2(R0 + .03, -.09)], c = [.6]; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2, r = i === 12 ? 0 : R0 * Math.pow(Math.cos(a), .75); l.push(V2(r, i === 12 ? D0 : sube(r, 0) - .02)); c.push(tope(.66 + i * .1)); } return torno(l, c); });
const gDentro = guarda(() => { const l = [V2(R0 + .06, -.052), V2(R0 + .045, -.018), V2(R0 + .012, -.006), V2(R0 - .02, -.022)], c = [.9, 1.05, 1.1, .98]; for (let i = 1; i <= 11; i++) { const r = (R0 - .02) * (1 - i / 11); l.push(V2(r, hundida(r, 0))); c.push(.5 + .42 * Math.pow(i / 11, .7)); } return torno(l, c); });
const letraFuera = c => letraEn(c, 'pf', { alto: .50, ancho: .54, diag: .64, sup: sube, borde: .034 }), letraDentro = c => letraEn(c, 'pd', { alto: .47, ancho: .50, diag: .60, sup: hundida, borde: .028 });
/* cara: ojos de botón, boca y mofletes */
const cara = m => { const l = [], X = x => x - m.w / 2, Y = y => m.h / 2 - y, bola = (x, y, z, a, b, c, col) => l.push(pinta(new T.SphereGeometry(1, 20, 14).scale(a, b, c).translate(x, y, z), col));
  for (const [x, y, r] of m.ojos) { bola(X(x), Y(y), -.02, r, r * 1.08, r * .62, '#241038'); bola(X(x) - r * .3, Y(y) + r * .38, r * .44, r * .33, r * .33, r * .16, '#ffffff'); bola(X(x) + r * .36, Y(y) - r * .36, r * .46, r * .16, r * .16, r * .1, '#ffffff'); }
  for (const [x, y, r] of m.mofletes) bola(X(x), Y(y), -.05, r * 1.15, r * .8, .03, '#ff5c94'); if (m.boca) { const [x, y, r] = m.boca, g = new T.TorusGeometry(r * .8, .034, 8, 20, PI * .8).rotateZ(PI * 1.1).translate(X(x), Y(y) + r * .4, -.02); l.push(pinta(g, '#241038')); for (const s of [-1, 1]) bola(X(x) + s * Math.cos(PI * .1) * r * .8, Y(y) + r * .4 - Math.sin(PI * .1) * r * .8, -.02, .034, .034, .034, '#241038'); }
  return l.length ? une(l) : null; };
/* sombra de la figura entera: su silueta desenfocada en una textura pequeña */
const huella = guarda(clave => { const [n, a] = clave.split('|'), m = globalThis.J.molde(n, a === 'v'), e = 96 / Math.max(m.w, m.h), W = Math.ceil(m.w * e) + 32, H = Math.ceil(m.h * e) + 32, k = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = k.getContext('2d'); g.shadowColor = '#1a0c33'; g.shadowBlur = 13; g.shadowOffsetX = 1000; g.beginPath(); for (const [x, y] of m.borde) g.lineTo(16 + x * e - 1000, 16 + y * e); g.closePath(); g.fill(); const t = new T.CanvasTexture(k), r = new T.Mesh(new T.PlaneGeometry(W / e, H / e), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .55, depthWrite: false, fog: false })); return r; });
const gBrillo = guarda(() => { const g = new T.PlaneGeometry(1.5, 1.5); return g; }), mBrillo = guarda(() => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uO: { value: 1 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; void main(){ float d = length(p), o = smoothstep(.36, .46, d) * smoothstep(.72, .46, d); gl_FragColor = vec4(vec3(.42, 1., .68) * o * o * .6, 1.); }' }));
const popit = {
  capa: 'mesa', caja: [200, 200], ancla: [100, 100], unidad: 200, clave: par => par, reserva: 1, trae: abc,
  crea(par) {
    const [forma, a] = par.split('|'), m = globalThis.J.molde(forma || 'corazon', a !== 'h'), clave = `${m.nombre}|${m.alto ? 'v' : 'h'}`, o = new T.Group(), g = new T.Group(), cuerpo = malla(silicona(m), mSilicona(clave)), k = cara(m), s = huella(clave).clone(); s.position.set(0, -.16, -G - .12); s.renderOrder = 2; g.add(s, cuerpo); if (k) g.add(malla(k, mate())); o.add(g);
    const bs = m.hoyos.map(([x, y]) => { const c = globalThis.J.colorMolde(m, y), e = new T.Group(), d = malla(gFuera(), mBurb(tono(c))), l = malla(null, pasta('#ffffff', 1)), b = malla(null, pasta(honda(c), 1)), z = malla(gBrillo(), mBrillo()); z.position.z = -.03; z.renderOrder = 3; z.visible = false; e.position.set(x - m.w / 2, m.h / 2 - y, 0); e.add(d, l, b, z); g.add(e); return { e, d, l, b, z, c, x: 0, v: 0, den: null, letra: '', mal: 0, t: 9 }; });
    /* x: 1 fuera … −1 hundida, con muelle. Se cambia de pieza al pasar por el plano */
    const pinto = (q, dentro, gris, gusto) => { const n = `${dentro}${gris}${gusto}${q.letra}`; if (n === q.den) return; q.den = n; q.d.geometry = dentro ? gDentro() : gFuera(); const c = dentro && !gusto ? VERDE : gris ? GRIS : tono(q.c); q.d.material = mBurb(c); q.b.material = pasta(honda(dentro && !gusto ? VERDE : gris ? GRIS : q.c), 1); const r = q.letra && (dentro ? letraDentro : letraFuera)(q.letra); q.l.geometry = r ? r.l : vacia; q.b.geometry = r ? r.b : vacia; };
    return { o,
      cambia(_, nuevo) { if (nuevo) bs.forEach(q => { q.x = 1; q.v = 0; q.t = 9; q.mal = 0; }); },
      cuadro(dt, t, info, el) {
        const els = el ? el.querySelectorAll?.('.burb') : null, u = els?.length ? 1 / m.w : 1 / Math.max(m.w, m.h), gusto = el?.classList.contains('gusto');
        bs.forEach((q, i) => { const b = els?.[i], k = b?.classList, si = k ? k.contains('hundida') : [1, 4, 8, 10].includes(i), mal = k?.contains('rebota'); q.letra = b?.dataset.l || ''; if (info.foto) { q.x = si ? -1 : 1; q.v = 0; }
          q.mal = mal ? q.mal + dt : 0; const baja = !si && b?.matches(':active') && !k.contains('palida') ? .55 : 1, meta = si ? -1 : mal ? 1 - .75 * Math.max(0, Math.sin(q.mal * 14)) * tope(1 - q.mal * 2.2) : baja, pasos = Math.max(1, Math.ceil(dt / .008)), h = dt / pasos;
          for (let j = 0; j < pasos; j++) { q.v += ((meta - q.x) * 900 - q.v * (si ? 30 : 24)) * h; q.x += q.v * h; } const den = q.x < 0, e = tope(Math.abs(q.x), .06, 1.25); pinto(q, den ? 1 : 0, k?.contains('palida') ? 1 : 0, gusto ? 1 : 0); q.e.scale.set(1, 1, e); q.d.position.z = 0;
          if (si) q.t = Math.min(9, (q.t > 8 ? 0 : q.t) + dt); else q.t = 9; q.z.visible = si && !gusto && !!el; const l = 1 + (si ? .28 * brinco(q.t / .5) : 0) + .05 * (1 - e); q.l.scale.setScalar(l); q.b.scale.setScalar(l); q.e.rotation.z = q.mal ? .35 * Math.sin(q.mal * 26) * tope(1 - q.mal * 1.8) : 0; });
        g.scale.setScalar(u); if (!el || info.foto) { s.visible = false; g.scale.setScalar(u * .95); g.rotation.set(-.12, .22, 0); return; }
        g.rotation.set(-.10 + .025 * Math.sin(t * 1.1), .07 * Math.sin(t * .8), 0); deFrente(o, info, .7);
      },
      suelta() { cuerpo.geometry.dispose(); k?.dispose(); } };
  },
};
export const tipos = { repisas, chapita, popit };
export const guiones = [];
