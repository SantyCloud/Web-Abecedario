import { T, LARGO, TAU, az, Pieza, siembraAzar } from '../piezas.js';
import { sencilla } from './aligera.js';
/* Lo que comparten todos los mundos: siembra, materiales con viento y suelo ondulado.
   Un mundo exporta: ambiente (luces, cielo, niebla, polvo) y crea(K) → { g, lejos?, alto, cuadro?(t, dt) }. */

/* Siembra: muchas copias de una pieza; solo se dibujan las que se ven.
   sitios: [{ s, c, e: tamaño, ry, rx, rz, y (altura fija) | dy (sobre el suelo), col }]
   sombra: true | false | otra geometría, más sencilla, que hace la sombra en su lugar · fina: no se simplifica en modo ligero. La sombra va en una malla aparte (capa 1, que solo ve la
   luz), con su propia lista: así no se dibujan dos veces las piezas que no la echan en pantalla.
   Para no gastar en cada cuadro, las listas se rehacen cada PASO unidades de camino o si cambia la vista; entre medias las mallas solo se deslizan. */
const PASO = .8, HOLGURA = .15, CJ = new T.Box3(), mDoble = new T.MeshBasicMaterial({ side: T.DoubleSide }), mNormal = new T.MeshBasicMaterial(); let turno = 0;
/* modo ligero en pantallas anchas, donde entran muchas más cosas: cambia la pieza de la malla «o» por su versión sencilla, con casillas de unos
   8 puntos de pantalla (c: lo más cerca que está; e: su tamaño mayor). «t» guarda las dos geometrías */
