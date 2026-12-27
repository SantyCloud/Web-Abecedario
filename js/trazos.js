/* Forma de las letras como trazos, en el orden y la dirección en que se escriben.
   La misma forma se usa para leer, para trazar y en los juegos, así el niño ve siempre
   la misma letra. Línea base y=100, mayúsculas desde y=0, minúsculas desde y=42.
   Cada letra: [ancho, trazo 1, trazo 2, ...]. Un trazo «. x y» es un punto que se toca. */
globalThis.J = globalThis.J || {};
{
  const N = ['M6 0 V100', 'M6 0 L70 100', 'M70 100 V0'];
  const n = ['M6 42 V100', 'M6 66 C8 34 56 32 56 68 V100'];
  const bola = 'M62 60 A29 29 0 1 0 62 82';
  J.trazos = {
    A: [84, 'M42 0 L4 100', 'M42 0 L80 100', 'M18 64 H66'],
    B: [68, 'M6 0 V100', 'M6 0 H32 A24 24 0 0 1 32 48 H8', 'M8 48 H36 A26 26 0 0 1 36 100 H6'],
    C: [84, 'M80 20 A42 50 0 1 0 80 80'],
    D: [80, 'M6 0 V100', 'M6 0 H26 A50 50 0 0 1 26 100 H6'],
    E: [64, 'M6 0 V100', 'M6 0 H60', 'M6 49 H52', 'M6 100 H60'],
    F: [62, 'M6 0 V100', 'M6 0 H58', 'M6 49 H50'],
    G: [88, 'M80 20 A42 50 0 1 0 82 78 V56 H54'],
    H: [76, 'M6 0 V100', 'M70 0 V100', 'M6 50 H70'],
    I: [48, 'M24 0 V100', 'M6 0 H42', 'M6 100 H42'],
    J: [58, 'M50 0 V70 A23 30 0 0 1 5 76'],
    K: [70, 'M6 0 V100', 'M62 0 L8 56', 'M25 38 L66 100'],
    L: [62, 'M6 0 V100 H58'],
    M: [92, 'M6 0 V100', 'M6 0 L46 66 L86 0 V100'],
    N: [76, N[0], N[1], N[2]],
    Ñ: [76, N[0], N[1], N[2], 'M18 -24 C28 -42 46 -10 58 -28'],
    O: [88, 'M44 0 A40 50 0 0 0 44 100 A40 50 0 0 0 44 0'],
    P: [66, 'M6 0 V100', 'M6 0 H34 A27 27 0 0 1 34 54 H8'],
    Q: [92, 'M44 0 A40 50 0 0 0 44 100 A40 50 0 0 0 44 0', 'M56 72 L88 106'],
    R: [68, 'M6 0 V100', 'M6 0 H34 A27 27 0 0 1 34 54 H8', 'M34 54 L64 100'],
    S: [68, 'M60 16 C50 -6 8 -6 8 24 C8 52 62 44 62 74 C62 106 14 108 4 82'],
    T: [80, 'M40 0 V100', 'M4 0 H76'],
    U: [76, 'M6 0 V64 A32 36 0 0 0 70 64 V0'],
    V: [80, 'M4 0 L40 100 L76 0'],
    W: [108, 'M4 0 L28 100 L54 24 L80 100 L104 0'],
    X: [76, 'M6 0 L70 100', 'M70 0 L6 100'],
    Y: [76, 'M4 0 L38 50', 'M72 0 L38 50 V100'],
    Z: [76, 'M6 0 H68 L6 100 H70'],
    a: [70, bola, 'M64 42 V100'],
    b: [68, 'M6 0 V100', 'M8 60 A29 29 0 1 1 8 82'],
    c: [62, 'M58 54 A29 29 0 1 0 58 88'],
    d: [70, bola, 'M64 0 V100'],
    e: [70, 'M6 71 H64 A29 29 0 1 0 56 91'],
    f: [48, 'M46 8 C36 -6 20 2 20 24 V100', 'M4 44 H42'],
    g: [70, bola, 'M64 42 V112 C64 142 18 144 8 124'],
    h: [62, 'M6 0 V100', n[1]],
    i: [16, 'M8 42 V100', '. 8 16'],
    j: [36, 'M28 42 V114 C28 136 10 138 2 128', '. 28 16'],
    k: [58, 'M6 0 V100', 'M50 44 L8 78', 'M22 68 L54 100'],
    l: [28, 'M8 0 V84 C8 98 16 102 25 98'],
    m: [90, 'M6 42 V100', 'M6 64 C8 34 45 32 45 64 V100', 'M45 64 C47 34 84 32 84 64 V100'],
    n: [62, n[0], n[1]],
    ñ: [62, n[0], n[1], 'M12 20 C22 2 40 34 50 14'],
    o: [68, 'M34 42 A29 29 0 0 0 34 100 A29 29 0 0 0 34 42'],
    p: [68, 'M6 42 V140', 'M8 60 A29 29 0 1 1 8 82'],
    q: [70, bola, 'M64 42 V140'],
    r: [46, 'M6 42 V100', 'M6 68 C8 46 24 38 40 47'],
    s: [54, 'M46 54 C38 38 8 38 8 57 C8 74 48 66 48 85 C48 104 12 104 4 90'],
    t: [48, 'M20 12 V82 C20 98 32 102 44 95', 'M4 44 H42'],
    u: [62, 'M6 42 V74 C6 108 56 108 56 74 V42', 'M56 42 V100'],
    v: [60, 'M4 42 L30 100 L56 42'],
    w: [84, 'M4 42 L22 100 L42 54 L62 100 L80 42'],
    x: [60, 'M6 42 L54 100', 'M54 42 L6 100'],
    y: [60, 'M4 42 L30 98', 'M56 42 L18 140'],
    z: [60, 'M6 42 H54 L6 100 H56'],
  };
  const arriba = c => (c === 'Ñ' ? -34 : c === c.toLowerCase() && !/[bdfhklñijt]/.test(c) ? 42 : 0);
  const abajo = c => (/[gjpqy]/.test(c) ? 140 : c === 'Q' ? 106 : 100);
  const d = t => (t[0] === '.' ? (([, x, y]) => `M${x} ${y} h.01`)(t.split(' ')) : t);
  J.caja = c => ({ w: J.trazos[c][0], y0: arriba(c), y1: abajo(c) });

  /* Dibuja una letra. linea: caja con la misma línea base para todas (para ver
     mayúscula y minúscula a su tamaño real); si no, la letra llena su caja. */
  J.glifo = (c, { grosor = 17, borde = 0, linea = false, clase = '' } = {}) => {
    const [w, ...ts] = J.trazos[c], k = J.caja(c), m = grosor / 2 + borde + 1;
    const y0 = linea ? -36 : k.y0, y1 = linea ? 142 : k.y1;
    const p = ts.map(d).join(' ');
    return `<svg class="gl ${clase}" viewBox="${-m} ${y0 - m} ${w + 2 * m} ${y1 - y0 + 2 * m}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
      (borde ? `<path class="gl-b" d="${p}" stroke-width="${grosor + 2 * borde}"/>` : '') +
      `<path class="gl-t" d="${p}" stroke-width="${grosor}"/></svg>`;
  };
  J.trazo = d;
}
