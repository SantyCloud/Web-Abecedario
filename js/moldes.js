/* Moldes del pop pop: silueta, burbujas y cara de cada figura. Los usan el dibujo (js/juegos.js) y el 3D (guiones/blandos.js).
   J.molde('dino', alto) → { w, h, r, borde: [[x, y]…], hoyos: [[x, y] × 12], ojos, boca, mofletes, colores (de y0 a y1), d }
   Medidas en pasos (1 = de una burbuja a la de al lado), con el origen arriba a la izquierda. alto: para pantallas en vertical.
   La silueta es la unión blanda de un círculo por burbuja y unos trazos sueltos (cola, patas, púas…). */
globalThis.J = globalThis.J || {};
{
  const fila = (n, y, dx = 1, cx = 0) => Array.from({ length: n }, (_, i) => [cx + (i - (n - 1) / 2) * dx, y]), Y = .87;
  const par = (x, y, ...r) => [[-x, y, ...r], [x, y, ...r]];
  /* trazos: [x1, y1, radio, x2, y2, radio] o [x, y, radio] · k: cuánto se funden · gordo: radio del círculo de cada burbuja */
  const MOLDES = {
    dino: { colores: ['#ff6f91', '#ff9f38', '#ffd235', '#3fcf84', '#38a8ff'], k: .3, gordo: .62,
      v: { hoyos: [[.55, 0], [1.55, .08], [.05, .93], [1.05, 1.0], [-.5, 1.88], [.5, 1.94], [1.5, 1.92], [-.55, 2.86], [.45, 2.92], [1.45, 2.88], [-.12, 3.84], [1.12, 3.84]],
        trazos: [[1.5, 0, .7, 2.3, .16, .42], [.95, -.4, .62], [-.6, 2.9, .6, -1.4, 3.1, .36], [-1.4, 3.1, .36, -1.76, 2.5, .13], [-.22, 4.0, .56, .1, 4.1, .5], [1.05, 4.0, .56, 1.4, 4.1, .5], [1.7, 1.55, .34, 2.2, 1.42, .17]],
        puas: [[.3, -.6, .3, -.12, -1.0, .06], [-.2, .3, .32, -.7, .02, .06], [-.72, 1.25, .32, -1.24, .98, .06], [-1.0, 2.15, .32, -1.55, 1.9, .06]], ojos: [[1.1, -.62, .17]], boca: [2.24, .16, .17], mofletes: [[2.06, -.36, .12]] },
      h: { hoyos: [...fila(3, 0, 1, -.6), ...fila(5, Y, 1, -.1), ...fila(4, 2 * Y, 1, -.6)], trazos: [[1.7, .8, .6, 2.75, .1, .5], [2.75, .1, .5, 3.15, .22, .36], [-2, 1.1, .5, -3.0, .95, .28], [-3.0, .95, .28, -3.5, .45, .1], [-1.9, 1.95, .5, -1.9, 2.12, .5], [.75, 1.95, .5, .75, 2.12, .5]],
        puas: [[-1.75, -.3, .3, -2.05, -.62, .05], [-1.0, -.45, .3, -1.05, -.86, .05], [-.15, -.45, .3, -.05, -.86, .05], [.65, -.2, .3, .95, -.58, .05]], ojos: [[2.78, .0, .16]], boca: [3.08, .3, .15] } },
    pulpo: { colores: ['#ff86c0', '#e07bf0', '#a583ff', '#6f9bff'], k: .22, gordo: .62,
      v: { hoyos: [...par(1.32, .3), ...fila(3, 1.28), ...fila(3, 2.28), ...fila(4, 3.28)], trazos: [[0, -.3, .9], [-.6, -.1, .74, .6, -.1, .74], [-1.55, 3.4, .56, -1.7, 3.62, .42], [1.55, 3.4, .56, 1.7, 3.62, .42], [-.5, 3.4, .5, -.5, 3.68, .4], [.5, 3.4, .5, .5, 3.68, .4]], ojos: par(.36, .08, .17), boca: [0, .3, .17], mofletes: par(.62, .36, .13) },
      h: { hoyos: [...par(1.35, 0), ...fila(4, .95), ...fila(6, 1.88)], trazos: [[-.6, -.1, .72, .6, -.1, .72], [-2.6, 1.95, .52, -2.95, 2.1, .36], [2.6, 1.95, .52, 2.95, 2.1, .36], ...[-1.5, -.5, .5, 1.5].map(x => [x, 1.98, .5, x, 2.2, .4])], ojos: par(.38, -.12, .18), boca: [0, .12, .18], mofletes: par(.68, .18, .13) } },
    corazon: { colores: ['#ff4f93', '#ff74b8', '#e079f0', '#ae7dff', '#7f8dff'], k: .34, gordo: .64,
      v: { hoyos: [...fila(2, 0, 2.02), ...fila(4, Y), ...fila(3, 2 * Y), ...fila(2, 3 * Y), [0, 4 * Y]], trazos: [[-1.5, .5, .72], [1.5, .5, .72], [0, 3.6, .55, 0, 3.92, .26]] },
      h: { hoyos: [...par(1.02, 0), ...par(2.02, .08), ...fila(4, .87, 1.03), ...fila(3, 1.73), [0, 2.58]], trazos: [[-1.5, .1, .66], [1.5, .1, .66], [0, 2.5, .6, 0, 2.86, .24], [-1.7, 1.2, .5, -.6, 2.4, .5], [1.7, 1.2, .5, .6, 2.4, .5]] } },
    nube: { colores: ['#ffa3cf', '#ffc08f', '#ffdc6b', '#8fe3b4', '#86cdff'], k: .07, gordo: .68,
      v: { hoyos: [...fila(2, 0, 1.04, .1), ...fila(4, .92), ...par(1.34, 1.88), ...fila(4, 2.8)], trazos: [[0, 1.6, 1.0], [0, .6, .8], [-1.5, 2.3, .8], [1.5, 2.3, .8]], ojos: par(.36, 1.8, .17), boca: [0, 1.98, .17], mofletes: par(.68, 2.04, .13) },
      h: { hoyos: [...fila(3, 0, 1.04, .1), ...par(1.36, .96), ...par(2.38, .9), ...fila(5, 1.9, 1.06)], trazos: [[-1, 1, .9, 1, 1, .9], [0, .4, .9], [-2.2, 1.6, .7], [2.2, 1.6, .7]], ojos: par(.38, .86, .18), boca: [0, 1.06, .18], mofletes: par(.72, 1.12, .13) } },
    cohete: { colores: ['#ff6b8f', '#ff9d3c', '#ffd43a', '#3ed4a0', '#3aa6ff', '#9a72ff'], k: .16, gordo: .62,
      v: { hoyos: [...fila(2, 1.02), ...fila(3, 1.92), ...fila(3, 2.92), ...par(.52, 3.86), ...par(1.56, 3.72)], trazos: [[0, .35, .78, 0, -.62, .2], [-.3, .5, .72, .3, .5, .72], [-.62, 1.2, .62, -1.0, 3.2, .62], [.62, 1.2, .62, 1.0, 3.2, .62], [-1.3, 3.2, .5, -1.75, 3.95, .36], [1.3, 3.2, .5, 1.75, 3.95, .36], [0, 4.2, .42, 0, 4.5, .16], [-.4, 4.2, .3, -.44, 4.4, .12], [.4, 4.2, .3, .44, 4.4, .12]], ojos: par(.3, .2, .15), boca: [0, .38, .15], mofletes: par(.52, .44, .11) },
      h: { hoyos: [-1, 0, 1].flatMap(y => [-1.55, -.55, .45, 1.45].map((x, i) => [x + (y ? 0 : .12), y * [1.04, 1, .98, .95][i]])), trazos: [...[-1, 1].flatMap(l => [[-1.5, l * 1.04, .6, .6, l * 1.02, .62], [.6, l * 1.02, .62, 2.1, l * .66, .58], [2.1, l * .66, .58, 3.15, l * .06, .32], [-1.35, l * 1.1, .56, -2.35, l * 1.5, .22]]), [2.4, 0, .8, 3.5, 0, .2], [-1.9, 0, .5, -2.75, 0, .1], [-1.9, -.45, .34, -2.45, -.5, .08], [-1.9, .45, .34, -2.45, .5, .08]], ojos: [[2.42, -.12, .17], [3.0, -.12, .17]], boca: [2.71, .07, .16], mofletes: [[2.2, .2, .12], [3.18, .16, .11]] } },
  };
  /* distancia a una bolita o a un trazo que se afila */
  const largo = (x, y) => Math.sqrt(x * x + y * y);
  const lejos = (x, y, q) => { const r = q[2]; x -= q[0]; y -= q[1]; if (q.length < 4) return largo(x, y) - r; const u = q[3] - q[0], v = q[4] - q[1], t = Math.max(0, Math.min(1, (x * u + y * v) / (u * u + v * v || 1))); return largo(x - u * t, y - v * t) - r - (q[5] - r) * t; };
  const hechos = {};
  /* color del molde a la altura y: el arcoíris va de la primera fila de burbujas a la última */
  J.colorMolde = (m, y) => m.colores[Math.max(0, Math.min(m.colores.length - 1, Math.round((y - m.y0) / (m.y1 - m.y0) * (m.colores.length - 1))))];
  J.moldes = Object.keys(MOLDES);
  J.molde = (nombre, alto) => {
    const clave = nombre + (alto ? 'v' : 'h'); if (hechos[clave]) return hechos[clave];
    const T = MOLDES[nombre], F = T[alto ? 'v' : 'h'], cs = [...F.hoyos.map(([x, y]) => [x, y, T.gordo]), ...F.trazos];
    const blanda = (l, x, y, k, d) => { for (let i = 0; i < l.length; i++) { const e = lejos(x, y, l[i]), h = k - Math.abs(d - e); d = Math.min(d, e); if (h > 0) d -= h / k * (h / k) * k / 4; } return d; };
    const f = (x, y) => blanda(F.puas || [], x, y, .06, blanda(cs, x, y, T.k, 9)), P = .06; // las púas se funden poco, para que piquen
    const xs = [...cs, ...(F.puas || [])].flatMap(c => [c[0], c[3] ?? c[0]]), ys = [...cs, ...(F.puas || [])].flatMap(c => [c[1], c[4] ?? c[1]]), x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1.2, nx = Math.ceil((Math.max(...xs) + 1 - x0) / P), ny = Math.ceil((Math.max(...ys) + 1.2 - y0) / P);
    const V = new Float32Array((nx + 1) * (ny + 1)), v = (i, j) => V[j * (nx + 1) + i]; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V[j * (nx + 1) + i] = f(x0 + i * P, y0 + j * P);
    /* recorre la frontera casilla a casilla; cada lado de casilla tiene su número y su punto de corte */
    const sig = new Map(), pt = new Map(), corte = (i, j, vert) => { const k = (j * (nx + 1) + i) * 2 + vert, a = v(i, j), b = vert ? v(i, j + 1) : v(i + 1, j), t = a / (a - b); pt.set(k, vert ? [x0 + i * P, y0 + (j + t) * P] : [x0 + (i + t) * P, y0 + j * P]); return k; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [v(i, j) < 0, v(i + 1, j) < 0, v(i + 1, j + 1) < 0, v(i, j + 1) < 0], lado = [() => corte(i, j, 0), () => corte(i + 1, j, 1), () => corte(i, j + 1, 0), () => corte(i, j, 1)];
      for (let n = 0; n < 4; n++) if (q[n] && !q[(n + 1) % 4]) { let m = n; do m = (m + 3) % 4; while (q[m]); sig.set(lado[m](), lado[n]()); }
    }
    let borde = []; while (sig.size) { const l = [], [k0] = sig.keys(); let k = k0; do { l.push(pt.get(k)); const s = sig.get(k); sig.delete(k); k = s; } while (sig.has(k)); if (l.length > borde.length) borde = l; } // la frontera más larga es la de fuera
    /* puntos repartidos por igual */
    const n = borde.length, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(borde[(i + 1) % n][0] - borde[i][0], borde[(i + 1) % n][1] - borde[i][1])); const N = Math.round(L[n] / .1), s = []; for (let i = 0, j = 0; i < N; i++) { const q = i / N * L[n]; while (L[j + 1] < q) j++; const a = borde[j], b = borde[(j + 1) % n], t = (q - L[j]) / (L[j + 1] - L[j] || 1); s.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    borde = s.map((_, i) => [0, 1].map(e => (s[(i + N - 1) % N][e] + 2 * s[i][e] + s[(i + 1) % N][e]) / 4));
    const mx = Math.min(...borde.map(p => p[0])) - .04, my = Math.min(...borde.map(p => p[1])) - .04, w = Math.max(...borde.map(p => p[0])) + .04 - mx, h = Math.max(...borde.map(p => p[1])) + .04 - my, mueve = ([x, y, ...r]) => [x - mx, y - my, ...r];
    borde = borde.map(mueve);
    return hechos[clave] = { nombre, alto: !!alto, w, h, r: .44, borde, hoyos: F.hoyos.map(mueve), ojos: (F.ojos || []).map(mueve), boca: F.boca && mueve(F.boca), mofletes: (F.mofletes || []).map(mueve), colores: T.colores, y0: Math.min(...F.hoyos.map(p => p[1])) - my, y1: Math.max(...F.hoyos.map(p => p[1])) - my, d: 'M' + borde.map(p => p.map(x => (x * 100).toFixed(1)).join(' ')).join('L') + 'Z' };
  };
}
