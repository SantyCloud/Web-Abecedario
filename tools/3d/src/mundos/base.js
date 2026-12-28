import { T, LARGO, TAU, az, C, mez, suave, Pieza } from '../piezas.js';
/* Lo que comparten todos los mundos: siembra, materiales con viento y suelo ondulado.
   Un mundo exporta: ambiente (luces, cielo, niebla, polvo) y crea(K) → { g, lejos?, alto, cuadro?(t, dt) }. */

/* Siembra: muchas copias de una pieza; cada cuadro solo se dibujan las que se ven.
   sitios: [{ s, c, e: tamaño, ry, rx, rz, y (altura fija) | dy (sobre el suelo), col }] */
export class Siembra {
  static ligera = false;
  constructor(g, m, sitios, alto, { sombra = true, recibe = true, menuda = false } = {}) {
    this.menuda = menuda; this.som = sombra; this.o = new T.InstancedMesh(g, m, Math.ceil(sitios.length * 1.6) + 2); this.o.frustumCulled = false; this.o.castShadow = sombra; this.o.receiveShadow = recibe;
    g.computeBoundingSphere(); this.r = g.boundingSphere.radius + g.boundingSphere.center.length(); this.l = sitios; this.cabe = this.o.instanceMatrix.count;
    const q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
    for (const d of sitios) d.m = new T.Matrix4().compose(p.set(0, d.y ?? alto(d.s, d.c) + (d.dy || 0), d.c), q.setFromEuler(e.set(d.rx || 0, d.ry ?? az(TAU), d.rz || 0)), s.setScalar(d.e || 1));
    if (sitios.some(d => d.col)) this.o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(this.cabe * 3).fill(1), 3);
  }
  /* X: cuánto ha avanzado el camino · V: vista { ventana(c) → [desde, hasta], ve(s, y, c, radio) } */
  mueve(X, V) {
    const a = this.o.instanceMatrix.array, co = this.o.instanceColor; let n = 0, k = 0;
    for (const d of this.l) {
      if (Siembra.ligera && this.menuda && k++ % 2) continue;
      const r = this.r * (d.e || 1), [de, ha] = V.ventana(d.c, r); let s = d.s - X; s = (((s - de) % LARGO) + LARGO) % LARGO + de;
      for (; s < ha && n < this.cabe; s += LARGO) {
        if (!V.ve(s, d.m.elements[13], d.c, r)) continue;
        a.set(d.m.elements, n * 16); a[n * 16 + 12] = s; if (co) d.col ? co.array.set([d.col.r, d.col.g, d.col.b], n * 3) : co.array.set([1, 1, 1], n * 3); n++;
      }
    }
    this.o.count = n; this.o.instanceMatrix.needsUpdate = true; if (co) co.needsUpdate = true;
  }
}

/* Caja de herramientas que recibe cada mundo. */
export function creaKit({ solVista, detalle = 1, contraluz = [1, .93, .5] }) {
  const g = new T.Group(), lejos = new T.Group(), T0 = { value: 0 }, sv = { value: solVista }, cl = { value: new T.Vector3(...contraluz) }, S = []; let suelo = null;
  /* material con color por vértice; las piezas se mecen según su atributo «viento». luz = 1: hojas que dejan pasar el sol */
  const mece = (m, luz = 0) => { m.vertexColors = true; m.onBeforeCompile = s => { s.uniforms.uT = T0; s.uniforms.uSV = sv; s.uniforms.uCL = cl;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float viento; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float f = instanceMatrix[3].z * 1.7 + position.x * .8; float a = sin(uT * 1.7 + f) + .5 * sin(uT * 3.1 + f * 2.3); transformed.y += viento * a * .06; transformed.x += viento * a * .07; }
      #endif`);
    if (luz) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSV, uCL;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += diffuseColor.rgb * uCL * pow(saturate(dot(-normal, uSV)), 1.3) * 1.1; float bo = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.5); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., 1., .7) * bo * .5;'); }; m.customProgramCacheKey = () => 'viento' + luz; return m; };
  const verde = mece(new T.MeshStandardMaterial({ roughness: .62, side: T.DoubleSide }), 1), duro = mece(new T.MeshStandardMaterial({ roughness: .6 }));
  const K = { T, g, lejos, T0, mece, verde, duro, detalle, alto: () => 0,
    /* pone una pieza sembrada: K.pon(geometría, material, sitios, { sombra, recibe, menuda }) */
    pon(geo, m, sitios, o) { const x = new Siembra(geo, m, sitios, K.alto, o); S.push(x); g.add(x.o); return x; },
    /* n sitios repartidos a lo largo, entre los anchos c0 y c1 */
    fila: (n, c0, c1, f = () => ({})) => { const N = Math.max(1, Math.round(n * detalle)); return Array.from({ length: N }, (_, i) => ({ s: (i + az(.15, .85)) * LARGO / N, c: az(c0, c1), ...f(i) })); },
    /* suelo ondulado que se repite cada 24 (alto(s, c) y color(s, c, y, n) deben repetirse cada 24 en s) */
    suelo({ alto, color, desde = -26, hasta = 8, nx = 168, nz = 46, mat }) {
      K.alto = alto; const P = new Pieza(), v = new T.Vector3(), n = new T.Vector3();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const s = -84 + i / nx * 168, c = desde + Math.pow(j / nz, .8) * (hasta - desde), h = .1; v.set(s, alto(s, c), c); n.set(alto(s - h, c) - alto(s + h, c), 2 * h, alto(s, c - h) - alto(s, c + h)).normalize(); P.vert(v, n, color(s, c, v.y, n)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; P.i.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); }
      suelo = new T.Mesh(P.geo(), mat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); suelo.receiveShadow = true; suelo.frustumCulled = false; g.add(suelo); return suelo;
    },
    /* algo suelto que avanza con el camino en el sitio (s, c): K.suelto(objeto, { s, c, dy, r: radio }) */
    suelto(o, d) { d.m = { elements: [] }; const y = d.y ?? K.alto(d.s, d.c) + (d.dy || 0); S.push({ mueve(X, V) { const r = d.r || 1, [de] = V.ventana(d.c, r); let s = d.s - X; s = (((s - de) % LARGO) + LARGO) % LARGO + de; o.position.set(s, y, d.c); o.visible = V.ve(s, y, d.c, r); } }); g.add(o); return o; },
    termina(extra = {}) { return { g, lejos, alto: K.alto, T0,
      mueve(X, V) { for (const s of S) s.mueve(X, V); if (suelo) suelo.position.x = -(X % 24); },
      ligera(si) { Siembra.ligera = si; for (const s of S) if (s.o) s.o.castShadow = s.som && !(si && s.o.material === verde); },
      suelta() { const v = new Set(); for (const r of [g, lejos]) r.traverse(o => { if (o.geometry) v.add(o.geometry); if (o.isInstancedMesh) o.dispose(); [].concat(o.material || []).forEach(m => v.add(m)); }); v.forEach(x => x.dispose()); }, ...extra }; } };
  return K;
}
