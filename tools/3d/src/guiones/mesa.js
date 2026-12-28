import { T, mergeGeometries, mergeVertices } from '../piezas.js';
import { plastico } from '../modelos.js';
import { tira } from '../mundos/rosita.js';
import { papel } from '../paleta.js';
/* Juegos de letras: globos, parejas, palabra, arma y calienta. Todo son figuras en espejo: el HTML manda (sitio, clases y toques)
   y aquí se dibuja la ficha, el globo, la carta o el tablero. Tipos y su par:
   bola «letra|color» · globo «letra|color|globo/burbuja/planeta» · naipe «letra|M/m» · tablero «color del marco» · casilla «letra»
   pregunta «letra, voz o nada» (el cartel de la pregunta) · marcador «letra» (cuenta los <i class=si>) · carril «» (barra que se llena)
   Las cajas con marco se hacen a la medida del elemento, con su cara en z = 0 para que el dibujo del HTML case encima. */
const PI = Math.PI, C = c => new T.Color(c), V2 = (x, y) => new T.Vector2(x, y), hsl = {}, VERDE = papel('bien');
let M = null; export const inicia = m => { M = m; M.alTema.push(() => guardas.forEach(g => { tira(g); g.clear(); })); };
const tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), muelle = (dt, v) => 1 - Math.exp(-dt * v);
const rebote = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2), brinco = x => x > 0 && x < 1 ? Math.sin(x * PI * 3) * (1 - x) * (1 - x) : 0;
const guardas = [], guarda = f => { const m = new Map(); guardas.push(m); return (...a) => { const k = a.join('|'); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };
/* color vivo para que la letra blanca resalte, y su sombra */
const viva = guarda(c => { const q = C(c); q.getHSL(hsl); return '#' + q.setHSL(hsl.h, Math.min(1, hsl.s * 1.08), Math.min(.6, hsl.l) - (hsl.h > .04 && hsl.h < .55 ? .06 : .01)).getHexString(); });
const honda = guarda(c => { const q = C(c); q.getHSL(hsl); return '#' + q.setHSL(hsl.h, Math.min(1, hsl.s), hsl.l * .42).getHexString(); });

/* ---------- materiales (compartidos) ---------- */
const sinNiebla = m => { m.fog = false; return m; };
const pasta = guarda((color, letra) => sinNiebla(plastico({ color, roughness: .3, brillo: 1, sombra: !!letra, filo: '#ffffff', fuerza: letra ? .2 : .45, calor: color === '#ffffff' ? 1 : .12 })));
/* liso: caras blancas de verdad (hojas, tableros y cartas). Refleja poco: así no se tiñe del color del mundo */
/* el botón de acción es del mismo amarillo (o frambuesa) en todos los mundos: su color no depende casi de la luz, que en la luna lo volvía naranja */
const fijo = m => { const a = m.onBeforeCompile, k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'fijo'; m.onBeforeCompile = s => { a(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= .35; reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * .35 + diffuseColor.rgb * .62;'); }; return m; };
const mate = guarda((liso = 0) => (liso > 1 ? fijo : m => m)(sinNiebla(plastico({ color: '#ffffff', vertexColors: true, roughness: liso ? .5 : .3, brillo: liso ? .35 : 1, sombra: false, filo: '#ffffff', fuerza: liso ? .2 : .5, calor: liso > 1 ? 0 : liso ? 1.5 : .24, ...(liso ? { envMapIntensity: .7 } : {}), ...(liso > 1 ? { toneMapped: false, envMapIntensity: .3 } : {}) })))); // 2: botón de acción
/* en «liso», un color sale más claro de lo que es: este es el que hay que pedir para que se vea igual que en una ficha */
const enLiso = guarda(c => { const q = C(c), f = x => (Math.sqrt(.64 + 6 * (.24 * x * x + .8 * x)) - .8) / 3; return '#' + q.setRGB(f(q.r), f(q.g), f(q.b)).getHexString(); });
/* sombra blanda (o halo) de una caja redondeada: a = medio ancho, medio alto, radio, difuminado */
const VELO = { vertexShader: 'attribute vec4 a; varying vec4 vA; varying vec2 p; void main(){ vA = a; p = (uv * 2. - 1.) * (a.xy + a.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec4 vA; varying vec2 p; uniform vec3 uC; uniform float uO; void main(){ vec2 q = abs(p) - vA.xy + vA.z; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - vA.z, o = 1. - smoothstep(-vA.w, vA.w, d); gl_FragColor = vec4(uC, o * o * uO); }' };
const velo = guarda((c, o, suma) => new T.ShaderMaterial({ ...VELO, transparent: true, depthWrite: false, blending: suma ? T.AdditiveBlending : T.NormalBlending, uniforms: { uC: { value: C(c) }, uO: { value: o } } }));
function mancha(w, h, r, b) { const g = new T.PlaneGeometry(w + 2 * b, h + 2 * b), a = new Float32Array(16); for (let i = 0; i < 4; i++) a.set([w / 2, h / 2, Math.min(r, w / 2, h / 2), b], i * 4); g.setAttribute('a', new T.BufferAttribute(a, 4)); return g; }
const sombra = g => { const m = new T.Mesh(g, velo('#1a0c33', .5, 0)); m.renderOrder = 2; return m; };

/* ---------- geometría ---------- */
const pinta = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), q = typeof f === 'string' ? C(f) : null; for (let i = 0; i < p.count; i++) { const k = q || f(p.getX(i), p.getY(i), p.getZ(i)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
const une = l => mergeGeometries(l.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g.index ? g : mergeVertices(g, 1e-5); }));
/* Barre un perfil por el borde de una caja redondeada. perfil: [metido, z, normal hacia fuera, normal z, color]; el último cierra con tapa. */
function barre(w, h, r, perfil, tapa = true) {
  const p = [], n = [], c = [], ix = [], k = 9, L = 4 * k;
  for (const [i, z, no, nz, col] of perfil) for (let q = 0; q < 4; q++) for (let j = 0; j < k; j++) { const a = (q + j / (k - 1)) * PI / 2, x = Math.cos(a), y = Math.sin(a), sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1, e = Math.max(r, i); p.push(sx * (w / 2 - e) + x * Math.max(0, r - i), sy * (h / 2 - e) + y * Math.max(0, r - i), z); n.push(x * no, y * no, nz); c.push(col.r, col.g, col.b); }
  for (let f = 0; f < perfil.length - 1; f++) for (let j = 0; j < L; j++) { const a = f * L + j, b = f * L + (j + 1) % L; ix.push(a, b, b + L, a, b + L, a + L); }
  if (tapa) { const [, z, , , col] = perfil.at(-1), o = (perfil.length - 1) * L, m = p.length / 3; p.push(0, 0, z); n.push(0, 0, 1); c.push(col.r, col.g, col.b); for (let j = 0; j < L; j++) ix.push(m, o + j, o + (j + 1) % L); }
  const g = new T.BufferGeometry(); for (const [t, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(t, new T.Float32BufferAttribute(a, 3)); g.setIndex(ix); return g;
}
const canto = (m, z, b, col, dentro = 0) => Array.from({ length: 6 }, (_, i) => { const a = i / 5 * PI / 2; return dentro ? [m - b + b * Math.sin(a), z - b + b * Math.cos(a), -Math.sin(a), Math.cos(a), col] : [m + b * (1 - Math.cos(a)), z - b + b * Math.sin(a), Math.cos(a), Math.sin(a), col]; });
const losa = (w, h, r, g, b, color, z = 0) => { const c = C(color); return barre(w, h, r, [[0, z - g, 1, 0, c], ...canto(0, z, b, c)]); };
/* caja con marco en relieve y fondo hundido con su sombra */
function caja(w, h, { r, m, d, g, marco, cara }) {
  const c = C(marco), pie = c.clone().multiplyScalar(.62), f = C(cara), so = f.clone().multiplyScalar(.62).lerp(c, .18), b = Math.min(m * .48, d);
  return barre(w, h, r, [[0, -g, 1, 0, pie], [0, -g * .35, 1, 0, c], ...canto(0, d, b, c), ...canto(m, d, b, c, 1), [m, 0, -1, 0, pie], [m, 0, 0, 1, so], [m + d * .8, 0, 0, 1, f.clone().lerp(so, .25)], [m + d * 2, 0, 0, 1, f]]);
}
/* botón: la cara llena, abombada en el borde, y su canto más oscuro por debajo */
function boton(w, h, { r, m, d, g }) { const c = C(papel('accion')), k = C(papel('accion2')); return une([barre(w, h, r, [[0, -g * .6, 1, 0, c], ...canto(0, d, m, c)]), barre(w, h, r, [[0, -g, 1, 0, k], [0, -g * .4, .3, 1, k]]).translate(0, -d * 1.1, 0)]); }
/* pastilla: disco abombado de radio R y fondo D; cuanto mayor p, más plana de frente */
const comba = (R, D, p) => (x, y) => { const r = Math.min(.999, Math.hypot(x, y) / R); return D * Math.pow(1 - Math.pow(r, p), 1 / p); };
const pastilla = (R, D, p, s = 40, n = 14) => { const l = []; for (let i = -Math.round(n * .4); i <= n; i++) { const a = Math.max(-PI / 2, i / n * PI / 2), c = Math.abs(Math.cos(a)), q = Math.abs(Math.sin(a)), e = 1 / Math.pow(Math.pow(c, p) + Math.pow(q, p), 1 / p); l.push(V2(i === n ? 0 : R * c * e, Math.sign(a) * D * q * e)); } return new T.LatheGeometry(l, s).rotateX(PI / 2); };
/* Letra pegada a una superficie: l = la letra, b = su borde oscuro. sup(x, y) da la altura. */
const letras = new Map();
function letraEn(c, k, { alto, ancho, diag, sup = () => 0, y0 = 0, borde = .03, real = 0 }) {
  const id = k + c; if (letras.has(id)) return letras.get(id); const g = M.geos.abc['l_' + c]; if (!g) return null; g.computeBoundingBox();
  const { min, max } = g.boundingBox, w = max.x - min.x, h = max.y - min.y, s = real || Math.min(alto / h, ancho / w, diag / Math.hypot(w, h)), P = g.attributes.position, N = g.attributes.normal, E = .004, r = {}; let cx = (min.x + max.x) / 2, cy = real ? 0 : (min.y + max.y) / 2;
  if (!real) { let sx = 0, sy = 0; for (let i = 0; i < P.count; i++) { sx += P.getX(i); sy += P.getY(i); } cx += (sx / P.count - cx) * .4; cy += (sy / P.count - cy) * .4; } // al ojo, el centro está donde hay más letra (r, p, q…)
  for (const [n, e] of [['l', c === c.toUpperCase() ? 0 : (c === 'e' || c === 's' ? -.010 : -.024) * s], ['b', borde]]) { // las minúsculas, un poco más finas, así respiran; la «e» y la «s» ya vienen finas de abc.bin
    const p = new Float32Array(P.count * 3), q = new Float32Array(P.count * 3), v = new T.Vector3();
    for (let i = 0; i < P.count; i++) { const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), x = (P.getX(i) - cx) * s + nx * e, y = (P.getY(i) - cy) * s + ny * e + y0, z0 = sup(x, y), dx = (sup(x + E, y) - z0) / E, dy = (sup(x, y + E) - z0) / E; p.set([x, y, z0 + (n === 'b' ? P.getZ(i) * s * .5 + .006 : P.getZ(i) * s * .9 + .035)], i * 3); v.set(nx - dx * nz, ny - dy * nz, nz + .001).normalize(); q.set([v.x, v.y, v.z], i * 3); }
    const o = r[n] = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(p, 3)); o.setAttribute('normal', new T.BufferAttribute(q, 3)); o.setAttribute('sombra', g.attributes.sombra); o.setIndex(g.index);
  }
  letras.set(id, r); return r;
}
const rayo = z => { const f = new T.Shape([[.10, .5], [-.30, -.06], [-.045, -.06], [-.12, -.5], [.30, .10], [.045, .10], [.22, .5]].map(q => V2(...q))); const g = new T.ExtrudeGeometry(f, { depth: .07, bevelSize: .035, bevelThickness: .035, bevelSegments: 4 }); return g.scale(.5, .5, .5).translate(0, 0, z); };
/* vacia: nada que pintar · molde: la de una caja que aún no sabe su tamaño. No tiene ni un punto, pero sí las listas de puntos y normales: el programa depende de que estén,
   y así adelanta.js prepara el que de verdad hará falta (el del altavoz se hacía al abrir el primer jefe) */
const vacia = new T.BufferGeometry(), molde = ['position', 'normal'].reduce((g, k) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(0), 3)), new T.BufferGeometry()), malla = (g, m) => new T.Mesh(g || vacia, m), abc = () => M.trae('abc');
/* Endereza la perspectiva: lejos del centro, lo que sobresale se iría hacia fuera y la letra quedaría descentrada. f = cuánto se corrige. */
const SESGO = new T.Matrix4(), deFrente = (o, info, f = .85) => { const p = M.cam.projectionMatrix.elements, e = SESGO.elements; e[8] = -f * (info.px / M.W * 2 - 1 + p[8]) / p[0]; e[9] = -f * .8 * (1 - info.py / M.H * 2 + p[9]) / p[5]; o.matrixAutoUpdate = false; o.updateMatrix(); o.matrix.premultiply(SESGO); o.matrixWorldNeedsUpdate = true; };
/* rehace la geometría solo cuando el elemento cambia de medida (en píxeles) y la deja en anchos del elemento */
const aMedida = (m, hace) => { let k = ''; return el => { const w = el.offsetWidth, h = el.offsetHeight, n = w + 'x' + h; if (!w || !h || n === k) return false; k = n; const l = hace(w, h); m.forEach((x, i) => { if (x.geometry !== vacia && x.geometry !== molde) x.geometry.dispose(); x.geometry = l[i].scale(1 / w, 1 / w, 1 / w); const a = l[i].attributes.a; if (a) for (let j = 0; j < 16; j++) a.array[j] /= w; }); return true; }; };

/* ---------- la ficha redonda ---------- */
const DOMO = { R: .435, D: .25, p: 2.7 }, supBola = comba(DOMO.R, DOMO.D, DOMO.p), letraBola = c => letraEn(c, 'b', { alto: .57, ancho: .62, diag: .72, y0: .012, sup: supBola, borde: .032 });
/* aro grueso del color de tocar y, asomando por debajo, su canto más oscuro: todo en una pieza */
const gAro = guarda((c, c2) => { const vuelta = (r, g, z, n) => { const l = []; for (let i = 0; i <= n; i++) { const a = -PI * .15 + i / n * PI * 1.25; l.push(V2(r + Math.cos(a) * g, Math.sin(a) * z)); } return l; }, tubo = (l, col) => pinta(new T.LatheGeometry(l, 48).rotateX(PI / 2), col); return une([tubo([V2(.49, -.13), ...vuelta(.441, .059, .066, 8)], c), tubo(vuelta(.441, .059, .05, 4), c2).translate(0, -.062, -.09)]); });
const gBola = guarda(() => ({ domo: pastilla(DOMO.R, DOMO.D, DOMO.p), som: mancha(.98, .98, .5, .12) }));
const bola = {
  capa: 'mesa', caja: [100, 100], ancla: [50, 50], unidad: 100, clave: () => '', reserva: 6, trae: abc,
  crea() {
    const o = new T.Group(), g = new T.Group(), { domo, som } = gBola(), tapa = new T.Group(), d = malla(domo), l = malla(), a = malla(null, mate()), s = sombra(som); s.position.set(0, -.10, -.16); tapa.add(d, l); g.add(tapa, a); o.add(s, g);
    let puesto = '', mio = null, pulso = 0, hund = 0, bien = 0, mal = 0, t0 = 0, n = 0; const baja = () => { pulso = .16; };
    /* la ficha: letra en tinta sobre blanco y aro de tocar. Al acertar se llena de verde; al fallar, naranja un instante; gastada, gris y hundida */
    const viste = q => { if (q === puesto) return; puesto = q; d.material = pasta(papel({ tocar: 'blanco', bien: 'bienClaro', casi: 'casiClaro', no: 'noClaro' }[q])); l.material = pasta(papel(q === 'no' ? 'noTinta' : 'tinta'), 1); a.geometry = gAro(papel(q), papel(q + '2')); };
    return { o,
      cambia(par, nuevo) { const [c] = par.split('|'), r = letraBola(c); if (r) l.geometry = r.l; if (nuevo) { bien = mal = pulso = hund = 0; mio?.removeEventListener('pointerdown', baja); mio = null; tapa.position.z = 0; } viste('tocar'); },
      cuadro(dt, t, info, el) {
        if (!el) { g.rotation.x = -.12; return; } if (el !== mio) { mio = el; el.addEventListener('pointerdown', baja); t0 = t; n = [...(el.parentElement?.children || [])].indexOf(el) % 6; }
        const k = el.classList, si = k.contains('acierta'), no = k.contains('gastado'); if (si) bien += dt; mal = k.contains('no') ? mal + dt : 0; pulso -= dt; hund += ((pulso > 0 || el.matches(':active') ? 1 : no ? .7 : 0) - hund) * muelle(dt, 24);
        viste(si ? 'bien' : no ? 'no' : mal && mal < .5 ? 'casi' : 'tocar'); tapa.position.z = -.15 * hund;
        const e = (t - t0 - n * .07) / .45; let z = Math.max(.001, rebote(e)) * (no ? .9 : 1) * (1 + .16 * brinco(bien / .7)), giro = 0;
        const tr = getComputedStyle(el).transform; if (tr !== 'none') { const m = new DOMMatrixReadOnly(tr), an = Math.atan2(m.b, m.a); if (Math.abs(an) > .01) { giro = -an; z *= el.offsetWidth * Math.hypot(m.a, m.b) / info.w; } } // si vuela girando, la caja del HTML engaña
        o.scale.setScalar(z); g.rotation.set(-.14 + .05 * Math.sin(t * 1.5 + n) - .10 * hund, .10 * Math.sin(t * 1.1 + n * 1.7) + (mal ? .5 * Math.sin(mal * 34) * tope(1 - mal * 2) : 0), giro); s.visible = !giro; deFrente(o, info);
      } };
  },
};

/* ---------- globos, burbujas y planetas ---------- */
const FG = { a: .54, b: .60, z: .46 }, talle = Y => Y < 0 ? 1 - .20 * Math.pow(-Y, 1.6) : 1, PL = .43;
const supGlobo = (x, y) => { const Y = tope(y > 0 ? y / FG.a : y / FG.b, -.98, .98), w = Math.sqrt(1 - Y * Y) * .5 * talle(Y); return FG.z / .5 * Math.sqrt(Math.max(.002, w * w - x * x)); }, supEsf = R => comba(R, R, 2);
const gGlobo = guarda(c => {
  const g = new T.SphereGeometry(1, 36, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const Y = p.getY(i), k = talle(Y); p.setXYZ(i, p.getX(i) * .5 * k, Y * (Y > 0 ? FG.a : FG.b), p.getZ(i) * FG.z * k); } g.computeVertexNormals();
  const a = C(c), b = a.clone().lerp(C('#ffffff'), .26), h = a.clone().multiplyScalar(.84), nudo = new T.ConeGeometry(.062, .10, 14, 1, false).translate(0, -.635, 0), hilo = new T.TubeGeometry(new T.CatmullRomCurve3([[0, -.66, 0], [.035, -.80, 0], [-.03, -.95, 0], [.02, -1.1, 0]].map(q => new T.Vector3(...q))), 14, .011, 5);
  return une([pinta(g, (x, y) => h.clone().lerp(a, tope((y + .62) / .5)).lerp(b, tope(y / .54))), pinta(nudo, '#' + h.getHexString()), pinta(hilo, '#fffaf0')]);
});
const gPlaneta = guarda(c => {
  const g = new T.SphereGeometry(PL, 40, 28), a = C(c), b = a.clone().lerp(C('#ffffff'), .28), d = a.clone().multiplyScalar(.74), aro = []; for (let i = 0; i <= 12; i++) { const q = i / 12 * PI * 2; aro.push(V2(.655 + Math.cos(q) * .075, Math.sin(q) * .016)); }
  return une([pinta(g, (x, y, z) => { const q = Math.sin((y + .05 * Math.sin(x * 7 + z * 3)) * 21); return q > .45 ? a.clone().lerp(b, tope((q - .45) * 4)) : a.clone().lerp(d, tope((-q - .3) * 3)); }), pinta(new T.LatheGeometry(aro, 56).rotateX(.66).rotateZ(-.24), (x, y, z) => C(Math.hypot(x, y, z) > .66 ? '#ffe6a8' : '#ffc861'))]);
});
const mBurbuja = guarda(c => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: C(c) } }, vertexShader: 'varying vec3 n, v, q; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; q = position; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec3 n, v, q; uniform vec3 uC; void main(){ vec3 N = normalize(n); float f = 1. - min(1., abs(dot(N, normalize(v)))), r = pow(f, 2.2); vec3 iris = .6 + .4 * cos(vec3(0., 2.1, 4.2) + f * 7. + q.y * 5. + q.x * 3.);
  vec3 c = mix(vec3(.93, .98, 1.), mix(uC * 1.15, iris, .38), smoothstep(.25, .95, f)); float b = smoothstep(.10, .06, distance(N.xy, vec2(-.46, .55))) + smoothstep(.055, .03, distance(N.xy, vec2(-.62, .30))) + .55 * smoothstep(.10, .0, abs(length(N.xy) - .84)) * smoothstep(.2, .8, dot(normalize(N.xy), vec2(.6, -.8)));
  gl_FragColor = vec4(mix(c, vec3(1.), min(1., b)), min(1., .60 + .38 * r + b)); #include <colorspace_fragment>
}`.replace(' #include', '\n#include') }));
const gBurbuja = guarda(() => new T.SphereGeometry(.5, 40, 28));
/* la letra va en tinta sobre una pegatina blanca y redonda (r), pegada al cuerpo: así el cuerpo puede ser del color vivo que sea */
const HECHURA = { globo: { k: 'g', alto: .54, ancho: .55, diag: .65, sup: supGlobo, y0: .02, r: .385 }, burbuja: { k: 'u', alto: .52, ancho: .56, diag: .66, sup: supEsf(.5), r: .395 }, planeta: { k: 'p', alto: .46, ancho: .48, diag: .57, sup: supEsf(PL), r: .335 } };
const gPegatina = guarda(tipo => { const { r, sup, y0 = 0 } = HECHURA[tipo], N = 44, p = [0, y0, sup(0, y0) + .02], n = [0, 0, 1], ix = [], E = .004, F = [.3, .6, .85, .96, 1, 1.015]; F.forEach((f, j) => { for (let i = 0; i < N; i++) { const a = i / N * PI * 2, x = Math.cos(a) * r * f, y = y0 + Math.sin(a) * r * f, z = sup(x, y), b = j > 3 ? .8 : 0, v = new T.Vector3(Math.cos(a) * b - (sup(x + E, y) - z) / E * (1 - b), Math.sin(a) * b - (sup(x, y + E) - z) / E * (1 - b), 1).normalize(); p.push(x, y, z + (j > 4 ? -.02 : j > 3 ? .014 : .02)); n.push(v.x, v.y, v.z); const q = 1 + j * N + i, s = 1 + j * N + (i + 1) % N; if (!j) ix.push(0, q, s); else ix.push(q - N, q, s, q - N, s, s - N); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; });
/* de los colores que pide el juego, a los juguetes del ambiente: vivos y alegres */
const juguete = q => papel('juguetes')[Math.max(0, J.COLOR.indexOf(q))];
const letraDe = (tipo, c) => letraEn(c, HECHURA[tipo].k, HECHURA[tipo]);
const globo = {
  capa: 'mesa', caja: [120, 190], ancla: [60, 62], unidad: 100, clave: () => '', reserva: 9, trae: abc,
  crea() {
    const o = new T.Group(), g = new T.Group(), c = malla(), l = malla(), b = malla(), f = o.userData.fase = Math.random() * 6; g.add(c, l, b); o.add(g); let color, tipo = 'globo', gris = null, xa = null, rz = 0, mal = 0;
    const viste = q => { if (q === gris) return; gris = q; const k = q ? papel('no') : color; c.geometry = tipo === 'burbuja' ? gBurbuja() : tipo === 'planeta' ? gPlaneta(k) : gGlobo(k); c.material = tipo === 'burbuja' ? mBurbuja(k) : mate(); c.renderOrder = tipo === 'burbuja' ? 4 : 0; l.material = pasta(papel(q ? 'noTinta' : 'tinta'), 1); b.geometry = gPegatina(tipo); b.material = pasta(papel(q ? 'noClaro' : 'blanco')); };
    return { o,
      cambia(par, nuevo) { const [x, q, t] = par.split('|'), r = letraDe(tipo = HECHURA[t] ? t : 'globo', x); if (r) l.geometry = r.l; color = juguete(q); gris = null; if (nuevo) { xa = null; rz = mal = 0; } viste(false); },
      cuadro(dt, t, info, el) {
        if (!el) return; viste(el.classList.contains('palido')); mal = el.classList.contains('no') ? mal + dt : 0; if (xa !== null && dt) rz += (tope((xa - info.px) / info.w / dt * .9, -.28, .28) - rz) * muelle(dt, 4); xa = info.px;
        const s = .022 * Math.sin(t * 2.6 + f), ap = rebote(info.t / .45); o.scale.setScalar(Math.max(.001, ap) * (gris ? .92 : 1)); g.scale.set(1 + s, 1 - s, 1 + s); g.rotation.set(-.05 + .06 * Math.sin(t * 1.2 + f), .16 * Math.sin(t * .9 + f * 2) + (mal ? .5 * Math.sin(mal * 34) * tope(1 - mal * 2) : 0), rz); deFrente(o, info);
      } };
  },
};
/* Reventones: cuando un globo desaparece estando a la vista, saltan sus trozos y su letra. */
const gTrozo = { globo: guarda(() => { const g = new T.SphereGeometry(1, 5, 4, 0, 1.1, 1, 1).translate(-.55, -.1, -.62); g.computeVertexNormals(); return g; }), burbuja: guarda(() => new T.SphereGeometry(.34, 10, 7)), planeta: guarda(() => new T.DodecahedronGeometry(.42, 0)) }, mTrozo = guarda(() => { const m = pasta('#ffffff').clone(); m.onBeforeCompile = pasta('#ffffff').onBeforeCompile; m.customProgramCacheKey = pasta('#ffffff').customProgramCacheKey; m.side = T.DoubleSide; return m; });
const reventones = { sel: '.cielo', crea(el, M) {
  const N = 72, g = new T.Group(), ps = [], vistos = new Map(), sale = [], m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), e = new T.Vector3(), A = new T.Vector3(), nada = new T.Matrix4().makeScale(0, 0, 0), col = new T.Color(); let im = null, i0 = 0, vivas = 0; M.E.add(g);
  const pon = tipo => { im = new T.InstancedMesh(gTrozo[tipo](), mTrozo(), N); im.frustumCulled = false; for (let i = 0; i < N; i++) { im.setMatrixAt(i, nada); im.setColorAt(i, col.set('#fff')); ps.push({ v: 0, p: new T.Vector3(), u: new T.Vector3(), r: new T.Vector3() }); } g.add(im); };
  const revienta = ({ x, y, w, par }) => { const [c, k, t] = par.split('|'), tipo = HECHURA[t] ? t : 'globo'; if (!im) pon(tipo); const u = M.punto(x, y, M.enc.mesa - .1, A) * w, base = juguete(k);
    for (let i = 0; i < 16; i++) { const j = i0++ % N, z = ps[j], a = i / 16 * PI * 2 + Math.random() * .4, f = .5 + Math.random() * .6; z.v = z.d = .55 + Math.random() * .3; z.s = u * (.11 + Math.random() * .11); z.g = u * 5.5; z.p.set(A.x + Math.cos(a) * u * .3, A.y + Math.sin(a) * u * .3, A.z + u * .2); z.u.set(Math.cos(a) * u * 2.6 * f, (Math.sin(a) * 2.6 + .9) * u * f, u * Math.random() * 1.2); z.r.set(Math.random() * 9 - 4, Math.random() * 9 - 4, Math.random() * 9 - 4); col.set(i % 4 === 3 ? '#ffffff' : base); if (i % 3 === 1) col.lerp(C('#ffffff'), .3); im.setColorAt(j, col); } im.instanceColor.needsUpdate = true;
    const r = letraDe(tipo, c); if (r) { const o = new T.Group(); o.add(malla(r.l, pasta(papel('tinta'), 1)), malla(gPegatina(tipo), pasta('#ffffff'))); o.position.copy(A); g.add(o); sale.push({ o, u, t: 0 }); } vivas = 1; };
  return {
    cuadro(dt) {
      for (const [b, d] of vistos) if (!b.isConnected) { vistos.delete(b); if (el.isConnected && d.y > 20 && d.y < M.H) revienta(d); }
      for (const b of el.children) { const s = M.espejos.get(b); if (s?.fig) vistos.set(b, { x: s.info.px, y: s.info.py, w: b.offsetWidth, par: s.par }); }
      if (!vivas) return; vivas = 0;
      ps.forEach((z, i) => { if (z.v <= 0) return; z.v -= dt; vivas = 1; z.u.y -= z.g * dt; z.p.addScaledVector(z.u, dt); const k = z.d - z.v; im.setMatrixAt(i, z.v <= 0 ? nada : m4.compose(z.p, q.setFromEuler(eu.set(z.r.x * k, z.r.y * k, z.r.z * k)), e.setScalar(z.s * Math.min(1, z.v / z.d * 2.2)))); }); im.instanceMatrix.needsUpdate = true;
      for (let i = sale.length; i--;) { const s = sale[i], k = (s.t += dt) / .6; vivas = 1; if (k >= 1) { g.remove(s.o); sale.splice(i, 1); continue; } s.o.scale.setScalar(s.u * (k < .4 ? 1 + .55 * Math.sin(k / .4 * PI / 2) : 1.55 * (1 - Math.pow((k - .4) / .6, 2)) + .001)); s.o.rotation.y = k * k * 3; }
    },
    cierra() { M.E.remove(g); im?.dispose(); } };
} };

/* ---------- cartas de parejas ---------- */
const gNaipe = guarda(k => { const g = .075, L = q => enLiso(papel(q)), c = C(L({ si: 'bien', dorso: 'blanco' }[k] || 'tocar')), // se tocan: todas con el mismo borde
   a = [[0, -g + .03, 1, 0, c], ...canto(0, g, .045, c)], cara = losa(.86, .86, .12, .03, .018, papel(k === 'si' ? 'bienClaro' : 'blanco'), g + .016), dorso = losa(.86, .86, .12, .03, .018, L('tocar'), g + .016), aro = losa(.62, .62, .31, .03, .018, L('tocar2'), g + .03), r = pinta(rayo(g + .03).scale(1.12, 1.12, 1), '#ffde2e');
  return une([barre(1, 1, .17, a), cara, ...[barre(1, 1, .17, a), dorso, aro, r].map(q => q.rotateY(PI))]); });
const naipe = {
  capa: 'mesa', caja: [110, 110], ancla: [55, 55], unidad: 100, clave: () => '', reserva: 6, trae: abc,
  crea() {
    const o = new T.Group(), g = new T.Group(), c = malla(null, mate(1)), l = malla(null), b = malla(null, pasta('#ffffff', 1)), s = sombra(mancha(.96, .96, .17, .13)), halo = malla(mancha(1.06, 1.06, .2, .2), velo('#7dffb8', .85, 1)); l.position.z = b.position.z = .098; s.position.set(0, -.07, -.2); halo.position.z = -.22; halo.renderOrder = 3; g.add(c, l); o.add(s, halo, g);
    let ang = PI, vel = 0, si = 0, n = 0, mio = null;
    return { o,
      cambia(par, nuevo) { const [x] = par.split('|'), r = letraEn(x, 'n', { real: .52, borde: .02 }); if (r) l.geometry = r.l; l.material = pasta(papel('tinta'), 1); c.geometry = gNaipe('cara'); if (nuevo) { ang = PI; vel = si = 0; mio = null; } },
      cuadro(dt, t, info, el) {
        if (!el) { g.rotation.set(-.08, .2, 0); halo.visible = false; return; } if (el !== mio) { mio = el; n = [...el.parentElement.children].indexOf(el); }
        const hecha = el.classList.contains('hecha'), cara = hecha || el.classList.contains('vista'), a = cara ? 0 : PI; if (hecha) si += dt; halo.visible = hecha; if (hecha) halo.scale.setScalar(1 + .035 * Math.sin(t * 4 + n) + .25 * Math.max(0, 1 - si * 2.5));
        for (let i = 0; i < 2; i++) { vel += ((a - ang) * 190 - vel * 19) * dt / 2; ang += vel * dt / 2; } c.geometry = gNaipe(si ? 'si' : Math.cos(ang) > 0 ? 'cara' : 'dorso'); const canto = Math.abs(Math.sin(ang)), v = tope(si / .75), sal = si && v < 1 ? Math.sin(v * PI) : 0;
        g.rotation.set(-.05 + .02 * Math.sin(t * 1.2 + n), ang + .035 * Math.sin(t * .9 + n * 1.3) + (si ? T.MathUtils.smootherstep(v, 0, 1) * PI * 2 : 0), .012 * Math.sin(t + n * 2)); g.position.set(0, sal * .10, canto * .32 + sal * .35); o.scale.setScalar(Math.max(.001, rebote((info.t - n * .06) / .5))); l.visible = Math.cos(ang) > -.2 || si > 0; deFrente(o, info);
      }, suelta() { s.geometry.dispose(); halo.geometry.dispose(); } };
  },
};

/* ---------- tableros, casillas y cartel ---------- */
const deCaja = (estilo, al, z = 0) => ({ capa: 'mesa', caja: [120, 120], ancla: [60, 60], unidad: 100, clave: par => par, reserva: 2, trae: abc, crea(par) {
  const o = new T.Group(), g = new T.Group(), c = malla(molde, mate(par === 'voz' ? 2 : 1)), s = sombra(); s.position.z = -.01; c.position.z = z; g.add(c); o.add(s, g); const mide = aMedida([c, s], (w, h) => { const e = estilo(w, h, par); return [(e.boton ? boton : caja)(w, h, e), mancha(w * .98, h * .98, e.r, e.som || 14).translate(0, -(e.som || 14) * .75, -e.g)]; }), mas = al?.(g, par);
  return { o, g, ...mas, cuadro(dt, t, info, el) { if (!el) return; mide(el); mas?.cuadro?.(dt, t, info, el); deFrente(o, info, .6); }, suelta() { for (const x of [c, s]) if (x.geometry !== vacia && x.geometry !== molde) x.geometry.dispose(); mas?.suelta?.(); } }; } });
const tablero = deCaja((w, h, par) => { const q = Math.min(w, h); return { r: Math.min(q * .28, 34), m: tope(q * .075, 7, 14), d: 7, g: tope(q * .14, 14, 26), marco: papel('marco'), cara: '#ffffff' }; });
const VOZ = guarda(() => { const f = new T.Shape(); f.moveTo(-.40, -.13); f.lineTo(-.40, .13); f.lineTo(-.24, .13); f.lineTo(.01, .33); f.lineTo(.01, -.33); f.lineTo(-.24, -.13); f.closePath(); const o = [0, 1].map(i => new T.TorusGeometry(.17 + i * .15, .042, 10, 22, PI * .62).rotateZ(-PI * .31).translate(.06, 0, .06)), puntas = [0, 1].flatMap(i => [-1, 1].map(s => { const r = .17 + i * .15, a = s * PI * .31; return new T.SphereGeometry(.042, 10, 8).translate(.06 + Math.cos(a) * r, Math.sin(a) * r, .06); }));
  return une([new T.ExtrudeGeometry(f, { depth: .05, bevelSize: .045, bevelThickness: .04, bevelSegments: 5 }).translate(0, 0, .02), ...o, ...puntas].map(g => pinta(g, papel('accionT')))); });
/* cartel de la pregunta. Con el altavoz es un botón (repite la letra) y va del color de acción, como el de arriba; con la letra o el dibujo del HTML encima, un tablero */
const pregunta = deCaja((w, h, par) => { const q = Math.min(w, h); return { boton: par === 'voz', r: q * .24, m: tope(q * .075, 9, 16), d: 8, g: tope(q * .16, 16, 30), marco: papel('marco'), cara: '#ffffff', som: 18 }; }, g => {
  const v = malla(VOZ(), mate()), l = malla(null, pasta(papel('tinta'), 1)); g.add(v, l); v.visible = l.visible = false; let que = null, t0 = 0, pulso = 0, mio = null; const baja = () => { pulso = .16; }; let hund = 0;
  return { cambia(par) { if (que === par) return; que = par; t0 = M.t; const r = par.length === 1 && letraEn(par, 'c', { alto: .62, ancho: .66, diag: .84 }); if (r) l.geometry = r.l; l.visible = !!r; v.visible = par === 'voz'; },
    cuadro(dt, t, info, el) { if (el !== mio) { mio = el; el.addEventListener('pointerdown', baja); } pulso -= dt; hund += ((pulso > 0 ? 1 : 0) - hund) * muelle(dt, 22); const k = rebote((t - t0) / .45), la = v.visible ? 1 + .05 * Math.sin(t * 5) : 1; v.position.z = 8 / el.offsetWidth; g.scale.setScalar((.9 + .1 * k) * (1 - .06 * hund)); v.scale.setScalar(Math.max(.001, k * la * .66)); l.scale.setScalar(Math.max(.001, k)); v.rotation.y = l.rotation.y = .16 * Math.sin(t * 1.3); } };
}); pregunta.clave = par => par === 'voz' ? par : '';
/* casilla: hueco hundido; al ponerse «puesta» llega volando su ficha desde la bola que se ha tocado. La letra cabe entera, también con rabito (g, p, y), y cae sobre la gris (css/tres-mesa.css) */
const gFicha = guarda(() => { const c = C(VERDE); return une([barre(1, 1, .2, [[0, -.12, 1, 0, c.clone().multiplyScalar(.6)], ...canto(0, .06, .09, c)])]); }), cogidas = new WeakSet();
const casilla = deCaja((w, h) => ({ r: w * .24, m: Math.max(3.5, w * .085), d: 4, g: .5, marco: papel('marco2'), cara: '#f1edff', som: 3 }), (g, par) => {
  const f = new T.Group(), a = malla(gFicha(), mate()), r = par && letraEn(par, 'f', { real: .6, y0: .12, borde: .035 }), l = malla(r?.l, pasta(papel('tinta'), 1)), b = malla(r?.b, pasta('#ffffff', 1)); l.position.z = b.position.z = .055; f.add(a, l, b); g.add(f); f.visible = false; let t0 = 0, x0 = 0, y0 = 0, e0 = 1;
  return { cambia(_, nuevo) { if (nuevo) t0 = 0; }, cuadro(dt, t, info, el) {
    const si = el.classList.contains('puesta'); f.visible = si; if (!si) { t0 = 0; return; } const h = info.prop || 1;
    if (!t0) { t0 = t; const q = [...(el.closest('.palabra')?.querySelectorAll('.bola.usada') || [])].filter(x => !cogidas.has(x)).at(-1); x0 = y0 = 0; if (q) { cogidas.add(q); const c = q.getBoundingClientRect(); x0 = (c.left + c.width / 2 - info.px) / info.w; y0 = (info.py - c.top - c.height / 2) / info.w; e0 = c.width / info.w; } }
    const k = tope((t - t0) / .3), s = 1 - (1 - k) * (1 - k), z = 1 + .22 * brinco((t - t0 - .28) / .5); f.position.set(x0 * (1 - s), y0 * (1 - s), .04 + Math.sin(k * PI) * .9); f.scale.set(.98 * z * (e0 + (1 - e0) * s), .98 * z * (e0 + (h - e0) * s), z); f.rotation.z = (1 - s) * .5; l.scale.y = b.scale.y = 1 / (f.scale.y / f.scale.x); } };
}, .03);

/* ---------- marcador y barra ---------- */
/* todas las letras en tinta sobre blanco: es el modelo que hay que buscar. Lo que falta lleva aro gris; lo conseguido se llena de verde y salta */
const marcador = deCaja((w, h) => ({ r: h / 2, m: 3.5, d: 4, g: 12, marco: '#ffffff', cara: '#e9e7f3', som: 8 }), (g, par) => {
  const N = 12, NO = C('#ffffff'), aro = C(enLiso(papel('no'))), r = letraEn(par, 'm', { alto: .56, ancho: .62, diag: .74, sup: comba(.5, .2, 2.6), borde: .02 }), d = new T.InstancedMesh(pinta(pastilla(.5, .2, 2.6, 24, 10), (x, y) => Math.hypot(x, y) > .43 ? aro : NO), mate(1), N), l = new T.InstancedMesh(r?.l || vacia, pasta(papel('tinta'), 1), N), m = new T.Matrix4(), si0 = [], SI = C(enLiso(VERDE)); for (const x of [d, l]) { x.frustumCulled = false; x.count = 0; g.add(x); } d.setColorAt(0, NO); let hechos = -1;
  return { cambia(_, nuevo) { if (nuevo) { si0.length = 0; hechos = -1; } }, cuadro(dt, t, info, el) { const W = el.offsetWidth, H = el.offsetHeight, is = el.children, n = Math.min(N, is.length); let k = 0, vivo = hechos < 0;
    for (let i = 0; i < n; i++) if (is[i].classList.contains('si')) { k++; if (!si0[i]) { si0[i] = t; } if (t - si0[i] < .8) vivo = true; } if (!vivo && k === hechos) return; hechos = k; d.count = l.count = n;
    for (let i = 0; i < n; i++) { const e = is[i], q = si0[i] ? t - si0[i] : 9, s = e.offsetWidth / W * (1 + .55 * brinco(q / .7)), x = (e.offsetLeft + e.offsetWidth / 2 - W / 2) / W, y = -(e.offsetTop + e.offsetHeight / 2 - H / 2) / W; m.makeScale(s, s, s).setPosition(x, y, si0[i] ? .004 : -.004); d.setMatrixAt(i, m); l.setMatrixAt(i, m); d.setColorAt(i, si0[i] ? SI : NO); }
    d.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = d.instanceColor.needsUpdate = true; }, suelta() { d.geometry.dispose(); d.dispose(); l.dispose(); } };
});
const carril = deCaja((w, h) => ({ r: h / 2, m: Math.max(4, h * .16), d: 5, g: 14, marco: '#ffffff', cara: '#cfccdf', som: 10 }), g => {
  const b = new T.CapsuleGeometry(1, .001, 8, 18).rotateZ(PI / 2), p = b.attributes.position, x0 = Float32Array.from({ length: p.count }, (_, i) => p.getX(i)); pinta(b, '#ffb20f'); const m = malla(b, mate()); g.add(m); let ant = -1; const A = C(VERDE).lerp(C('#ffffff'), .15), B = C(VERDE).lerp(C(papel('bien2')), .3), c = new T.Color();
  return { cuadro(dt, t, info, el) { const i = el.firstElementChild, W = el.offsetWidth, r = el.offsetHeight * .33, lar = i.offsetWidth / (el.clientWidth || 1), q = Math.round(lar * 400); m.visible = lar > .01; if (q === ant || !m.visible) return; ant = q; const L = Math.max(0, (W - el.offsetHeight) * lar) / r, k = b.attributes.color; for (let j = 0; j < p.count; j++) { const x = x0[j] + (x0[j] > 0 ? L : 0); p.setX(j, x); c.copy(A).lerp(B, tope(x / ((W - el.offsetHeight) / r))); k.setXYZ(j, c.r, c.g, c.b); } p.needsUpdate = k.needsUpdate = true; m.frustumCulled = false; m.scale.set(r / W, r / W, r / W * .7); m.position.set(-(W - el.offsetHeight) / 2 / W, 0, .006); }, suelta() { b.dispose(); } };
});
export const tipos = { bola, globo, naipe, tablero, pregunta, casilla, marcador, carril };
export const guiones = [reventones];
/* herramientas para otros guiones de letras (blandos.js) */
export const taller = { tope, muelle, rebote, brinco, guarda, viva, honda, pasta, mate, velo, mancha, sombra, pinta, une, barre, canto, losa, caja, comba, pastilla, letraEn, malla, vacia, abc, deFrente, aMedida, VERDE };