const simplifica = (t, o, si, V, c, e) => {
  if (si && !t.g1) { const g = t.g0 = o.geometry, [x, y] = V.ventana(Math.min(c, 1), 0); t.g1 = (g.index || g.attributes.position).count > 450 && g.attributes.viento ? sencilla(g, (y - x) * .009 / e) : g; }
  if (t.g1) o.geometry = si ? t.g1 : t.g0;
};
/* a qué distancia queda una pieza, por grupos: el motor pinta primero lo de delante (0 = figuras; el suelo 6, lo lejano 7) */
const hondo = c => c > -1.2 ? 1 : c > -4 ? 2 : c > -9 ? 3 : c > -16 ? 4 : 5;
/* Todas las siembras llevan la misma matriz (las copias ya van en su sitio del camino, contado desde «ori»): así three se la manda a la gráfica una vez y no una por malla. */
const desliza = (o, x) => { const e = o.matrix.elements; if (e[12] !== x) { e[12] = x; o.matrixWorldNeedsUpdate = true; } };
export class Siembra {
  static ligera = false; static salta = 2;
  /* el sol y el trozo de mundo que recibe sombra: lo pone el motor. d: hacia el sol · o: centro · a, b: ejes · m: medio lado · v: sube si cambia */
  static sol = { d: new T.Vector3(1, 1, 1).normalize(), o: new T.Vector3(), a: new T.Vector3(1, 0, 0), b: new T.Vector3(0, 1, 0), m: 9, v: 0 };
  constructor(g, m, sitios, alto, { sombra = true, recibe = true, menuda = false, fina = false } = {}) {
    const n = sitios.length, cabe = Math.ceil(n * 1.6) + 2, malla = (g, m) => { const o = new T.InstancedMesh(g, m, cabe); o.frustumCulled = o.matrixAutoUpdate = false; o.count = 0; return o; };
    Object.assign(this, { n, cabe, menuda, fina, x0: NaN, v: -1, fase: turno++ * .618 % 1 * PASO, o: malla(g, m) }); this.o.receiveShadow = recibe; this.o.userData.hondo = hondo(sitios.reduce((a, d) => a + d.c, 0) / (n || 1));
    if (sombra) { this.som = malla(sombra === true ? g : sombra, m.side === T.DoubleSide ? mDoble : mNormal); this.som.castShadow = true; this.som.layers.set(1); }
    /* de cada sitio: matriz, color y caja que ocupa [s, a lo largo, a lo alto, a lo ancho, radio] */
    g.boundingBox || g.computeBoundingBox(); this.q = new Float32Array(n * 16); this.b = new Float32Array(n * 8); this.k = sitios.some(d => d.col) ? new Float32Array(n * 3).fill(1) : null; if (this.k) this.o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cabe * 3), 3);
    const q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), W = new T.Matrix4();
    sitios.forEach((d, i) => { W.compose(p.set(0, d.y ?? alto(d.s, d.c) + (d.dy || 0), d.c), q.setFromEuler(e.set(d.rx || 0, d.ry ?? az(TAU), d.rz || 0)), s.setScalar(d.e || 1)).toArray(this.q, i * 16); const { min: a, max: b } = CJ.copy(g.boundingBox).applyMatrix4(W); this.b.set([d.s, a.x, b.x, a.y, b.y, a.z, b.z, a.distanceTo(b) / 2], i * 8); if (d.col) this.k.set([d.col.r, d.col.g, d.col.b], i * 3); });
  }
  simple(si, V) { if (this.fina) return; let c = -99, e = 0; if (!this.g1) for (let i = 0; i < this.n; i++) { c = Math.max(c, this.b[i * 8 + 5]); e = Math.max(e, this.q[i * 16 + 5]); } simplifica(this, this.o, si, V, c, e); }
  /* X: cuánto ha avanzado el camino · V: vista { ventana(c, r) → [desde, hasta], ve(s, y, c, radio), bajo?(c) → altura del borde de abajo de la pantalla } · v: versión de la vista */
  mueve(X, V, v) {
    const x0 = Math.floor((X - this.fase) / PASO) * PASO + this.fase, ori = Math.floor(X / 960) * 960; if (x0 !== this.x0 || v !== this.v || ori !== this.ori) { this.x0 = x0; this.v = v; this.ori = ori; this.rehaz(x0, V); }
    desliza(this.o, ori - X); if (this.som) desliza(this.som, ori - X);
  }
  rehaz(x0, V) {
    const { b, q, k, cabe, o } = this, L = Siembra.sol, xo = x0 - this.ori, som = this.som?.castShadow ? this.som : null, a = o.instanceMatrix.array, sa = som?.instanceMatrix.array, co = o.instanceColor?.array, salta = Siembra.ligera && this.menuda ? Siembra.salta : 1; let n = 0, ns = 0;
    const pon = (d, i, t, s) => { t *= 16; i *= 16; for (let x = 0; x < 16; x++) d[t + x] = q[i + x]; d[t + 12] = s + xo; };
    for (let i = 0; i < this.n; i += salta) {
      const j = i * 8, a0 = b[j + 1] - HOLGURA - PASO, a1 = b[j + 2] + HOLGURA, y1 = b[j + 4], c = b[j + 5], r = b[j + 7], y = (b[j + 3] + y1) / 2, cm = (c + b[j + 6]) / 2, sube = V.bajo ? y1 - V.bajo(c) : 9; if (sube < -.35) continue; // queda por debajo de la pantalla
      /* la sombra cae del lado contrario al sol: cuenta aunque la pieza no se vea */
      const cae = som ? -Math.max(0, y1 + .3) * L.d.x / L.d.y : 0, m0 = a0 + Math.min(0, cae), m1 = a1 + Math.max(0, cae), [de, ha] = V.ventana(c, 0), z = cm - L.o.z, w = L.m + r + PASO / 2;
      for (let s = (((b[j] - x0 - de + m1) % LARGO) + LARGO) % LARGO + de - m1; s + m0 < ha; s += LARGO) {
        const sm = s + (a0 + a1) / 2; if (!V.ve(sm, y, cm, r + PASO)) continue;
        if (n < cabe && sube > -.05 && s + a1 > de && s + a0 < ha) { pon(a, i, n, s); if (co) for (let x = 0; x < 3; x++) co[n * 3 + x] = k[i * 3 + x]; n++; }
        if (som && ns < cabe) { const x = sm - L.o.x, h = y - L.o.y; if (Math.abs(x * L.a.x + h * L.a.y + z * L.a.z) < w && Math.abs(x * L.b.x + h * L.b.y + z * L.b.z) < w) pon(sa, i, ns++, s); }
      }
    }
    const manda = (at, m) => { at.clearUpdateRanges(); at.addUpdateRange(0, m); at.needsUpdate = true; };
    o.count = n; o.visible = n > 0; if (n) { manda(o.instanceMatrix, n * 16); if (co) manda(o.instanceColor, n * 3); } if (som) { som.count = ns; som.visible = ns > 0; if (ns) manda(som.instanceMatrix, ns * 16); }
  }
}
/* Mallas larguísimas (suelo, mar, río): ordena sus triángulos por tramos de 2 y así solo se pinta el trozo que se ve.
   Devuelve f(desde, hasta), en las medidas de la propia malla. Si otro le cambia el índice (el puente lo recorta), se pinta entera. */
