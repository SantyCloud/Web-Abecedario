/* Los 27 dinos amigos (uno por letra), sus huevos, el regalo y los trofeos.
   Todo es dibujo original en SVG plano, sin contornos oscuros: cada forma grande lleva
   su color, un plano de sombra (abajo a la derecha) y un filo de luz (arriba a la izquierda).

   J.dino('a')                     dino de la A, 200×200, con los pies en y=188
   J.dino('a', { silueta: true })  sombra misteriosa con «?» (color: --sil)
   J.dino('a', { animado: true })  respira y parpadea; con la clase «dino-salta» brinca
   J.huevo('a', fase)              0 entero · 1 grieta · 2 muchas grietas · 3 abierto
   J.regalo(fase)                  0 cerrado · 1 se levanta la tapa · 2 abierto
   J.trofeo(n)                     0 selva · 1 playa · 2 volcán · 3 nieve · 4 luna neón */
globalThis.J = globalThis.J || {};
{
  const TINTA = '#2b1540', CREMA = '#fff6e0', ORO = '#ffd23f';
  let cuenta = 0;          // para que ningún id de SVG se repita en la página
  let sil = false;         // true mientras se dibuja una silueta: solo formas, sin detalles
  const nuevoId = () => 'dn' + (++cuenta);
  const n1 = x => +x.toFixed(1);

  /* ---------- Color: sombras hacia el violeta y luces hacia el amarillo ---------- */
  const aLch = hex => {
    if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(x => x + x).join('');
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
      s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    const A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.0259 * l + 0.7828 * m - 0.8087 * s;
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  };
  const aHex = (L, C, h) => {
    const A = C * Math.cos(h * Math.PI / 180), B = C * Math.sin(h * Math.PI / 180);
    const l = (L + 0.3963 * A + 0.2158 * B) ** 3, m = (L - 0.1056 * A - 0.0639 * B) ** 3, s = (L - 0.0895 * A - 1.2915 * B) ** 3;
    return '#' + [4.0767 * l - 3.3077 * m + 0.2309 * s, -1.2684 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s]
      .map(v => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055))
      .map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
  };
  const gira = (h, hacia, g) => { const d = ((hacia - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), g); };
  const memo = {};
  const tono = (hex, kL, kC, hacia, g) => memo[hex + kL + hacia] || (memo[hex + kL + hacia] = (() => {
    let [L, C, h] = aLch(hex);
    if (C < 0.03) { h = hacia; C = 0.05; }
    return aHex(Math.min(0.99, L * kL), C * kC, gira(h, hacia, g));
  })());
  const sombra = c => tono(c, 0.7, 1.02, 300, 20);
  const umbra = c => {                                // la de barrigas y mandíbulas claras
    const [L, C, h] = aLch(c);
    return aHex(L * 0.9, C + Math.min(0.05, C * 0.9), gira(h, h < 125 || h > 330 ? 45 : 275, 16));
  };
  const luz = c => tono(c, 1.14, 0.85, 100, 14);
  const hondo = c => tono(c, 0.5, 0.8, 310, 20);     // para bocas, narices y pliegues

  /* ---------- Formas ---------- */
  /* Curva suave cerrada que pasa por todos los puntos. */
  const liso = pts => {
    const n = pts.length, P = i => pts[(i + n) % n];
    let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
      d += (i ? 'S' : `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} `) +
        `${n1(c2[0])} ${n1(c2[1])} ${n1(c[0])} ${n1(c[1])}`;
    }
    return d + 'Z';
  };
  /* Elipse como trazado. */
  const el = (x, y, rx, ry = rx, rot = 0) => {
    const a = rot * Math.PI / 180, dx = n1(rx * Math.cos(a)), dy = n1(rx * Math.sin(a));
    return `M${n1(x - dx)} ${n1(y - dy)}a${rx} ${ry} ${rot} 1 1 ${2 * dx} ${2 * dy}a${rx} ${ry} ${rot} 1 1 ${-2 * dx} ${-2 * dy}Z`;
  };
  /* Tubo de grosor variable por una lista de [x, y, radio]: colas, cuellos, brazos y cuerpos. */
  const tubo = pts => {
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
    const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))], eje = [], PASO = 4;
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < PASO; k++)
      eje.push([0, 1, 2].map(j => cr(P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j], k / PASO)));
    eje.push(pts[pts.length - 1]);
    const ang = eje.map((_, i) => { const a = eje[Math.max(0, i - 1)], b = eje[Math.min(eje.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
    const en = (i, g) => [eje[i][0] + eje[i][2] * Math.cos(ang[i] + g), eje[i][1] + eje[i][2] * Math.sin(ang[i] + g)];
    const u = eje.length - 1, H = Math.PI / 2, s = [];
    for (let i = 0; i <= u; i++) s.push(en(i, -H));
    for (const g of [-H / 2, 0, H / 2]) s.push(en(u, g));
    for (let i = u; i >= 0; i--) s.push(en(i, H));
    for (const g of [H * 1.5, H * 2, H * 2.5]) s.push(en(0, g));
    return liso(s);
  };
  /* Forma redonda con ondas: nubes, flores, volantes. f(ángulo) → radio. */
  const radial = (x, y, n, f, ky = 1) => liso(Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * Math.PI, r = f(a); return [x + r * Math.cos(a), y + r * ky * Math.sin(a)];
  }));
  /* Borde de «n» bultos redondos (nube, pétalos, volante). */
  const bultos = (x, y, r, n, h, ky = 1, giro = 0) => {
    const p = i => { const a = (i / n) * 2 * Math.PI + giro; return [n1(x + r * Math.cos(a)), n1(y + r * ky * Math.sin(a))]; };
    const c = n1(r * Math.sin(Math.PI / n) * h);
    let d = `M${p(0)}`;
    for (let i = 1; i <= n; i++) d += `A${c} ${c} 0 0 1 ${p(i)}`;
    return d + 'Z';
  };
  const estrella = (x, y, r, rot = -90, n = 5, k = 0.55) => {
    const p = i => { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r * k : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; };
    /* puntas redondeadas: se corta cada punta con una curva */
    let d = '';
    for (let i = 0; i < 2 * n; i += 2) {
      const [a, b, c] = [p(i - 1), p(i), p(i + 1)], m = (u, v, t) => [n1(u[0] + (v[0] - u[0]) * t), n1(u[1] + (v[1] - u[1]) * t)];
      d += `${i ? 'L' : 'M'}${m(a, b, 0.1)}L${m(a, b, 0.72)}Q${b.map(n1)} ${m(b, c, 0.28)}L${m(b, c, 0.9)}Q${c.map(n1)} ${m(c, p(i + 2), 0.1)}`;
    }
    return d + 'Z';
  };
  /* Pincho o placa redondeada que sale de (x,y), con altura h, ancho w y giro en grados. */
  const pincho = (x, y, w, h, rot = 0, punta = 0.3) => {
    const a = rot * Math.PI / 180, T = (u, v) => `${n1(x + u * Math.cos(a) - v * Math.sin(a))} ${n1(y + u * Math.sin(a) + v * Math.cos(a))}`;
    const k = w / 2;
    return `M${T(-k, 4)}C${T(-k, -h * 0.35)} ${T(-k * punta, -h * 0.82)} ${T(0, -h)}C${T(k * punta + 1, -h * 0.82)} ${T(k, -h * 0.35)} ${T(k, 4)}Z`;
  };

  const P = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
  const linea = (d, c, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  /* Grupo con clase; eje: [x, y] alrededor del que gira al animarse (hombro, cuello...).
     Va en coordenadas propias porque el fill-box de un grupo incluiría los planos recortados. */
  const G = (clase, s, eje) => `<g class="${clase}"${eje ? ` style="transform-origin:${eje[0]}px ${eje[1]}px"` : ''}>${s}</g>`;
  const pon = (x, y, k, rot, s) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${s}</g>`;
  const MARCO = 'M-300-300H600V600H-300Z';

  /* La pieza base de todo el dibujo: color + (dentro, recortado) + sombra + filo de luz.
     g: segundo color (degradado de arriba a abajo) · s/l: fuerza de sombra y luz.
     claro: zonas de otro color, [[trazado, color], ...], con su propia sombra (barriga, mandíbula). */
  const forma = (d, c, { g, dentro = '', claro = [], sx = 6, sy = 7, lx = 2.5, ly = 3, s = 0.36, l = 0.55 } = {}) => {
    if (sil) return P(d, '#fff');
    const k = nuevoId();
    return `<clipPath id="${k}"><path d="${d}"/></clipPath>` +
      (g ? `<linearGradient id="${k}g" x1=".2" y1="0" x2=".5" y2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="${g}"/></linearGradient>` : '') +
      P(d, g ? `url(#${k}g)` : c) + `<g clip-path="url(#${k})">` +
      (l ? P(MARCO + d, luz(c), `fill-rule="evenodd" transform="translate(${lx} ${ly})" opacity="${l}"`) : '') + dentro +
      (s ? P(MARCO + d, sombra(g || c), `fill-rule="evenodd" transform="translate(${-sx} ${-sy})" opacity="${s}"`) : '') +
      claro.map(([z, cz], i) => `<clipPath id="${k}c${i}"><path d="${z}"/></clipPath><g clip-path="url(#${k}c${i})">` + P(z, cz) +
        P(MARCO + d, umbra(cz), `fill-rule="evenodd" transform="translate(${-sx} ${-sy})"`) + '</g>').join('') + '</g>';
  };
  /* Detalles que no cambian la silueta. */
  const det = s => (sil ? '' : s);

  /* ---------- Piezas comunes ---------- */
  /* La letra: usa la misma forma que en el resto del juego (J.glifo), pero sin <svg> anidado
     ni clases, para que ningún estilo de la página la altere. */
  const letra = (id, x, y, h, color = TINTA, grosor = 21, rot = 0) => {
    if (sil || !J.glifo) return '';
    const s = J.glifo(J.L[id].may, { grosor }), [x0, y0, w, a] = s.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const k = Math.min(h / a, h * 1.12 / w);
    const dentro = s.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/class="gl-t"/g, `stroke="${color}"`);
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${rot}) scale(${n1(k * 100) / 100}) translate(${-(x0 + w / 2)} ${-(y0 + a / 2)})">${dentro}</g>`;
  };

  const ojo = (x, y, r, { iris = '#7a4dff', mx = 0.1, my = 0.06, lid = 0, c = '#fff', pest = 0, blanco = '#fff' } = {}) => {
    if (sil) return '';
    const px = x + mx * r, py = y + my * r, e = (a, b, rx, ry, f) => `<ellipse cx="${n1(a)}" cy="${n1(b)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}"/>`;
    return `<g class="d-ojo">` + (pest ? linea(`M${n1(x - r * 0.75)} ${n1(y - r * 0.75)}l${-r * 0.42} ${-r * 0.2}M${n1(x - r * 0.42)} ${n1(y - r * 1)}l${-r * 0.3} ${-r * 0.4}`, pest, r * 0.2) : '') +
      e(x, y, r * 0.95, r * 1.1, blanco) + e(px, py, r * 0.76, r * 0.92, TINTA) + e(px, py + r * 0.36, r * 0.54, r * 0.48, iris) + e(px, py + r * 0.04, r * 0.44, r * 0.5, TINTA) +
      e(px - r * 0.24, py - r * 0.4, r * 0.29, r * 0.32, '#fff') + e(px + r * 0.3, py + r * 0.34, r * 0.13, r * 0.14, '#fff') +
      (lid ? P(`M${n1(x - r * 1.02)} ${n1(y + 1)}A${n1(r * 1.02)} ${n1(r * 1.17)} 0 0 1 ${n1(x + r * 1.02)} ${n1(y + 1)}V${n1(y - r * 1.1 + r * 2.2 * lid)}Q${x} ${n1(y - r * 1.1 + r * 2.2 * lid + r * 0.2)} ${n1(x - r * 1.02)} ${n1(y - r * 1.1 + r * 2.2 * lid)}Z`, c) : '') + '</g>';
  };
  /* Boca abierta y contenta entre dos puntos, con lengua y dientecitos opcionales. */
  const boca = (x1, y1, x2, y2, h, { dientes = [], comba = 0.3, hoyuelo } = {}) => {
    if (sil) return '';
    const k = nuevoId(), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, w = x2 - x1;
    const d = `M${x1} ${y1}Q${n1(mx)} ${n1(my + h * comba * 2)} ${x2} ${y2}C${n1(x2 - w * 0.06)} ${n1(my + h * 1.05)} ${n1(mx + w * 0.2)} ${n1(my + h * 1.25)} ${n1(mx)} ${n1(my + h * 1.25)}S${n1(x1 + w * 0.06)} ${n1(my + h * 1.05)} ${x1} ${y1}Z`;
    const yl = t => (1 - t) ** 2 * y1 + 2 * t * (1 - t) * (my + h * comba * 2) + t * t * y2;
    return `<clipPath id="${k}"><path d="${d}"/></clipPath>` + P(d, '#7c1b3f') + `<g clip-path="url(#${k})">` +
      `<ellipse cx="${n1(mx + w * 0.06)}" cy="${n1(my + h * 1.28)}" rx="${n1(w * 0.3)}" ry="${n1(h * 0.5)}" fill="#ff7189"/>` +
      dientes.map(t => { const x = x1 + w * t, y = yl(t) - 2; return P(`M${n1(x - 4.2)} ${n1(y - 1)}H${n1(x + 4.2)}Q${n1(x + 3.4)} ${n1(y + 6)} ${n1(x)} ${n1(y + 7.5)}Q${n1(x - 3.4)} ${n1(y + 6)} ${n1(x - 4.2)} ${n1(y - 1)}Z`, '#fff'); }).join('') + '</g>' +
      (hoyuelo ? linea(`M${n1(x1 - 2.5)} ${n1(y1 + 1.5)}q0 -3.4 3 -4.5M${n1(x2 + 2.5)} ${n1(y2 + 1.5)}q0 -3.4 -3 -4.5`, hoyuelo, 2.6) : '');
  };
  /* Sonrisa cerrada; diente: punto (0 a 1) donde asoma un colmillito. */
  const sonrisa = (x1, y1, x2, y2, h, c, diente) => {
    const x = x1 + (x2 - x1) * diente, y = (1 - diente) ** 2 * y1 + 2 * diente * (1 - diente) * ((y1 + y2) / 2 + h * 2) + diente ** 2 * y2;
    return det((diente ? P(`M${n1(x - 4.5)} ${n1(y - 1)}h9q-1 7 -4.5 8.5q-3.5 -1.5 -4.5 -8.5Z`, '#fff') : '') +
      linea(`M${x1 - 3} ${y1 - 3}Q${x1 - 2} ${y1} ${x1} ${y1}Q${n1((x1 + x2) / 2)} ${n1((y1 + y2) / 2 + h * 2)} ${x2} ${y2}Q${x2 + 2} ${y2 - 1} ${x2 + 3} ${y2 - 4}`, c, 3.4));
  };
  const colorete = (x, y, r = 7, c = '#ff809a', o = 0.8) => det(`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n1(r * 0.66)}" fill="${c}" opacity="${o}"/>`);
  const nariz = (x, y, c, r = 2.6, sep = 9) => det(P(el(x, y, r, r * 1.25, 20), hondo(c)) + (sep ? P(el(x + sep, y + 0.5, r * 0.85, r * 1.15, 20), hondo(c)) : ''));
  const motas = (lista, c, o = 1) => det(lista.map(([x, y, rx, ry = rx, rot = 0]) => P(el(x, y, rx, ry, rot), c, o < 1 ? `opacity="${o}"` : '')).join(''));

  /* Pie de dos patas, con la planta en y=188, mirando un poco a la derecha. */
  const pie = (x, c, { k = 1, y = 188, uñas = CREMA, rot = 0 } = {}) => pon(x, y, k, rot,
    forma('M-15 0C-22 0 -22 -10 -16 -14C-8 -20 6 -20 13 -13C21 -9 22 0 14 0Z', c, { sx: 2, sy: 4, ly: 2 }) +
    det([-9, 1, 11].map(u => P(`M${u - 4.4} 0C${u - 4.6} -6.5 ${u + 4.6} -6.5 ${u + 4.4} 0Z`, uñas)).join('')));
  /* Pata de columna, con el anca redonda, para los de cuatro patas. */
  const pata = (x, c, { y = 188, alto = 40, w = 13, uñas = CREMA } = {}) => {
    const t = y - alto, X = d => n1(x + d);
    return forma(`M${X(-w - 1)} ${y - 4}C${X(-w - 2)} ${y - 9} ${X(-w + 1)} ${y - 16} ${X(-w - 2)} ${t + 6}C${X(-w - 3)} ${t - 8} ${X(w + 3)} ${t - 8} ${X(w + 2)} ${t + 6}C${X(w - 1)} ${y - 16} ${X(w + 2)} ${y - 10} ${X(w + 2)} ${y - 4}C${X(w + 1)} ${y} ${X(w - 3)} ${y} ${x} ${y}C${X(-w + 4)} ${y} ${X(-w)} ${y} ${X(-w - 1)} ${y - 4}Z`, c, { sx: 5, sy: 0, ly: 0, l: 0.4 }) +
      det([-7, 1.5, 10].map(u => P(`M${X(u - 4)} ${y}C${X(u - 4)} ${y - 6} ${X(u + 4)} ${y - 6} ${X(u + 4)} ${y}Z`, uñas)).join(''));
  };
  /* Bracito con tres dedos redondos en la mano. */
  const brazo = (pts, c, { clase = '' } = {}) => {
    const [x, y, r] = pts[pts.length - 1], q = pts[pts.length - 2], a = Math.atan2(y - q[1], x - q[0]);
    const g = [-0.85, 0, 0.85].map((t, i) => P(el(n1(x + r * 0.92 * Math.cos(a + t)), n1(y + r * 0.92 * Math.sin(a + t)), n1(r * 0.52)), sil ? '#fff' : i === 2 ? tono(c, 0.9, 1, 300, 10) : c)).join('');
    const dib = g + forma(tubo(pts), c, { sx: 3, sy: 3.5, lx: 1.8, ly: 2 });
    return clase ? G(clase, dib, pts[0]) : dib;
  };
  /* Tronco en forma de pera: x centro, w media anchura abajo, t arriba, b abajo. */
  const torso = (x, w = 37, t = 92, b = 185) => {
    const h = b - t, D = [['C', 0.62, 0, 0.7, 0.26, 0.82, 0.42], ['C', 0.98, 0.58, 1.04, 0.78, 0.86, 0.9], ['C', 0.7, 1, 0.32, 1, 0, 1]];
    const lado = z => D.map(([, ...v]) => [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]]].map(([u, k]) => `${n1(x + z * u * w)} ${n1(t + k * h)}`));
    const der = lado(1), izq = lado(-1), ini = [`${x} ${t}`, ...izq.map(q => q[2])];
    return `M${x} ${t}` + der.map(q => 'C' + q.join(' ')).join('') + izq.map((q, i) => `C${q[1]} ${q[0]} ${ini[i]}`).reverse().join('') + 'Z';
  };
  const suelo = (rx = 66, x = 100) => det(`<ellipse class="d-suelo" cx="${x}" cy="187" rx="${rx}" ry="7" fill="${TINTA}" opacity=".13"/>`);

  /* ---------- Cabezas (centro del cráneo en 0,0, miran a la derecha) ---------- */
  const CAB = {
    rex: 'M-46 6C-50 -28 -28 -47 2 -47C27 -47 43 -36 47 -19C64 -17 75 -5 73 12C70 33 47 43 18 43C-18 45 -43 34 -46 6Z',
    suave: 'M-43 5C-46 -27 -26 -43 2 -43C26 -43 41 -29 45 -12C60 -10 68 2 66 15C63 33 41 39 16 39C-18 41 -41 31 -43 5Z',
    raptor: 'M-41 4C-46 -27 -27 -43 0 -43C22 -43 37 -33 43 -17C60 -14 84 -9 86 6C87 21 66 29 45 33C25 39 8 41 -8 39C-30 36 -39 25 -41 4Z',
    pico: 'M-40 3C-44 -27 -26 -43 0 -43C21 -43 34 -33 38 -15C47 -10 56 -13 70 -12C87 -10 88 13 73 19C62 23 51 26 41 30C24 39 8 40 -8 38C-30 36 -38 25 -40 3Z',
    cera: 'M-40 2C-43 -24 -23 -39 4 -39C27 -39 41 -27 46 -12C58 -10 68 0 68 13C68 22 63 25 58 24C54 35 38 41 18 41C-14 43 -37 34 -40 2Z',
    ptero: 'M-37 2C-40 -24 -20 -38 4 -38C24 -38 36 -28 40 -13C60 -8 84 1 95 10C99 15 94 20 88 19C68 23 47 27 31 31C10 39 -34 34 -37 2Z',
    espino: 'M-38 0C-42 -26 -24 -40 0 -40C20 -40 32 -31 38 -16C56 -13 72 -13 84 -10C97 -7 97 14 83 19C64 26 48 30 34 33C10 39 -34 34 -38 0Z',
    cupula: 'M-41 10C-46 2 -45 -10 -40 -16C-40 -44 -20 -58 6 -57C30 -56 45 -40 45 -16C58 -13 66 -1 64 13C61 32 40 39 16 39C-16 41 -37 32 -41 10Z',
  };
  /* Mandíbula y morro claros de cada cabeza: siguen la línea de la boca. */
  const MORRO = {
    rex: 'M-26 58C-30 32 -10 18 8 18C28 25 50 23 64 14C72 10 80 8 92 5V60H-26Z',
    suave: 'M-22 52C-26 30 -8 17 6 17C20 23 36 22 48 14C56 10 64 8 80 5V60H-22Z',
    raptor: 'M-26 56C-30 32 -8 18 8 19C28 26 50 23 66 12C78 8 90 6 100 4V70H-26Z',
    pico: 'M-30 52C-32 30 -8 18 8 18C26 24 44 20 58 12C70 8 86 5 100 2V60H-30Z',
    espino: 'M-28 48C-30 28 -8 16 8 17C30 24 56 20 78 9C90 6 100 4 110 2V60H-28Z',
  };
  /* Rasgos de la cara: ojo lejano, ojo cercano, colorete. */
  const ojos = (o = {}) => { const { x = -8, y = -6, r = 16, x2 = 30, y2 = y - 2, r2 = r * 0.86 } = o; return ojo(x2, y2, r2, { ...o, pest: 0 }) + ojo(x, y, r, o); };

  /* ---------- Los 27 dinos ---------- */
  /* c: piel · v: barriga · a: acento · pinta(id): devuelve el dibujo.
     h: [patrón del huevo, color de cáscara, color 2, color 3] · i: sitio del «?» en la silueta. */
  const DINOS = {
    /* Aki: pterosaurio aviador (avión), con gafas y bufanda al viento. */
    a: { h: ['alas', '#ff6a4d', '#ffcb3a', '#19c3b1'], i: [98, 72], pinta(id) {
      const c = '#ff5f45', al = '#ffc62e';
      const ala = (sx) => forma('M88 112C78 92 62 76 40 70C31 68 26 74 25 81C17 92 7 106 3 128C14 120 26 121 34 131C42 124 54 126 61 139C71 135 82 143 90 158Z', al, { sx, g: '#ffa62b', l: 0.4,
        dentro: linea('M40 78C40 96 38 112 34 131M46 80C56 98 60 118 61 139', '#ff8f1f', 3, 'opacity=".55"') }) +
        forma(tubo([[92, 118, 8], [66, 88, 7.5], [37, 74, 7], [18, 94, 4.5], [4, 126, 2]]), c, { sx: sx * 0.5, sy: 3.5 }) + forma(tubo([[36, 76, 4.5], [32, 64, 3]]), c, { sx: 2, sy: 2 }) + forma(tubo([[40, 76, 4.5], [43, 64, 3]]), c, { sx: 2, sy: 2 });
      return { cola: forma(tubo([[60, 176, 3], [76, 170, 8], [96, 160, 14]]), c),
        cuerpo: G('d-ala-i', ala(6), [90, 130]) + pon(204, 0, 1, 0, `<g transform="scale(-1 1)">${G('d-ala-i', ala(-6), [90, 130])}</g>`) +
          pie(86, '#ff9d2e', { k: 0.85 }) + pie(120, '#ff9d2e', { k: 0.85 }) + forma(tubo([[100, 96, 15], [101, 118, 18]]), c) + forma(el(102, 146, 31, 37), c, { claro: [[el(106, 153, 23, 29), CREMA]] }) + letra(id, 106, 152, 38),
        cab: [100, 66, 1, -3, forma(tubo([[4, -26, 16], [-30, -44, 11], [-58, -44, 5]]), al, { g: '#ff9d2e', dentro: linea('M-22 -66L-14 -22M-40 -62L-34 -28', c, 6) }) +
          forma(CAB.ptero, c, { dentro: P('M46 -20C40 0 44 16 36 40H110V-20Z', al) }) +
          ojos({ x: -6, y: 0, r: 14.5, x2: 25, y2: -3, iris: '#19a89a' }) + boca(14, 17, 58, 14, 11, { hoyuelo: hondo(c) }) + nariz(60, 0, c, 2, 0) + colorete(-22, 18) +
          det(linea('M-38 -17C-20 -31 20 -36 38 -22', '#8a4a2a', 8)) + forma(el(-9, -27, 13, 11.5, -8), ORO, { sx: 2, sy: 2.5 }) + forma(el(20, -30, 11.5, 10.5, 6), ORO, { sx: 2, sy: 2.5 }) +
          det(P(el(-9, -27, 9, 7.8, -8), '#4fe0d6') + P(el(20, -30, 8, 7, 6), '#4fe0d6') + linea('M-14 -27L-10 -32M16 -30L19 -34', '#fff', 3))],
        sobre: G('d-capa', forma('M84 108C70 100 58 118 44 112C36 109 28 110 20 116L24 126L16 134C28 138 38 130 48 134C62 138 72 126 86 122Z', '#19c3b1', { sx: 3, sy: 5, dentro: linea('M34 104L30 142M46 106L42 140', '#fff', 4) }), [84, 114]) +
            forma(tubo([[78, 107, 7], [100, 115, 9], [126, 106, 7]]), '#19c3b1', { sx: 3, sy: 4 }) };
    } },

    /* Eko: estegosaurio con placas de estrella. */
    e: { h: ['estrellas', '#8a5cff', '#ffd23f', '#c9b3ff'], i: [122, 90], pinta(id) {
      const c = '#8455ff', a = '#ffcf33', st = (x, y, r, g) => forma(estrella(x, y, r, g), a, { g: '#ffae1f', sx: 3, sy: 4 });
      return { suelo: 78,
        cola: pata(66, '#6a3fe0', { alto: 36 }) + pata(122, '#6a3fe0', { alto: 36 }) + forma(pincho(18, 126, 11, 24, -62), a) + forma(pincho(30, 134, 11, 24, -30), a) +
          st(40, 116, 18, -116) + st(62, 92, 23, -108) + st(94, 70, 27, -96),
        cuerpo: forma(tubo([[9, 124, 4], [24, 141, 10], [52, 144, 25], [86, 138, 36], [118, 134, 28], [130, 122, 20]]), c, { g: '#6d45f5',
          claro: [['M30 182C50 160 120 172 150 160V200H30Z', '#d9c8ff']], dentro: motas([[30, 142, 4.5], [41, 136, 3], [112, 146, 4], [104, 136, 2.6]], '#b79bff') }) +
          pata(48, '#7347f7', { alto: 34 }) + pata(102, '#7347f7', { alto: 34 }) + det(P(estrella(74, 141, 32, -90, 5, 0.72), '#fff3c4')) + letra(id, 74, 143, 36),
        cab: [126, 86, 0.95, 0, forma(CAB.suave, c, { g: '#7a4bff', claro: [[MORRO.suave, '#d9c8ff']] }) +
          ojos({ x: -8, y: -6, r: 16, x2: 28, iris: '#ff9d2e' }) + boca(4, 16, 48, 13, 12, { dientes: [0.3], hoyuelo: hondo(c) }) + nariz(53, 0, c, 2.2, 7) + colorete(-25, 13) +
          det(P(estrella(-28, -26, 7), ORO) + P(estrella(-14, -34, 4.5), ORO))] };
    } },

    /* Isi: cuellilargo que lleva una isla con palmera en el lomo. */
    i: { h: ['olas', '#2cc6ee', '#ffe08a', '#1593d6'], i: [76, 136], pinta(id) {
      const c = '#27bdf0', g = '#1fa5ea', hoja = (r, l = 30) => pon(50, 52, 1, r, forma(`M0 5C${l * 0.3} -14 ${l * 0.8} -12 ${l + 4} 7C${l * 0.8} 4 ${l * 0.72} 9 ${l * 0.62} 5C${l * 0.5} 10 ${l * 0.35} 10 0 5Z`, '#35c94f', { sx: 1, sy: 5 }));
      return { suelo: 80,
        cola: pata(54, '#1a93cf', { alto: 32 }) + pata(112, '#1a93cf', { alto: 32 }) +
          forma(tubo([[64, 116, 7], [63, 90, 5.5], [51, 56, 5]]), '#c07d42', { sx: 3, dentro: linea('M50 106H76M50 95H74M48 84H72M44 73H66', '#94592a', 2.6) }) + hoja(-160, 32) + hoja(200, 36) + hoja(-60, 28) + hoja(-12, 36) + hoja(26, 30) + hoja(-108, 28) + forma(el(45, 60, 6), '#94592a', { sx: 2, sy: 2 }) + forma(el(57, 61, 6), '#94592a', { sx: 2, sy: 2 }) +
          forma('M24 136C26 116 44 104 64 104C86 104 98 112 104 126L96 146H30Z', '#ffe08a', { g: '#ffcf63', sy: 3 }),
        cuerpo: forma(tubo([[6, 152, 3], [22, 162, 9], [52, 152, 27], [88, 148, 31], [118, 126, 20], [130, 94, 15], [134, 62, 14]]), c, { g, claro: [['M40 200C40 172 100 182 118 158C132 138 138 100 150 70L170 200Z', '#c9f4ff'], ['M20 104H110L104 124Q97 131 90 124T76 124T62 124T48 126T34 130T22 138Z', '#ffe08a']],
          dentro: linea('M26 143q6 -7 12 0t12 0M106 128q5 -6 10 0t10 0M113 104q5 -6 10 0t10 0', '#8ce4ff', 3.6) }) +
          pata(40, g, { alto: 30 }) + pata(96, g, { alto: 30 }) + det(P(el(70, 150, 24), '#fff')) + letra(id, 70, 150, 35, '#0b4f8a'),
        cab: [138, 50, 0.88, 0, forma(CAB.suave, c, { claro: [[MORRO.suave, '#c9f4ff']] }) + ojos({ x: -6, y: -5, r: 16.5, x2: 30, iris: '#1a7fe0', pest: hondo(c) }) +
          boca(6, 17, 46, 14, 11, { hoyuelo: hondo(c) }) + nariz(52, 0, c, 2.3, 7) + colorete(-23, 14) + motas([[-22, -28, 4], [-10, -34, 3]], '#8ce4ff')] };
    } },

    /* Oto: tiranosaurio redondito con gafas de «o». */
    o: { h: ['aros', '#74cc3c', '#ff4f4f', '#d8f58a'], i: [98, 72], pinta(id) {
      const c = '#6cc93a', gafa = (x, y, r) => linea(el(x, y, r, r * 1.03), '#ff4545', 5.5);
      return { cola: forma(tubo([[10, 148, 4], [28, 166, 12], [62, 164, 24]]), c, { dentro: motas([[26, 158, 5], [42, 154, 5]], '#4fae2b') }) + pie(76, c, { k: 1.1 }) + pie(128, c, { k: 1.1 }),
        cuerpo: forma(el(101, 142, 48, 43), c, { g: '#55b832', claro: [[el(110, 150, 35, 34), '#f2ffc9']], dentro: motas([[60, 130, 5.5], [66, 146, 4], [58, 158, 5]], '#4fae2b') }) + letra(id, 110, 151, 42) +
          brazo([[68, 128, 8], [56, 142, 7], [62, 154, 6.5]], c) + brazo([[142, 128, 7.5], [153, 140, 6.5], [148, 152, 6]], c),
        cab: [96, 66, 1.08, 0, forma(CAB.rex, c, { g: '#5dbd35', claro: [[MORRO.rex, '#f2ffc9']], dentro: motas([[-30, -22, 5], [-20, -34, 4], [-34, -8, 3.4]], '#4fae2b') }) +
          ojos({ x: -8, y: -7, r: 15.5, x2: 31, y2: -9, iris: '#ff8a1f' }) + boca(8, 19, 62, 15, 15, { dientes: [0.22, 0.75], hoyuelo: hondo(c) }) + nariz(57, 0, c, 2.6, 8) + colorete(-30, 17) +
          det(linea('M-28 -8L-45 -13', '#ff4545', 5) + linea('M12 -10q3 -4 7 0', '#ff4545', 5) + gafa(-8, -7, 20) + gafa(32, -9, 16.5) + linea('M-20 -18q3 -5 8 -7M23 -18q2 -4 6 -6', '#fff', 3, 'opacity=".9"'))] };
    } },

    /* Uli: ceratops unicornio, con volante de colores. */
    u: { h: ['arcoiris', '#ff8fcb', '#ffd23f', '#6ce0d2'], i: [124, 88], pinta(id) {
      const c = '#ff86c6', g = '#ff6cb5', AR = ['#ff5d7d', '#ff9f33', '#ffe14d', '#62dc85', '#4cc3ff', '#a874ff'];
      return { suelo: 78,
        cola: pata(64, '#e860a8', { alto: 34, uñas: ORO }) + pata(118, '#e860a8', { alto: 34, uñas: ORO }) + ['#a874ff', '#4cc3ff', '#ffe14d', '#ff5d7d'].map((k, i) => forma(tubo([[36, 138, 6], [20 - i, 122 + i * 7, 7], [12 - i * 2, 138 + i * 9, 6], [18 - i * 4, 152 + i * 8, 2.5]]), k, { sx: 2, sy: 3 })).join(''),
        cuerpo: forma(tubo([[42, 140, 14], [58, 142, 28], [92, 144, 33], [118, 138, 26]]), c, { g, claro: [['M30 182C50 162 120 172 150 160V200H30Z', '#ffe3f2']] }) +
          pata(48, g, { alto: 34, uñas: ORO }) + pata(102, g, { alto: 34, uñas: ORO }) + det(P(el(66, 150, 24), '#fff')) + letra(id, 66, 151, 34, '#7a1f6b'),
        cab: [124, 84, 1.03, 0, forma(bultos(-10, -10, 52, 11, 1.12), AR[0], { sx: 4, sy: 5, s: 0.25, dentro: AR.slice(1).map((k, i) => P(bultos(-10 + i * 0.6, -9 + i * 0.6, 47 - i * 5, 11, 1.12), k)).join('') }) +
          forma('M-6 -32C-2 -52 12 -70 26 -80C26 -62 26 -44 23 -28C14 -24 2 -25 -6 -32Z', ORO, { g: '#ffbe2e', sx: 4, sy: 0, s: 0.24, dentro: linea('M-6 -38L28 -30M-2 -51L30 -44M9 -64L32 -58', '#ff9d1f', 4) }) +
          forma(CAB.cera, c, { g: '#ff74bb', claro: [['M52 -16C44 -2 48 12 54 32H80V-16Z', '#ffe9a8']] }) + forma('M-8 -28C-14 -44 2 -50 6 -40C14 -48 26 -40 20 -30C28 -26 18 -18 8 -24C-2 -16 -14 -18 -8 -28Z', '#fff', { sx: 2, sy: 4, s: 0.2, l: 0 }) +
          ojos({ x: -8, y: -3, r: 15.5, x2: 27, y2: -5, iris: '#a04dff', pest: '#8a2f77' }) + boca(4, 18, 44, 17, 11, { hoyuelo: '#a8337f' }) + nariz(57, 4, '#d8a23c', 2, 0) + colorete(-24, 16, 7, '#ff4f8f')] };
    } },

    /* Memo: parasaurio color chocolate, siempre con su manzana. */
    m: { h: ['manzanas', '#b5643a', '#ff4646', '#ffdba8'], i: [94, 74], pinta(id) {
      const c = '#a95b32', cr = '#ff9838';
      return { cola: forma(tubo([[12, 134, 4], [24, 152, 10], [50, 164, 18], [80, 158, 24]]), c, { dentro: linea('M18 128L10 150M34 138L24 166M54 142L42 180', cr, 7) }) + pie(76, c) + pie(118, c),
        cuerpo: forma(torso(98), c, { g: '#96492a', claro: [[el(104, 152, 27, 30), '#ffe2b3']] }) + letra(id, 104, 152, 38) + brazo([[74, 126, 8.5], [58, 138, 7], [60, 152, 6.5]], c),
        cab: [92, 72, 1, 0, forma(tubo([[14, -30, 17], [-14, -44, 16], [-42, -56, 12], [-70, -54, 8]]), c, { dentro: linea('M-24 -74L-16 -26M-42 -78L-36 -36M-60 -74L-56 -38', cr, 8) }) +
          forma(CAB.pico, c, { claro: [[MORRO.pico, '#ffe2b3']] }) + ojos({ x: -8, y: -6, r: 16, x2: 25, iris: '#3fae4a', mx: 0.2, my: 0.14 }) +
          boca(6, 18, 58, 12, 12, { hoyuelo: hondo(c) }) + nariz(62, -4, c, 2.4, 9) + colorete(-24, 14, 7, '#ff6a5a')],
        sobre: brazo([[122, 128, 8], [146, 139, 7], [162, 134, 6.5]], c) + pon(172, 118, 1, 8, forma('M0 -11C6 -17 20 -15 20 0C20 12 11 20 4 19C1 18 -1 18 -4 19C-11 20 -20 12 -20 0C-20 -15 -6 -17 0 -11Z', '#ff3b3f', { g: '#e0213f', sx: 4, sy: 4 }) + linea('M0 -11C0 -16 2 -20 5 -22', '#7c4a24', 3.6) + forma('M4 -17C8 -26 18 -26 21 -23C18 -15 10 -13 4 -17Z', '#4fc93f', { sx: 1, sy: 2 }) + det(P(el(-10, -4, 3.4, 5.4, 20), '#ff9a95'))) };
    } },

    /* Pipo: hadrosaurio de pico de pato, con pañuelo de lunares. */
    p: { h: ['lunares', '#ffd034', '#ff4d4d', '#ff9b2e'], i: [94, 80], pinta(id) {
      const c = '#ffd034', pk = '#ff8a24', r = '#ff4545';
      return { cola: [[26, 136, -58], [38, 146, -40], [54, 146, -24]].map(([x, y, a], i) => forma(pincho(x, y, 13 + i * 2, 13 + i * 2, a), pk, { sx: 2, sy: 3 })).join('') + forma(tubo([[10, 142, 3], [22, 156, 9], [50, 166, 18], [84, 158, 24]]), c, { g: '#ffbe25' }) + pie(74, pk, { k: 1.15, uñas: '#ffc38a' }) + pie(120, pk, { k: 1.15, uñas: '#ffc38a' }),
        cuerpo: forma(torso(99, 38), c, { g: '#ffbe25', claro: [[el(105, 152, 28, 30), '#fffbe0']] }) + letra(id, 106, 152, 38) +
          brazo([[74, 126, 8.5], [56, 124, 7.5], [44, 112, 7]], c, { clase: 'd-brazo' }) + brazo([[126, 126, 8], [144, 134, 7], [148, 148, 6.5]], c),
        cab: [90, 76, 1.04, 0, forma(tubo([[-4, -36, 7], [-12, -52, 6], [-24, -58, 3]]), c) + forma(tubo([[4, -38, 7], [4, -58, 6], [-4, -68, 3]]), c) +
          forma(CAB.pico, c, { dentro: P('M36 -24C30 -2 34 8 22 22C16 30 20 40 30 44H100V-30Z', pk) }) + ojos({ x: -8, y: -2, r: 16, x2: 24, y2: -4, iris: '#2a8be0' }) + det(linea('M28 17C44 20 64 14 76 4', '#c9540f', 3.6)) + nariz(58, -4, pk, 2.2, 9) + colorete(-25, 17, 7.5, '#ff8a4a', 0.7) +
          forma('M-41 -14C-36 -38 -18 -46 2 -46C22 -45 35 -35 39 -18C22 -30 -14 -30 -41 -14Z', r, { sx: 3, sy: 5, dentro: motas([[-24, -30, 3.6], [-8, -38, 3.6], [8, -34, 3.6], [22, -34, 3.6], [-34, -18, 3]], '#fff') }) +
          forma(pincho(-38, -20, 13, 26, -112), r, { sx: 2 }) + forma(pincho(-37, -18, 13, 24, -150), r, { sx: 2 }) + forma(el(-39, -18, 6.5), r, { sx: 2, sy: 2 })] };
    } },

    /* Susi: anquilosaurio con caparazón de sandía y sombrero de sol. */
    s: { h: ['sandia', '#3fbf55', '#1d8a45', '#ff5d78'], i: [62, 124], pinta(id) {
      const c = '#ff7f8f', g = '#ff6d82', v1 = '#3cbf5c', v2 = '#1c8745', H = '#fff0cc';
      const franjas = [-62, -36, -10, 16, 42].map(x => `M${72 + x * 0.7} 56C${68 + x * 1.2} 78 ${78 + x * 1.3} 98 ${72 + x * 1.45} 116C${66 + x * 1.5} 134 ${78 + x * 1.5} 146 ${72 + x * 1.5} 166`).join('');
      return { suelo: 82,
        cola: pata(58, '#e85f78', { alto: 32 }) + pata(120, '#e85f78', { alto: 32 }) + forma(pincho(8, 84, 9, 9, -30), H, { s: 0 }) + forma(pincho(22, 84, 9, 9, 20), H, { s: 0 }) + forma(tubo([[15, 100, 6], [10, 124, 7], [24, 146, 11], [50, 152, 16]]), c, { sx: 3, sy: 4 }) + forma(el(9, 92, 9.5, 11), v2, { sx: 3, sy: 4 }) + forma(el(22, 93, 9.5, 11), v2, { sx: 3, sy: 4 }) +
          [[39, 92, -48], [52, 74, -28], [71, 63, -8], [92, 65, 12]].map(([x, y, a]) => forma(pincho(x, y, 17, 15, a), H, { sx: 3, sy: 2 })).join(''),
        cuerpo: forma(tubo([[36, 150, 18], [70, 150, 24], [106, 150, 22]]), c, { g }) + pata(42, g, { alto: 30 }) + pata(100, g, { alto: 30 }) + [33, 52, 71, 90, 108].map(x => forma(pincho(x, 152, 18, 14, 180 + (70 - x) * 0.35), H, { sx: 2, sy: -1 })).join('') +
          forma('M23 142C21 96 42 63 80 63C118 63 138 96 138 142C138 153 128 157 80 157C32 157 23 153 23 142Z', v1, { g: '#2fae52', dentro: linea(franjas, v2, 11), claro: [['M0 146C40 154 110 154 150 146V180H0Z', '#e2f8b4']] }) +
          det(P(el(65, 114, 27), '#ff5470') + linea(el(65, 114, 27), '#f0ffd4', 5.5)) + letra(id, 65, 114, 37, '#fff', 23),
        cab: [137, 117, 0.92, 0, forma(CAB.suave, c, { g, claro: [[MORRO.suave, '#ffdcd4']] }) + ojos({ x: -8, y: -2, r: 16, x2: 29, iris: '#1f9a4d', pest: hondo(c) }) + sonrisa(6, 18, 46, 14, 6, hondo(c)) + nariz(52, 2, c, 2.2, 7) + colorete(-25, 18, 7, '#ff3f6a') +
          motas([[-34, 2, 2, 3.4, 20], [-32, -10, 2, 3.4, -10], [-14, 28, 2, 3.4, -20]], '#5a1f33') +
          pon(-4, -31, 1, -9, forma(el(0, 0, 52, 13), '#ffe08a', { g: '#ffc84d', sx: 0, sy: 6 }) + forma('M-27 0C-30 -36 30 -36 27 0C14 7 -14 7 -27 0Z', '#ffe08a', { sx: 5, sy: 3, dentro: P('M-40 -14C-14 -5 14 -5 40 -14V12H-40Z', '#ff4d6d') }) + det(linea('M-46 1q7 6 15 7M33 8q8 -1 13 -5M-14 -24q6 -4 12 -3', '#eeb23c', 2.4)) + pon(20, -8, 1, 0, forma(bultos(0, 0, 5, 5, 1.3), '#fff', { s: 0.2, l: 0, sx: 1, sy: 2 }) + det(P(el(0, 0, 2.8), ORO))))] };
    } },

    /* Lalo: lambeosaurio de la noche, con cresta de luna. */
    l: { h: ['lunas', '#4351c9', '#ffe27a', '#8fa2ff'], i: [96, 88], pinta(id) {
      const c = '#4a5ae0', lu = '#ffe066';
      return { cola: forma(tubo([[14, 176, 3], [30, 176, 9], [56, 166, 18], [84, 158, 24]]), c, { g: '#3b45c4' }) + pie(76, c) + pie(118, c),
        cuerpo: forma(torso(98), c, { g: '#3b45c4', claro: [[el(104, 152, 27, 30), '#fff0a8']], dentro: motas([[66, 150, 2.4], [70, 164, 1.8]], '#c3ccff') }) + letra(id, 104, 152, 38, '#2b2a7a') +
          brazo([[74, 126, 8.5], [54, 122, 7], [44, 106, 6.5]], c, { clase: 'd-brazo' }) + brazo([[124, 128, 8], [146, 136, 7], [164, 126, 6.5]], c),
        cab: [92, 86, 0.96, 0, forma('M-22 -30C-46 -52 -36 -84 0 -88C-14 -76 -14 -54 4 -46C18 -40 32 -46 38 -56C42 -34 24 -18 4 -20C-6 -21 -16 -24 -22 -30Z', lu, { g: '#ffc02e', sx: 4, sy: 5 }) +
          forma(CAB.pico, c, { g: '#4350d6', claro: [[MORRO.pico, '#b9c4ff']], dentro: motas([[-32, -4, 2], [-28, -20, 2.6], [-18, 26, 2]], '#dfe5ff') }) +
          ojos({ x: -8, y: -5, r: 16.5, x2: 25, iris: '#ffb52e' }) + boca(6, 19, 58, 13, 12, { hoyuelo: hondo(c) }) + nariz(62, -4, c, 2.4, 9) + colorete(-24, 16, 7, '#ff7ac0') + det(P(estrella(-6, -34, 6), '#fff7cf') + P(estrella(9, -28, 3.6), '#fff7cf'))] };
    } },

    /* Tito: tiranosaurio atigrado que toca el tambor. */
    t: { h: ['tigre', '#ff9426', '#7a2f16', '#fff0c9'], i: [98, 66], pinta(id) {
      const c = '#ff8f1f', ra = '#6e2a18', ray = d => P(d, ra);
      return { cola: forma(tubo([[12, 122, 6], [22, 146, 11], [48, 164, 18], [80, 158, 26]]), c, { g: '#ff7a1a', dentro: linea('M2 128L24 124M10 146L36 136M26 164L46 144M46 180L56 148', ra, 7) }) + pie(72, c) + pie(126, c),
        cuerpo: forma(torso(98, 38), c, { g: '#ff7a1a', dentro: linea('M56 128L74 132M56 144L72 146', ra, 6) }) +
          forma('M65 134V168C65 188 143 188 143 168V134Z', '#f03a4a', { sx: 8, sy: 4, dentro: linea('M64 146L74 168L84 146M126 146L136 168L146 146', '#ff8c5a', 3) }) +
          forma('M65 166C65 184 143 184 143 166V171C143 190 65 190 65 171Z', ORO, { sx: 5, sy: 2 }) + forma(el(104, 134, 40, 13), '#fff7e2', { g: '#ffeccb', sx: 0, sy: 0, l: 0 }) + det(linea(el(104, 134, 39, 12.5), ORO, 5)) + letra(id, 104, 160, 30, '#fff', 24),
        cab: [96, 66, 1.05, 0, forma(CAB.rex, c, { g: '#ff8320', claro: [[MORRO.rex, '#fff0c9']], dentro: ray('M-8 -52C-6 -40 -4 -32 0 -26C6 -34 8 -42 8 -52Z') + ray('M-28 -50C-22 -38 -18 -32 -12 -28C-12 -38 -14 -44 -16 -52Z') + ray('M22 -52C20 -40 16 -34 12 -28C22 -30 30 -38 34 -46Z') + ray('M-50 -4C-40 -4 -34 -2 -28 2C-36 7 -44 8 -50 6Z') + ray('M-50 14C-40 12 -34 14 -28 18C-34 22 -42 24 -50 24Z') }) +
          ojos({ x: -7, y: -4, r: 16, x2: 32, y2: -7, iris: '#2fae5a' }) + boca(8, 19, 62, 15, 16, { dientes: [0.2, 0.8], hoyuelo: hondo(c) }) + nariz(57, 0, c, 2.6, 8) + colorete(-20, 21)],
        sobre: G('d-toca', linea('M54 122L88 132', '#c97b3a', 5) + forma(el(90, 131, 6.5, 5.5), '#fff', { sx: 2, sy: 2 }) + brazo([[72, 116, 8.5], [54, 118, 7.5], [50, 122, 7]], c), [72, 116]) +
          G('d-toca d-toca-d', linea('M160 116L126 130', '#c97b3a', 5) + forma(el(124, 130, 6.5, 5.5), '#fff', { sx: 2, sy: 2 }) + brazo([[126, 114, 8], [152, 114, 7.5], [160, 116, 7]], c), [126, 114]) };
    } },

    /* Dodo: plesiosaurio en su flotador de dónut. */
    d: { h: ['donut', '#ff8fc6', '#3f9bff', '#ffd23f'], i: [102, 62], pinta(id) {
      const c = '#3f97ff', virutas = [[-46, 15, -40], [-26, 13, 10], [-6, 21, 70], [16, 16, -20], [36, 20, 40], [52, 9, -50], [67, 6, 80], [-56, 12, 80], [2, 13, -60], [27, 9, 10], [-36, 22, 60]];
      const glasea = 'M20 150C20 159 60 155 62 157C80 167 122 167 140 157C160 155 180 159 180 150C186 160 178 170 166 169C158 169 156 176 146 176C136 176 134 170 124 172C114 174 112 181 100 181C89 181 89 173 77 174C66 175 62 179 52 175C44 172 44 168 36 168C22 169 14 160 20 150Z';
      return { suelo: 82,
        cola: forma(tubo([[24, 112, 3], [24, 128, 7], [40, 146, 13], [70, 152, 18]]), c, { g: '#2b7fe8' }) + forma('M25 122C8 118 1 102 5 90C14 90 22 97 26 106C32 97 42 92 50 96C50 112 40 122 25 122Z', c, { sx: 3, sy: 4 }) +
          forma(el(100, 152, 82, 24), '#ff7fc0', { s: 0, l: 0, dentro: P(el(100, 154, 46, 11), '#c9457f') }) + det([[-62, -9, 30], [-46, -15, -20], [56, -12, 40], [68, -4, -50]].map(([x, y, a], i) => pon(100 + x, 150 + y, 1, a, linea('M-3.4 0H3.4', ['#fff', '#ffd23f', '#6be3ff', '#8a5cff'][i], 4))).join('')),
        cuerpo: forma('M66 158C60 128 74 112 84 102C86 92 86 84 86 76H120C120 90 122 100 126 108C136 124 140 142 134 158C120 168 80 168 66 158Z', c, { g: '#2b7fe8', claro: [[el(104, 136, 26, 32), '#dff2ff']] }) + letra(id, 104, 130, 37) +
          forma('M18 152C18 156 40 155 56 154C72 167 128 167 144 154C160 155 182 156 182 152C186 176 148 189 100 189C52 189 14 176 18 152Z', '#f0a552', { sx: 0, sy: 6, l: 0 }) + forma(glasea, '#ff7fc0', { sx: 0, sy: 5, g: '#ff6ab4', l: 0.3 }) +
          det(virutas.map(([x, y, a], i) => pon(100 + x, 150 + y, 1, a, linea('M-3.4 0H3.4', ['#fff', '#ffd23f', '#6be3ff', '#8a5cff'][i % 4], 4))).join('')) +
          G('d-brazo', forma(tubo([[72, 132, 9], [50, 140, 11], [32, 158, 7]]), c, { sx: 3, sy: 5 }), [72, 132]) + forma(tubo([[134, 132, 9], [154, 142, 10], [168, 158, 6]]), c, { sx: 3, sy: 5 }),
        cab: [98, 58, 1.08, 0, forma(CAB.suave, c, { g: '#338cf5', claro: [[MORRO.suave, '#dff2ff']], dentro: motas([[-30, -18, 4.5], [-20, -30, 3.4], [-34, -6, 3]], '#2276db') }) + ojos({ x: -8, y: -6, r: 17, x2: 30, iris: '#25c0b0' }) +
          boca(4, 17, 50, 14, 14, { dientes: [0.44, 0.62], hoyuelo: hondo(c) }) + nariz(53, 0, c, 2.3, 7) + colorete(-26, 15)] };
    } },

    /* Nina: dinita de lana de nube, con piel de naranja. */
    n: { h: ['nubes', '#a9def8', '#ffffff', '#ff9d3f'], i: [100, 128], pinta(id) {
      const c = '#ff9f45';
      return { cola: forma(tubo([[10, 150, 4], [22, 162, 9], [46, 160, 14]]), c) + pata(76, c, { alto: 30 }) + pata(116, c, { alto: 30 }),
        cuerpo: forma('M36 164C16 162 12 138 30 130C24 110 44 98 60 106C68 90 96 86 108 98C120 78 156 86 150 114C170 114 178 140 162 150C164 166 146 174 134 166C124 176 104 176 96 168C84 178 64 178 58 168C50 172 40 170 36 164Z', '#ffffff', { g: '#dcefff', sx: 5, sy: 8, s: 0.3, l: 0 }) +
          det(linea('M44 138q-8 -2 -8 -10M150 140q8 0 10 -7M64 156q-9 4 -14 -3', '#c3e0f7', 4)) + letra(id, 98, 138, 42, '#e8622a'),
        cab: [102, 68, 1, 0, forma(CAB.suave, c, { g: '#ff8d38', claro: [[MORRO.suave, '#ffe3bd']] }) + ojos({ x: -8, y: -2, r: 16, x2: 29, y2: -4, iris: '#2f9df4', pest: '#a8481c' }) +
          sonrisa(6, 18, 46, 15, 6, hondo(c)) + nariz(53, 3, c, 2.2, 7) + colorete(-25, 18, 7, '#ff5a5a') +
          forma('M-44 -16C-58 -20 -58 -40 -42 -42C-42 -58 -20 -64 -10 -54C-2 -66 20 -64 24 -52C38 -56 50 -42 42 -31C46 -20 34 -15 27 -22C20 -14 7 -15 2 -23C-6 -14 -20 -14 -24 -23C-28 -12 -38 -10 -44 -16Z', '#ffffff', { g: '#e4f3ff', sx: 4, sy: 6, s: 0.28, l: 0 }) + det(linea('M-34 -30q0 -8 8 -9M4 -40q4 -7 11 -5', '#c3e0f7', 3.4))] };
    } },

    /* Fifi: dilofosaurio flor; su volante son pétalos. */
    f: { h: ['flores', '#25b67f', '#ff5fae', '#ffd23f'], i: [100, 76], pinta(id) {
      const c = '#22b07a', hoja = 'M0 0C-4 -16 -22 -26 -38 -20C-36 -6 -20 6 0 0Z';
      const pet = (n, r, rx, ry, k, g0) => Array.from({ length: n }, (_, i) => { const a = i * 360 / n + g0, t = a * Math.PI / 180; return forma(el(n1(r * Math.cos(t)), n1(r * Math.sin(t)), rx, ry, a), k, { sx: 3, sy: 4, s: 0.26 }); }).join('');
      return { cola: forma(tubo([[24, 142, 3], [34, 158, 7], [54, 166, 12], [82, 162, 18]]), c) + pon(26, 144, 1, 20, forma(hoja, '#6fd44a', { sx: 1, sy: 5 }) + det(linea('M-4 -3C-14 -8 -22 -14 -30 -16', '#3fae3a', 2.4))) + pie(78, c) + pie(120, c),
        cuerpo: forma(torso(100, 37, 96), c, { g: '#179a68', claro: [[el(101, 158, 27, 27), '#e6ffd6']] }) + letra(id, 101, 160, 34) +
          pon(74, 142, 1, 8, forma(hoja, '#6fd44a', { sx: 1, sy: 5 })) + pon(127, 142, 1, 0, `<g transform="scale(-1 1)">${G('d-brazo', forma(hoja, '#6fd44a', { sx: -1, sy: 5 }), [0, 0])}</g>`),
        cab: [100, 70, 0.97, 0, pet(9, 50, 23, 16.5, '#ff4fa3', 10) + pet(9, 41, 19, 13, '#ff8cc6', 30) + forma(el(0, 0, 45, 42), '#36c78d', { g: '#1fae78', claro: [[el(4, 26, 32, 22), '#c9f7d4']] }) +
          ojo(24, -7, 14, { iris: '#ff8a1f', mx: 0.05 }) + ojo(-17, -7, 15, { iris: '#ff8a1f', pest: '#0f6b48' }) + boca(-9, 17, 23, 17, 11, { hoyuelo: hondo(c) }) + nariz(3, 9, c, 2, 8) + colorete(-30, 13) + colorete(37, 13, 6) +
          forma(pincho(-14, -34, 13, 16, -18), '#ffd23f', { sx: 2, sy: 2 }) + forma(pincho(14, -35, 13, 16, 14), '#ffd23f', { sx: 2, sy: 2 })] };
    } },

    /* Rorro: dino robot con antena, tornillos y cola de anillos. */
    r: { h: ['robot', '#cdd9ee', '#ff5148', '#35e0ff'], i: [92, 76], pinta(id) {
      const c = '#c9d6ee', o = '#8fa3cc', r = '#ff5148', N = '#273264';
      const anillo = (x, y, k, a, f) => pon(x, y, 1, a, forma(`M-9 ${-k}Q0 ${-k - 3} 9 ${-k}V${k}Q0 ${k + 3} -9 ${k}Z`, f, { sx: 3, sy: 5 }));
      const garra = (x, y, a) => pon(x, y, 1, a, forma('M-6 8C-14 2 -14 -14 -5 -17L-3 -6H3L5 -17C14 -14 14 2 6 8Z', r, { sx: 3, sy: 3 }));
      return { cola: anillo(12, 136, 5, 62, r) + anillo(20, 149, 9, 46, c) + anillo(34, 159, 12, 28, r) + anillo(50, 163, 15, 10, c) + anillo(64, 163, 17, 0, r) +
          [80, 122].map(x => forma(`M${x - 9} 158H${x + 9}V180H${x - 9}Z`, o, { sx: 5, sy: 0, l: 0 }) + forma(`M${x - 17} 188V181Q${x - 17} 170 ${x - 5} 170H${x + 9}Q${x + 23} 171 ${x + 23} 182V188Z`, r, { sx: 3, sy: 5 })).join('') + forma('M86 96H118V116H86Z', o, { sx: 0, sy: 6, dentro: linea('M80 103H124', '#6f84b8', 3), l: 0 }),
        cuerpo: forma('M64 124Q64 110 78 110H126Q140 110 140 124V156Q140 172 126 172H78Q64 172 64 156Z', c, { g: '#aebfe2', dentro: P('M74 127Q74 119 82 119H124Q132 119 132 127V155Q132 163 124 163H82Q74 163 74 155Z', N) }) + letra(id, 103, 141, 37, '#4ff0ff') +
          G('d-brazo', forma(tubo([[64, 126, 6], [44, 128, 6], [32, 112, 6]]), o, { sx: 2, sy: 3 }) + garra(28, 104, -20) + forma(el(64, 125, 9), r, { sx: 3, sy: 3 }), [64, 125]) +
          forma(tubo([[140, 126, 6], [156, 132, 6], [160, 144, 6]]), o, { sx: 2, sy: 3 }) + garra(162, 154, 170) + forma(el(140, 125, 9), r, { sx: 3, sy: 3 }),
        cab: [84, 64, 1, 0, linea('M-6 -40V-52', o, 5) + G('d-luz', forma(el(-6, -56, 8), ORO, { sx: 3, sy: 3 }), [-6, -56]) + [[-28, -38, -18], [-46, -28, -46], [-50, -6, -78]].map(([x, y, a]) => forma(pincho(x, y, 19, 18, a), r, { sx: 3, sy: 3 })).join('') +
          forma('M-46 12H78Q92 12 92 24Q92 42 72 42H-26Q-46 42 -46 24Z', '#9fb2db', { g: '#8b9fcd' }) + det(P('M2 10H84V20Q44 32 2 22Z', N) + [10, 25, 40, 55, 70].map(x => P(`M${x - 6} 12h12l-6 9Z`, '#fff')).join('')) +
          forma('M-48 -20Q-48 -42 -26 -42H26Q48 -42 50 -24Q88 -22 92 0V8Q92 14 86 14H-40Q-48 14 -48 6Z', c, { g: '#b4c5e6' }) +
          det(P('M-34 -26Q-34 -34 -26 -34H36Q44 -34 44 -26V0Q44 8 36 8H-26Q-34 8 -34 0Z', N)) + ojo(24, -13, 14, { iris: '#35e0ff', blanco: '#7af2ff', mx: 0.06 }) + ojo(-13, -13, 15, { iris: '#35e0ff', blanco: '#7af2ff', mx: 0.06 }) +
          motas([[70, -8, 3, 3.6], [80, -6, 2.6, 3.2]], '#52659a') + motas([[-38, 26, 3], [-26, 34, 2.4]], '#6f84b8') + forma(el(-47, 8, 9, 11), r, { sx: 3, sy: 4 }) + colorete(58, 6, 6, '#ff8fa0', 0.8)] };
    } },

    /* Coco: carnotauro con corona y capa. */
    c: { h: ['coronas', '#e23552', '#ffd23f', '#3a5be0'], i: [98, 78], pinta(id) {
      const c = '#e0334f', k = '#3a56de';
      return { cola: forma(tubo([[186, 146, 3], [178, 160, 8], [156, 168, 14], [128, 164, 20]]), c, { g: '#c4234a' }) +
          G('d-capa', forma('M74 106C52 124 30 150 16 182C28 188 38 180 46 186C56 190 62 182 72 186C84 190 100 186 108 176L124 112Z', k, { g: '#2b3fb8', sx: 5, sy: 6 })) + pie(82, c) + pie(122, c),
        cuerpo: forma(torso(101, 37), c, { g: '#c4234a', claro: [[el(104, 152, 26, 29), '#ffe0c9']] }) + letra(id, 104, 153, 38) +
          forma('M66 112C72 100 130 100 138 112C140 122 130 126 124 122C118 130 108 130 103 124C97 131 86 130 82 123C74 127 64 122 66 112Z', '#fff', { sx: 3, sy: 5, s: 0.26 }) + motas([[78, 114, 1.8, 3], [94, 118, 1.8, 3], [112, 118, 1.8, 3], [127, 113, 1.8, 3]], TINTA) +
          brazo([[74, 130, 7.5], [62, 142, 6.5], [68, 154, 6]], c) + brazo([[132, 130, 7], [146, 138, 6.5], [150, 126, 6]], c, { clase: 'd-brazo d-brazo-d' }),
        cab: [94, 74, 1, 0, forma(tubo([[-30, -24, 9], [-44, -36, 7], [-48, -52, 3]]), '#ffe9c2', { sx: 3 }) + forma(tubo([[34, -28, 8], [44, -38, 6], [46, -50, 3]]), '#ffe9c2', { sx: 3 }) +
          forma('M-26 -34L-32 -66Q-32 -71 -27 -68L-13 -56L0 -74Q3 -78 6 -74L19 -56L33 -68Q38 -71 38 -66L32 -34C16 -26 -10 -26 -26 -34Z', ORO, { g: '#ffb02a', sx: 5, sy: 5, dentro: linea('M-40 -42Q3 -28 46 -42', '#ff9a1f', 3) }) + motas([[3, -48, 4.6, 5.6]], '#22c4b2') + motas([[-15, -48, 3.2], [21, -48, 3.2]], '#ff4d6d') +
          forma(CAB.rex, c, { g: '#d42a4d', claro: [[MORRO.rex, '#ffe0c9']], dentro: motas([[-36, -10, 3.6], [-30, -22, 2.8], [-40, 4, 2.6]], '#ff7d86') }) + ojos({ x: -8, y: -4, r: 15.5, x2: 31, y2: -6, iris: '#ffb01f' }) + sonrisa(8, 19, 62, 13, 7, hondo(c), 0.26) + nariz(57, 1, c, 2.6, 8) + colorete(-27, 16, 7, '#ff9aa0', 0.75)] };
    } },

    /* Bubu: dino emplumado que parece un búho, con bufanda. */
    b: { h: ['plumas', '#1f86a8', '#ffe9c4', '#ff8a2e'], i: [98, 80], pinta(id) {
      const c = '#2187ad', os = '#17678c', cr = '#ffeccb', na = '#ff9a3a';
      const ala = 'M70 118C52 104 36 108 28 124C20 140 20 156 26 168C34 170 38 164 40 158C42 170 50 172 54 162C58 168 66 166 68 156C74 146 78 130 70 118Z';
      return { cola: [[-44, c], [-14, na], [16, c]].map(([a, k]) => pon(178, 132, 1, 26 + a, forma('M-9 8C-14 -12 -10 -30 0 -40C10 -30 14 -12 9 8Z', k, { sx: 3, sy: 3, claro: [['M-16 -28Q0 -22 16 -28V-50H-16Z', cr]] }))).join('') + forma(tubo([[176, 128, 7], [170, 152, 10], [150, 166, 14], [120, 164, 20]]), c, { g: os }) + pie(80, na) + pie(120, na),
        cuerpo: forma(torso(100, 38, 92), c, { g: os, claro: [[el(102, 154, 28, 30), cr]] }) + letra(id, 102, 156, 36) +
          G('d-ala-i', forma(ala, c, { g: os, dentro: linea('M40 160C38 146 42 136 48 130M54 164C52 150 56 140 60 134', '#5fc3e0', 3) }), [70, 122]) + pon(196, 0, 0.98, 0, `<g transform="scale(-1 1)">${G('d-ala-i', forma(ala, c, { g: os, sx: -6, dentro: linea('M40 160C38 146 42 136 48 130M54 164C52 150 56 140 60 134', '#5fc3e0', 3) }), [70, 122])}</g>`),
        cab: [94, 70, 1, 0, forma('M-24 -28C-42 -38 -50 -52 -52 -66C-34 -64 -12 -56 0 -38Z', c, { sx: 3, sy: 4, claro: [['M-60 -70L-30 -62L-46 -44Z', na]] }) + forma('M16 -36C24 -52 40 -62 56 -64C54 -48 48 -32 38 -20Z', c, { sx: 3, sy: 4, claro: [['M60 -70L36 -62L50 -42Z', na]] }) +
          forma('M-50 4C-54 -26 -30 -44 2 -44C32 -44 52 -28 52 -4C66 -2 72 8 70 18C66 34 46 42 14 42C-22 44 -48 32 -50 4Z', c, { claro: [[el(-12, -4, 27, 28) + el(29, -6, 24, 26), cr], ['M-26 56C-30 34 -10 20 8 18C28 25 44 24 56 16C64 12 70 10 80 8V60H-26Z', cr]], dentro: motas([[9, -34, 3.4, 5.5], [-1, -37, 2.6, 4.5, -8], [19, -35, 2.6, 4.5, 10]], '#7fd6ee') }) +
          ojo(30, -7, 15.5, { iris: '#ff9d1f' }) + ojo(-11, -5, 17.5, { iris: '#ff9d1f' }) + boca(12, 19, 50, 17, 11, { dientes: [0.28], hoyuelo: '#a5673a' }) + nariz(55, 5, c, 2.4, 8) + colorete(-30, 20)],
        sobre: forma('M66 116L88 122L84 160Q73 164 62 157Z', '#ff5c4d', { sx: 4, sy: 4, dentro: linea('M56 140L92 146M56 128L92 134', ORO, 5) }) + forma(tubo([[64, 108, 8], [82, 118, 10], [118, 118, 10], [136, 108, 8]]), '#ff5c4d', { sx: 3, sy: 5, dentro: linea('M74 98L68 128M92 102L88 134M110 102L112 134M128 98L134 128', ORO, 5) }) };
    } },

    /* Gogo: tricerátops con un globo atado a la cola. */
    g: { h: ['globos', '#3f7bff', '#ff4d4d', '#ffd23f'], i: [118, 98], pinta(id) {
      const c = '#3f7bff', n = '#ff8f2e';
      return { suelo: 78,
        cola: G('d-globo', det(linea('M20 128C14 108 34 98 28 78', '#8a7fae', 2.4)) + forma('M28 78L22 85H34Z', '#ff4a55', { s: 0 }) + forma('M28 78C10 70 2 54 2 38C2 20 14 8 29 8C44 8 56 20 56 38C56 54 46 70 28 78Z', '#ff4a55', { g: '#f0304f', sx: 6, sy: 7, dentro: P(el(18, 28, 5, 9, 28), '#fff', 'opacity=".75"') }), [20, 128]) +
          pata(64, '#2c5bd4', { alto: 36 }) + pata(120, '#2c5bd4', { alto: 36 }),
        cuerpo: forma(tubo([[20, 128, 4], [30, 142, 10], [56, 144, 27], [92, 144, 33], [118, 138, 26]]), c, { g: '#2f64ea', claro: [['M20 182C50 162 120 172 150 160V200H20Z', '#cfe3ff']], dentro: motas([[44, 126, 4], [56, 122, 5], [40, 138, 3]], n) }) +
          pata(48, '#3069ef', { alto: 34 }) + pata(102, '#3069ef', { alto: 34 }) + det(P(el(72, 147, 24), '#fff')) + letra(id, 72, 147, 35, '#1d2f8a'),
        cab: [118, 92, 1.02, 0, forma('M-14 -62C4 -66 20 -58 30 -44C46 -34 44 2 30 24C10 42 -36 42 -54 22C-70 4 -72 -24 -56 -42C-46 -54 -30 -60 -14 -62Z', n, { g: '#ff7424', claro: [[el(-13, -8, 44, 41), '#ffc14a']], dentro: motas([[-42, -26, 6, 8, 40], [-22, -42, 6, 8, 12], [2, -44, 6, 8, -12], [-50, -2, 6, 8, 80]], '#ff7424') }) +
          [[-58, -36, -52], [-40, -54, -32], [-14, -63, -6], [12, -57, 20], [-66, -12, -78]].map(([x, y, a]) => forma(pincho(x, y, 14, 9, a), CREMA, { sx: 2, sy: 2 })).join('') +
          forma(tubo([[24, -26, 8], [36, -44, 6.5], [54, -56, 3]]), CREMA, { sx: 2.5, sy: 3 }) + forma(CAB.cera, c, { g: '#3169f0', claro: [['M54 -16C45 -2 49 12 55 32H80V-16Z', '#ffd98a'], ['M-24 52C-26 30 -8 18 4 19C18 25 32 24 42 18C48 20 52 24 54 40V60H-24Z', '#cfe3ff']] }) + forma(tubo([[-12, -28, 9], [-10, -48, 7.5], [2, -66, 3]]), CREMA, { sx: 3, sy: 3 }) + forma(pincho(53, -6, 15, 19, 18), CREMA, { sx: 3, sy: 3 }) +
          ojos({ x: -8, y: -2, r: 15.5, x2: 26, y2: -5, iris: '#ff9d1f' }) + boca(4, 19, 44, 18, 12, { hoyuelo: hondo(c) }) + nariz(59, 7, '#e09a3a', 2, 0) + colorete(-24, 17)] };
    } },

    /* Hugo: bebé que no quiere salir de su huevo. */
    h: { h: ['confeti', '#fff3dc', '#b77cff', '#25c9b5'], i: [100, 134], pinta(id) {
      const c = '#b57aff', ca = '#fff4de', man = [[52, 142, 8], [146, 138, 7], [62, 166, 6], [138, 168, 7.5], [100, 178, 5]];
      return { cola: forma(tubo([[182, 128, 3], [178, 146, 8], [156, 158, 13], [130, 154, 16]]), c) + pie(72, c, { k: 1.05 }) + pie(130, c, { k: 1.05 }),
        cuerpo: '',
        cab: [100, 78, 1.02, 0, forma(CAB.suave, c, { g: '#a566f5', claro: [[MORRO.suave, '#ecdcff']] }) + ojos({ x: -8, y: -3, r: 17, x2: 30, y2: -5, iris: '#19b7a4' }) + boca(4, 19, 48, 16, 13, { dientes: [0.5], hoyuelo: hondo(c) }) + nariz(53, 2, c, 2.2, 7) + colorete(-26, 18) +
          pon(-4, -24, 1, -10, forma('M-42 0C-42 -34 -22 -52 0 -52C22 -52 42 -34 42 0L32 -7L22 4L11 -6L0 5L-11 -6L-22 4L-32 -7Z', ca, { g: '#ffe6bd', dentro: motas([[-22, -24, 7], [12, -34, 6]], '#25c9b5') + motas([[24, -14, 5.5], [-4, -16, 4]], '#b77cff') }))],
        sobre: forma('M38 118L50 128L62 114L75 128L88 114L101 129L114 114L127 128L140 114L152 128L163 118C168 156 142 184 100 184C58 184 34 156 38 118Z', ca, { g: '#ffe1b0', sx: 8, sy: 8, dentro: motas(man.filter((_, i) => i % 2), '#b77cff') + motas(man.filter((_, i) => !(i % 2)), '#25c9b5') }) + letra(id, 100, 153, 42) +
          [[52, -6], [149, 6]].map(([x, a]) => pon(x, 122, 1.05, a, forma('M-11 -2C-12 -10 11 -10 10 -2C10 5 9 10 5.5 10C2.5 10 3 6 0 6C-3 6 -2.5 10 -5.5 10C-9 10 -10 5 -11 -2Z', c, { sx: 2, sy: 3 }))).join('') };
    } },

    /* Jojo: cuellilargo con manchas de jirafa. */
    j: { h: ['jirafa', '#ffd65c', '#d9772a', '#fff1c4'], i: [78, 136], pinta(id) {
      const c = '#ffd257', g = '#ffc23e', m = '#d5762b', cu = '#ff8a3d';
      const man = [[70, 118, 12, 8, -10], [42, 134, 9, 7, 20], [97, 116, 11, 9, 20], [112, 95, 8, 10, 0], [126, 78, 7, 9, 10], [111, 72, 6, 8, 0], [126, 104, 7, 10, 10], [118, 130, 10, 10, 0], [26, 146, 5, 5, 0], [104, 144, 8, 7, 0]];
      const manchas = man.map(([x, y, a, b]) => P(radial(x, y, 6, t => (t % 2 > 1 ? 1.08 : 0.94) * a, b / a), m)).join('');
      return { suelo: 76,
        cola: pata(56, '#eaae3a', { alto: 38, uñas: '#8a4a1f' }) + pata(116, '#eaae3a', { alto: 38, uñas: '#8a4a1f' }) + [[107, 52, -74, 11], [104, 68, -78, 13], [101, 85, -72, 14], [95, 101, -52, 14], [80, 112, -26, 14], [62, 114, -14, 12]].map(([x, y, a, k]) => forma(pincho(x, y, k + 3, k + 1, a), cu, { sx: 2, sy: 3 })).join(''),
        cuerpo: forma(tubo([[8, 122, 4], [18, 140, 8], [42, 146, 18], [64, 144, 27], [92, 142, 30], [112, 122, 21], [118, 92, 14.5], [120, 60, 13]]), c, { g, dentro: manchas }) +
          pata(44, g, { alto: 34, uñas: '#8a4a1f' }) + pata(98, g, { alto: 34, uñas: '#8a4a1f' }) + det(P(el(70, 147, 25), '#fffbe8')) + letra(id, 70, 147, 36, '#7a3a12'),
        cab: [124, 54, 0.9, 0, forma(tubo([[-16, -32, 5], [-20, -46, 4.5]]), c, { sx: 2 }) + forma(el(-21, -51, 7.5), '#8a4a1f', { sx: 2, sy: 3 }) + forma(tubo([[14, -34, 5], [15, -48, 4.5]]), c, { sx: 2 }) + forma(el(15, -53, 7), '#8a4a1f', { sx: 2, sy: 3 }) +
          forma(CAB.suave, c, { g: '#ffc845', claro: [[MORRO.suave, '#fff1c4']], dentro: P(radial(-26, -30, 6, () => 9), m) + P(radial(-40, 4, 6, () => 8), m) }) + ojos({ x: -8, y: -6, r: 17, x2: 29, iris: '#8a4dff', pest: '#8a4a1f' }) + boca(6, 18, 48, 14, 13, { hoyuelo: '#b3641f' }) + forma('M28 26C27 40 28 50 36 50C44 50 44 40 42 25Z', '#ff7189', { sx: 3, sy: 3, dentro: linea('M35 28V42', '#d94a68', 2) }) + nariz(52, 0, '#d98a2a', 2.4, 7) + colorete(-24, 17, 7, '#ff7a5a')] };
    } },

    /* Ñoño: dino piña, con sus hojas y sus rombos. */
    nn: { h: ['pina', '#ffbe2e', '#e8861a', '#3fbf4a'], i: [100, 120], pinta(id) {
      const c = '#ffb42a', v = '#37b84d', red = '#e58617';
      const rej = [-100, -78, -56, -34, -12, 10, 32, 54, 76, 98].map(x => `M${100 + x} 90L${100 + x + 70} 200M${100 + x + 14} 90L${100 + x - 56} 200`).join('');
      const h = (x, y, r, l, k = v) => pon(x, y, 1, r, forma(`M-9 4C-14 ${-l * 0.5} -6 ${-l * 0.85} 0 ${-l}C6 ${-l * 0.85} 14 ${-l * 0.5} 9 4Z`, k, { sx: 3, sy: 2 }));
      return { cola: h(30, 158, -84, 26) + h(32, 152, -52, 28, '#59d05c') + forma(tubo([[30, 154, 6], [46, 162, 11], [70, 160, 18]]), c, { g: '#ffa01f' }) + pie(76, v) + pie(124, v),
        cuerpo: forma('M100 84C140 84 156 112 154 142C152 172 130 184 100 184C70 184 48 172 46 142C44 112 60 84 100 84Z', c, { g: '#ff9d1f', dentro: linea(rej, red, 3.4) + P(el(102, 151, 31), '#fff7da') }) + letra(id, 102, 149, 47, '#7a3510', 20) +
          brazo([[56, 128, 8], [40, 136, 7], [32, 128, 6.5]], v, { clase: 'd-brazo' }) + brazo([[146, 128, 8], [160, 138, 7], [168, 130, 6.5]], v),
        cab: [98, 76, 0.98, 0, h(-26, -30, -52, 34, '#2a9c42') + h(28, -30, 46, 32, '#2a9c42') + h(-16, -34, -28, 42) + h(18, -34, 24, 40) + h(0, -32, -3, 46, '#59d05c') +
          forma('M-46 6C-50 -26 -28 -42 0 -42C28 -42 44 -26 48 -8C60 -6 66 4 64 14C62 28 48 30 44 36C24 44 -20 44 -36 36C-44 28 -46 18 -46 6Z', c, { g: '#ffa726', claro: [['M52 -12C42 2 48 12 50 24C50 28 48 32 46 40H80V-14Z', '#43b850']] }) + forma(pincho(-36, 22, 16, 17, -112), '#fff3d0', { sx: 2, sy: 3 }) +
          ojos({ x: -9, y: -4, r: 16, x2: 26, y2: -6, iris: '#2fa84a' }) + boca(2, 18, 40, 17, 12, { hoyuelo: '#b3641f' }) + nariz(56, 4, '#2f9c42', 2, 0) + colorete(-24, 12, 6.5, '#ff5f4f')] };
    } },

    /* Vivi: dinita vaca con su cencerro. */
    v: { h: ['vaca', '#ffffff', '#4b3a63', '#ff9fb8'], i: [98, 84], pinta(id) {
      const c = '#fbf7ff', m = '#4b3a63', ro = '#ff9fb8', W = { s: 0.26, l: 0 };
      const man = l => l.map(([x, y, a, k]) => P(radial(x, y, 7, t => a * (1 + 0.18 * Math.sin(t * 3 + k))), m)).join('');
      return { cola: forma(tubo([[8, 128, 5], [20, 148, 10], [48, 164, 18], [80, 158, 24]]), c, { ...W, dentro: P('M-10 100H30L22 146L-10 150Z', m) + man([[48, 154, 9, 1]]) }) + pie(76, c, { uñas: m }) + pie(122, c, { uñas: m }),
        cuerpo: forma(torso(100, 38, 92), c, { ...W, g: '#efe6ff', dentro: man([[66, 140, 14, 1], [136, 160, 13, 2]]) }) + brazo([[74, 128, 8], [58, 140, 7], [62, 152, 6.5]], c) + brazo([[128, 126, 8], [148, 126, 7], [158, 114, 6.5]], c, { clase: 'd-brazo d-brazo-d' }),
        cab: [92, 78, 1.02, 0, forma(bultos(-10, -10, 50, 10, 1.1, 1, 0.3), ro, { g: '#ff86a8', dentro: P(bultos(-10, -9, 41, 10, 1.1, 1, 0.3), '#ffd0dc') }) +
          forma(tubo([[28, -28, 7.5], [40, -40, 6], [38, -56, 3]]), '#ffe0a3', { sx: 2.5 }) + forma(CAB.cera, c, { ...W, dentro: man([[-20, -20, 20, 0]]), claro: [['M-20 56C-26 30 -12 12 8 9C24 6 34 6 42 -2C50 -10 60 -12 80 -12V60H-20Z', '#ffb3c6']] }) + forma(tubo([[-14, -28, 8.5], [-24, -44, 7], [-18, -62, 3]]), '#ffe0a3', { sx: 3 }) + forma(pincho(52, -7, 13, 14, 14), '#ffe0a3', { sx: 3, sy: 3 }) +
          ojos({ x: -8, y: -5, r: 15.5, x2: 27, y2: -7, iris: '#2f9df4', pest: '#2b1540' }) + boca(4, 19, 44, 18, 12, { hoyuelo: '#c94f77' }) + nariz(57, 6, '#e8708f', 2.4, 0) + colorete(-25, 16)],
        sobre: forma(tubo([[72, 116, 5], [100, 125, 6], [130, 116, 5]]), '#e8453c', { sx: 2, sy: 3 }) + G('d-campana', forma(el(100, 178, 7), '#c97a14', { s: 0 }) + forma('M89 130Q89 124 100 124Q111 124 111 130C120 140 122 158 126 169Q127 175 120 175H80Q73 175 74 169C78 158 80 140 89 130Z', '#ffd02e', { g: '#ffb01f', sx: 6, sy: 4 }) + letra(id, 100, 152, 34), [100, 124]) };
    } },

    /* Quique: espinosaurio con una vela de queso. */
    q: { h: ['queso', '#ffcf3a', '#f0a01f', '#1fb57e'], i: [94, 76], pinta(id) {
      const c = '#1fb27c';
      return { cola: G('d-vela', forma('M62 16C68 14 74 18 74 26V166H24C16 166 12 162 11 154L8 137A9.5 9.5 0 0 0 4 118L2 106C1 101 3 97 6 93L17 77A12.5 12.5 0 0 0 31 57L56 21C58 18 60 17 62 16Z', '#ffd23f', { g: '#ffb52a', sx: 6, sy: 6, l: 0.8, dentro: motas([[26, 104, 9.5, 11], [47, 62, 6, 7], [24, 138, 6, 7], [44, 128, 5], [42, 84, 4], [56, 38, 4.5]], '#e8961c') + motas([[28, 106, 7.5, 8.5], [48.5, 63.5, 4.5, 5], [25.5, 139.5, 4.5, 5]], '#cf7d14') })) +
          forma(tubo([[6, 170, 3], [22, 176, 9], [50, 168, 17], [84, 158, 24]]), c, { g: '#159a69' }) + pie(78, c) + pie(122, c),
        cuerpo: forma(torso(100, 38), c, { g: '#159a69', claro: [[el(106, 152, 27, 30), '#fff3b8']] }) + letra(id, 106, 152, 39) + brazo([[76, 126, 8.5], [62, 140, 7], [68, 154, 6.5]], c) + brazo([[128, 126, 8], [146, 134, 7], [156, 126, 6.5]], c, { clase: 'd-brazo d-brazo-d' }),
        cab: [92, 78, 1.02, 0, forma(CAB.espino, c, { g: '#1ba873', claro: [[MORRO.espino, '#fff3b8']], dentro: motas([[-28, -14, 4], [-22, -26, 3], [-32, 0, 3]], '#4fe0a6') }) +
          ojos({ x: -8, y: -4, r: 16, x2: 24, y2: -6, iris: '#ff8a1f' }) + boca(6, 18, 78, 9, 13, { dientes: [0.16, 0.36, 0.62, 0.82], comba: 0.24, hoyuelo: hondo(c) }) + nariz(76, -4, c, 2.2, 8) + colorete(-23, 15)] };
    } },

    /* Zuzu: velocirraptor con zapatos enormes. */
    z: { h: ['zigzag', '#ff4580', '#ffe14d', '#19c3b1'], i: [98, 76], pinta(id) {
      const c = '#ff4580', pl = '#8a2bd0';
      const zap = (x, y, r) => pon(x, y, 1.12, r, forma('M-22 0V-24C-22 -29 -8 -30 -5 -25C0 -17 12 -17 20 -13C28 -9 29 -4 28 0Z', '#ffdc3a', { g: '#ffbe1f', sx: 3, sy: 4 }) + forma('M-24 -5H30Q33 -5 32 0Q31 4 27 4H-20Q-25 4 -25 0Z', '#1fc7b4', { sx: 2, sy: 4 }) + det(linea('M-3 -21L4 -25M3 -17L10 -21', '#fff', 3.4) + linea('M-17 -21H-10L-17 -12H-10', '#7a35d6', 3)));
      return { suelo: 72,
        cola: ['#ffdc3a', pl, '#19c3b1'].map((k, i) => pon(20, 116, 1, -62 + i * 32, forma('M-6 4C-9 -12 -5 -24 0 -28C5 -24 9 -12 6 4Z', k, { sx: 2, sy: 2 }))).join('') + forma(tubo([[20, 116, 4], [36, 128, 8], [58, 142, 15], [84, 146, 22]]), c, { dentro: linea('M30 112L22 134M44 118L36 146M62 124L52 160', pl, 6) }) +
          forma(tubo([[118, 154, 12], [142, 158, 9], [152, 166, 7]]), '#cf2466') + zap(155, 180, -13),
        cuerpo: forma(torso(100, 36, 90, 176), c, { g: '#ee2f72', claro: [[el(106, 146, 25, 27), '#fff0c4']] }) + letra(id, 106, 146, 36) + forma(tubo([[80, 156, 13], [72, 168, 9], [74, 176, 7]]), c, { sx: 3 }) + zap(76, 184, 0) +
          G('d-brazo', [['#19c3b1', 150], [pl, 178], ['#ffdc3a', 206]].map(([k, a]) => pon(62, 124, 1, a, forma('M-6 4C-9 -10 -5 -20 0 -24C5 -20 9 -10 6 4Z', k, { sx: 2, sy: 2 }))).join('') + brazo([[76, 122, 8], [58, 122, 7], [50, 108, 6]], c), [76, 122]) + brazo([[128, 122, 7.5], [144, 130, 6.5], [156, 126, 6]], c),
        cab: [90, 70, 1.02, 0, [[-30, -26, -58, '#ffdc3a'], [-20, -34, -36, pl], [-6, -38, -14, '#19c3b1']].map(([x, y, r, k]) => pon(x, y, 1, r, forma('M-7 6C-10 -12 -5 -26 2 -32C8 -22 10 -8 7 6Z', k, { sx: 2, sy: 2 }))).join('') +
          forma(CAB.raptor, c, { g: '#f73d79', claro: [[MORRO.raptor, '#fff0c4']], dentro: linea('M-46 -8L-32 -4M-46 6L-32 8', pl, 6) }) + ojos({ x: -8, y: -5, r: 16, x2: 28, y2: -7, iris: '#19b7a4' }) + boca(6, 19, 66, 12, 14, { dientes: [0.24, 0.72], comba: 0.26, hoyuelo: hondo(c) }) + nariz(68, -2, c, 2.2, 8) + colorete(-23, 17, 7, '#ffb03a', 0.8)] };
    } },

    /* Yoyo: dilofosaurio de dos crestas que nunca suelta su yoyó. */
    y: { h: ['espiral', '#63dfb2', '#7b46d9', '#ff5f8f'], i: [98, 84], pinta(id) {
      const c = '#58dcae', cr = '#7b46d9';
      return { cola: forma(tubo([[16, 160, 3], [28, 172, 9], [56, 166, 18], [84, 158, 24]]), c, { g: '#3cc797', dentro: motas([[24, 164, 3.4], [38, 164, 4.5], [54, 156, 5]], cr) }) + pie(74, c, { uñas: cr }) + pie(116, c, { uñas: cr }),
        cuerpo: forma(torso(97, 37), c, { g: '#3cc797', claro: [[el(103, 153, 26, 29), '#fffdd6']], dentro: motas([[66, 136, 4.5], [70, 152, 3.4]], cr) }) + letra(id, 103, 153, 38) + brazo([[74, 128, 8], [58, 140, 7], [62, 154, 6.5]], c),
        cab: [92, 84, 0.96, 0, ['#5b2dbd', cr].map((k, i) => pon(i ? 0 : 25, i ? 0 : 3, 1, i ? -8 : 10, forma('M-32 -14C-42 -24 -44 -36 -34 -42C-38 -54 -28 -64 -18 -62C-14 -74 2 -78 10 -69C22 -74 32 -62 28 -52C38 -46 36 -32 26 -26L20 -10Z', k, { g: i ? '#6a38cc' : '#4a239c', sx: 5, sy: 4, dentro: linea('M-22 -28L-33 -40M-12 -34L-18 -55M2 -36L6 -60M14 -30L25 -46', i ? '#ff8fc0' : '#8d5fe0', 5) }))).join('') +
          forma(CAB.raptor, c, { g: '#48d0a0', claro: [[MORRO.raptor, '#fffdd6']], dentro: motas([[-32, -12, 4], [-24, -24, 3.2], [-34, 2, 3]], cr) }) + ojos({ x: -8, y: -3, r: 16, x2: 28, y2: -5, iris: '#ff5f8f', mx: 0.2, my: 0.14 }) + boca(6, 19, 66, 12, 13, { comba: 0.26, hoyuelo: hondo(c) }) + nariz(68, -2, c, 2.2, 8) + colorete(-23, 16)],
        sobre: brazo([[122, 130, 8], [146, 128, 7], [164, 116, 6.5]], c) + G('d-hilo', linea('M169 114V152', '#7b6a99', 2.4), [169, 114]) + G('d-yoyo', forma(el(169, 160, 15), '#ff4f7b', { g: '#e8306a', sx: 4, sy: 4, dentro: P(el(169, 160, 10), '#ffe14d') + P(estrella(169, 160.5, 7), '#ff4f7b') }), [169, 160]) };
    } },

    /* Kiko: paquicefalosaurio karateca. */
    k: { h: ['karate', '#8fa8d6', '#ff3f4f', '#ffffff'], i: [98, 72], pinta(id) {
      const c = '#8ba4d8', cu = '#f7b267', w = '#ffffff', r = '#f23548';
      return { cola: forma(tubo([[14, 156, 4], [28, 168, 10], [58, 164, 18]]), c) + pie(66, c, { k: 1.05 }) + pie(134, c, { k: 1.05 }),
        cuerpo: forma('M74 108H128C140 122 144 146 152 176C140 182 116 182 104 174C92 182 64 182 50 176C58 146 62 122 74 108Z', w, { g: '#e6ecff', s: 0.24, l: 0, sx: 7, sy: 6, dentro: P('M84 100L104 128L122 100Z', c) + linea('M82 104L106 134L98 148M124 104L106 134', '#c5cff0', 3.4) + linea('M103 158V190', '#c5cff0', 3) }) +
          forma('M54 150C80 158 124 158 148 150L151 161C124 170 80 170 51 161Z', TINTA, { sx: 2, sy: 3, s: 0, l: 0.3 }) + forma(tubo([[98, 162, 5], [90, 174, 5], [84, 182, 4]]), TINTA, { s: 0, l: 0.3 }) + forma(tubo([[106, 162, 5], [114, 172, 5], [122, 178, 4]]), TINTA, { s: 0, l: 0.3 }) + forma(el(102, 161, 7, 6), '#46306b', { sx: 2, sy: 2 }) +
          det(P(el(103, 133, 19), r)) + letra(id, 103, 133, 28, '#fff', 24) +
          G('d-brazo', forma(tubo([[34, 122, 7], [25, 108, 7.5]]), c, { sx: 2, sy: 3 }) + pon(22, 100, 1, -14, forma('M-9 6C-11 -4 -10 -16 -5 -17C-2 -17.5 -2 -15 0 -16C2 -18 5 -17 6 -14C9 -14 9 -10 9 -6L14 -8C17 -9 19 -5 16 -3L9 4C8 12 -8 13 -9 6Z', c, { sx: 2, sy: 3 })) + forma(tubo([[72, 120, 11], [48, 132, 12], [32, 122, 10]]), w, { sx: 3, sy: 5, s: 0.24, l: 0 }), [72, 120]) + forma(tubo([[130, 120, 11], [146, 132, 11], [154, 130, 10]]), w, { sx: 3, sy: 5, s: 0.24, l: 0 }) + forma(el(164, 126, 10, 9), c, { sx: 3, sy: 3 }) + det(linea('M162 121q5 1 8 4M160 127q5 1 8 3', sombra(c), 2)),
        cab: [98, 74, 0.98, 0, forma(tubo([[-40, -16, 5], [-58, -22, 6], [-72, -14, 3]]), r, { sx: 2, sy: 3 }) + forma(tubo([[-40, -14, 5], [-56, -6, 6], [-66, 6, 3]]), r, { sx: 2, sy: 3 }) + 
          forma(CAB.cupula, c, { g: '#7d97cf', claro: [[MORRO.suave, '#e3ebff'], ['M-60 -18C-30 -30 30 -30 60 -18V-70H-60Z', cu]] }) + motas([[-15, -44, 12, 6.5, -24]], '#ffdba6') + [[-40, -24], [-27, -31], [-12, -35], [4, -36], [20, -35], [34, -31], [45, -24]].map(([x, y]) => forma(el(x, y, 5.5), '#ffd9a0', { sx: 1.5, sy: 2 })).join('') + forma('M-43 -9C-20 -23 26 -24 46 -13L46 -24C26 -34 -20 -33 -43 -20Z', r, { sx: 2, sy: 4 }) + motas([[4, -23, 5]], '#fff') +
          [[-30, 22], [-37, 14], [52, -14]].map(([x, y]) => forma(el(x, y, 3.6), cu, { s: 0, l: 0 })).join('') + ojos({ x: -8, y: 2, r: 15, x2: 29, y2: 0, iris: '#c44a2a' }) + det(linea('M-24 -13Q-14 -17.5 -4 -13.5M20 -14Q29 -18 38 -13.5', hondo(c), 4)) + boca(8, 22, 42, 20, 9, { hoyuelo: hondo(c) }) + nariz(52, 4, c, 2.2, 7) + colorete(-24, 20, 6)] };
    } },

    /* Xavi: dino de rayos X, con guantes de boxeo. */
    x: { h: ['huesos', '#2c2470', '#5ff5e1', '#ff4f6d'], i: [98, 70], pinta(id) {
      const c = '#33298a', n = '#66f7e4', g = '#ff4a5f';
      const guante = (x, y, e) => pon(x, y, 1, 0, `<g transform="scale(${e} 1)">` + forma('M-17 6C-20 -14 -8 -21 4 -20C18 -19 23 -8 21 4C20 14 12 18 2 18L-10 17C-14 16 -16 12 -17 6Z', g, { g: '#e52a4d', sx: 4 * e, sy: 5 }) + forma('M-14 -8C-22 -8 -23 6 -14 8C-6 9 -3 3 -5 -2C-7 -7 -10 -8 -14 -8Z', '#ff6f7e', { sx: 1.5 * e, sy: 3 }) + forma('M-13 14Q2 20 16 13L17 22Q2 28 -13 23Z', '#fff', { sx: 2 * e, sy: 3, s: 0.26 }) + '</g>');
      return { cola: forma(tubo([[10, 138, 3], [22, 156, 9], [50, 166, 17], [82, 158, 24]]), c, { g: '#241c66', dentro: linea('M12 140C20 158 44 170 82 164', n, 3.6) + linea('M22 148L16 158M33 156L27 168M47 160L43 173', n, 4) }) + pie(76, c, { uñas: n }) + pie(122, c, { uñas: n }),
        cuerpo: forma(torso(98), c, { g: '#241c66', dentro: linea('M98 104V126M78 118Q98 112 120 118', n, 5) }) + det(P(el(102, 152, 25), n)) + letra(id, 102, 152, 33),
        cab: [94, 66, 1.02, 0, forma(CAB.rex, c, { g: '#2a2178', dentro: linea('M-36 6C-38 -22 -22 -37 2 -37C22 -37 34 -28 38 -14', n, 4) + linea('M-30 30C-8 37 40 37 58 24', n, 4) + linea('M52 -10C60 -8 64 -2 63 6', n, 4) }) + forma(pincho(-20, -40, 16, 17, -26), n, { sx: 2, sy: 2 }) + forma(pincho(2, -46, 16, 17, 0), n, { sx: 2, sy: 2 }) + forma(pincho(-38, -26, 15, 15, -52), n, { sx: 2, sy: 2 }) +
          ojos({ x: -8, y: -6, r: 16.5, x2: 31, y2: -8, iris: '#ff4f9a' }) + boca(8, 18, 60, 14, 13, { dientes: [0.2, 0.5, 0.8], hoyuelo: n }) + det(P(el(55, 1, 2.6, 3.2, 20), n) + P(el(63, 2, 2.2, 2.8, 20), n)) + colorete(-26, 14, 7, '#ff5fae', 0.9) + det(linea('M-24 -27Q-14 -31.5 -3 -28M22 -29.5Q32 -33.5 42 -28.5', n, 4))],
        sobre: forma(tubo([[70, 126, 9], [48, 130, 8], [40, 122, 8]]), c, { sx: 2 }) + G('d-brazo', guante(36, 98, -1), [40, 120]) + forma(tubo([[126, 126, 9], [148, 136, 8], [158, 134, 8]]), c, { sx: 2 }) + guante(166, 122, 1) };
    } },

    /* Wili: dimetrodón con vela de wifi y cascos de música. */
    w: { h: ['wifi', '#c4ef3a', '#7a3fe0', '#ff5fae'], i: [126, 104], pinta(id) {
      const c = '#b9ea35', ve = '#7a3fe0';
      const arco = (r, k, w) => linea(`M${n1(62 - r * 0.7)} ${n1(120 - r * 0.71)}A${r} ${r} 0 0 1 ${n1(62 + r * 0.7)} ${n1(120 - r * 0.71)}`, k, w);
      return { suelo: 80,
        cola: G('d-vela', forma('M24 150C2 140 -4 112 6 96C-2 76 8 52 26 48C32 26 54 16 72 24C90 14 112 26 116 48C130 58 134 84 124 100L110 150Z', ve, { g: '#5a28c0', sx: 6, sy: 7, dentro: arco(84, '#ff5fae', 10) + arco(62, '#ffd23f', 10) + arco(40, '#4ff0ff', 10) })) + pata(60, '#93c71f', { alto: 34 }) + pata(120, '#93c71f', { alto: 34 }),
        cuerpo: forma(tubo([[6, 164, 3], [20, 160, 9], [46, 144, 25], [84, 144, 31], [118, 138, 26]]), c, { g: '#a2db22', claro: [['M10 186C50 164 120 174 150 160V200H10Z', '#f6ffd0']], dentro: motas([[34, 132, 4.5], [46, 126, 3.4]], '#86bd16') }) +
          pata(46, '#a8dd2a', { alto: 34 }) + pata(102, '#a8dd2a', { alto: 34 }) + det(P(el(72, 146, 25), '#fff')) + letra(id, 72, 147, 32, '#4a1fa0', 20),
        cab: [124, 98, 0.94, 0, forma(CAB.suave, c, { g: '#a9e028', claro: [[MORRO.suave, '#f6ffd0']], dentro: motas([[-30, -20, 4], [-18, -32, 3]], '#86bd16') }) + ojos({ x: -8, y: -4, r: 16, x2: 29, iris: '#ff4f9a' }) + boca(4, 18, 48, 15, 14, { hoyuelo: '#5a8a12' }) + nariz(53, 2, '#8abf1c', 2.3, 7) + colorete(-18, 21) +
          det(linea('M-38 0C-46 -38 -22 -52 4 -52C26 -52 40 -42 44 -24', '#ff5fae', 8) + linea('M-37 -18C-32 -40 -14 -50 2 -51', '#ffa9d2', 3)) + (sil ? linea('M-38 0C-46 -38 -22 -52 4 -52C26 -52 40 -42 44 -24', '#fff', 8) : '') + forma(el(-37, 2, 13, 17, 8), '#ff5fae', { g: '#e83a92', sx: 4, sy: 5 }) + forma(el(-40, 2, 6.5, 10, 8), '#ffd23f', { sx: 2, sy: 3 })] };
    } },

    /* ---- Los tres retocados del inglés (J.figuraDino): la letra la pone quien los pide. ---- */
    /* Abby: el q con una cresta de escamas verdes en vez de la vela de queso (alligator, no cheese). */
    'en-a': { h: ['plumas', '#a6ec62', '#5fcb45', '#1fb27c'], i: [94, 76], pinta(id) {
      const c = '#1fb27c';
      return { cola: G('d-vela', forma('M84 46C85 24 75 9 61 11C48 13 42 24 45 36C25 33 13 50 24 69C6 72 3 93 16 106C2 115 4 137 20 142C13 156 21 167 35 167H84Z', '#8fdf57', { g: '#4fbf43', sx: 6, sy: 6, l: 0.8, dentro: linea('M74 38Q65 31 57 25M66 62Q50 55 36 47M60 92Q40 90 18 86M58 120Q38 122 18 124M62 144Q46 150 32 156', '#3f9f3a', 5) })) +
          forma(tubo([[6, 170, 3], [22, 176, 9], [50, 168, 17], [84, 158, 24]]), c, { g: '#159a69' }) + pie(78, c) + pie(122, c),
        cuerpo: forma(torso(100, 38), c, { g: '#159a69', claro: [[el(106, 152, 27, 30), '#fff3b8']] }) + letra(id, 106, 152, 39) + brazo([[76, 126, 8.5], [62, 140, 7], [68, 154, 6.5]], c) + brazo([[128, 126, 8], [146, 134, 7], [156, 126, 6.5]], c, { clase: 'd-brazo d-brazo-d' }),
        cab: [92, 78, 1.02, 0, forma(CAB.espino, c, { g: '#1ba873', claro: [[MORRO.espino, '#fff3b8']], dentro: motas([[-28, -14, 4], [-22, -26, 3], [-32, 0, 3]], '#4fe0a6') }) +
          ojos({ x: -8, y: -4, r: 16, x2: 24, y2: -6, iris: '#ff8a1f' }) + boca(6, 18, 78, 9, 13, { dientes: [0.16, 0.36, 0.62, 0.82], comba: 0.24, hoyuelo: hondo(c) }) + nariz(76, -4, c, 2.2, 8) + colorete(-23, 15)] };
    } },
    /* Indy: el m con un bichito en la mano en vez de la manzana (insect, no apple). */
    'en-i': { h: ['lunares', '#b5643a', '#ffdba8', '#4fc93f'], i: [94, 74], pinta(id) {
      const c = '#a95b32', cr = '#ff9838', ne = '#35427a', pata2 = s => [[-8, -3], [0, 0], [6, 3]].map(([y, a]) => `M${s * 13} ${y}L${s * 19} ${y + a - 2}L${s * 22} ${y + a + 2}`).join('');
      return { cola: forma(tubo([[12, 134, 4], [24, 152, 10], [50, 164, 18], [80, 158, 24]]), c, { dentro: linea('M18 128L10 150M34 138L24 166M54 142L42 180', cr, 7) }) + pie(76, c) + pie(118, c),
        cuerpo: forma(torso(98), c, { g: '#96492a', claro: [[el(104, 152, 27, 30), '#ffe2b3']] }) + letra(id, 104, 152, 38) + brazo([[74, 126, 8.5], [58, 138, 7], [60, 152, 6.5]], c),
        cab: [92, 72, 1, 0, forma(tubo([[14, -30, 17], [-14, -44, 16], [-42, -56, 12], [-70, -54, 8]]), c, { dentro: linea('M-24 -74L-16 -26M-42 -78L-36 -36M-60 -74L-56 -38', cr, 8) }) +
          forma(CAB.pico, c, { claro: [[MORRO.pico, '#ffe2b3']] }) + ojos({ x: -8, y: -6, r: 16, x2: 25, iris: '#3fae4a', mx: 0.2, my: 0.14 }) +
          boca(6, 18, 58, 12, 12, { hoyuelo: hondo(c) }) + nariz(62, -4, c, 2.4, 9) + colorete(-24, 14, 7, '#ff6a5a')],
        sobre: brazo([[122, 128, 8], [145, 145, 7], [163, 147, 6.5]], c) + pon(174, 128, 1, 0, linea(pata2(-1) + pata2(1) + 'M-5 -22Q-6 -28 -12 -27M5 -22Q6 -28 12 -27', ne, 3.4) + forma(el(-13, -27, 3), ORO, { s: 0, l: 0 }) + forma(el(13, -27, 3), ORO, { s: 0, l: 0 }) +
          forma(el(0, 0, 16.5, 15.5), '#5fdc42', { g: '#27b04c', sx: 4, sy: 4, dentro: linea('M0 -14V16', '#17803c', 2.2) + motas([[-8, -4, 3.1], [8, -4, 3.1], [-8, 6, 2.6], [8, 6, 2.6]], '#d9ff8f') }) +
          forma(el(0, -15.5, 12.5, 9.5), ne, { sx: 2, sy: 3 }) + det([-1, 1].map(s => P(el(s * 5.4, -16.5, 5, 5.8), '#fff') + P(el(s * 4.8, -16, 2.8, 3.5), TINTA) + P(el(s * 4.8 - 1, -17.6, 1.1), '#fff')).join(''))) };
    } },

    /* Victor: el c sin corona (con ella dirían «king») y con los cuernos más cortos. */
    'en-v': { h: ['zigzag', '#3a5be0', '#ffd23f', '#e23552'], i: [98, 78], pinta(id) {
      const c = '#e0334f', k = '#3a56de';
      return { cola: forma(tubo([[186, 146, 3], [178, 160, 8], [156, 168, 14], [128, 164, 20]]), c, { g: '#c4234a' }) +
          G('d-capa', forma('M74 106C52 124 30 150 16 182C28 188 38 180 46 186C56 190 62 182 72 186C84 190 100 186 108 176L124 112Z', k, { g: '#2b3fb8', sx: 5, sy: 6 })) + pie(82, c) + pie(122, c),
        cuerpo: forma(torso(101, 37), c, { g: '#c4234a', claro: [[el(104, 152, 26, 29), '#ffe0c9']] }) + letra(id, 104, 153, 38) +
          forma('M66 112C72 100 130 100 138 112C140 122 130 126 124 122C118 130 108 130 103 124C97 131 86 130 82 123C74 127 64 122 66 112Z', '#fff', { sx: 3, sy: 5, s: 0.26 }) +
          brazo([[74, 130, 7.5], [62, 142, 6.5], [68, 154, 6]], c) + brazo([[132, 130, 7], [146, 138, 6.5], [150, 126, 6]], c, { clase: 'd-brazo d-brazo-d' }),
        cab: [94, 74, 1, 0, forma(tubo([[-30, -24, 9], [-43, -34, 7], [-47, -46, 3.4]]), '#ffe9c2', { sx: 3 }) + forma(tubo([[34, -28, 8], [43, -36, 6], [45, -45, 3.2]]), '#ffe9c2', { sx: 3 }) +
          forma(CAB.rex, c, { g: '#d42a4d', claro: [[MORRO.rex, '#ffe0c9']], dentro: motas([[-36, -10, 3.6], [-30, -22, 2.8], [-40, 4, 2.6], [-9, -36, 5.4, 3.8], [6, -40, 4, 2.8], [19, -35, 3.2, 2.4]], '#ff7d86') }) + ojos({ x: -8, y: -4, r: 15.5, x2: 31, y2: -6, iris: '#ffb01f' }) + sonrisa(8, 19, 62, 13, 7, hondo(c), 0.26) + nariz(57, 1, c, 2.6, 8) + colorete(-27, 16, 7, '#ff9aa0', 0.75)] };
    } },
  };

  /* ---------- Montaje ---------- */
  const SIGNO = 'M-11 -13C-11 -25 12 -26 12 -12C12 -2 0 -2 0 10M0 24h.01';
  J.dino = (id, { silueta = false, animado = false, clase = '' } = {}) => {
    const D = DINOS[J.fig(id)] || DINOS.a;
    sil = silueta;
    const p = D.pinta(id), [cx, cy, ck, cr, cara] = p.cab;
    let todo = G('d-cola', p.cola || '') + G('d-cuerpo', p.cuerpo) + pon(cx, cy, ck, cr, G('d-cab', cara, [-4, 32])) + G('d-sobre', p.sobre || '');
    const piso = suelo(p.suelo || 62);
    sil = false;
    const cl = `dino${animado ? ' dino-vivo' : ''}${silueta ? ' dino-sil' : ''}${clase ? ' ' + clase : ''}`;
    let dentro;
    if (silueta) {
      const k = nuevoId();
      todo = todo.replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#fff"').replace(/ opacity="[^"]*"/g, '');
      dentro = `<mask id="${k}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240">${todo}</mask>` +
        `<g class="d-todo"><rect x="-20" y="-20" width="240" height="240" mask="url(#${k})" style="fill:var(--sil,#0002)"/>` +
        `<path d="${SIGNO}" transform="translate(${D.i[0]} ${D.i[1]}) scale(1.25)" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sil-signo,#fff)"/></g>`;
    } else dentro = piso + G('d-todo', todo);
    return `<svg class="${cl}" viewBox="0 0 200 200" ${animado ? `style="--d:-${(cuenta * 0.37 % 4).toFixed(2)}s" ` : ''}role="img" aria-label="${silueta ? J.t('Dino misterioso') : J.L[id].dino}" overflow="visible">${dentro}</svg>`;
  };

  /* ---------- Huevos ---------- */
  const HUEVO = 'M80 8C112 8 143 62 143 112C143 154 115 182 80 182C45 182 17 154 17 112C17 62 48 8 80 8Z';
  const rejilla = f => [[80, 26], [48, 52], [106, 50], [76, 74], [32, 92], [122, 88], [56, 112], [98, 106], [30, 132], [132, 128], [78, 142], [50, 160], [108, 160]].map(([x, y], i) => f(x, y, i)).join('');
  const onda = (y, a, k, w) => linea(`M0 ${y}q10 ${-a} 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0`, k, w);
  const zig = (y, a, k, w) => linea(`M0 ${y}l${[0, 1, 2, 3, 4, 5].map(() => `14 ${-a}l14 ${a}`).join('l')}`, k, w);
  const ronda = (y, r, k, n = 8) => Array.from({ length: n + 1 }, (_, i) => P(el(n1(i * 160 / n), y, r), k)).join('');
  const MANZANA = 'M0 -7C4 -11 13 -10 13 0C13 8 7 13 0 12C-7 13 -13 8 -13 0C-13 -10 -4 -11 0 -7Z';
  /* b y c: segundo y tercer color del huevo. */
  const PINTAS = {
    alas: (b, c) => P('M-4 86V-6H164V86L143 70L122 88L101 70L80 88L59 70L38 88L17 70Z', b) + linea('M0 128Q80 146 160 128', c, 22) + linea('M40 122V146M56 126V150M104 126V150M120 122V146', '#fff', 5),
    estrellas: (b, c) => rejilla((x, y, i) => P(estrella(x, y, i % 3 ? 11 : 16, -90 + i * 17), i % 4 === 1 ? c : b)),
    olas: (b, c) => P('M0 0H160V60q-10 12 -20 0t-20 0t-20 0t-20 0t-20 0t-20 0t-20 0t-20 0Z', b) + motas([[60, 30, 3], [84, 22, 3], [96, 42, 3], [44, 50, 3], [72, 48, 3], [116, 52, 3]], '#f2b94a') + onda(94, 14, '#fff', 6) + onda(122, 14, c, 8) + onda(150, 14, '#fff', 6),
    aros: (b, c) => rejilla((x, y, i) => (i % 2 ? linea(el(x, y, 9), b, 6) : P(el(x, y, 7), c))),
    arcoiris: (b, c) => ['#ff5d7d', '#ff9f33', '#ffe14d', '#62dc85', '#4cc3ff', '#a874ff'].map((k, i) => ronda(70 + i * 11, 13, k, 7) + P(`M0 ${70 + i * 11}H160V${92 + i * 11}H0Z`, k)).join('') + ronda(138, 13, '#ffd1e8', 7) + P('M0 138H160V200H0Z', '#ffd1e8') + P(estrella(80, 34, 13), b),
    manzanas: (b, c) => zig(38, 14, '#ff9838', 8) + zig(174, 14, '#ff9838', 8) + [[48, 78], [96, 72], [30, 116], [74, 114], [120, 112], [54, 150], [100, 150]].map(([x, y]) => pon(x, y, 1, 0, P(MANZANA, b) + linea('M0 -8V-13', c, 2.6) + P('M1 -11C4 -18 11 -18 13 -16C11 -10 6 -9 1 -11Z', '#5ed04b'))).join(''),
    lunares: (b, c) => P('M0 70Q80 96 160 70V126Q80 152 0 126Z', b) + motas([[30, 98, 7], [56, 114, 7], [84, 100, 7], [110, 116, 7], [134, 96, 7]], '#fff') + rejilla((x, y, i) => (y < 62 || y > 150 ? P(el(x, y, 7), c) : '')),
    sandia: (b, c) => linea('M44 -10C28 40 44 80 30 120S36 170 30 200M80 -10C70 40 90 80 78 120S86 170 80 200M116 -10C130 40 116 80 130 120S124 170 130 200', b, 14) + P('M0 128Q80 156 160 128V200H0Z', c) + linea('M0 128Q80 156 160 128', '#eaffd0', 8) + motas([[44, 158, 3, 5], [68, 166, 3, 5], [92, 166, 3, 5], [116, 158, 3, 5]], '#5a1f33'),
    lunas: (b, c) => rejilla((x, y, i) => (i % 2 ? P(estrella(x, y, 8), c) : pon(x, y, 1, -20, P('M4 -13A13 13 0 1 0 12 7A11 11 0 0 1 4 -13Z', b)))),
    tigre: (b, c) => P('M36 200C50 150 110 150 124 200Z', c) + [48, 74, 100, 126].map((y, i) => P(`M0 ${y - 8}Q${44 + (i % 2) * 14} ${y - 4} ${50 + (i % 2) * 14} ${y + 6}Q30 ${y + 8} 0 ${y + 10}ZM160 ${y - 2}Q${120 - (i % 2) * 14} ${y} ${106 - (i % 2) * 12} ${y + 12}Q130 ${y + 14} 160 ${y + 16}Z`, b)).join('') + P('M68 0L78 44L90 0Z', b),
    donut: (b, c) => P('M0 104V200H160V104Z', b) + P('M0 0H160V104C156 122 142 120 138 108C134 94 122 100 120 114C117 134 98 132 96 112C94 100 82 100 80 110C77 124 62 122 60 108C57 96 46 100 44 118C41 136 24 132 22 112C18 100 4 104 0 112Z', '#ff8fc6') + [[60, 34, 30], [92, 30, -40], [78, 54, 10], [46, 66, 60], [108, 60, 80], [70, 82, -30], [112, 88, 20], [36, 92, -60], [94, 80, 50]].map(([x, y, a], i) => pon(x, y, 1, a, linea('M-5 0H5', [c, '#fff', '#8a5cff', '#6be3ff'][i % 4], 6))).join('') + motas([[60, 150, 6], [100, 156, 8], [128, 138, 5], [36, 144, 5]], '#2276db'),
    nubes: (b, c) => [[56, 48, 1], [110, 78, 0.9], [40, 104, 0.9], [92, 132, 1.15], [40, 156, 0.8]].map(([x, y, k]) => pon(x, y, k, 0, P('M-24 10C-34 10 -34 -6 -22 -6C-20 -20 0 -20 4 -10C12 -18 26 -10 22 0C32 2 30 12 22 12H-22Z', b))).join('') + motas([[92, 34, 9], [66, 82, 7], [130, 116, 8], [70, 170, 7]], c),
    flores: (b, c) => [[78, 34, 1], [44, 70, 1.1], [112, 72, 1], [76, 106, 1.25], [30, 124, 0.9], [130, 122, 1], [54, 154, 1], [104, 156, 1.1]].map(([x, y, k], i) => pon(x, y, k, i * 20, P(bultos(0, 0, 9, 5, 1.12), i % 2 ? '#ffb0d8' : b) + P(el(0, 0, 5), c))).join(''),
    robot: (b, c) => P('M0 74H160V124H0Z', '#273264') + linea('M36 100H52L60 86L72 114L82 92L88 100H126', c, 5) + linea('M0 72H160M0 126H160', '#8fa3cc', 5) + P('M0 156H160V200H0Z', b) + motas([[34, 62, 4], [80, 62, 4], [126, 62, 4], [34, 140, 4], [80, 140, 4], [126, 140, 4]], '#6f84b8') + P(el(80, 34, 10), b) + P(el(77, 31, 4), '#ffb0a8'),
    coronas: (b, c) => P('M0 128V84L16 100L32 66L48 100L64 66L80 100L96 66L112 100L128 66L144 100L160 84V128Z', b) + motas([[32, 112, 6], [80, 112, 6], [128, 112, 6]], c) + motas([[56, 113, 4], [104, 113, 4]], '#25c9b5') + ronda(150, 12, '#fff', 7) + P('M0 150H160V200H0Z', '#fff') + motas([[40, 164, 2.4, 4], [66, 170, 2.4, 4], [94, 170, 2.4, 4], [120, 164, 2.4, 4]], TINTA) + motas([[62, 38, 4], [96, 40, 4], [80, 54, 4]], '#ff8d96'),
    plumas: (b, c) => [0, 1, 2, 3, 4, 5].map(j => { const y = 180 - j * 27; return Array.from({ length: 7 }, (_, i) => P(`M${i * 27 - (j % 2) * 13.5 - 14} ${y - 34}h28v22a14 16 0 0 1 -28 0Z`, ['#1f86a8', b, '#35a5c6', '#1f86a8', c, '#35a5c6'][j])).join(''); }).join(''),
    globos: (b, c) => [[50, 52, b], [104, 44, c], [80, 88, '#5fe0c8'], [36, 110, '#ff9f33'], [124, 104, b], [66, 142, c], [108, 146, '#ff9f33']].map(([x, y, k]) => linea(`M${x} ${y + 14}q-5 8 1 16`, '#fff', 2.4) + P(`M${x} ${y + 17}C${x - 12} ${y + 10} ${x - 15} ${y + 2} ${x - 15} ${y - 4}a15 15 0 0 1 30 0C${x + 15} ${y + 2} ${x + 12} ${y + 10} ${x} ${y + 17}Z`, k) + P(el(x - 6, y - 7, 2.6, 4.4, 25), '#fff')).join(''),
    confeti: (b, c) => rejilla((x, y, i) => (i % 3 ? P(el(x, y, i % 2 ? 9 : 6), i % 2 ? b : c) : pon(x, y, 1, i * 40, linea('M-6 0H6', i % 2 ? c : b, 7)))),
    jirafa: b => rejilla((x, y, i) => P(radial(x, y, 6, a => 15 * (1 + 0.14 * Math.sin(a * 2 + i * 2)), 0.92), b)) + motas([[60, 84, 4], [104, 74, 4], [110, 132, 4], [54, 136, 4]], b),
    pina: (b, c) => linea([-120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map(x => `M${x} 0L${x + 130} 190M${x + 130} 0L${x} 190`).join(''), b, 5) + rejilla((x, y) => P(el(x, y, 2.6), '#b8641a')) + [[44, 12, 36], [116, 12, -36], [62, 6, 14], [98, 6, -14], [80, 4, 0]].map(([x, y, a], i) => pon(x, y, 1, a, P('M-13 -10C-16 20 -8 42 0 52C8 42 16 20 13 -10Z', i % 2 ? '#2f9f43' : c))).join(''),
    vaca: (b, c) => P('M0 150Q80 176 160 150V200H0Z', c) + [[50, 50, 20], [116, 74, 19], [40, 112, 17], [92, 122, 21], [84, 20, 11], [130, 130, 10]].map(([x, y, a], i) => P(radial(x, y, 7, t => a * (1 + 0.2 * Math.sin(t * 3 + i))), b)).join(''),
    queso: (b, c) => rejilla((x, y, i) => { const k = [13, 8, 11, 6][i % 4]; return P(el(x, y, k, k * 1.1), b) + P(el(x + k * 0.18, y + k * 0.2, k * 0.78, k * 0.84), '#d6841a'); }) + P('M0 172Q80 190 160 172V200H0Z', c),
    zigzag: (b, c) => zig(58, 22, b, 11) + zig(84, 22, '#8a2bd0', 11) + zig(110, 22, b, 11) + zig(136, 22, c, 11) + zig(162, 22, b, 11),
    espiral: (b, c) => [[54, 60, 1], [108, 76, 1.15], [56, 122, 1.25], [112, 138, 1]].map(([x, y, k], i) => pon(x, y, k, i * 80, linea('M0 0C3 -5 9 0 6 6C2 13 -9 11 -11 2C-13 -9 -2 -17 8 -14C16 -12 20 -4 18 4', i % 2 ? c : b, 6))).join('') + motas([[82, 28, 5], [30, 92, 5], [134, 106, 5], [84, 98, 5], [82, 164, 6], [36, 150, 4]], b),
    karate: (b, c) => P('M0 88H160V200H0Z', c) + linea('M80 94L64 60M80 94L96 60', '#fff', 14) + P(el(80, 40, 14), b) + P('M0 116Q80 132 160 116V136Q80 152 0 136Z', TINTA) + linea('M78 138L62 166M84 138L100 164', TINTA, 11) + P(el(81, 134, 11, 9), '#46306b'),
    huesos: (b, c) => [[56, 48, 30], [112, 70, -40], [48, 100, -20], [98, 122, 25], [52, 154, 50], [122, 158, -60]].map(([x, y, a]) => pon(x, y, 1, a, linea('M-12 0H12', b, 7) + motas([[-15, -4, 5], [-15, 4, 5], [15, -4, 5], [15, 4, 5]], b))).join('') + motas([[86, 26, 4], [82, 82, 4], [30, 130, 4], [90, 160, 4], [134, 112, 4]], c),
    wifi: (b, c) => P('M0 0H160V26Q80 60 0 26Z', b) + [0, 1, 2, 3].map(i => linea(`M${80 - 14 - i * 15} ${130 - i * 14}A${20 + i * 21} ${20 + i * 21} 0 0 1 ${80 + 14 + i * 15} ${130 - i * 14}`, [c, b, c, b][i], 10)).join('') + P(el(80, 144, 9), b),
  };
  const DIENTES = [[0, 104], [18, 94], [34, 112], [50, 96], [66, 114], [82, 98], [98, 114], [114, 97], [130, 112], [146, 95], [160, 104]];
  J.huevo = (id, fase = 0) => {
    const D = DINOS[J.fig(id)] || DINOS.a, [pat, a, b, c] = J.huevoDino?.[id] || D.h, k = nuevoId();
    const cascara = forma(HUEVO, a, { sx: 11, sy: 10, lx: 4, ly: 4, s: 0.34, l: 0.5, dentro: PINTAS[pat](b, c) }) + P(el(55, 48, 8, 15, 28), '#fff', 'opacity=".55"');
    const osc = aLch(a)[1] < 0.03 ? TINTA : hondo(a), borde = DIENTES.map(q => q.join(' ')).join('L');
    const raya = (d, w = 4) => linea(d, '#fff', w + 2.4, 'opacity=".75" transform="translate(1.6 1.8)"') + linea(d, osc, w);
    let dentro;
    if (fase >= 3) {
      const mitad = (z, s) => `<clipPath id="${k}${z}"><path d="${z === 'b' ? `M${borde}V200H0Z` : `M${borde}V-10H0Z`}"/></clipPath><g clip-path="url(#${k}${z})">${s}${linea('M' + borde, '#fff', 7)}</g>`;
      const canto = `<clipPath id="${k}h"><path d="${HUEVO}"/></clipPath>`;
      const pieza = z => mitad(z, cascara.replace(/dn\d+(?=[g")])/g, m => m + z)).replace(/<path d="M0 104[^>]*stroke="#fff"[^>]*\/>/, m => `<g clip-path="url(#${k}h)">${m}</g>`);
      dentro = canto + `<ellipse cx="86" cy="183" rx="70" ry="6" fill="${TINTA}" opacity=".13"/>` +
        G('h-tapa', `<g transform="translate(150 168) rotate(124) scale(.5) translate(-80 -60)">${pieza('t')}</g>`) + G('h-base', pieza('b')) +
        det([[14, 180, 20], [28, 186, 70], [104, 187, -20]].map(([x, y, g]) => pon(x, y, 1, g, P('M-6 3L0 -6L6 4Z', luz(a)))).join(''));
    } else {
      const enHuevo = s => `<clipPath id="${k}"><path d="${HUEVO}"/></clipPath><g clip-path="url(#${k})">${s}</g>`;
      const g2 = 'M44 66L60 58L74 66L90 54L108 62L116 78L108 92L114 106L94 102L78 112L64 102L48 106L52 88L42 80Z';
      dentro = `<ellipse cx="80" cy="183" rx="52" ry="6" fill="${TINTA}" opacity=".13"/>` + cascara +
        (fase === 1 ? raya('M92 20L84 38L100 50L88 66L102 78L96 92') + raya('M100 50L114 54L120 66', 3.4) : '') +
        (fase === 2 ? enHuevo(raya('M74 66L66 44L78 32L72 4') + raya('M108 62L122 50L118 38') + raya('M48 106L34 118L40 134L12 146') + raya('M94 102L104 122L92 138L104 156L98 190') + raya('M112 88L130 96L150 88')) +
          linea(g2, '#fff', 7) + P(g2, '#38194f') + ojo(96, 82, 11.5, { iris: b, mx: 0.05 }) + ojo(67, 82, 12.5, { iris: b, mx: 0.05 }) : '');
    }
    return `<svg class="huevo huevo-f${fase}" viewBox="0 0 160 190" role="img" aria-label="${J.t('Huevo de dino')}" overflow="visible">${G('h-todo', dentro)}</svg>`;
  };

  /* ---------- Rayos, estrellas y confeti ---------- */
  const rayos = (x, y, r, n, k, abre = 360, giro = 0, an = 0.5) => Array.from({ length: n }, (_, i) => {
    const p = abre === 360 ? 360 / n : abre / n, a = (giro + i * p) * Math.PI / 180, b = a + p * an * Math.PI / 180;
    return P(`M${x} ${y}L${n1(x + r * Math.cos(a))} ${n1(y + r * Math.sin(a))}L${n1(x + r * Math.cos(b))} ${n1(y + r * Math.sin(b))}Z`, k);
  }).join('');
  const papelitos = lista => lista.map(([x, y, a, k], i) => pon(x, y, 1, a, i % 3 ? P('M-4 -3Q0 -5 4 -3L4 3Q0 1 -4 3Z', k) : P(el(0, 0, 3.6), k))).join('');

  /* ---------- Regalo: una caja con cara que se abre de la risa ---------- */
  J.regalo = (fase = 0) => {
    const k = nuevoId(), r = '#ff6b4a', v = '#7a4dff';
    const luzCaja = `<radialGradient id="${k}" cx="100" cy="98" r="100" gradientUnits="userSpaceOnUse"><stop stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd84a"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>`;
    const lazo = forma('M0 0C-10 -26 -46 -34 -48 -14C-50 4 -20 8 0 0Z', ORO, { g: '#ffb52a', sx: 3, sy: 5, dentro: P('M-6 -4C-16 -18 -34 -22 -36 -13C-37 -4 -18 -2 -6 -4Z', '#f0981a') }) + forma('M0 0C10 -26 46 -34 48 -14C50 4 20 8 0 0Z', ORO, { g: '#ffb52a', sx: 3, sy: 5, dentro: P('M6 -4C16 -18 34 -22 36 -13C37 -4 18 -2 6 -4Z', '#f0981a') }) +
      forma('M-10 -10Q0 -14 10 -10Q14 0 10 9Q0 13 -10 9Q-14 0 -10 -10Z', '#ffe06a', { g: ORO, sx: 3, sy: 4 });
    const tapa = forma('M24 72Q24 62 34 62H166Q176 62 176 72V88Q176 98 166 98H34Q24 98 24 88Z', v, { g: '#6a3df0', sx: 5, sy: 7, claro: [['M86 50H114V110H86Z', ORO]], dentro: motas([[44, 80, 4.5], [66, 80, 4.5], [134, 80, 4.5], [156, 80, 4.5]], '#b9a0ff') }) + pon(100, 60, 1, 0, lazo);
    const cara = fase === 0
      ? linea('M60 131q9 -12 18 0M122 131q9 -12 18 0', TINTA, 5) + linea('M85 141Q100 158 115 141', TINTA, 5)
      : ojo(131, 128, fase === 1 ? 13 : 12, { iris: '#ff8a1f', mx: 0, my: -0.16 }) + ojo(69, 128, fase === 1 ? 13 : 12, { iris: '#ff8a1f', mx: 0, my: -0.16 }) + (fase === 1 ? P(el(100, 148, 7, 8.5), '#7c1b3f') + P(el(100, 152.5, 4.5, 3.5), '#ff7189') : boca(80, 138, 120, 138, 19));
    const caja = forma('M34 92H166V172Q166 186 152 186H48Q34 186 34 172Z', r, { g: '#ff5247', sx: 9, sy: 7, dentro: P('M34 88H166V104Q100 112 34 104Z', '#d8323f', 'opacity=".5"') + P('M86 80H114V118Q100 126 86 118Z', ORO) + P('M86 80H114V107.5Q100 109 86 107.5Z', '#ffab2e') }) + cara + colorete(50, 146, 8, '#ffb09a', 0.95) + colorete(150, 146, 8, '#ffb09a', 0.95);
    const suelta = '<ellipse cx="100" cy="186" rx="76" ry="7" fill="' + TINTA + '" opacity=".13"/>';
    const boquete = forma(el(100, 93, 66, 9), '#5a1f6b', { s: 0, l: 0, dentro: P(el(100, 97, 56, 7), '#ffe37a') });
    let s;
    if (fase === 0) s = suelta + caja + G('r-tapa', tapa);
    else if (fase === 1) s = suelta + luzCaja + G('r-rayos', rayos(100, 96, 98, 9, `url(#${k})`, 190, 172)) + caja + boquete + `<g transform="translate(0 -20) rotate(-9 100 80)">${G('r-tapa', tapa)}</g>`;
    else s = suelta + luzCaja + G('r-rayos', rayos(100, 96, 112, 11, `url(#${k})`, 200, 170)) + `<g transform="translate(-32 2) rotate(-50 60 80) scale(.8)">${G('r-tapa', tapa)}</g>` + caja + boquete +
      G('r-fiesta', P(estrella(128, 44, 15, -80), ORO) + P(estrella(98, 66, 9, -100), '#fff3b0') + P(estrella(164, 70, 10, -70), '#ff8fc6') + papelitos([[110, 22, 20, '#19c3b1'], [146, 26, -30, r], [180, 44, 40, v], [82, 40, 70, r], [150, 58, 10, '#19c3b1'], [186, 82, -20, ORO], [116, 74, 50, v], [94, 12, 10, ORO]]));
    return `<svg class="regalo regalo-f${fase}" viewBox="0 0 200 200" role="img" aria-label="${J.t('Regalo')}" overflow="visible">${G('r-todo', s)}</svg>`;
  };

  /* ---------- Trofeos: uno por mundo ---------- */
  const peana = (c, c2) => `<ellipse cx="80" cy="152" rx="50" ry="5" fill="${TINTA}" opacity=".13"/>` +
    forma('M46 126H114Q118 126 118 130V138H42V130Q42 126 46 126Z', c, { sx: 5, sy: 3 }) + forma('M38 136H122Q128 136 128 142V148Q128 152 124 152H36Q32 152 32 148V142Q32 136 38 136Z', c2, { sx: 6, sy: 4 }) + P(estrella(80, 141, 11), ORO);
  const TROFEOS = [
    /* Selva: copa de oro abrazada por lianas y hojas. */
    () => {
      const h = (x, y, a, k = '#3fc552', e = 1) => pon(x, y, e, a, forma('M0 4C-12 -4 -13 -20 0 -32C13 -20 12 -4 0 4Z', k, { sx: 4, sy: 2, dentro: linea('M0 2V-24', '#23893c', 2.4) }));
      return h(44, 62, -58, '#2fae4a', 1.05) + h(116, 62, 58, '#2fae4a', 1.05) + linea('M50 44C14 38 16 92 62 92M110 44C146 38 144 92 98 92', '#2b9c45', 8) + linea('M50 43C16 38 18 90 60 90', '#6fdc6a', 2.6) +
        peana('#8a5530', '#6e3f22') + forma('M70 98H90L94 128H66Z', '#ffb52a', { sx: 5, sy: 2 }) + forma('M44 34H116C118 74 104 106 80 106C56 106 42 74 44 34Z', ORO, { g: '#ffb01f', sx: 9, sy: 8, lx: 4 }) +
        forma(el(80, 34, 37, 8), '#ffe98a', { s: 0, l: 0, dentro: P(el(80, 36, 31, 5.5), '#d98a14') }) + h(66, 32, -26, '#3fc552', 0.95) + h(94, 32, 24, '#3fc552', 0.95) + h(80, 32, 0, '#6fdc6a', 1.05) +
        forma(bultos(80, 68, 9.5, 5, 1.15, 1, -1.57), '#ff5b8a', { sx: 3, sy: 3 }) + P(el(80, 68, 6), ORO) + h(20, 72, -80, '#5ed04b', 0.62) + h(140, 72, 80, '#5ed04b', 0.62);
    },
    /* Playa: concha gigante con perla y estrella de mar. */
    () => {
      const gajo = (a, k) => pon(80, 104, 1, a, forma('M-6 0C-16 -40 -16 -62 0 -72C16 -62 16 -40 6 0Z', k, { sx: 3, sy: 1, ly: 4 }));
      return peana('#ffe0a0', '#f5c069') + gajo(-62, '#ff7d6e') + gajo(62, '#ff7d6e') + gajo(-41, '#ff9a80') + gajo(41, '#ff9a80') + gajo(-20, '#ffb59a') + gajo(20, '#ffb59a') + gajo(0, '#ffd0b8') +
        forma('M50 100C58 90 102 90 110 100L104 116Q80 124 56 116Z', '#ff7d6e', { sx: 4, sy: 5 }) + forma(el(80, 98, 15), '#ffffff', { g: '#dff3ff', sx: 5, sy: 5, s: 0.25, l: 0 }) + P(el(75, 92, 3.6, 4.6, 30), '#fff') +
        forma('M34 128C36 112 50 108 56 116C62 108 74 110 78 118C84 108 98 108 102 117C110 108 124 112 126 128Z', '#22c7d6', { g: '#149fd0', sx: 4, sy: 5 }) + linea('M46 119q5 -4 9 1M70 118q4 -4 8 2M96 117q5 -3 8 2', '#c9f7ff', 3) + pon(116, 108, 1, 14, forma(estrella(0, 0, 17, -90, 5, 0.5), '#ffb52a', { g: '#ff8a2e', sx: 3, sy: 3 }) + motas([[0, 0, 2], [0, -8, 1.6], [7, -2, 1.6], [-7, -2, 1.6]], '#ffe7a6'));
    },
    /* Volcán de caramelo: glaseado, lava de fresa y piruleta. */
    () => {
      const pir = (x, y, r, k, k2) => linea(`M${x} ${y}L${80 + (x - 80) * 0.3} 66`, '#fff', 5) + forma(el(x, y, r), k, { sx: 3, sy: 4, dentro: linea(`M${x} ${y}c3 -5 9 0 6 6c-4 7 -15 5 -17 -4c-2 -11 9 -19 19 -16`, k2, 4.5) });
      return pir(48, 34, 17, '#ff5b8a', '#ffd0e0') + pir(114, 38, 15, '#19c3b1', '#c4fff4') + peana('#ff8fc6', '#e85fa8') +
        forma('M30 128C46 118 54 86 60 62Q80 52 100 62C106 86 114 118 130 128Z', '#9a5a3c', { g: '#7a3f2c', sx: 8, sy: 4, dentro: motas([[54, 112, 4], [104, 116, 5], [74, 120, 3.4]], '#c98a62') }) +
        forma('M56 66C54 52 106 52 104 66C107 78 112 84 108 90C104 96 98 92 97 84C94 78 90 82 91 92C92 108 80 110 79 96C78 86 72 84 71 92C70 100 60 100 60 90C60 82 54 78 56 66Z', '#ff4f7b', { g: '#ff6a3c', sx: 4, sy: 5 }) + forma(el(80, 60, 23, 7), '#ffd23f', { s: 0, l: 0, dentro: P(el(80, 62, 17, 4.5), '#fff0a0') }) +
        forma('M66 61C66 48 60 42 57 34C66 34 71 40 74 46C74 34 76 24 81 14C87 24 88 34 87 46C91 40 96 36 104 37C99 44 95 50 95 61Q80 66 66 61Z', '#ff9a3c', { g: '#ff4f7b', sx: 4, sy: 3, dentro: P('M73 62C73 54 71 50 70 45C75 48 77 52 78 56C78 46 79 38 81 32C84 40 84 48 83 56C85 52 88 48 92 46C89 52 89 56 89 62Z', '#ffe14d') }) + forma(el(92, 14, 5), '#ffd23f', { sx: 2, sy: 2 }) + forma(el(66, 14, 4.5), '#7a4dff', { sx: 2, sy: 2 }) +
        pon(38, 122, 1, -16, P('M-20 0L-10 -7V7ZM20 0L10 -7V7Z', '#ffb0d2') + forma(el(0, 0, 11), '#7a4dff', { sx: 3, sy: 3, dentro: linea('M-6 -10Q2 0 -6 10M4 -10Q12 0 4 10', '#c9b3ff', 3) }));
    },
    /* Montaña de hielo: cristales, nieve y estrella polar. */
    () => {
      const pico = (d, k, cara, k2) => forma(d, k, { s: 0, l: 0, dentro: P(cara, k2) });
      return pico('M28 128L48 74L74 128Z', '#7fd0ff', 'M48 74L56 100L48 128H80V70Z', '#4fb0f5') + pico('M88 128L114 68L134 128Z', '#7fd0ff', 'M114 68L110 98L120 128H140V60Z', '#4fb0f5') + pico('M42 128L80 40L116 128Z', '#b4eaff', 'M80 40L76 78L90 128H124V40Z', '#5fbcf8') + P('M80 40L76 78L62 128H42Z', '#e3f8ff') +
        forma('M80 38L98 82Q92 90 86 80Q82 92 75 82Q69 92 62 82Z', '#e6f4ff', { g: '#c9e4ff', sx: 6, sy: 3, s: 0.26, l: 0 }) + forma('M48 74L57 93Q52 98 48 91Q43 98 39 98Z', '#e6f4ff', { g: '#c9e4ff', s: 0.2, l: 0 }) + forma('M114 68L122 92Q117 97 112 89Q108 95 103 92Z', '#e6f4ff', { g: '#c9e4ff', s: 0.2, l: 0 }) +
        peana('#8fd6ff', '#4f8df0') + forma('M34 130C32 118 48 114 54 121C60 112 76 113 80 121C86 112 100 113 106 121C112 114 128 118 126 130Z', '#ffffff', { g: '#dceeff', sx: 3, sy: 4, s: 0.22, l: 0 }) + forma(estrella(80, 27, 21), ORO, { g: '#ffae1f', sx: 4, sy: 4 }) +
        linea('M26 44v16M19 48l14 8M33 48l-14 8M136 34v14M130 37.5l12 7M142 37.5l-12 7', '#8fd6ff', 3.4);
    },
    /* Luna de neón: luna, anillo y estrellas sobre la noche. */
    () => peana('#4a2fb0', '#2c1a78') + linea('M36 144H60M100 144H124', '#4ff0ff', 3.4) + forma('M68 104H92L98 128H62Z', '#4a2fb0', { sx: 5, sy: 2 }) + linea('M65 118H95', '#ff5fd2', 4) +
      linea('M26 84A62 17 -22 0 1 141 38', '#1a9fd0', 7) + forma('M92 14C58 10 34 34 38 66C42 96 72 112 100 102C113 97 121 88 124 78C104 86 82 76 78 56C75 40 81 24 92 14Z', '#ffe45c', { g: '#ff9f4a', sx: 7, sy: 7, lx: 4, ly: 4, dentro: motas([[54, 48, 6], [62, 78, 8, 7], [92, 94, 5, 4], [50, 66, 3.4]], '#f2a93a') }) +
      linea('M26 84A62 17 -22 0 0 141 38', '#4ff0ff', 7) + linea('M34 88A62 17 -22 0 0 138 47', '#d6fcff', 2.4) + forma(estrella(104, 46, 15, -70), '#ff5fd2', { g: '#c93df0', sx: 3, sy: 3 }) + P(estrella(122, 20, 8, -90), '#4ff0ff') + P(estrella(26, 30, 7, -90), '#ff8fe0') + motas([[136, 66, 3], [22, 58, 2.6], [104, 26, 2.6]], '#8a5cff'),
  ];
  J.trofeo = (n = 0) => `<svg class="trofeo trofeo-${n}" viewBox="0 0 160 160" role="img" aria-label="${J.t('Trofeo')}" overflow="visible">${G('t-todo', (TROFEOS[n] || TROFEOS[0])())}</svg>`;

  /* ---------- Movimiento (solo transformaciones) ---------- */
  J.cssDinos = `
:where(.dino,.huevo,.regalo,.trofeo){display:block;width:100%;height:auto;overflow:visible}
.dino g,.huevo g,.regalo g{transform-box:view-box}
.dino .d-ojo{transform-box:fill-box;transform-origin:50% 60%}
.dino .d-todo{transform-origin:50% 94%}
.dino-vivo .d-todo{animation:dino-respira 1.5s ease-in-out infinite alternate}
.dino-vivo .d-cab{animation:dino-cabecea 3s ease-in-out infinite alternate}
.dino-vivo .d-ojo{animation:dino-parpadea 4.2s linear infinite}
.dino-vivo .d-brazo{animation:dino-saluda 1.1s ease-in-out infinite alternate}
.dino-vivo .d-ala-i{animation:dino-saluda .8s ease-in-out infinite alternate}
.dino-vivo .d-brazo-d{animation-direction:alternate-reverse}
.dino-vivo .d-toca{animation:dino-saluda .32s ease-in-out infinite alternate}
.dino-vivo .d-toca-d{animation-direction:alternate-reverse}
.dino-vivo .d-globo,.dino-vivo .d-campana,.dino-vivo .d-capa{animation:dino-mece 1.7s ease-in-out infinite alternate}
.dino-vivo .d-yoyo{animation:dino-yoyo .8s cubic-bezier(.45,0,.55,1) infinite alternate}
.dino-vivo .d-hilo{animation:dino-hilo .8s cubic-bezier(.45,0,.55,1) infinite alternate}
.dino-vivo .d-luz{animation:dino-luz .8s steps(2,jump-none) infinite alternate}
.dino-vivo .d-todo,.dino-vivo .d-cab,.dino-vivo .d-ojo{animation-delay:var(--d,0s)}
.dino-salta .d-todo{animation:dino-salta .62s cubic-bezier(.3,0,.5,1) infinite}
.dino-salta .d-suelo{transform-origin:50% 94%;animation:dino-suelo .62s cubic-bezier(.3,0,.5,1) infinite}
.dino-salta .d-brazo,.dino-salta .d-ala-i{animation:dino-saluda .31s ease-in-out infinite alternate}
@keyframes dino-respira{from{transform:scale(1,1)}to{transform:scale(1.022,.968)}}
@keyframes dino-cabecea{from{transform:rotate(-1.6deg)}to{transform:rotate(2deg) translateY(1px)}}
@keyframes dino-parpadea{0%,93%,100%{transform:scaleY(1)}95.5%,97%{transform:scaleY(.06)}}
@keyframes dino-saluda{from{transform:rotate(-5deg)}to{transform:rotate(8deg)}}
@keyframes dino-mece{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
@keyframes dino-yoyo{from{transform:translateY(-20.9px) rotate(-200deg)}to{transform:none}}
@keyframes dino-hilo{from{transform:scaleY(.45)}to{transform:none}}
@keyframes dino-luz{from{transform:scale(1)}to{transform:scale(1.28)}}
@keyframes dino-salta{0%,100%{transform:scale(1.07,.9)}18%{transform:scale(.95,1.07)}50%{transform:translateY(-13%) scale(.98,1.03)}82%{transform:scale(.96,1.05)}}
@keyframes dino-suelo{0%,100%{transform:scale(1.05)}50%{transform:scale(.7)}}
.huevo .h-todo{transform-origin:50% 95%}
.huevo-tiembla .h-todo{animation:huevo-tiembla .7s ease-in-out infinite}
@keyframes huevo-tiembla{0%,100%{transform:rotate(0)}15%{transform:rotate(-7deg)}35%{transform:rotate(6deg)}55%{transform:rotate(-5deg)}75%{transform:rotate(3deg)}}
.regalo .r-todo{transform-origin:50% 93%}
.regalo .r-tapa,.regalo .r-rayos{transform-origin:50% 49%}
.regalo-f0 .r-todo{animation:dino-respira .9s ease-in-out infinite alternate}
.regalo-f1 .r-tapa{animation:regalo-tapa .28s ease-in-out infinite alternate}
.regalo-f1 .r-rayos,.regalo-f2 .r-rayos{animation:regalo-rayos 1s ease-in-out infinite alternate}
@keyframes regalo-tapa{from{transform:translateY(2px) rotate(-2deg)}to{transform:translateY(-5px) rotate(3deg)}}
@keyframes regalo-rayos{from{transform:scale(.94) rotate(-2deg)}to{transform:scale(1.05) rotate(2deg)}}
@media (prefers-reduced-motion:reduce){.dino *,.huevo *,.regalo *{animation:none!important}}
`;
  if (typeof document !== 'undefined') {
    const st = document.createElement('style');
    st.id = 'css-dinos'; st.textContent = J.cssDinos;
    document.head.appendChild(st);
  }
}