export function porTramos(g) {
  const ix = g.index.array, n = ix.length / 3, x = g.attributes.position.array, me = i => Math.min(x[ix[i * 3] * 3], x[ix[i * 3 + 1] * 3], x[ix[i * 3 + 2] * 3]), v = Float32Array.from({ length: n }, (_, i) => me(i)), x0 = v.reduce((a, b) => Math.min(a, b), 1e9), N = Math.floor((v.reduce((a, b) => Math.max(a, b), -1e9) - x0) / 2) + 1;
  const pone = new Uint32Array(N + 1), sale = new ix.constructor(ix.length); for (const q of v) pone[Math.floor((q - x0) / 2) + 1]++; for (let i = 0; i < N; i++) pone[i + 1] += pone[i]; const va = pone.slice(); for (let i = 0; i < n; i++) { const t = va[Math.floor((v[i] - x0) / 2)]++; for (let j = 0; j < 3; j++) sale[t * 3 + j] = ix[i * 3 + j]; }
  const mio = new T.BufferAttribute(sale, 1); g.setIndex(mio); return (a, b) => { if (g.index !== mio) return g.setDrawRange(0, Infinity); const lim = q => pone[Math.max(0, Math.min(N, q))], i = lim(Math.floor((a - x0) / 2) - 1); g.setDrawRange(i * 3, (lim(Math.floor((b - x0) / 2) + 1) - i) * 3); };
}

/* Caja de herramientas que recibe cada mundo. crea(K) puede ser una function*: así se construye a ratos. */
export function creaKit({ solVista, detalle = 1, contraluz = [1, .93, .5] }) {
  siembraAzar(7); // cada mundo sale siempre igual, se haga cuando se haga
  const g = new T.Group(), lejos = new T.Group(), T0 = { value: 0 }, sv = { value: solVista }, cl = { value: new T.Vector3(...contraluz) }, S = [], largas = []; let suelo = null;
  const larga = q => { q.computeBoundingBox(); largas.push([porTramos(q), q.boundingBox.min.z, q.boundingBox.max.z]); };
  /* material con color por vértice; las piezas se mecen según su atributo «viento». luz = 1: hojas que dejan pasar el sol */
  const mece = (m, luz = 0) => { m.vertexColors = true; m.onBeforeCompile = s => { s.uniforms.uT = T0; s.uniforms.uSV = sv; s.uniforms.uCL = cl;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float viento; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float f = instanceMatrix[3].z * 1.7 + position.x * .8; float a = sin(uT * 1.7 + f) + .5 * sin(uT * 3.1 + f * 2.3); transformed.y += viento * a * .06; transformed.x += viento * a * .07; }
      #endif`);
    if (luz) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSV, uCL;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += diffuseColor.rgb * uCL * pow(saturate(dot(-normal, uSV)), 1.3) * 1.1; float bo = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.5); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., 1., .7) * bo * .5;'); }; m.customProgramCacheKey = () => 'viento' + luz; return m; };
  const verde = mece(new T.MeshStandardMaterial({ roughness: .62, side: T.DoubleSide }), 1), duro = mece(new T.MeshStandardMaterial({ roughness: .6 }));
  const K = { T, g, lejos, T0, mece, verde, duro, detalle, alto: () => 0,
    /* pone una pieza sembrada: K.pon(geometría, material, sitios, { sombra, recibe, menuda, lejos: [c, geometría sencilla para las que están más allá de c] }) */
    pon(geo, m, sitios, { lejos: le, ...o } = {}) { if (le) { const atras = sitios.filter(d => d.c < le[0]); sitios = sitios.filter(d => d.c >= le[0]); if (atras.length) K.pon(le[1], m, atras, o); } const x = new Siembra(geo, m, sitios, K.alto, o); S.push(x); g.add(x.o); if (x.som) g.add(x.som); return x; },
    /* copias quietas de la lejanía (nubes): sitios [[x, y, z, ancho, alto, fondo]…]; solo se dibujan las que entran en pantalla */
    quietas(geo, m, sitios) { const o = new T.InstancedMesh(geo, m, sitios.length), W = new T.Matrix4(); o.frustumCulled = false; o.userData.hondo = 7; geo.computeBoundingSphere(); const R = geo.boundingSphere.radius; let hecho = -1; S.push({ mueve(X, V, v) { if (v === hecho) return; hecho = v; let n = 0; for (const [x, y, z, a, b = a, f = a] of sitios) { const [de, ha] = V.ventana(z, R * a); if (x > de && x < ha) o.setMatrixAt(n++, W.makeScale(a, b, f).setPosition(x, y, z)); } o.count = n; o.instanceMatrix.needsUpdate = true; }, simple(si, V) { simplifica(this, o, si, V, Math.max(...sitios.map(q => q[2])), Math.max(...sitios.map(q => q[3])) / 1.8); } }); lejos.add(o); return o; },
    /* malla larga de por sí (el mar, un río) que se mueve con el suelo */
    larga(o) { o.frustumCulled = false; o.userData.hondo = 6; larga(o.geometry); suelo.add(o); return o; },
    /* n sitios repartidos a lo largo, entre los anchos c0 y c1 */
    fila: (n, c0, c1, f = () => ({})) => { const N = Math.max(1, Math.round(n * detalle)); return Array.from({ length: N }, (_, i) => ({ s: (i + az(.15, .85)) * LARGO / N, c: az(c0, c1), ...f(i) })); },
    /* suelo ondulado (yield* K.suelo(…): se hace por tiras) que se repite cada 24 (alto(s, c) y color(s, c, y, n) deben repetirse cada 24 en s) */
    *suelo({ alto, color, desde = -26, hasta = 8, nx = 168, nz = 46, mat }) {
      K.alto = alto; const P = new Pieza(), v = new T.Vector3(), n = new T.Vector3();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const s = -84 + i / nx * 168, c = desde + Math.pow(j / nz, .8) * (hasta - desde), h = .1; v.set(s, alto(s, c), c); n.set(alto(s - h, c) - alto(s + h, c), 2 * h, alto(s, c - h) - alto(s, c + h)).normalize(); P.vert(v, n, color(s, c, v.y, n)); if (i === nx && j % 12 === 11) yield; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; P.i.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); } yield;
      suelo = new T.Mesh(P.geo(), mat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); suelo.receiveShadow = true; suelo.frustumCulled = false; suelo.userData.hondo = 6; larga(suelo.geometry); g.add(suelo); return suelo;
    },
    /* algo suelto que avanza con el camino en el sitio (s, c): K.suelto(objeto, { s, c, dy, r: radio }) */
    suelto(o, d) { d.m = { elements: [] }; o.traverse(q => { q.userData.hondo ??= hondo(d.c); }); const y = d.y ?? K.alto(d.s, d.c) + (d.dy || 0); S.push({ mueve(X, V) { const r = d.r || 1, [de] = V.ventana(d.c, r); let s = d.s - X; s = (((s - de) % LARGO) + LARGO) % LARGO + de; o.position.set(s, y, d.c); o.visible = V.ve(s, y, d.c, r); } }); g.add(o); return o; },
    termina(extra = {}) { lejos.traverse(o => { o.userData.hondo ??= 7; }); g.traverse(o => { o.userData.hondo ??= 3; }); const antes = new Float64Array(7); let version = 0, vista = null, por = 0; return { g, lejos, alto: K.alto, T0,
      mueve(X, V) {
        const [a, b] = V.ventana(-26, 0), [c, d] = V.ventana(3, 0), h = [a, b, c, d, V.bajo ? V.bajo(3) : 0, V.bajo ? V.bajo(-6) : 0, Siembra.sol.v]; if (V !== vista || h.some((q, i) => Math.abs(q - antes[i]) > .1)) { vista = V; antes.set(h); version++; }
        /* las versiones sencillas se hacen de una en una, una por cuadro, para que no haya tirón */
        const ancha = b - a > 24; Siembra.salta = ancha ? 3 : 2; if (Siembra.ligera && ancha && por < S.length) { while (por < S.length && !S[por].simple) por++; S[por++]?.simple(true, V); }
        for (const s of S) s.mueve(X, V, version); if (suelo) { const x = suelo.position.x = -(X % 24); for (const [f, z0, z1] of largas) { const [p, q] = V.ventana(z0, 0), [r, t] = V.ventana(Math.min(z1, 3), 0); f(Math.min(p, r) - x, Math.max(q, t) - x); } }
      },
      /* sencilla: la sombra la echan solo las figuras */
      ligera(si, sencilla = false) { Siembra.ligera = si; version++; por = 0; if (!si) for (const s of S) s.simple?.(false); for (const s of S) if (s.som) s.som.visible = s.som.castShadow = !(sencilla || si && s.o.material === verde); if (!g.userData.sombras) g.userData.sombras = new Map(); g.traverse(o => { if (!o.isMesh || S.some(s => s.som === o)) return; const q = g.userData.sombras; if (sencilla && !q.has(o)) q.set(o, o.castShadow); if (q.has(o)) o.castShadow = !sencilla && q.get(o); }); },
      suelta() { const v = new Set(S.flatMap(s => [s.g0, s.g1].filter(x => x))); for (const r of [g, lejos]) r.traverse(o => { if (o.geometry) v.add(o.geometry); if (o.isInstancedMesh) o.dispose(); [].concat(o.material || []).forEach(m => m !== mDoble && m !== mNormal && v.add(m)); }); v.forEach(x => x.dispose()); }, ...extra }; } };
  return K;
}
