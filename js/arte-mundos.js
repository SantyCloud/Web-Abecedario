/* Paisajes de los cinco mundos: capas de paralaje, pista de carreras y adornos del mapa.

   Cada mundo se dibuja sobre un cuadro de 1600 × 900. Cada capa es una franja de ese
   cuadro que se repite en horizontal sin costura: lo que asoma por el borde derecho
   vuelve a entrar por el izquierdo (x − 1600). La luz siempre viene de arriba a la izquierda. */
globalThis.J = globalThis.J || {};
{
  const ANCHO = 1600, ALTO = 900;
  const PISTA = 720;            // altura (en el cuadro) a la que apoyan los patines
  const TAU = Math.PI * 2;

  /* ───────────── Herramientas de dibujo ───────────── */

  const num = v => typeof v === 'number' ? String(Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.') : v;
  /* Plantilla que redondea los números: t`M${x} ${y}` */
  const t = (s, ...v) => s.reduce((a, c, i) => a + num(v[i - 1]) + c);

  const corto = v => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.');

  /* Azar con semilla: el paisaje sale siempre igual. */
  const azar = semilla => {
    let a = semilla * 7919 + 1;
    const f = () => {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    f.entre = (min, max) => min + f() * (max - min);
    f.uno = lista => lista[Math.floor(f() * lista.length)];
    return f;
  };

  /* Curva suave que pasa por todos los puntos. */
  const suave = (pts, cerrada = false) => {
    const n = pts.length, p = pts.map(q => q.map(v => Math.round(v * 10) / 10));
    const en = i => cerrada ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < (cerrada ? n : n - 1); i++) {
      const [a, b, c, e] = [en(i - 1), en(i), en(i + 1), en(i + 2)], dx = c[0] - b[0], dy = c[1] - b[1];
      d += (i ? 's' : t`c${(c[0] - a[0]) / 6} ${(c[1] - a[1]) / 6} `) + t`${dx - (e[0] - b[0]) / 6} ${dy - (e[1] - b[1]) / 6} ` + `${corto(dx)} ${corto(dy)}`;
    }
    return d + (cerrada ? 'Z' : '');
  };

  /* Polígono con las esquinas redondeadas. */
  const redondo = (pts, radio = 12) => {
    const n = pts.length;
    let d = '';
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rad = p[2] ?? radio;
      const hacia = q => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(rad, l / 2) / l;
        return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      };
      const e = hacia(a), s = hacia(b);
      d += (i ? 'L' : 'M') + t`${e[0]} ${e[1]}Q${p[0]} ${p[1]} ${s[0]} ${s[1]}`;
    });
    return d + 'Z';
  };

  /* Onda que empieza y acaba igual en 0 y en 1600. */
  const onda = (semilla, y, amp, frec = [1, 2, 3, 5]) => {
    const r = azar(semilla), f = frec.map((k, i) => [k, r() * TAU, 1 / (i + 1.2)]);
    const total = f.reduce((s, q) => s + q[2], 0);
    return x => y + amp * f.reduce((s, [k, fase, peso]) => s + Math.sin(TAU * k * x / ANCHO + fase) * peso, 0) / total;
  };
  const loma = (fn, abajo, paso = 100) => {
    const pts = [];
    for (let x = -paso; x <= ANCHO + paso; x += paso) pts.push([x, Math.round(fn(x))]);
    return suave(pts) + t`V${abajo}H${-paso}Z`;
  };

  /* Contorno a bultos (nubes, copas, arbustos): arcos entre puntos. */
  const bultos = (pts, hinchado = .56, cierre = 'Z', lado = 1) => {
    const p = pts.map(q => q.map(Math.round));
    return p.slice(1).reduce((d, b, i) => {
      const x = b[0] - p[i][0], y = b[1] - p[i][1], r = Math.ceil(Math.hypot(x, y) * hinchado);
      return d + `a${r} ${r} 0 0 ${lado} ${x} ${y}`;
    }, `M${p[0][0]} ${p[0][1]}`) + cierre;
  };
  /* Media elipse de bultos, apoyada en y = 0, con la base un poco redondeada. */
  const mata = (r, ancho, alto, n = 7, hinchado = .56) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (1 - i / n) + (i && i < n ? r.entre(-.1, .1) : 0), k = i && i < n ? r.entre(.9, 1.08) : 1;
      pts.push([Math.cos(a) * ancho / 2 * k, -Math.sin(a) * alto * k]);
    }
    const x = ancho * .44;
    return bultos(pts, hinchado, t`Q${ancho / 2} ${alto * .14} ${x} ${alto * .14}H${-x}Q${-ancho / 2} ${alto * .14} ${-ancho / 2} 0Z`);
  };
  /* Franja de bultos de lado a lado, sin costura. */
  const seto = (r, y, alto, paso, abajo) => {
    const n = Math.round(ANCHO / paso), xs = [], ys = [];
    for (let i = 0; i < n; i++) { xs.push((i + r.entre(-.28, .28)) * ANCHO / n); ys.push(y + r.entre(-alto, alto)); }
    const pts = [];
    for (let i = -1; i <= n + 1; i++) {
      const k = (i + n) % n, v = Math.floor(i / n);
      pts.push([xs[k] + v * ANCHO, ys[k]]);
    }
    return bultos(pts, .6, t`V${abajo}H${pts[0][0]}Z`);
  };

  /* Chorretones redondeados que cuelgan (nieve, caramelo). largo: [mín, máx] o función de x.
     Devuelve la forma y, aparte, los brillos de cada gota. */
  const chorreo = (r, x0, x1, techo, y, largo, paso) => {
    const n = Math.max(1, Math.round((x1 - x0) / paso)), w = [];
    for (let i = 0; i < n * 2; i++) w.push(i % 2 ? r.entre(.5, 1) : r.entre(.8, 1.5));
    const k = (x1 - x0) / w.reduce((a, b) => a + b, 0);
    let d = t`M${x0} ${techo}V${y}`, luz = '', x = x0;
    for (let i = 0; i < n; i++) {
      const a = w[i * 2] * k, h = w[i * 2 + 1] * k, l = typeof largo === 'function' ? largo(x + a / 2) * r.entre(.35, 1) : r.entre(largo[0], largo[1]);
      if (l + a > 26) luz += t`M${x + a * .3} ${y + Math.max(0, l * .35)}V${y + l}`;
      x += a + h;
      d += t`v${l}a${a / 2} ${a / 2} 0 0 0 ${a} 0v${-l}a${h / 2} ${Math.min(h / 2, y - techo - 2)} 0 0 1 ${h} 0`;
    }
    return { d: d + t`V${techo}Z`, luz };
  };
  /* Todo menos un círculo: sirve de sombra en media luna dentro de una bola. */
  const mediaLuna = (r, dx = -.16, dy = -.16, k = .96) => t`M${-2 * r} ${-2 * r}H${2 * r}V${2 * r}H${-2 * r}ZM${dx * r - k * r} ${dy * r}a${k * r} ${k * r} 0 1 0 ${2 * k * r} 0a${k * r} ${k * r} 0 1 0 ${-2 * k * r} 0Z`;
  const PAR = 'fill-rule="evenodd"';

  const junta = d => d.replace(/ -/g, '-');
  const P = (d, color, mas = '') => `<path d="${junta(d)}" fill="${color}"${mas && ' ' + mas}/>`;
  const R = (d, color, grosor, mas = '') => `<path d="${junta(d)}" fill="none" stroke="${color}" stroke-width="${num(grosor)}" stroke-linecap="round" stroke-linejoin="round"${mas && ' ' + mas}/>`;
  const E = (x, y, rx, ry, color, mas = '') => t`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"${mas && ' ' + mas}/>`;
  const C = (x, y, r, color, mas = '') => t`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${mas && ' ' + mas}/>`;
  const G = (dentro, mover, mas = '') => `<g${mover ? ` transform="${mover}"` : ''}${mas && ' ' + mas}>${dentro}</g>`;
  const op = v => `opacity="${num2(v)}"`;
  const num2 = v => String(Math.round(v * 100) / 100).replace(/^0\./, '.');

  /* Un lienzo guarda los degradados, recortes y piezas repetidas de un svg. */
  let serie = 0;
  const nuevoId = () => 'm' + (serie++).toString(36);
  class Lienzo {
    constructor() { this.defs = ''; this.cuerpo = ''; this.hechos = {}; }
    mas(...svg) { this.cuerpo += svg.join(''); return this; }
    paradas(colores) {
      return colores.map((c, i) => {
        const [color, pos = i / (colores.length - 1), alfa = 1] = [].concat(c);
        return `<stop offset="${num2(pos)}" stop-color="${color}"${alfa < 1 ? ` stop-opacity="${num2(alfa)}"` : ''}/>`;
      }).join('');
    }
    /* Degradado lineal. dir: 'v' de arriba abajo, 'h' de izquierda a derecha, 'd' en diagonal. */
    deg(colores, dir = 'v') {
      const clave = dir + JSON.stringify(colores);
      if (!this.hechos[clave]) {
        const id = nuevoId(), eje = { v: 'x2="0" y2="1"', h: 'x2="1" y2="0"', d: 'x2="1" y2="1"' }[dir];
        this.defs += `<linearGradient id="${id}" x1="0" y1="0" ${eje}>${this.paradas(colores)}</linearGradient>`;
        this.hechos[clave] = `url(#${id})`;
      }
      return this.hechos[clave];
    }
    rad(colores, cx = .5, cy = .5, r = .5) {
      const clave = JSON.stringify([colores, cx, cy, r]);
      if (!this.hechos[clave]) {
        const id = nuevoId();
        this.defs += `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${this.paradas(colores)}</radialGradient>`;
        this.hechos[clave] = `url(#${id})`;
      }
      return this.hechos[clave];
    }
    /* Forma con sus planos de luz y sombra recortados a ella. */
    forma(d, color, dentro = '') {
      if (!dentro) return P(d, color);
      const id = nuevoId();
      this.defs += `<clipPath id="${id}"><use href="#${id}f"/></clipPath>`;
      return `<path id="${id}f" d="${junta(d)}" fill="${color}"/><g clip-path="url(#${id})">${dentro}</g>`;
    }
    guarda(svg) { const id = nuevoId(); this.defs += `<g id="${id}">${svg}</g>`; return id; }
    /* Coloca una pieza guardada; si toca un borde, la repite al otro lado. */
    pon(id, x, y, esc = 1, giro = 0, { espejo = false, medio = 260, mas = '' } = {}) {
      const una = x => `<use href="#${id}" transform="` + t`translate(${x} ${y})` + (giro ? t` rotate(${giro})` : '') +
        (esc !== 1 || espejo ? ` scale(${espejo ? '-' + num2(esc) + ' ' + num2(esc) : num2(esc)})` : '') + `"${mas && ' ' + mas}/>`;
      const m = medio * esc;
      this.cuerpo += una(x) + (x - m < 0 ? una(x + ANCHO) : '') + (x + m > ANCHO ? una(x - ANCHO) : '');
      return this;
    }
    /* Dibujo suelto con el mismo cuidado de los bordes. */
    borde(svg, x0, x1) {
      this.cuerpo += svg + (x0 < 0 ? G(svg, `translate(${ANCHO} 0)`) : '') + (x1 > ANCHO ? G(svg, `translate(-${ANCHO} 0)`) : '');
      return this;
    }
    svg(x, y, w, h) {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">` +
        `<defs>${this.defs}</defs>` + (x || y ? G(this.cuerpo, `translate(${-x} ${-y})`) : this.cuerpo) + '</svg>';
    }
  }

  /* Convierte una franja [y0, y1] del cuadro en una capa. */
  const capa = (y0, y1, vel, pintar) => {
    /* se dibuja la primera vez que se pide: con el juego en 3D no hace falta, y al abrir se nota */
    let svg = ''; return { get svg() { if (!svg) { const z = new Lienzo(); pintar(z); svg = z.svg(0, y0, ANCHO, y1 - y0); } return svg; }, alto: (y1 - y0) / ALTO, base: (ALTO - y1) / ALTO, vel };
  };

  /* ───────────── Piezas que comparten varios mundos ───────────── */

  /* Hoja de helecho o de palmera: tallo curvo con hojitas a los dos lados.
     Las de arriba llevan la luz y las de abajo la sombra. */
  const fronda = (z, { a, b, n = 12, largo = 50, gordo = .3, caida = 0, luz, sombra, tallo, desde = .1, grosor = 5 }) => {
    let arriba = '', abajo = '';
    for (let i = 0; i <= n; i++) {
      const k = desde + (1 - desde) * i / n, u = 1 - k;
      const x = 2 * u * k * a[0] + k * k * b[0], y = 2 * u * k * a[1] + k * k * b[1];
      const ang = Math.atan2(u * a[1] + k * (b[1] - a[1]), u * a[0] + k * (b[0] - a[0]));
      const l = largo * Math.pow(Math.sin(Math.PI * (.2 + .74 * k)), .8);
      for (const lado of i === n ? [0] : [-1, 1]) {
        let g = ang + lado * (1.2 - .55 * k);
        if (caida) g += Math.sin(Math.PI / 2 - g) * caida * (lado ? 1 : .5);
        const c = Math.cos(g), s = Math.sin(g), w = l * gordo;
        const p = c * l * .45, q = s * l * .45, e = Math.round;
        const d = t`M${x} ${y}q${e(p - s * w)} ${e(q + c * w)} ${e(c * l)} ${e(s * l)}q${e(p + s * w - c * l)} ${e(q - c * w - s * l)} ${-e(c * l)} ${-e(s * l)}`.replace(/ -/g, '-');
        if (lado * Math.cos(ang) < 0 || !lado) arriba += d; else abajo += d;
      }
    }
    return P(abajo, sombra) + P(arriba, luz) + R(t`M0 0Q${a[0]} ${a[1]} ${b[0]} ${b[1]}`, tallo, grosor);
  };

  /* Hoja sencilla de dos tonos, de (0,0) hacia arriba. */
  const hoja = (l, w, luz, sombra, nervio) =>
    P(t`M0 0C${-w} ${-l * .25} ${-w * .9} ${-l * .72} 0 ${-l}Q${w * .12} ${-l * .5} 0 0`, luz) +
    P(t`M0 0C${w} ${-l * .25} ${w * .9} ${-l * .72} 0 ${-l}Q${-w * .12} ${-l * .5} 0 0`, sombra) +
    (nervio ? R(t`M0 0V${-l * .86}`, nervio, Math.max(2, w * .07)) : '');

  const flor = (z, petalo, claro, centro, n = 5, r = 16) => {
    let s = '';
    for (let i = 0; i < n; i++) s += t`<ellipse cx="0" cy="${-r}" rx="${r * .72}" ry="${r}" fill="${i % 2 ? petalo : claro}" transform="rotate(${360 / n * i})"/>`;
    return s + C(0, 0, r * .55, centro);
  };

  /* Nube de base plana con sombra por debajo. */
  const nube = (z, r, w, h, claro, sombra, n = 6) => {
    const d = mata(r, w, h, n, .62);
    return z.forma(d, sombra, G(P(mata(r, w * .96, h * .9, n, .62), claro), t`translate(${-w * .035} ${-h * .17})`));
  };

  /* Burbuja o esfera de cristal. */
  const burbuja = (z, r, borde = '#ffffff', tinte = '#c8f6ff') =>
    C(0, 0, r, z.rad([[tinte, 0, .08], [tinte, .7, .16], [borde, .94, .6], [borde, 1, .85]])) +
    P(t`M${-r * .74} ${-r * .12}A${r * .75} ${r * .75} 0 0 1 ${-r * .1} ${-r * .74}Q${-r * .5} ${-r * .55} ${-r * .74} ${-r * .12}`, '#fff', op(.9)) +
    C(r * .5, r * .5, r * .1, '#fff', op(.8));

  /* Flechas de velocidad pintadas en la pista, vistas de lado. */
  const flechas = (color, n = 3, w = 24, paso = 40, y0 = 708, y1 = 734) => {
    let d = '';
    const m = (y0 + y1) / 2, h = (y1 - y0) / 2;
    for (let i = 0; i < n; i++) d += t`M${i * paso - 8} ${y0}h${w}l${h * 1.1} ${h}l${-h * 1.1} ${h}h${-w}l${h * 1.1} ${-h}Z`;
    return P(d, color);
  };

  /* Grupo de cristales de tres caras. Cada uno: [x, ancho, alto, giro]. */
  const cristales = (lista, [luz, base, sombra, filo]) => lista.map(([x, w, h, g]) => G(
    P(t`M${-w / 2} 0V${-h * .74}L${-w * .1} ${-h}L${-w * .12} 0Z`, luz) + P(t`M${-w * .14} 0V${-h * .72}L${-w * .1} ${-h}L${w * .24} ${-h * .7}V0Z`, base) +
    P(t`M${w * .22} 0V${-h * .7}L${-w * .1} ${-h}L${w / 2} ${-h * .8}V0Z`, sombra) + P(t`M${-w / 2} ${-h * .74}L${-w * .1} ${-h}L${-w * .14} ${-h * .7}Z`, filo), t`translate(${x} 0) rotate(${g})`)).join('');

  J.escena = [];
  const adornos = [];

  /* ═════════════ 0 · SELVA DESPIERTA: amanece entre helechos, cascadas y huesos dormidos ═════════════ */
  {
    const verde = {
      hondo: ['#1c8a72', '#0d6158', '#2fa882'], medio: ['#2fb37c', '#178a6c', '#7fd98a'], vivo: ['#79d267', '#2fa56b', '#c3f08a'],
      niebla: ['#8fd6ae', '#6cc3a2', '#b4e6bd'],
    };
    const helecho = (z, [luz, sombra, tallo], [luz2, sombra2, tallo2] = [luz, sombra, tallo]) => {
      const atras = z.guarda(fronda(z, { a: [30, -120], b: [165, -128], n: 9, largo: 64, gordo: .32, luz: luz2, sombra: sombra2, tallo: tallo2 }));
      const delante = z.guarda(fronda(z, { a: [50, -92], b: [178, -52], n: 9, largo: 62, gordo: .33, luz, sombra, tallo }));
      const usa = (id, giro, esc, espejo) => `<use href="#${id}" transform="rotate(${giro}) scale(${espejo ? -esc + ' ' + esc : esc})"/>`;
      return usa(atras, -38, 1.05) + usa(atras, 20, 1, 1) + usa(atras, -8, .9) + usa(atras, 52, .95, 1) + usa(delante, 4, .95) + usa(delante, -2, 1, 1) + usa(delante, -34, .82) + usa(delante, 34, .78, 1);
    };
    /* Hoja grande con ventanas, tipo costilla de Adán. */
    const costilla = (luz, sombra, nervio) => {
      const lado = s => t`M0 0C${s * 34} 26 ${s * 84} 6 ${s * 92} -34L${s * 40} -44L${s * 98} -58C${s * 100} -80 ${s * 96} -96 ${s * 88} -108L${s * 34} -88L${s * 78} -124C${s * 64} -146 ${s * 50} -158 ${s * 38} -166L${s * 20} -122L${s * 26} -174C${s * 14} -184 ${s * 4} -192 0 -200Z`;
      return P(lado(-1), luz) + P(lado(1), sombra) + R('M0 34V-178M0 -26L-52 -20M0 -66L-58 -74M0 -100L-50 -122M0 -26L52 -20M0 -66L58 -74M0 -100L50 -122', nervio, 5);
    };
    const arbol = (z, r, [claro, oscuro, tronco]) =>
      R('M0 0C8 -60 -8 -100 0 -160M-2 -110Q-26 -150 -62 -172M0 -130Q24 -160 60 -180', tronco, 13) +
      G(nube(z, r, 150, 54, claro, oscuro, 6), 'translate(-66 -164)') + G(nube(z, r, 150, 56, claro, oscuro, 6), 'translate(66 -172)') +
      G(nube(z, r, 200, 74, claro, oscuro, 7), 'translate(0 -200)');
    const cascada = (z, x, y, alto, w0, w1, color = '#ffffff') =>
      P(t`M${x - w0 / 2} ${y}Q${x} ${y - 10} ${x + w0 / 2} ${y}C${x + w0 / 2 + 2} ${y + alto * .5} ${x + w1 / 2} ${y + alto * .7} ${x + w1 / 2} ${y + alto}H${x - w1 / 2}C${x - w1 / 2} ${y + alto * .7} ${x - w0 / 2 - 2} ${y + alto * .5} ${x - w0 / 2} ${y}`, z.deg([[color, 0, 1], [color, 1, .75]])) +
      R(t`M${x - w0 * .2} ${y + 14}V${y + alto * .8}M${x + w0 * .16} ${y + 34}V${y + alto * .62}`, '#8fdcd8', w0 * .1, op(.7));

    /* Un dinosaurio larguísimo que se durmió hace tanto que ya es de piedra. */
    const dino = (z, r) => {
      const B = ['#fff3d2', '#ecd3a4', '#cfae80'];
      const lomo = k => [-6 + 372 * k, -96 - 142 * Math.sin(Math.PI * (.1 + .8 * k)) + 26 * k];
      const costillas = (dx, color, borde) => {
        let a = '', b = '';
        for (let i = 0; i < 7; i++) {
          const [x, y0] = lomo(.1 + i * .135), y = y0 + (borde ? 0 : 16), g = 12 - Math.abs(3 - i) * 1.2, c = 44 - i * 3, x1 = x + dx, p = x1 - 14 + i * 5;
          a += t`M${x1 - g} ${y}C${x1 - c - g} ${y * .72} ${x1 - c - g * .6} ${y * .3} ${p} 6L${p + 8} 6C${x1 - c + g * 1.1} ${y * .32} ${x1 - c + g} ${y * .66} ${x1 + g} ${y}Z`;
          b += t`M${x1 + g * .2} ${y}C${x1 - c + g * .2} ${y * .7} ${x1 - c + g * .4} ${y * .32} ${p + 5} 6L${p + 8} 6C${x1 - c + g * 1.1} ${y * .32} ${x1 - c + g} ${y * .66} ${x1 + g} ${y}Z`;
        }
        return P(a, color) + (borde ? P(b, borde) : '');
      };
      let s = costillas(34, B[2]) + costillas(0, B[0], B[1]);
      /* vértebras: cuello, lomo y cola */
      const hueso = z.guarda(P(redondo([[-25, -19], [25, -19], [21, 21], [-21, 21]], 13), B[1]) + P(redondo([[-25, -19], [21, -19], [10, 6], [-22, 10]], 12), B[0]));
      const cresta = P(redondo([[-10, -10], [-1, -51], [17, -48], [15, -10]], 8), B[1]);
      const vertebra = (x, y, w, giro, puntal) => (puntal ? G(cresta, t`translate(${x} ${y}) rotate(${giro})`) : '') + `<use href="#${hueso}" transform="` + t`translate(${x} ${y}) rotate(${giro})` + ` scale(${num2(w / 50)})"/>`;
      const fila = (pts, w0, w1, puntal) => pts.forEach(([x, y], i) => {
        const q = pts[Math.min(pts.length - 1, i + 1)], p = pts[Math.max(0, i - 1)];
        s += vertebra(x, y, w0 + (w1 - w0) * i / (pts.length - 1), Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, puntal);
      });
      fila([[404, -88], [440, -64], [474, -44], [506, -29], [536, -18], [563, -11], [587, -7]], 46, 18);
      fila([[-92, -24], [-72, -48], [-46, -74], [-14, -98]], 38, 46);
      fila([...Array(9)].map((_, i) => lomo(i / 8)), 52, 50, true);
      /* cabeza apoyada en el suelo, sonriendo en sueños */
      const cara = 'M-92 -4C-70 -30 -78 -84 -124 -96C-160 -104 -186 -86 -206 -72C-236 -62 -270 -54 -282 -30C-288 -12 -276 4 -250 6L-120 8Q-100 8 -92 -4Z';
      s += z.forma(cara, B[0], P('M-300 -22C-240 -8 -190 -12 -140 -26C-110 -34 -96 -50 -88 -84L-70 20H-300Z', B[1]) + E(-150, -92, 44, 16, '#fff', op(.55))) +
        R('M-272 -26C-236 -8 -186 -10 -150 -30', B[2], 6) + R('M-176 -62Q-160 -46 -142 -60', '#8b6a4c', 7) + R('M-172 -55l-8 7M-159 -50l-3 9', '#8b6a4c', 5) +
        E(-262, -42, 6, 4, B[2], 'transform="rotate(-24 -262 -42)"') + E(-190, -36, 13, 8, '#ff9d7a', op(.55));
      /* musgo y lianas que le han ido creciendo encima */
      for (const [x, y, w] of [[118, -276, 86], [236, -272, 66], [-146, -92, 62]]) s += G(P(mata(r, w, 18, 6), '#3fae78') + P(mata(r, w * .7, 13, 5), '#8bdc7e'), t`translate(${x} ${y + 8}) rotate(${x > 200 ? 9 : x > 0 ? -3 : -14})`);
      s += R('M92 -270C80 -220 100 -190 88 -150M262 -262C276 -224 258 -200 268 -160', '#3fae78', 5);
      for (const [x, y, g] of [[90, -236, 70], [92, -206, -70], [94, -178, 80], [88, -150, 170], [268, -232, -70], [266, -200, 80], [268, -160, 190]]) s += G(hoja(26, 12, '#8bdc7e', '#3fae78'), t`translate(${x} ${y}) rotate(${g})`);
      return s;
    };
    const seta = (z, a, b, punto) => P('M-13 0C-8 -22 -10 -34 -12 -46H12C10 -34 10 -22 14 0Q0 5 -13 0', '#ffe9c4') + P('M3 -46H12C10 -34 10 -22 14 0Q9 3 4 3C6 -20 3 -30 3 -46', '#e9c391') +
      z.forma('M-46 -40C-46 -78 -24 -96 0 -96S46 -78 46 -40Q0 -26 -46 -40', a, P('M-46 -36C-10 -44 26 -50 34 -92L60 -90V-20H-46Z', b) + E(-20, -72, 10, 8, punto) + E(8, -58, 8, 6, punto) + E(10, -84, 6, 4, punto) + E(-34, -50, 5, 5, punto));

    J.escena[0] = {
      cielo: 'linear-gradient(180deg,#48c3bd 0%,#8fdcc4 22%,#d6efc2 42%,#ffe9b4 62%,#ffd294 82%)',
      velo: '#fff3cf', oscuro: false, acento: '#ff6b4a', tinta: '#0b4a45',
      capas: [
        capa(20, 780, .05, z => {
          const sol = z.rad([['#fffbe0', 0, .95], ['#fff3c0', .3, .6], ['#fff3c0', 1, 0]]);
          z.mas(C(300, 280, 260, sol));
          const rayo = z.deg([['#fffbe0', 0, .5], ['#fffbe0', 1, 0]]);
          for (const [c, e] of [[820, 960], [1070, 1180], [560, 680], [330, 420], [80, 170]]) z.mas(P(t`M300 280L${e} 760H${c}Z`, rayo));
          z.mas(C(300, 280, 74, '#fffdf0'));
          const meseta = (pts, w) => {
            const roca = z.deg([['#7fcdbf', 0], ['#a8dcc0', .4], ['#ffe6b2', 1]]), luz = z.deg([['#b9ead0', 0], ['#ffeec4', 1]]);
            return z.forma(redondo(pts, 16), roca, w);
          };
          const luz = z.deg([['#c4eed3', 0, .9], ['#ffeec4', .8, 0]]), raya = z.deg([['#5fb9b0', 0, .55], ['#5fb9b0', 1, 0]]);
          z.mas(meseta([[840, 780], [884, 560], [910, 430], [960, 352], [1010, 338], [1040, 356], [1120, 346], [1190, 326], [1262, 334], [1300, 420], [1316, 540], [1380, 780]],
            P('M840 780L884 560L910 430L960 352L1010 338L996 460L960 600L930 780Z', luz) + P('M1120 346L1190 326L1180 440L1150 560L1160 700H1110Z', luz) + P('M1046 352L1066 352L1056 640ZM1212 340L1230 340L1236 620ZM1268 380L1280 400L1290 640Z', raya)));
          z.mas(P(bultos([[950, 356], [974, 336], [1008, 330], [1040, 342], [1078, 340], [1110, 332], [1140, 332], [1172, 314], [1212, 308], [1246, 314], [1276, 342]], .6, 'Q1120 372 950 356Z'), '#74c7a6'));
          z.mas(cascada(z, 1090, 350, 300, 26, 40), E(1090, 650, 70, 24, '#fff', op(.35)));
          const chica = redondo([[-190, 780], [-150, 600], [-128, 500], [-80, 452], [10, 440], [76, 456], [110, 540], [150, 780]], 16);
          z.borde(z.forma(chica, z.deg([['#96d8c4', 0], ['#ffe6b2', .8]]), P('M-190 780L-150 600L-128 500L-80 452L-30 440L-60 600L-80 780Z', luz) + P('M30 446L50 446L44 640Z', raya)) + P(bultos([[-92, 456], [-60, 440], [-20, 432], [24, 430], [62, 438], [90, 462]], .6, 'Q0 474 -92 456Z'), '#86cfb0'), -190, 150);
          const n1 = z.guarda(nube(z, azar(11), 220, 46, '#fffef4', '#f3efd0', 7)), n2 = z.guarda(nube(z, azar(14), 150, 34, '#fffef4', '#e9efd2', 5));
          z.pon(n1, 640, 210, 1, 0, { mas: op(.8) }).pon(n2, 1370, 260, 1.1, 0, { mas: op(.8) }).pon(n2, 860, 130, .8, 0, { mas: op(.6) }).pon(n1, 1230, 150, .7, 0, { mas: op(.5) });
        }),
        capa(380, 780, .14, z => {
          const r = azar(21), pal = ['#a5dcb0', '#83cba9', '#7bbfa2'], a = z.guarda(arbol(z, r, pal)), b = z.guarda(arbol(z, r, ['#97d5ae', '#77c2a4', '#74b89d']));
          z.mas(P(seto(azar(5), 640, 14, 70, 790), z.deg([['#a3dab0', 0], ['#dfeeb8', 1]])));
          for (const [id, x, y, e] of [[b, 520, 700, 1.05], [a, 640, 690, .85], [a, 60, 690, 1.05], [b, 200, 700, .8], [b, 980, 690, .75], [a, 1290, 700, 1.1], [b, 1440, 700, .85], [a, 1120, 700, .72]]) z.pon(id, x, y, e, 0, { medio: 160 });
          z.mas(P(seto(azar(8), 682, 14, 84, 790), z.deg([['#7ccda6', 0], ['#bfe5b4', 1]])));
        }),
        capa(370, 790, .3, z => {
          const r = azar(33);
          z.mas(P(loma(onda(4, 690, 22), 800), z.deg([['#5fc592', 0], ['#3aa583', .4]])));
          /* peñasco con cascada */
          const pena = redondo([[1060, 780], [1078, 640], [1110, 600], [1120, 540], [1170, 500], [1230, 490], [1330, 496], [1372, 540], [1380, 610], [1430, 650], [1450, 780]], 18);
          z.mas(z.forma(pena, '#5b9c8c', P('M1060 780L1078 640L1110 600L1120 540L1170 500L1230 490L1200 560L1170 620L1160 780Z', '#8cc3a4') + P('M1300 500L1340 480L1470 640V790H1330L1310 640Z', '#45877f') + P('M1200 640l40 -14l10 60l-44 20ZM1340 600l34 6l8 50l-36 -8Z', '#6fae97')));
          z.mas(cascada(z, 1268, 498, 212, 46, 62), E(1268, 712, 84, 20, '#e7fbf2', op(.85)), E(1244, 700, 26, 16, '#fff', op(.8)), E(1296, 702, 22, 13, '#fff', op(.8)));
          for (const [x, y, w, h] of [[1172, 512, 110, 34], [1340, 510, 90, 30], [1096, 618, 80, 28], [1412, 662, 84, 28]]) z.mas(G(nube(z, r, w, h, '#7bd38b', '#3fae7c', 6), t`translate(${x} ${y})`));
          z.mas(G(dino(z, r), 'translate(410 682)'));
          const m = z.guarda(nube(z, r, 150, 46, '#6fce8c', '#37a37c', 7)), f = z.guarda(helecho(z, ['#7fd58c', '#3ea97c', '#b5ec9c']));
          for (const [x, y, e] of [[40, 744, 1.1], [330, 716, .7], [440, 718, .8], [560, 722, .9], [660, 720, .7], [180, 716, .8], [980, 748, 1.2], [1130, 756, .9], [1430, 752, 1], [1540, 752, .8], [780, 760, .8]]) z.pon(m, x, y, e, 0, { medio: 90 });
          z.pon(f, 990, 730, .62).pon(f, 1500, 732, .7).pon(f, 22, 730, .55);
        }),
        capa(0, 900, .62, z => {
          const r = azar(41);
          /* árbol gigante que enmarca los dos lados */
          const tronco = 'M-86 780C-60 640 -64 420 -78 -10H70C54 200 58 420 74 560C86 660 120 710 150 780Z';
          z.borde(z.forma(tronco, z.deg(['#8a5a43', '#6b3f39'], 'h'), P('M-86 780C-60 640 -64 420 -78 -10H-34C-22 300 -30 560 -50 780Z', '#b07a53') + P('M34 -10H90V500L150 790H84C40 640 22 300 34 -10Z', '#54303a') +
            R('M-8 60C2 200 -14 330 -2 430M10 520C10 620 24 690 40 760M-28 560C-34 640 -40 700 -50 770', '#6b3f39', 7) + E(4, 480, 15, 24, '#54303a') + E(1, 477, 8, 15, '#3d2230')), -90, 150);
          const cm = z.guarda(costilla('#35b57f', '#17806b', '#8fe08e')), cm2 = z.guarda(costilla('#6fcf6a', '#2c9c6c', '#cdf59a'));
          const h1 = z.guarda(helecho(z, ['#3dbb7d', '#168168', '#9ee68b'], ['#1f9476', '#0f6a5e', '#4cba88'])), h2 = z.guarda(helecho(z, ['#8edb63', '#35a866', '#e0f79a'], ['#48b86f', '#1b8a69', '#a4e282']));
          const fc = z.guarda(flor(z, '#ff6b4a', '#ff9270', '#ffd23f')), fm = z.guarda(flor(z, '#e0489c', '#ff7dbb', '#ffe27a')), fy = z.guarda(flor(z, '#ffc02e', '#ffe06a', '#ff7a3d', 6, 11));
          /* techo de hojas */
          z.borde(P(bultos([[330, -20], [286, 30], [214, 52], [136, 86], [40, 104], [-60, 100], [-150, 74], [-236, 50], [-300, 22], [-340, -20]].reverse(), .56, 'Z', 0), '#0f6a5e'), -360, 340);
          z.borde(P(bultos([[-280, -20], [-226, 20], [-130, 38], [-40, 62], [60, 58], [150, 40], [226, 14], [270, -20]], .56, 'Z', 0), '#1c8a72'), -300, 290);
          z.pon(cm, -40, 24, .8, 200).pon(cm2, 60, 10, .78, 158).pon(cm, 170, -10, .7, 176).pon(cm2, 1470, -8, .66, 196).pon(cm, 1390, -26, .6, 170).pon(cm, 262, -40, .6, 150);
          /* lianas */
          const liana = z.guarda(R('M0 0C16 60 -14 120 4 190', '#1c8a72', 6) + [[4, 36, 80], [6, 70, -80], [-4, 104, 74], [-4, 134, -84], [2, 162, 70], [4, 190, 176]].map(([x, y, g]) => G(hoja(34, 15, '#7fd66d', '#2c9c6c'), t`translate(${x} ${y}) rotate(${g})`)).join(''));
          z.pon(liana, 236, 20, 1).pon(liana, 1330, -10, .9).pon(liana, 112, 60, 1.25).pon(liana, 1496, 60, 1.15).pon(liana, 356, -60, .9).pon(liana, 1212, -86, .8).pon(liana, 700, -120, .8).pon(liana, 960, -140, .9);
          z.mas(R('M240 10C400 90 560 60 700 -20M960 -20C1060 40 1200 50 1330 -4', '#1c8a72', 6));
          /* maleza */
          z.mas(P(seto(azar(9), 752, 12, 74, 910), z.deg([['#178a6c', 0], ['#0b5a55', .5]])));
          z.pon(h1, 16, 770, 1.05).pon(h1, 1470, 772, 1.02).pon(h1, 700, 800, .62).pon(h1, 1130, 796, .7);
          z.pon(cm, 252, 800, .6, -16).pon(cm2, 300, 806, .56, 18).pon(cm, 1330, 768, .74, 14).pon(cm2, 1282, 776, .6, -20).pon(cm2, 1540, 770, .66, 20).pon(cm, 30, 774, .7, -26);
          z.pon(h2, 392, 790, .6).pon(h2, 170, 796, .56).pon(h2, 1396, 786, .74).pon(h2, 8, 786, .66).pon(h2, 900, 806, .5).pon(h2, 520, 806, .46);
          for (const [f, x, y, e] of [[fc, 96, 664, 1.1], [fm, 304, 742, .8], [fy, 138, 690, 1], [fm, 1408, 660, 1.1], [fc, 1346, 684, .9], [fy, 1524, 668, 1.2], [fc, 200, 740, .9], [fc, 1452, 734, 1], [fy, 700, 748, .8], [fm, 1120, 744, .7], [fy, 470, 756, .8], [fc, 930, 760, .6]]) z.pon(f, x, y, e, 0, { medio: 40 });
          z.mas(P(seto(azar(12), 800, 14, 90, 910), z.deg([['#13776a', 0], ['#0a4f50', .8]])));
        }),
      ],
      /* pista: un tronco tumbado inmenso, con musgo y setas */
      suelo: { ...capa(640, 900, 1, z => {
        const r = azar(51), brizna = z.guarda(fronda(z, { a: [10, -34], b: [34, -46], n: 6, largo: 22, gordo: .3, luz: '#79d267', sombra: '#2fa56b', tallo: '#c3f08a', grosor: 3 }));
        for (let x = 20; x < ANCHO; x += r.entre(60, 150)) z.pon(brizna, x, 706, r.entre(.7, 1.1), r.entre(-50, 5), { medio: 60, espejo: r() < .5 });
        z.mas(P('M0 690H1600V752H0Z', z.deg([['#ffd68e', 0], ['#eeae62', 1]])), P('M0 690H1600V696H0Z', '#ffe9b6'));
        let veta = '';
        for (let i = 0; i < 16; i++) { const x = r.entre(20, 1440), y = r.entre(702, 742); veta += t`M${x} ${y}q${r.entre(40, 60)} ${r.entre(-4, 4)} ${r.entre(90, 150)} 0`; }
        z.mas(R(veta, '#d9924c', 3, op(.6)));
        for (const x of [150, 550, 950, 1350]) z.mas(G(flechas('#ff6b4a'), `translate(${x} 0)`), P(t`M${x - 74} 717h44v8h-52ZM${x - 128} 717h32v8h-40Z`, '#ff6b4a', op(.6)));
        z.mas(P('M0 744H1600V900H0Z', z.deg([['#9a5c3c', 0], ['#7b4134', .45], ['#4a2532', 1]])), P('M0 744H1600V754H0Z', '#c4804f'));
        let grieta = '', claro = '';
        for (let i = 0; i < 26; i++) {
          const x = (i % 13) * 122 + r.entre(0, 30), y = r.entre(772, 880), l = r.entre(50, 90);
          grieta += t`M${x} ${y}q${l / 2} ${-r.entre(5, 9)} ${l} 0q${-l / 2} ${r.entre(4, 8)} ${-l} 0`; claro += t`M${x + 8} ${y + 9}q${l / 2} 6 ${l * .8} -2`;
        }
        z.mas(P(grieta, '#4a2532', op(.7)), R(claro, '#a96a45', 3, op(.6)));
        for (const [x, y, e] of [[420, 838, 1], [1130, 850, 1.2]]) z.mas(E(x, y, 40 * e, 24 * e, '#5d2f33'), E(x - 2, y - 2, 30 * e, 17 * e, '#a96a45'), E(x - 2, y - 2, 21 * e, 11 * e, '#7b4134'), E(x - 2, y - 2, 11 * e, 5 * e, '#a96a45'));
        /* musgo que rebosa */
        const trozo = (x0, x1, s) => {
          const borde = (r, hondo, alto) => {
            const n = Math.round((x1 - x0) / 38), pts = [];
            for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n + r.entre(-7, 7), 742 + (i % n ? hondo * Math.pow(Math.sin(Math.PI * i / n), .4) + r.entre(-7, 9) : 0)]);
            return bultos(pts, .55, t`C${x1 - 20} ${742 - alto} ${x0 + 20} ${742 - alto} ${x0} 742Z`, 0);
          };
          return P(borde(azar(s), 28, 0), '#1f8f6c') + P(borde(azar(s + 9), 14, 8), z.deg([['#b4ec78', 0], ['#5cc56c', 1]]));
        };
        z.mas(trozo(-20, 330, 61), trozo(560, 900, 62), trozo(1210, 1620, 63));
        const hiedra = z.guarda(R('M0 0C10 30 -8 50 2 84', '#1f9471', 5) + [[3, 14, 70], [4, 30, -74], [-1, 48, 72], [-2, 62, -80], [2, 82, 176]].map(([x, y, g]) => G(hoja(28, 13, '#a4e873', '#3cb673'), t`translate(${x} ${y}) rotate(${g})`)).join(''));
        for (const [x, e] of [[60, .9], [122, .6], [268, .8], [610, .7], [700, 1], [842, .6], [1290, .9], [1380, .6], [1530, .8]]) z.pon(hiedra, x, 756, e, 0, { medio: 40 });
        const s1 = z.guarda(seta(z, '#ff6b4a', '#d8443f', '#fff1cf')), s2 = z.guarda(seta(z, '#7a4dff', '#5a30cf', '#e8dcff'));
        z.pon(s1, 1010, 900, .72, -6).pon(s2, 1064, 906, .5, 8).pon(s1, 372, 908, .5, 6).pon(s2, 330, 900, .66, -5);
        z.mas(P(seto(azar(15), 884, 8, 60, 910), '#0a4f50'));
        const h = z.guarda(helecho(z, ['#2fa882', '#0d6158', '#7fd98a']));
        z.pon(h, 180, 918, .5).pon(h, 760, 922, .56).pon(h, 1420, 920, .52).pon(h, 1240, 926, .36);
      }) },
    };

    adornos[0] = [
      [350, 250, z => helecho(z, ['#79d267', '#2fa56b', '#d3f59a'], ['#3dbb7d', '#168168', '#9ee68b'])],
      [280, 250, z => G(costilla('#35b57f', '#17806b', '#8fe08e'), 'translate(-34 -26) rotate(-24) scale(.86)') + G(costilla('#6fcf6a', '#2c9c6c', '#cdf59a'), 'translate(40 -20) rotate(26) scale(.78)')],
      [310, 290, z => arbol(z, azar(2), ['#6fce7c', '#2f9f73', '#7b4a3c'])],
      [200, 170, z => G(seta(z, '#ff6b4a', '#d8443f', '#fff1cf'), 'translate(-26 0) rotate(-5) scale(1.5)') + G(seta(z, '#ffb02e', '#e8803a', '#fff6d8'), 'translate(52 0) rotate(8) scale(.9)')],
      [460, 180, z => G(dino(z, azar(33)), 'translate(-78 -4) scale(.5)')],
      [170, 200, z => E(0, -4, 78, 10, '#1f8f6c', op(.35)) + G(z.forma('M-58 -58C-58 -110 -30 -164 0 -164S58 -110 58 -58C58 -20 34 0 0 0S-58 -20 -58 -58Z', '#fff3d2', P('M18 -170C44 -110 40 -40 -10 8H80V-170Z', '#ecd3a4') + E(-26, -98, 15, 19, '#4fbf6e') + E(14, -128, 11, 13, '#4fbf6e') + E(20, -64, 18, 20, '#2f9f73') + E(-20, -36, 12, 11, '#4fbf6e') + E(50, -100, 12, 15, '#2f9f73') + E(-54, -56, 10, 13, '#4fbf6e') + E(-20, -134, 9, 16, '#ffffff', 'transform="rotate(28 -20 -134)" opacity=".8"')), 'rotate(6)') + G(fronda(z, { a: [40, -30], b: [80, -14], n: 7, largo: 30, gordo: .3, luz: '#79d267', sombra: '#2fa56b', tallo: '#d3f59a', grosor: 3 }), 'translate(-6 -2)') + G(fronda(z, { a: [40, -30], b: [80, -14], n: 7, largo: 30, gordo: .3, luz: '#4fbf6e', sombra: '#178a6c', tallo: '#9ee68b', grosor: 3 }), 'translate(4 0) scale(-1 1)')],
      [190, 170, z => P(mata(azar(6), 170, 80, 7), '#178a6c') + G(P(mata(azar(7), 130, 58, 6), '#3dbb7d'), 'translate(-12 0)') + G(flor(z, '#e0489c', '#ff7dbb', '#ffe27a'), 'translate(-36 -58) scale(1.5)') + G(flor(z, '#ff6b4a', '#ff9270', '#ffd23f'), 'translate(34 -74) scale(1.2)') + G(flor(z, '#ffc02e', '#ffe06a', '#ff7a3d', 6, 11), 'translate(52 -26) scale(1.2)')],
      [240, 250, z => z.forma(redondo([[-104, 0], [-96, -90], [-70, -120], [-56, -186], [0, -214], [58, -200], [84, -130], [100, -100], [106, 0]], 20), '#6fa394', P('M-104 0L-96 -90L-70 -120L-56 -186L0 -214L-24 -130L-50 0Z', '#a4d0b0') + P('M56 -210L120 -100V10H60Z', '#50877f')) + cascada(z, 14, -204, 192, 38, 54) + E(14, -8, 70, 14, '#dff8f4') + G(nube(z, azar(3), 90, 30, '#7bd38b', '#3fae7c', 6), 'translate(-48 -184)') + G(nube(z, azar(4), 70, 24, '#7bd38b', '#3fae7c', 6), 'translate(66 -186)')],
    ];
  }

  /* ═════════════ 1 · PLAYA BURBUJA: laguna turquesa a mediodía, conchas gigantes y pompas ═════════════ */
  {
    const tonos = {
      cerca: [['#5fd46a', '#1f9f68', '#c6f28a'], ['#2fb673', '#127a62', '#7fdc84']],
      lejos: [['#92e3b0', '#68cba8', '#c4f3c4'], ['#74d2aa', '#58bda2', '#a0e3be']],
    };
    /* Copa de palmera centrada en (0,0). */
    const copa = (z, [[l, s, n], [l2, s2, n2]], coco = ['#74402f', '#8a5136', '#b57a4e']) => {
      const larga = (luz, sombra, tallo) => z.guarda(fronda(z, { a: [104, -92], b: [236, 44], n: 13, largo: 92, gordo: .19, caida: .75, luz, sombra, tallo, desde: .08, grosor: 6 }));
      const f = larga(l, s, n), g = larga(l2, s2, n2);
      const u = (id, giro, e, lado = 1) => `<use href="#${id}" transform="rotate(${giro}) scale(${lado * e} ${e})"/>`;
      return u(g, -52, .86) + u(g, 48, .86, -1) + u(g, 34, .9) + u(g, -30, .88, -1) + u(f, -24, 1) + u(f, 22, .98, -1) + u(f, 6, .96) + u(f, -4, .94, -1) +
        C(-10, 14, 15, coco[1]) + C(-14, 9, 6, coco[2]) + C(15, 16, 14, coco[0]) + C(11, 11, 5, coco[2]);
    };
    /* Tronco curvo con anillos: de (0,0) a (dx, -alto). */
    const tronco = (z, dx, alto, w, [luz, base, sombra]) => {
      const q = k => [2 * (1 - k) * k * dx * .12 + k * k * dx, -alto * k], lado = (k, s) => { const [x, y] = q(k); return [x + s * w * (1 - .45 * k) * (k < .08 ? 1.35 : 1), y]; };
      const ks = [0, .08, .3, .55, .8, 1], izq = ks.map(k => lado(k, -.5)), der = ks.map(k => lado(k, .5)).reverse();
      const d = suave(izq) + suave(der).replace('M', 'L') + 'Z';
      let anillos = '';
      for (let i = 1; i < 11; i++) { const [x, y] = q(i / 11), a = w * (1 - .45 * i / 11) * .62; anillos += t`M${x - a} ${y - 5}Q${x} ${y + 9} ${x + a} ${y - 5}`; }
      const medio = ks.map(k => lado(k, .1));
      return z.forma(d, base, P(suave(medio) + t`H${dx + w}V0Z`, sombra) + P(suave(ks.map(k => lado(k, -.26))) + t`H${dx - w}L${-w} 0Z`, luz) + R(anillos, sombra, w * .09, op(.7)));
    };
    /* Concha de abanico, con la bisagra en (0,0). */
    const venera = (z, [luz, base, sombra, banda]) => {
      const n = 9, borde = [], ang = i => (-172 + 164 * i / n) * Math.PI / 180, rad = i => 124 + 40 * Math.sin(Math.PI * i / n);
      for (let i = 0; i <= n; i++) borde.push([Math.cos(ang(i)) * rad(i) * .98, Math.sin(ang(i)) * rad(i) - 10]);
      const d = bultos(borde, .54, 'C96 6 40 10 26 14H-26C-40 10 -96 6 ' + t`${borde[0][0]} ${borde[0][1]}Z`);
      let claros = '', surcos = '';
      for (let i = 0; i < n; i++) {
        const [a, b] = [borde[i], borde[i + 1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        claros += t`M0 0L${a[0] * 1.2} ${a[1] * 1.2}L${m[0] * 1.2} ${m[1] * 1.2}Z`;
        if (i) surcos += t`M0 0L${a[0] - 3} ${a[1]}L${a[0] + 3} ${a[1]}Z`;
      }
      const arco = k => P(bultos(borde.map(([x, y]) => [x * k, y * k]), .54, 'L0 0Z'), banda, op(.5));
      return P('M-46 8Q-50 26 -30 26H30Q50 26 46 8L20 -20H-20Z', sombra) +
        z.forma(d, base, arco(.84) + P(bultos(borde.map(([x, y]) => [x * .7, y * .7]), .54, 'L0 0Z'), base) + arco(.52) + P(bultos(borde.map(([x, y]) => [x * .4, y * .4]), .54, 'L0 0Z'), base) +
          P(claros, luz, op(.55)) + P('M0 0L60 -190H200V40H0Z', sombra, op(.38)) + P(surcos, sombra));
    };
    /* Caracola tumbada: espiral de vueltas cada vez más pequeñas. */
    const caracola = (z, [luz, base, sombra, boca]) => {
      let s = '';
      for (let i = 6; i >= 0; i--) {
        const k = Math.pow(.735, i), x = 210 * (1 - k), y = -78 - 62 * (1 - k), ry = 82 * k, rx = 58 * k;
        s += G(z.forma(t`M0 ${-ry}C${rx} ${-ry} ${rx * 1.15} ${ry * .7} 0 ${ry}C${-rx * 1.1} ${ry} ${-rx * 1.1} ${-ry} 0 ${-ry}Z`, base,
          E(-rx * .1, -ry * .42, rx * 1.2, ry * .5, luz) + P(t`M${-rx * 1.2} ${ry * .3}Q0 ${ry * .62} ${rx * 1.2} ${ry * .1}V${ry * 1.1}H${-rx * 1.2}Z`, sombra) + P(t`M${-rx * 1.2} ${-ry * .1}Q0 ${ry * .14} ${rx * 1.2} ${-ry * .26}V${-ry * .06}Q0 ${ry * .36} ${-rx * 1.2} ${ry * .1}Z`, boca, op(.8))), t`translate(${x} ${y}) rotate(-16)`);
      }
      return s + P('M-34 -140C-92 -132 -104 -30 -58 -2C-22 16 14 -2 20 -30C-6 -28 -24 -44 -24 -76C-24 -104 -16 -124 -34 -140Z', luz) + P('M-38 -124C-78 -112 -86 -40 -54 -16C-32 -4 -6 -10 4 -20C-20 -26 -36 -46 -36 -76C-36 -98 -30 -112 -38 -124Z', boca);
    };
    const estrella = (z, luz, base, sombra) => {
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 21 : 44; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const d = suave(pts, true);
      let puntos = '';
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; puntos += C(Math.cos(a) * 20, Math.sin(a) * 20, 3.6, luz) + C(Math.cos(a) * 32, Math.sin(a) * 32, 2.4, luz); }
      return z.forma(d, base, G(P(d, sombra), 'translate(9 9)') + G(P(d, base), 'scale(.8)')) + puntos + C(0, 0, 4, luz);
    };
    /* Coral ramificado: ramas redondas con su lado de luz. */
    const coral = (semilla, luz, base, w = 20) => {
      const r = azar(semilla);
      let ramas = [[], [], []];
      const crece = (x, y, a, l, n) => {
        const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l, g = r.entre(-.2, .2);
        ramas[2 - n].push(t`M${x} ${y}Q${(x + x1) / 2 + g * l} ${(y + y1) / 2} ${x1} ${y1}`);
        if (n) { crece(x1, y1, a - r.entre(.35, .6), l * r.entre(.68, .85), n - 1); crece(x1, y1, a + r.entre(.3, .6), l * r.entre(.68, .85), n - 1); if (r() < .4) crece((x + x1) / 2, (y + y1) / 2, a + r.uno([-.9, .9]), l * .5, 0); }
      };
      crece(-8, 0, -1.85, 46, 2); crece(8, 0, -1.2, 50, 2);
      const id = nuevoId();
      return `<g fill="none" stroke-linecap="round" stroke="${base}">` + ramas.map((q, i) => `<path id="${id + i}" d="${junta(q.join(''))}" stroke-width="${num(w * (1 - i * .16))}"/>`).join('') + '</g>' +
        `<g fill="none" stroke-linecap="round" stroke="${luz}" stroke-width="${num(w * .32)}" transform="translate(-3 -2)"><path d="${junta(ramas.flat().join(''))}"/></g>`;
    };
    const alga = (luz, sombra) => R('M-14 0C-30 -30 0 -50 -16 -86M4 0C-6 -40 20 -60 6 -110M22 0C12 -26 40 -40 28 -72', sombra, 11) + R('M-16 -4C-30 -30 -3 -50 -18 -82M2 -4C-8 -40 17 -60 3 -104M20 -4C10 -26 37 -40 25 -68', luz, 4);
    const VEN = ['#ffd0c2', '#ff8f86', '#e2607a', '#ffe9dc'], VEN2 = ['#fff0c4', '#ffc861', '#f0963f', '#fff6de'], VEN3 = ['#e6d8ff', '#b394f5', '#8464d8', '#f6efff'];

    J.escena[1] = {
      cielo: 'linear-gradient(180deg,#2fa8f0 0%,#74d2fb 24%,#b9efff 44%,#e4fbff 58%,#7fe3dc 60%,#3fcfc9 100%)',
      velo: '#e2f9ff', oscuro: false, acento: '#ff6b4a', tinta: '#0b3f66',
      capas: [
        capa(60, 700, .05, z => {
          /* cúmulos que asoman por el horizonte */
          const torre = (r, w, h) => {
            const d = mata(r, w, h, 9, .6);
            return z.forma(d, '#cdeefb', G(P(mata(r, w, h * .96, 9, .6), '#e9f9ff'), t`translate(${-w * .05} ${-h * .1})`) + G(P(mata(r, w * .7, h * .7, 7, .6), '#ffffff'), t`translate(${-w * .13} ${-h * .3})`));
          };
          const t1 = z.guarda(torre(azar(2), 460, 210)), t2 = z.guarda(torre(azar(6), 360, 150));
          z.pon(t2, 330, 534, 1.05, 0, { mas: op(.75) }).pon(t1, 60, 536, 1, 0, { mas: op(.9) }).pon(t1, 1290, 536, 1.1, 0, { mas: op(.9) }).pon(t2, 1050, 536, .8, 0, { mas: op(.7) }).pon(t2, 700, 534, .55, 0, { mas: op(.6) });
          const n1 = z.guarda(nube(z, azar(17), 240, 56, '#ffffff', '#d3f1fd', 7)), n2 = z.guarda(nube(z, azar(19), 150, 38, '#ffffff', '#d3f1fd', 5));
          z.pon(n1, 420, 170, 1, 0, { mas: op(.95) }).pon(n2, 640, 110, .8, 0, { mas: op(.7) }).pon(n1, 1130, 210, .8, 0, { mas: op(.85) }).pon(n2, 900, 250, .7, 0, { mas: op(.6) }).pon(n2, 190, 270, .9, 0, { mas: op(.75) }).pon(n1, 1420, 130, .7, 0, { mas: op(.7) });
          /* islas de lejos y mar */
          z.mas(P(suave([[820, 526], [880, 492], [940, 478], [990, 486], [1040, 470], [1100, 490], [1170, 526]]) + 'Z', '#8fdcd0'), P(suave([[880, 526], [900, 498], [945, 482], [960, 500], [930, 526]]) + 'Z', '#b4ebd8'),
            P(suave([[430, 526], [470, 506], [520, 500], [560, 508], [600, 526]]) + 'Z', '#a3e4dc'));
          z.mas(P('M0 520H1600V700H0Z', z.deg([['#24b3cf', 0], ['#49d6cf', .7]])), P('M0 520H1600V524H0Z', '#d9fbff', op(.7)));
          const r = azar(23);
          let brillos = '';
          for (let i = 0; i < 46; i++) { const y = 530 + 90 * r() ** 1.4, l = 10 + (y - 520) * .5 * r.entre(.5, 1); brillos += t`M${r.entre(20, 1500)} ${y}h${l}`; }
          z.mas(R(brillos, '#d9fbff', 3, op(.75)));
        }),
        capa(290, 780, .15, z => {
          const pal = ['#f0d9b2', '#dcb98e', '#c49c78'], cp = z.guarda(copa(z, tonos.lejos, ['#c08d6a', '#c99a74', '#e3bd95']));
          z.mas(P(loma(onda(3, 606, 4, [3, 5, 8]), 790), z.deg([['#5fe0d2', 0], ['#8ff0dc', .35]])));
          const isla = (x, w, h) => z.mas(E(x, 612, w * .56, 12, '#ffffff', op(.7)), P(t`M${x - w / 2} 612C${x - w * .36} ${612 - h} ${x + w * .3} ${612 - h * 1.1} ${x + w / 2} 612Q${x} 622 ${x - w / 2} 612Z`, '#ffeec2'), P(t`M${x + w * .02} ${612 - h * .8}C${x + w * .2} ${612 - h * .8} ${x + w * .36} ${612 - h * .5} ${x + w / 2} 612Q${x + w * .3} 618 ${x + w * .1} 617Q${x + w * .16} ${612 - h * .4} ${x + w * .02} ${612 - h * .8}`, '#f3d3a0'));
          const palma = (x, y, dx, alto, e) => { z.mas(G(tronco(z, dx, alto, 22, pal), t`translate(${x} ${y})`)); z.pon(cp, x + dx, y - alto, e, 0, { medio: 240 }); };
          isla(400, 340, 46);
          palma(350, 588, -46, 128, .4); palma(420, 584, 40, 166, .46);
          z.mas(G(venera(z, ['#ffdcd0', '#ffb0a4', '#ec8f98', '#fff0e8']), 'translate(490 594) rotate(10) scale(.3)'));
          isla(1200, 420, 56);
          palma(1130, 584, -50, 150, .44); palma(1262, 582, 56, 176, .5); palma(1210, 584, 6, 116, .38);
          /* barquito */
          z.mas(G(P('M-6 -8V-108', 'none') + R('M0 -8V-118', '#b5835f', 6) + P('M8 -114C52 -92 66 -54 62 -20H8Z', '#ffffff') + P('M8 -114C22 -106 32 -98 40 -88H8ZM8 -62H57Q62 -44 62 -36H8Z', '#ff8a6b') + P('M-8 -100C-34 -76 -44 -48 -46 -20H-8Z', '#ffd98a') +
            P('M-56 -12H72C66 12 52 20 34 20H-26C-44 20 -54 8 -56 -12Z', '#ff8a6b') + P('M-56 -12H72L69 -2H-54Z', '#fff4e0') + P('M20 -2H69C62 14 52 20 34 20H10Q24 12 20 -2Z', '#e8686a'), 'translate(800 598) scale(.72)'));
          z.mas(R('M752 616q14 -6 28 0t28 0t28 0', '#ffffff', 5, op(.85)));
          const r = azar(29);
          let crestas = '';
          for (let i = 0; i < 20; i++) crestas += t`M${r.entre(10, 1500)} ${r.entre(630, 720)}q13 -7 26 0t26 0`;
          z.mas(R(crestas, '#ffffff', 4, op(.7)));
        }),
        capa(420, 790, .32, z => {
          /* orilla de arena con espuma, conchas gigantes y corales */
          const f = onda(6, 676, 24, [1, 2, 3]);
          z.mas(P(loma(x => f(x) - 13, 800), '#ffffff', op(.85)), P(loma(x => f(x) - 5, 800), '#bdf5ea'), P(loma(f, 800), z.deg([['#fff0c8', 0], ['#ffdc9c', .7]])));
          z.mas(P(loma(x => f(x) + 34 + 10 * Math.sin(TAU * 2 * x / ANCHO), 800), '#ffe4b0'));
          const v1 = z.guarda(venera(z, VEN)), v2 = z.guarda(venera(z, VEN3)), c1 = z.guarda(coral(4, '#ffb0a0', '#ff6f6a')), c2 = z.guarda(coral(9, '#ffd6f0', '#f07ac0')), es = z.guarda(estrella(z, '#ffe08a', '#ff9f43', '#ef7f38'));
          z.pon(c2, 150, 706, .95, 0, { medio: 90 }).pon(v1, 262, 706, 1.02, -8, { medio: 170 }).pon(c1, 398, 712, .8, 0, { medio: 90 });
          z.mas(G(caracola(z, ['#fff1dc', '#ffcf9a', '#eb9f72', '#ff9e94']), 'translate(1200 688) scale(.98)'));
          z.pon(c1, 1096, 712, 1, 0, { medio: 90 }).pon(v2, 1500, 712, .66, 9, { medio: 170 }).pon(c2, 1420, 716, .6, 0, { medio: 90 });
          z.pon(es, 520, 712, .62, 14, { medio: 50 }).pon(es, 936, 716, .5, -10, { medio: 50 });
          let guijas = '';
          const r = azar(31);
          for (let i = 0; i < 26; i++) guijas += t`M${r.entre(10, 1560)} ${r.entre(712, 780)}h.1`;
          z.mas(R(guijas, '#efbf7c', 8));
        }),
        capa(0, 900, .62, z => {
          const cp = z.guarda(copa(z, tonos.cerca)), pal = ['#f0c48a', '#cd9560', '#a06a4c'];
          z.borde(G(tronco(z, 128, 640, 58, pal), 'translate(18 800)') + G(`<use href="#${cp}"/>`, 'translate(146 160) scale(.84)'), -120, 380);
          z.borde(G(tronco(z, -92, 750, 66, pal), 'translate(1588 800)') + G(`<use href="#${cp}"/>`, 'translate(1496 50) scale(1.06)'), 1200, 1810);
          const pompa = z.guarda(burbuja(z, 44));
          for (const [x, y, q] of [[430, 210, 44], [508, 300, 20], [356, 408, 26], [1190, 300, 38], [1118, 392, 17], [1296, 470, 24], [640, 96, 24], [980, 120, 34], [1060, 60, 14], [250, 520, 18], [1430, 380, 15], [80, 470, 22]]) z.pon(pompa, x, y, q / 44, 0, { medio: 0 });
          /* arena y macizos de delante */
          z.mas(P(loma(onda(8, 752, 14, [1, 2, 4]), 910), z.deg([['#ffe3a8', 0], ['#f6c274', 1]])));
          const c1 = z.guarda(coral(14, '#ffab98', '#ff5f57', 24)), c2 = z.guarda(coral(19, '#ffc3ea', '#e0489c', 22)), a = z.guarda(alga('#a4f0a0', '#19a07f')), v = z.guarda(venera(z, VEN2)), v3 = z.guarda(venera(z, VEN)), es = z.guarda(estrella(z, '#ffe9a0', '#ff8a3d', '#e8662f'));
          z.pon(a, 210, 780, 1.15, 0, { medio: 60 }).pon(c1, 120, 786, 1.08, 0, { medio: 100 }).pon(a, 58, 784, .9, 0, { medio: 60 }).pon(v, 206, 802, .5, 12, { medio: 170 }).pon(c2, 300, 796, .72, 0, { medio: 90 });
          z.pon(a, 1400, 782, 1.1, 0, { medio: 60 }).pon(c2, 1476, 786, 1.1, 0, { medio: 100 }).pon(c1, 1350, 796, .78, 0, { medio: 90 }).pon(v3, 1412, 806, .5, -10, { medio: 170 }).pon(a, 1550, 788, .8, 0, { medio: 60 });
          z.pon(a, 760, 800, .55, 0, { medio: 60 }).pon(c1, 830, 806, .42, 0, { medio: 90 }).pon(es, 500, 806, .7, 12, { medio: 50 }).pon(es, 1130, 800, .6, -14, { medio: 50 }).pon(v, 960, 812, .28, -8, { medio: 170 });
          z.mas(P(loma(onda(18, 832, 12, [2, 3, 5]), 910), z.deg([['#ffd68c', 0], ['#efb05f', 1]])));
        }),
      ],
      /* pista: arena prensada sobre un banco de coral, con el agua debajo */
      suelo: { ...capa(640, 900, 1, z => {
        const r = azar(71), a = z.guarda(alga('#a4f0a0', '#19a07f')), c = z.guarda(coral(24, '#ffab98', '#ff5f57', 24)), c2 = z.guarda(coral(27, '#ffc3ea', '#e0489c', 22)), v = z.guarda(venera(z, VEN2)), v2 = z.guarda(venera(z, VEN)), kr = z.guarda(caracola(z, ['#f1e6ff', '#c7aefb', '#9474e0', '#ff9ec4'])), es = z.guarda(estrella(z, '#ffe9a0', '#ff8a3d', '#e8662f'));
        for (const [i, x, e] of [[a, 60, .42], [c, 470, .4], [a, 540, .5], [c2, 700, .42], [a, 910, .4], [c, 1130, .44], [a, 1330, .46], [c2, 1510, .42]]) z.pon(i, x, 700, e, 0, { medio: 90 });
        z.mas(P('M0 692H1600V752H0Z', z.deg([['#fff6da', 0], ['#ffe2a6', 1]])), P('M0 692H1600V697H0Z', '#ffffff'));
        let motas = '', ondas = '';
        for (let i = 0; i < 34; i++) motas += t`M${r.entre(10, 1590)} ${r.entre(702, 742)}h.1`;
        for (let i = 0; i < 12; i++) ondas += t`M${i * 133 + r.entre(0, 30)} ${r.entre(704, 740)}q16 -5 32 0t32 0`;
        z.mas(R(ondas, '#f3c983', 3, op(.8)), R(motas, '#eab468', 5));
        for (const x of [150, 550, 950, 1350]) z.mas(G(flechas('#19b8b8'), `translate(${x} 0)`), P(t`M${x - 74} 717h44v8h-52ZM${x - 128} 717h32v8h-40Z`, '#19b8b8', op(.55)));
        /* estratos de arena */
        z.mas(P('M0 744H1600V900H0Z', '#f9c878'), P('M0 744H1600V753H0Z', '#ffe9b8'));
        z.mas(P(loma(onda(31, 784, 8, [1, 3, 4]), 900), '#f0ae62'), P(loma(onda(32, 812, 8, [2, 3, 5]), 900), '#e59152'), P(loma(onda(33, 836, 6, [1, 2, 5]), 900), '#cf7549'));
        let piedras = '';
        for (let i = 0; i < 40; i++) piedras += t`M${r.entre(10, 1580)} ${r.entre(764, 850)}h${r.entre(.1, 9)}`;
        z.mas(R(piedras, '#ffdf9f', 7, op(.75)));
        z.pon(v2, 250, 812, .27, 24).pon(es, 440, 798, .62, 16, { medio: 50 }).pon(kr, 620, 830, .24, -24).pon(v, 860, 806, .27, 160).pon(es, 1060, 814, .5, -20, { medio: 50 }).pon(v2, 1240, 818, .25, -16).pon(kr, 1420, 826, .22, 12).pon(kr, 60, 822, .2, -10);
        /* agua con corales al pie */
        const w = onda(35, 852, 5, [4, 7, 9]);
        z.mas(P(loma(x => w(x) - 6, 900, 40), '#ffffff'), P(loma(w, 900, 40), z.deg([['#2fcfd0', 0], ['#0f8fb4', 1]])));
        z.pon(c, 180, 926, .56, 0, { medio: 90 }).pon(a, 520, 926, .6, 0, { medio: 60 }).pon(c2, 1180, 928, .56, 0, { medio: 90 }).pon(a, 110, 926, .5, 0, { medio: 60 }).pon(c, 1560, 928, .52, 0, { medio: 90 });
        let crestas = '';
        for (let i = 0; i < 14; i++) crestas += t`M${i * 114 + r.entre(0, 40)} ${r.entre(868, 890)}q11 -6 22 0t22 0`;
        z.mas(R(crestas, '#a8f3ec', 4, op(.8)));
      }) },
    };

    adornos[1] = [
      [340, 330, z => G(tronco(z, 40, 200, 34, ['#f0c48a', '#cd9560', '#a06a4c']), 'translate(-26 0)') + G(copa(z, tonos.cerca), 'translate(14 -200) scale(.62)')],
      [330, 230, z => G(venera(z, VEN), 'translate(0 -28) scale(1)')],
      [320, 220, z => G(caracola(z, ['#fff1dc', '#ffcf9a', '#eb9f72', '#ff9e94']), 'translate(-50 -10)')],
      [270, 220, z => G(coral(4, '#ffab98', '#ff5f57', 24), 'translate(-14 -12) scale(1.3)')],
      [230, 220, z => G(coral(19, '#ffc3ea', '#e0489c', 22), 'translate(-20 -10)') + G(alga('#a4f0a0', '#19a07f'), 'translate(56 -6) scale(1.1)')],
      [120, 116, z => G(estrella(z, '#ffe9a0', '#ff8a3d', '#e8662f'), 'translate(0 -52) scale(1.12)')],
      [200, 190, z => G(burbuja(z, 58, '#ffffff', '#5fd8f0'), 'translate(-26 -72)') + G(burbuja(z, 28, '#ffffff', '#5fd8f0'), 'translate(58 -118)') + G(burbuja(z, 16, '#ffffff', '#5fd8f0'), 'translate(60 -42)')],
    ];
  }

  /* ═════════════ 2 · VOLCÁN CARAMELO: atardecer magenta entre piruletas y barquillo ═════════════ */
  {
    /* Piruleta con remolino, plantada en (0,0). */
    const piruleta = (z, r, alto, [claro, fuerte, sombra], palo = ['#fff6ea', '#e7b9b4']) => {
      const p = g => [Math.cos(g) * r, Math.sin(g) * r], n = 7;
      let aspas = '';
      for (let i = 0; i < n; i++) {
        const a = TAU * i / n, [x0, y0] = p(a), [x1, y1] = p(a + Math.PI / n);
        aspas += t`M0 0A${r / 2} ${r / 2} 0 0 1 ${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}A${r / 2} ${r / 2} 0 0 0 0 0`;
      }
      const w = Math.max(5, r * .11), id = nuevoId();
      z.defs += `<clipPath id="${id}">${C(0, 0, r, '#000')}</clipPath>`;
      return P(t`M${-w} 0V${-alto}H${w}V0Z`, palo[0]) + P(t`M${w * .2} 0V${-alto}H${w}V0Z`, palo[1]) +
        G(C(0, 0, r, claro) + P(aspas, fuerte) + G(P(mediaLuna(r), sombra, PAR + ' ' + op(.42)), '', `clip-path="url(#${id})"`) +
          R(t`M${-r * .74} ${-r * .2}A${r * .77} ${r * .77} 0 0 1 ${-r * .22} ${-r * .74}`, '#fff', r * .12, op(.85)) + C(-r * .02, -r * .8, r * .055, '#fff', op(.85)), t`translate(0 ${-alto})`);
    };
    const gominola = (z, luz, base, sombra) => {
      const r = azar(7);
      let azucar = '';
      for (let i = 0; i < 16; i++) azucar += t`M${r.entre(-32, 32)} ${r.entre(-66, -6)}h.1`;
      return z.forma('M-44 0C-46 -48 -30 -80 0 -80S46 -48 44 0Q0 12 -44 0Z', base, P('M10 -90C30 -50 26 -20 4 14H60V-90Z', sombra) + E(-20, -52, 13, 20, luz, 'transform="rotate(20 -20 -52)"') + R(azucar, '#fff', 4, op(.65)));
    };
    const baston = (z, color, w = 22) => {
      const d = 'M0 0V-126C0 -176 62 -176 62 -130V-116';
      return R(d, '#fff8f0', w) + `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="15 17" stroke-dashoffset="-6"/>` + R('M7 0V-126C7 -166 55 -166 55 -130V-116', '#8a1f5c', w * .34, op(.2)) + R('M-5 -10V-126C-5 -150 6 -166 24 -169', '#fff', w * .16, op(.8));
    };
    /* Montaña de helado: vueltas de crema cada vez más pequeñas. */
    const helado = (z, w, n, [luz, base, sombra], alfa = 1) => {
      const r = azar(n * 13);
      let s = '', virutas = ['', '', ''];
      for (let i = 0; i < n; i++) {
        const k = 1 - i / n, a = w * (.16 + .84 * k), h = w * .2 * (.45 + .55 * k), y = -w * .17 * i * (1 - i * .018);
        s += G(z.forma(t`M${-a / 2} 0C${-a * .56} ${-h} ${-a * .2} ${-h * 1.1} 0 ${-h * 1.12}S${a * .56} ${-h} ${a / 2} 0C${a * .4} ${h * .5} ${-a * .4} ${h * .5} ${-a / 2} 0Z`, base,
          P(t`M${-a * .6} ${h * .02}Q0 ${h * .3} ${a * .6} ${-h * .5}V${h}H${-a * .6}Z`, sombra) + E(-a * .2, -h * .62, a * .24, h * .22, luz)), t`translate(${(i % 2 ? 1 : -1) * w * .012} ${y}) rotate(-5)`);
      }
      const y = -w * .17 * n * (1 - n * .018);
      for (let i = 0; i < n * 6; i++) { const k = r() * .8, g = r.entre(0, 3); virutas[i % 3] += t`M${r.entre(-.4, .4) * w * (1 - k * .9)} ${y * k - w * .02}l${Math.cos(g) * w * .03} ${Math.sin(g) * w * .03}`; }
      return s + P(t`M${-w * .1} ${y + w * .06}C${-w * .09} ${y - w * .06} ${w * .02} ${y - w * .08} ${w * .04} ${y - w * .17}C${w * .11} ${y - w * .06} ${w * .1} ${y} ${w * .1} ${y + w * .05}Z`, luz) + G(virutas.map((d, i) => R(d, ['#ff4f8b', '#fff6e0', '#2fc4a6'][i], w * .018)).join('') + R(t`M${w * .03} ${y - w * .24}q${w * .02} ${-w * .1} ${w * .1} ${-w * .12}`, '#8a3a4a', w * .014) + C(w * .03, y - w * .2, w * .062, '#e8334f') + C(w * .01, y - w * .22, w * .018, '#ffc2c8'), '', alfa < 1 ? op(alfa) : '');
    };
    /* Acantilado de barquillo con capas de crema y glaseado que chorrea. */
    const barquillo = (z, r, w, capas, [oblea, obleaS, crema, cremaS, glas, glasL]) => {
      const h = 40;
      let s = '';
      for (let i = 0; i < capas; i++) {
        const a = w * (1 - i * .07) + r.entre(-8, 8), x = -a / 2 + r.entre(-6, 6), y = -h * (i + 1), c = i % 2;
        let marcas = '';
        if (!c) for (let q = x + 16; q < x + a; q += 26) marcas += t`M${q} ${y + 9}l-10 ${h - 16}`;
        s += z.forma(redondo([[x, y - 1], [x + a, y - 1], [x + a, y + h], [x, y + h]], c ? 16 : 7), c ? crema : oblea,
          P(t`M${x + a * .62} ${y - 2}H${x + a + 2}V${y + h + 2}H${x + a * .56}Z`, c ? cremaS : obleaS) + (marcas ? R(marcas, obleaS, 4, op(.8)) : ''));
      }
      const a = w * (1 - (capas - 1) * .07) + 18, y = -h * capas, g = chorreo(r, -a / 2 + 4, a / 2 - 4, y - 8, y + 6, [4, 34], 40);
      return s + P(g.d, glas) + P(t`M${-a / 2} ${y + 7}C${-a / 2 - 6} ${y - 26} ${-a * .3} ${y - 26} ${-a * .1} ${y - 24}S${a / 2 + 6} ${y - 26} ${a / 2} ${y + 7}Z`, glas) + P(t`M${-a * .42} ${y - 8}C${-a * .4} ${y - 20} ${-a * .1} ${y - 18} ${a * .1} ${y - 17}Q${-a * .16} ${y - 8} ${-a * .42} ${y - 8}`, glasL);
    };
    const ROSA = ['#ffd9e6', '#ff4f8b', '#a3206e'], MENTA = ['#eafff4', '#2fd0a5', '#14798a'], SOL = ['#fff3c4', '#ffab2e', '#d3542f'], UVA = ['#efe2ff', '#8a5cff', '#4c2bb8'];

    J.escena[2] = {
      cielo: 'linear-gradient(180deg,#a93298 0%,#e24a93 20%,#ff7a86 40%,#ffa57c 58%,#ffd08a 78%)',
      velo: '#ffc39a', oscuro: false, acento: '#e0317f', tinta: '#4a103f',
      capas: [
        capa(0, 790, .05, z => {
          z.borde(C(250, 300, 330, z.rad([['#fff0b0', 0, .95], ['#ffd27a', .35, .55], ['#ffb26a', 1, 0]])), -80, 580);
          /* humo de algodón de azúcar */
          const humo = (pts, c, dx = 0, dy = 0) => pts.map(([x, y, r]) => C(x + dx, y + dy, r, c)).join('');
          const bolas = [[262, 262, 34], [300, 226, 44], [258, 190, 40], [318, 160, 54], [388, 176, 40], [378, 118, 50], [446, 104, 42], [504, 116, 28]];
          z.mas(humo(bolas, '#f27fae', 7, 9), humo(bolas, '#ffa9c4'), humo(bolas.map(([x, y, r]) => [x, y, r * .62]), '#ffc7d6', -9, -11));
          /* volcán */
          const cono = 'M-190 800C-60 750 40 640 104 480C134 404 156 350 168 312Q250 292 338 314C352 354 376 412 406 480C474 640 570 750 710 800Z';
          const lava = 'M174 314C166 346 158 380 148 416C140 446 172 456 180 426C186 400 188 372 200 366C214 362 216 392 212 430C206 490 176 530 166 590C156 650 130 720 90 800H190C214 730 214 670 226 610C238 550 262 500 262 440C262 400 262 372 276 370C292 368 292 410 298 452C304 494 340 486 334 448C328 404 330 350 334 316Q250 296 174 314Z';
          z.borde(z.forma(cono, z.deg([['#c23a86', 0], ['#f0687f', .5], ['#ffb27e', 1]]),
            P('M-190 800C-60 750 40 640 104 480C134 404 156 350 168 312L210 306C180 420 130 600 0 800Z', '#ffa39c', op(.6)) + P('M304 300L338 314C352 354 376 412 406 480C474 640 570 750 710 800H480C410 680 334 480 304 300Z', '#9c2a80', op(.42)) +
            P('M-60 650Q130 604 190 650T330 640T500 660T720 650V690Q600 664 500 690T330 676T190 684T-60 690Z', '#ffd0b0', op(.3)) + P(lava, '#e8743a', 'transform="translate(7 5)"') + P(lava, z.deg([['#ffe681', 0], ['#ffc23f', .4], ['#ff9d3a', 1]])) + R('M186 334C182 360 170 390 163 420M226 440C222 500 192 540 184 596C178 640 166 680 150 720M288 390C294 420 306 440 312 456', '#fff3b8', 7)) +
            E(252, 312, 84, 17, '#a82d5e') + E(252, 315, 74, 12, '#ffe681') + E(236, 313, 34, 5, '#fffbe0'), -190, 710);
          for (const [x, y, q] of [[182, 262, 9], [214, 232, 6], [150, 286, 6], [352, 268, 7]]) z.mas(C(x, y, q, '#ffd45e'), C(x - q * .3, y - q * .3, q * .35, '#fff7cf'));
          /* sierra de helado y nubes de algodón */
          const hl = z.guarda(helado(z, 330, 6, ['#ffd9cf', '#ffb3ab', '#f58c9c'], .6)), h2 = z.guarda(helado(z, 230, 5, ['#ffe3c0', '#ffc59a', '#f99b86'], .6));
          z.pon(h2, 1010, 720, 1.05, 0, { mas: op(.75), medio: 130 }).pon(hl, 1230, 730, 1.12, 0, { mas: op(.8), medio: 180 }).pon(h2, 1452, 726, 1.15, 0, { mas: op(.75), medio: 130 });
          const n1 = z.guarda(nube(z, azar(11), 230, 58, '#ffc4d4', '#f590b0', 6) + R('M-60 -16c0 -22 30 -22 30 -4c0 14 -18 14 -18 4M22 -12c0 -26 36 -26 36 -4c0 16 -22 16 -22 4', '#f590b0', 5, op(.8)));
          z.pon(n1, 760, 180, 1, 0, { mas: op(.85) }).pon(n1, 1190, 130, .8, 0, { mas: op(.75) }).pon(n1, 1420, 260, 1.05, 0, { mas: op(.85) }).pon(n1, 960, 300, .62, 0, { mas: op(.55) }).pon(n1, 620, 330, .5, 0, { mas: op(.45) }).pon(n1, 56, 170, .7, 0, { mas: op(.7) });
          z.mas(P(loma(onda(3, 706, 16), 800), z.deg([['#ffb98a', 0], ['#ffd596', 1]])));
        }),
        capa(400, 790, .15, z => {
          const r = azar(21), W = ['#ffc98c', '#f0a070', '#ffe3d6', '#fbc0bc', '#ef6f9f', '#ff9dbd'];
          z.mas(P(loma(onda(12, 664, 26, [1, 2, 3]), 800), z.deg([['#ff9a8c', 0], ['#ffc08a', 1]])));
          const b1 = z.guarda(barquillo(z, r, 230, 5, W)), b2 = z.guarda(barquillo(z, r, 160, 3, W));
          z.pon(b1, 1196, 716, 1, 0, { medio: 130 }).pon(b2, 1350, 716, 1, 0, { medio: 100 }).pon(b2, 1070, 720, .8, 0, { medio: 100 }).pon(b2, 640, 716, .8, 0, { medio: 100 }).pon(b1, 36, 724, .72, 0, { medio: 130 });
          const p1 = z.guarda(piruleta(z, 40, 120, ['#ffe1e4', '#f98bab', '#cc4f8c'], ['#ffeedd', '#f3bfae'])), p2 = z.guarda(piruleta(z, 40, 120, ['#fff0d0', '#ffb869', '#e0705f'], ['#ffeedd', '#f3bfae']));
          for (const [p, x, y, e] of [[p1, 480, 700, 1], [p2, 540, 706, .7], [p2, 760, 700, .8], [p1, 890, 706, .7], [p2, 960, 700, 1], [p1, 1450, 700, 1.05], [p2, 1524, 706, .75], [p1, 180, 700, .8]]) z.pon(p, x, y, e, 0, { medio: 60 });
          z.mas(P(loma(onda(14, 700, 14, [2, 3, 4]), 800), z.deg([['#f77f93', 0], ['#ffa98a', 1]])));
        }),
        capa(330, 790, .32, z => {
          const r = azar(31);
          z.mas(P(loma(onda(16, 672, 20, [1, 3, 4]), 800), z.deg([['#ec5a8e', 0], ['#d63f8c', .5]])));
          /* río de caramelo */
          const f = onda(17, 712, 9, [2, 3]);
          z.mas(P(loma(x => f(x) - 10, 800), '#ffe9a3'), P(loma(f, 800), z.deg([['#ffc23f', 0], ['#f7912f', 1]])));
          const p1 = z.guarda(piruleta(z, 74, 214, ROSA)), p2 = z.guarda(piruleta(z, 74, 214, MENTA)), p3 = z.guarda(piruleta(z, 74, 214, SOL)), p4 = z.guarda(piruleta(z, 74, 214, UVA));
          const g1 = z.guarda(gominola(z, '#a8f5d2', '#34c9a3', '#1b9a94')), g2 = z.guarda(gominola(z, '#ffc1da', '#ff5c97', '#c92f80')), g3 = z.guarda(gominola(z, '#ffe9a0', '#ffb52e', '#ef7f2f')), b = z.guarda(baston(z, '#ff3f6e'));
          for (const [p, x, y, e] of [[p4, 196, 708, .72], [p2, 104, 712, 1.06], [b, 268, 710, .8], [p1, 372, 712, .8], [p3, 1108, 710, .8], [p1, 1236, 710, 1.08], [b, 1324, 710, .9], [p2, 1424, 712, .84], [p4, 1524, 710, .7], [p3, 706, 708, .44], [p2, 846, 710, .38]]) z.pon(p, x, y, e, 0, { medio: 100 });
          for (const [g, x, y, e] of [[g2, 44, 716, .74], [g3, 158, 720, .72], [g1, 318, 720, .66], [g2, 446, 722, .56], [g1, 600, 720, .5], [g3, 770, 722, .5], [g2, 960, 722, .6], [g1, 1160, 720, .8], [g3, 1284, 722, .62], [g2, 1476, 720, .8]]) z.pon(g, x, y, e, 0, { medio: 60 });
          z.mas(P(loma(onda(19, 728, 6, [2, 5]), 800), '#c93487'));
        }),
        capa(0, 900, .62, z => {
          /* caramelo que gotea del techo, más largo en los lados */
          const cerca = x => { const d = Math.min(x, ANCHO - x); return 8 + 92 * Math.exp(-d * d / 60000); };
          const a = chorreo(azar(43), 0, ANCHO, -10, 14, x => cerca(x) * 1.35, 74), b = chorreo(azar(44), 0, ANCHO, -10, 8, cerca, 66);
          z.mas(P(a.d, '#b4452c'), P(b.d, z.deg([['#ff9a2e', 0], ['#ffc545', 1]])), R(b.luz, '#fff0b0', 6));
          const p1 = z.guarda(piruleta(z, 104, 330, ROSA)), p2 = z.guarda(piruleta(z, 104, 330, SOL)), p3 = z.guarda(piruleta(z, 104, 330, UVA)), b1 = z.guarda(baston(z, '#ff3f6e', 24));
          const g1 = z.guarda(gominola(z, '#a8f5d2', '#2cc4a0', '#128a8c')), g2 = z.guarda(gominola(z, '#ffc1da', '#ff4f8b', '#b8246f')), g3 = z.guarda(gominola(z, '#ffeaa0', '#ffb52e', '#ea6f2c')), g4 = z.guarda(gominola(z, '#d8c4ff', '#8a5cff', '#5a34cc'));
          z.pon(p1, 20, 790, 1.16, -4, { medio: 130 }).pon(p3, 1484, 790, .8, 6, { medio: 130 }).pon(p2, 146, 796, .56, 7, { medio: 130 }).pon(b1, 1392, 790, 1, -4, { medio: 90 });
          z.mas(P(loma(onda(23, 756, 12, [1, 2, 4]), 910), z.deg([['#8f2a6c', 0], ['#5b1a52', .6]])));
          for (const [g, x, y, e] of [[g1, 84, 778, 1], [g3, 176, 786, .8], [g4, 262, 792, .66], [g2, 352, 794, .52], [g3, 1330, 786, .86], [g1, 1424, 782, 1.04], [g2, 1526, 784, 1], [g4, 1240, 796, .6], [g1, 620, 806, .42], [g2, 700, 808, .5], [g3, 980, 806, .44], [g4, 1060, 810, .36]]) z.pon(g, x, y, e, 0, { medio: 60 });
          const c = chorreo(azar(45), 0, ANCHO, 790, 812, [4, 40], 70);
          z.mas(P('M0 800H1600V910H0Z', '#4a1446'), P(c.d, z.deg([['#ff8fb8', 0], ['#ef4f8f', 1]])), P('M0 786H1600V798H0Z', '#ffc1d6'), R(c.luz, '#ffc1d6', 5));
          const r = azar(46), conf = ['#ffd23f', '#6fe8c6', '#fff3e0', '#a884ff'];
          for (const k of conf) { let d = ''; for (let i = 0; i < 11; i++) { const g = r.entre(0, 3); d += t`M${r.entre(10, 1580)} ${r.entre(848, 890)}l${Math.cos(g) * 9} ${Math.sin(g) * 9}`; } z.mas(R(d, k, 6)); }
        }),
      ],
      /* pista: tarta de barquillo con glaseado de vainilla y caramelo que rebosa */
      suelo: { ...capa(640, 900, 1, z => {
        const r = azar(71), g1 = z.guarda(gominola(z, '#a8f5d2', '#2cc4a0', '#128a8c')), g2 = z.guarda(gominola(z, '#ffc1da', '#ff4f8b', '#b8246f')), g3 = z.guarda(gominola(z, '#ffeaa0', '#ffb52e', '#ea6f2c')), p = z.guarda(piruleta(z, 24, 44, MENTA));
        for (const [q, x, e] of [[g2, 70, .3], [g1, 112, .22], [p, 330, .8], [g3, 480, .28], [g1, 690, .32], [g2, 730, .22], [p, 900, .7], [g3, 1130, .3], [g2, 1300, .26], [p, 1450, .8], [g1, 1530, .28]]) z.pon(q, x, 701, e, 0, { medio: 60 });
        z.mas(P('M0 692H1600V752H0Z', z.deg([['#fffaf0', 0], ['#ffe3c2', 1]])), P('M0 692H1600V697H0Z', '#ffffff'));
        const conf = ['#ff8fb8', '#7fdcc6', '#ffc861', '#b79bff'];
        for (const k of conf) { let d = ''; for (let i = 0; i < 12; i++) { const g = r.entre(-.5, .5); d += t`M${r.entre(10, 1580)} ${r.entre(704, 738)}l${Math.cos(g) * 9} ${Math.sin(g) * 5}`; } z.mas(R(d, k, 5)); }
        for (const x of [150, 550, 950, 1350]) z.mas(G(flechas('#ec2f7d'), `translate(${x} 0)`), P(t`M${x - 74} 717h44v8h-52ZM${x - 128} 717h32v8h-40Z`, '#ec2f7d', op(.55)));
        /* capas de la tarta */
        const oblea = (y, h) => {
          let x1 = '', x2 = '';
          for (let x = -40; x < ANCHO + 40; x += 40) { x1 += `M${x} ${y + h}l${h} ${-h}`; x2 += `M${x} ${y}l${h} ${h}`; }
          return P(`M0 ${y}H1600V${y + h}H0Z`, z.deg([['#f5b765', 0], ['#e0913f', 1]])) + R(x1 + x2, '#c4702f', 5, op(.75)) + R(x1, '#ffd892', 2, op(.8)) + P(`M0 ${y}H1600V${y + 4}H0Z`, '#ffd892');
        };
        z.mas(oblea(744, 48), P('M0 790H1600V818H0Z', z.deg([['#ff9dbd', 0], ['#ec4f8c', 1]])), oblea(816, 40), P('M0 854H1600V900H0Z', z.deg([['#7a2a4e', 0], ['#4a1540', 1]])));
        let crema = '';
        for (let x = 0; x < ANCHO; x += 50) crema += t`M${x + 6} 797q18 -7 36 0`;
        z.mas(R(crema, '#ffc9da', 5));
        const y0 = chorreo(azar(73), 0, ANCHO, 740, 752, [6, 74], 80), y1 = chorreo(azar(73), 0, ANCHO, 740, 748, [2, 62], 80);
        z.mas(P(y0.d, '#b8502a'), P(y1.d, z.deg([['#ffd45e', 0], ['#f98f2c', 1]])), P('M0 740H1600V747H0Z', '#fff0b0'), R(y1.luz, '#fff3c4', 6));
        z.mas(P(seto(azar(75), 882, 7, 64, 910), '#c23487'), P(seto(azar(77), 892, 5, 50, 910), '#ff7fae'));
      }) },
    };

    adornos[2] = [
      [230, 330, z => G(piruleta(z, 88, 220, ROSA), 'rotate(-3)')],
      [240, 280, z => G(piruleta(z, 66, 190, MENTA), 'translate(-20 0) rotate(-5)') + G(piruleta(z, 40, 110, SOL), 'translate(56 0) rotate(8)')],
      [170, 240, z => G(baston(z, '#ff3f6e', 28), 'translate(-34 -14) scale(1.12)')],
      [240, 150, z => G(gominola(z, '#ffc1da', '#ff4f8b', '#b8246f'), 'translate(-50 -10) scale(1.3)') + G(gominola(z, '#ffeaa0', '#ffb52e', '#ea6f2c'), 'translate(58 -8) scale(1)') + G(gominola(z, '#a8f5d2', '#2cc4a0', '#128a8c'), 'translate(8 -4) scale(.7)')],
      [290, 270, z => barquillo(z, azar(5), 230, 5, ['#f5b765', '#d98a42', '#fff0dc', '#f8cdb6', '#ff5c97', '#ffb0ce'])],
      [200, 330, z => z.forma(redondo([[-64, -146], [64, -146], [10, 0], [-10, 0]], 9), '#f5b765', P('M14 -150H70L14 6H-4Z', '#d98a42') + R('M-90 -120L30 0M-70 -150L50 -30M-30 -160L70 -60M90 -120L-30 0M70 -150L-50 -30M30 -160L-70 -60', '#c4702f', 5, op(.6))) + P(redondo([[-74, -160], [74, -160], [68, -134], [-68, -134]], 11), '#ffd892') + P(redondo([[10, -160], [74, -160], [68, -134], [6, -134]], 11), '#eeb062') + G(helado(z, 160, 4, ['#fff3f6', '#ffb7cf', '#ef7fae']), 'translate(0 -168)')],
      [250, 230, z => z.forma('M-112 0C-76 -30 -50 -110 -40 -176Q0 -190 42 -176C52 -110 78 -30 114 0Q0 12 -112 0Z', z.deg([['#c23a86', 0], ['#ec5f86', 1]]), P('M-112 0C-76 -30 -50 -110 -40 -176L-14 -180C-20 -110 -40 -30 -70 10Z', '#ff94a4') + P('M22 -180H60L130 10H70C46 -40 30 -110 22 -180Z', '#8f2a78') +
        P('M-38 -180C-26 -160 -34 -130 -30 -108C-26 -92 -12 -98 -10 -116C-8 -130 2 -126 2 -110C2 -80 -6 -60 0 -44C8 -30 20 -44 18 -64C16 -90 22 -96 26 -112C32 -132 28 -160 42 -180Z', '#ffc23f')) + E(1, -178, 42, 9, '#ffe681') + C(-10, -200, 13, '#ffa9c4') + C(12, -210, 17, '#ffc7d6')],
    ];
  }

  /* ═════════════ 3 · MONTAÑA HELADA: noche azul con aurora, iglú encendido y pinos nevados ═════════════ */
  {
    const HIELO = ['#d9f8ff', '#8fdcf5', '#4aa3e0', '#ffffff'], HIELO2 = ['#e6dcff', '#b9a6f7', '#7d6bdb', '#ffffff'];
    /* Pico con cara de luz, cara de sombra y nieve en la cumbre. */
    const pico = (z, r, x, y, izq, der, abajo, [luz, sombra, nieve, nieveS], pie) => {
      const h = abajo - y, cresta = [[x, y]], n = 6;
      for (let i = 1; i <= n; i++) cresta.push([x + (i % 2 ? 1 : -1) * h * r.entre(.03, .09) + h * .05 * i / n, y + h * i / n]);
      const borde = (x1, s) => { const p = []; for (let i = 1; i <= 5; i++) { const k = i / 5; p.push([x + (x1 - x) * k + (i < 5 ? s * h * r.entre(-.03, .05) : 0), y + h * k * (i < 5 ? r.entre(.96, 1.04) : 1)]); } return p; };
      const bi = borde(izq, -1), bd = borde(der, 1);
      const pol = p => 'M' + p.map(q => q.map(Math.round).join(' ')).join('L') + 'Z';
      const cara2 = pol([...cresta, ...bd.slice().reverse()]), todo = pol([[x, y], ...bd, ...bi.reverse()]);
      const en = (x1, k, a) => [x + (x1 - x) * k * a, y + h * k];
      const manto = (x1, ks) => pol([[x, y - 4], en(x1, .3, 1.3), ...ks.map(([a, k]) => en(x1, k, a)), [x + h * .015, y + h * .42], cresta[1]]);
      const g = (c, k) => z.deg([[c, 0], [c, k], [pie, 1]]);
      return z.forma(todo, g(luz, .35), P(pol([[x - (x - izq) * .3, y + h * .36], [x - (x - izq) * .2, y + h * .7], [x - (x - izq) * .5, abajo], [izq, abajo]]), '#ffffff', op(.18)) + P(cara2, g(sombra, .35)) + P(pol([[x + (der - x) * .3, y + h * .3], [der, abajo], [x + (der - x) * .45, abajo], [x + (der - x) * .2, y + h * .62]]), sombra, op(.5)) +
        P(manto(izq, [[1, .36], [.72, .31], [.62, .43], [.4, .32], [.24, .4]]), nieve) + P(manto(der, [[1, .32], [.74, .28], [.6, .4], [.4, .3], [.2, .38]]), nieveS));
    };
    /* Pino nevado de h de alto, plantado en (0,0). */
    const pino = (z, h, pisos, [verde, sombra, nieve, nieveS, tronco]) => {
      const w = h * .56;
      let s = P(t`M${-h * .035} 0L${-h * .025} ${-h * .2}H${h * .025}L${h * .035} 0Z`, tronco);
      for (let i = 0; i < pisos; i++) {
        const a = w * (1 - i / (pisos + .5)), y0 = -h * (.1 + .8 * i / pisos), alto = h * (.36 - .025 * i), cima = Math.max(-h, y0 - alto);
        const falda = (k, n, cuelga) => {
          const pts = [], b = a / 2 * k, y = cima + (y0 - cima) * k;
          for (let j = 0; j <= n; j++) pts.push([b - 2 * b * j / n, y - Math.sin(Math.PI * j / n) * -cuelga]);
          return t`M0 ${cima}Q${b * .34} ${cima + (y - cima) * .7} ${b} ${y}` + bultos(pts, .58, t`Q${-b * .34} ${cima + (y - cima) * .7} 0 ${cima}Z`, 1).replace(/^M[-\d. ]+/, '');
        };
        const id = nuevoId(), verdeD = falda(1, 6, h * .02);
        s += z.forma(verdeD, verde, P(t`M${a * .06} ${cima - 4}Q${a * .16} ${y0 - alto * .4} ${a * .02} ${y0 + h * .05}H${a}V${cima - 4}Z`, sombra)) +
          z.forma(falda(.72, 4, h * .035), nieve, P(t`M${a * .05} ${cima - 4}Q${a * .14} ${y0 - alto * .5} ${a * .04} ${y0 + h * .05}H${a}V${cima - 4}Z`, nieveS));
      }
      return s;
    };
    const iglu = (z, resplandor) => {
      const casa = 'M-134 6C-138 -84 -80 -138 0 -138S138 -84 134 6Q0 16 -134 6Z';
      return (resplandor ? E(150, 6, 120, 13, '#ffc978', op(.55)) : '') + z.forma(casa, z.deg([['#ffffff', 0], ['#cfeafa', 1]]),
        P('M30 -150C90 -110 100 -40 70 20H150V-150Z', '#9cc9ec', op(.75)) + R('M-140 -34Q0 -22 140 -34M-126 -76Q0 -64 126 -76M-86 -114Q0 -104 86 -114M-88 -30V10M-30 -27V12M-104 -70L-110 -32M-50 -66L-54 -30M4 -66V-28M-54 -108L-62 -72M2 -106V-68M54 -108L62 -72M-20 -136L-22 -108M30 -134L34 -108', '#86bbe4', 4)) +
        P(mata(azar(4), 150, 26, 6), '#ffffff', 'transform="translate(-6 -126) rotate(-3)"') +
        P('M38 8V-40C38 -78 66 -98 98 -98S160 -78 160 -40V8Z', '#a9d3ef') + P('M28 8V-40C28 -78 56 -98 88 -98S148 -78 148 -40V8Z', '#f4fcff') +
        P('M50 8V-38C50 -62 68 -76 88 -76S126 -62 126 -38V8Z', z.deg([['#ff9a4d', 0], ['#ffd978', .6], ['#fff0b8', 1]])) + P('M104 -73C118 -68 126 -56 126 -38V8H112V-38C112 -54 110 -66 104 -73Z', '#f07a3c', op(.6)) +
        R('M34 -52L52 -46M42 -76L58 -64M68 -94L74 -76M108 -94L102 -76M134 -78L120 -64M142 -52L126 -46', '#b9dcf3', 4) +
        R('M-58 -140V-196', '#c98a5c', 6) + P('M-56 -196C-36 -206 -26 -186 -4 -192L-14 -176L-4 -160C-26 -154 -36 -174 -56 -164Z', '#ff6b4a') + P('M-30 -193C-22 -190 -14 -190 -4 -192L-14 -176L-4 -160C-14 -158 -22 -160 -30 -163Z', '#dc4643');
    };
    const muneco = z => z.forma(t`M-52 0C-66 -20 -58 -66 0 -66S66 -20 52 0Q0 10 -52 0Z`, '#ffffff', P('M14 -74C40 -50 38 -10 10 14H80V-74Z', '#b9dcf3')) + z.forma('M-34 -88A34 32 0 1 1 34 -88A34 32 0 1 1 -34 -88Z', '#ffffff', P('M10 -124C30 -104 26 -74 6 -56H60V-124Z', '#b9dcf3')) +
      R('M-46 -44L-84 -66M-72 -59l-6 -12M46 -44L82 -72M70 -63l12 2', '#8a5a43', 6) + P('M-36 -66Q0 -50 36 -66L38 -54Q0 -38 -38 -54Z', '#ff6b4a') + P('M14 -54L32 -52L38 -22L20 -20Z', '#dc4643') +
      C(-12, -94, 4.5, '#2b3a6b') + C(12, -94, 4.5, '#2b3a6b') + P('M-2 -88L-34 -80L-2 -78Q4 -83 -2 -88Z', '#ff9a3d') + R('M-6 -72Q4 -66 14 -74', '#2b3a6b', 3.5) + C(0, -34, 4, '#2b3a6b') + C(0, -18, 4, '#2b3a6b') +
      P('M-30 -112Q0 -124 30 -112L24 -144Q0 -152 -24 -144Z', '#3f63c8') + P('M-32 -110Q0 -124 32 -110Q34 -102 28 -102Q0 -114 -28 -102Q-34 -102 -32 -110', '#ffd23f') + C(0, -152, 9, '#ffd23f');
    const NIEVE = ['#1f7d8c', '#155a78', '#ffffff', '#bfe0f5', '#7a5348'];

    J.escena[3] = {
      cielo: 'linear-gradient(180deg,#151f5e 0%,#23418f 26%,#3468b4 48%,#6fb8de 66%,#cdeef7 82%)',
      velo: '#2b539f', oscuro: true, acento: '#ffd23f', tinta: '#16265f',
      capas: [
        capa(0, 790, .05, z => {
          const r = azar(3);
          let e1 = '', e2 = '';
          for (let i = 0; i < 70; i++) { const y = 420 * r() ** 1.5; if (i % 4) e1 += t`M${r.entre(5, 1590)} ${y}h.1`; else e2 += t`M${r.entre(5, 1590)} ${y}h.1`; }
          z.mas(R(e1, '#d5ecff', 3.5, op(.75)), R(e2, '#ffffff', 6, op(.9)));
          /* aurora: telones de luz hechos de muchas tiras verticales que se funden */
          const telon = (sem, y, amp, alto, color, claro, fuerza, paso = 34) => {
            const f = onda(sem, y, amp, [1, 2, 3]), g = onda(sem + 5, alto, alto * .45, [2, 3, 5]), q = azar(sem), n = Math.round(ANCHO / paso);
            const tinta = z.deg([[color, 0, 0], [color, .5, fuerza * .45], [claro, .78, fuerza], [claro, .88, fuerza * .7], [color, 1, 0]]);
            for (let k = 0; k < 2; k++) {
              let tiras = '';
              for (let i = 0; i < n; i++) {
                const x = (i + (k ? q.entre(-.3, .3) : 0)) * paso, w = k ? q.entre(8, 22) : paso * 2.1, a = g(x) * (k ? q.entre(1, 1.45) : 1), y0 = f(x) + (k ? 8 : 0);
                for (const v of x + w + a * .2 > ANCHO ? [x, x - ANCHO] : [x]) tiras += `<path d="${junta(t`M${v} ${y0}l${w} ${f(x + w) - y0}l${a * .12} ${-a}h${-w}Z`)}"/>`;
              }
              z.mas(G(tiras, '', `fill="${tinta}" fill-opacity="${k ? '.5' : '.62'}"`));
            }
          };
          telon(8, 190, 90, 190, '#6d5bff', '#d08bff', .55, 46);
          telon(21, 290, 90, 200, '#1fc7a6', '#8dffc8', .8, 40);
          /* sierra lejana */
          const p = azar(9), PAL = ['#8fc6e6', '#5f9fd2', '#e6f7ff', '#b5dcf2'];
          for (const [x, y, a, b] of [[640, 520, 200, 190], [900, 540, 190, 170], [470, 560, 150, 160], [760, 570, 130, 150], [1050, 510, 180, 200], [1490, 520, 190, 180], [60, 510, 200, 190]]) z.borde(pico(z, p, x, y, x - a, x + b, 760, PAL, '#c9ecf7'), x - a, x + b);
        }),
        capa(320, 790, .15, z => {
          const p = azar(15), PAL = ['#7cc4ea', '#3f7fc4', '#ffffff', '#b7dcf5'];
          z.borde(pico(z, p, 190, 372, -80, 420, 790, PAL, '#c4e9f7'), -80, 420);
          z.borde(pico(z, p, 1500, 440, 1330, 1690, 790, PAL, '#c4e9f7'), 1330, 1690);
          z.mas(pico(z, p, 1080, 480, 930, 1230, 790, PAL, '#c4e9f7'), pico(z, p, 1270, 344, 1040, 1500, 790, PAL, '#c4e9f7'), pico(z, p, 450, 520, 330, 600, 790, PAL, '#c4e9f7'));
          const pn = z.guarda(pino(z, 100, 3, ['#4f9dba', '#3a7fae', '#f2fbff', '#c5e4f5', '#6f86ab']));
          z.mas(P(loma(onda(6, 690, 16, [1, 2, 3]), 800), z.deg([['#e4f6fd', 0], ['#b5dcf2', 1]])));
          for (const [x, y, e] of [[560, 700, .9], [610, 704, .66], [650, 698, 1.05], [880, 704, .7], [925, 700, .95], [970, 706, .6], [1420, 700, 1], [1380, 706, .7], [470, 706, .6]]) z.pon(pn, x, y, e, 0, { medio: 40 });
          z.mas(P(loma(onda(9, 712, 10, [2, 3]), 800), '#cbe9f8'));
        }),
        capa(420, 790, .32, z => {
          const pn = z.guarda(pino(z, 190, 4, ['#2c8fa0', '#1d6a90', '#ffffff', '#c3e2f6', '#6b5a68']));
          z.mas(P(loma(onda(12, 700, 20, [1, 2, 4]), 800), z.deg([['#ffffff', 0], ['#c3e4f6', .8]])));
          for (const [x, y, e] of [[136, 706, .9], [66, 716, 1.08], [470, 712, .72], [520, 718, .5], [1030, 712, .7], [1090, 718, 1.05], [1390, 716, 1.15], [1470, 712, .8], [1540, 720, 1], [780, 716, .4], [736, 718, .5]]) z.pon(pn, x, y, e, 0, { medio: 70 });
          z.mas(G(iglu(z, true), 'translate(286 698)'), G(muneco(z), 'translate(1240 702) scale(.98)'));
          z.mas(P(loma(onda(14, 728, 9, [1, 3, 5]), 800), z.deg([['#f4fcff', 0], ['#bfe1f5', 1]])));
        }),
        capa(0, 900, .62, z => {
          const grande = z.guarda(pino(z, 620, 6, NIEVE)), chico = z.guarda(pino(z, 330, 5, NIEVE));
          z.pon(grande, -6, 800, 1, 0, { medio: 200 }).pon(chico, 1450, 796, .92, 0, { medio: 120 }).pon(chico, 1524, 806, .62, 0, { medio: 120 }).pon(chico, 150, 804, .5, 0, { medio: 120 });
          const r = azar(33);
          let c1 = '', c2 = '';
          for (let i = 0; i < 46; i++) { const p = t`M${r.entre(10, 1590)} ${r.entre(20, 660)}h.1`; i % 3 ? c1 += p : c2 += p; }
          z.mas(R(c1, '#ffffff', 7, op(.8)), R(c2, '#ffffff', 12, op(.85)));
          const copo = z.guarda(G([0, 60, 120].map(g => `<path d="M0 -20V20M-6 -15L0 -9L6 -15M-6 15L0 9L6 15" transform="rotate(${g})"/>`).join(''), '', 'fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"'));
          for (const [x, y, e, g] of [[330, 130, 1, 10], [232, 330, .7, 30], [1230, 170, 1.1, 0], [1330, 380, .75, 20], [560, 70, .7, 14], [1010, 80, .8, 40], [400, 480, .6, 0], [1130, 520, .55, 8]]) z.pon(copo, x, y, e, g, { medio: 30, mas: op(.9) });
          z.mas(P(loma(onda(18, 758, 14, [1, 2, 4]), 910), z.deg([['#ffffff', 0], ['#a9d3f0', .8]])));
          const k1 = z.guarda(cristales([[-34, 34, 74, -20], [36, 36, 88, 18], [0, 46, 130, -2]], HIELO)), k2 = z.guarda(cristales([[-26, 28, 60, -22], [28, 30, 70, 20], [0, 36, 104, 3]], HIELO2));
          z.pon(k1, 268, 800, .9, 0, { medio: 70 }).pon(k2, 206, 806, .8, 0, { medio: 60 }).pon(k1, 1366, 802, 1, 0, { medio: 70 }).pon(k2, 1300, 808, .74, 0, { medio: 60 }).pon(k1, 700, 812, .42, 0, { medio: 70 }).pon(k2, 960, 814, .46, 0, { medio: 60 });
          z.mas(P(loma(onda(26, 816, 13, [1, 3, 4]), 910), z.deg([['#f2fbff', 0], ['#8fc2ea', 1]])));
        }),
      ],
      /* pista: hielo pulido sobre un bloque azul, con nieve en el borde */
      suelo: { ...capa(640, 900, 1, z => {
        const r = azar(81), k1 = z.guarda(cristales([[-20, 22, 40, -20], [22, 22, 48, 18], [0, 28, 72, -2]], HIELO)), k2 = z.guarda(cristales([[-18, 20, 36, -22], [18, 20, 44, 20], [0, 24, 62, 3]], HIELO2)), m = z.guarda(P(mata(azar(5), 110, 26, 6), '#ffffff'));
        for (const [q, x, e] of [[m, 90, 1], [k1, 330, .62], [m, 372, .6], [k2, 700, .6], [m, 660, .8], [m, 930, .7], [k1, 1120, .56], [m, 1290, .9], [k2, 1480, .62], [m, 1520, .7]]) z.pon(q, x, 700, e, 0, { medio: 60 });
        z.mas(P('M0 692H1600V752H0Z', z.deg([['#f6feff', 0], ['#b4e6fa', 1]])), P('M0 692H1600V697H0Z', '#ffffff'));
        let br = '', ra = '';
        for (let i = 0; i < 20; i++) { const x = i * 80 + r.entre(0, 50); br += t`M${x} ${r.entre(702, 740)}h${r.entre(20, 70)}`; if (i % 2) ra += t`M${x} ${r.entre(704, 734)}q30 ${r.entre(-6, 6)} 60 ${r.entre(-4, 4)}`; }
        z.mas(R(br, '#ffffff', 5, op(.9)), R(ra, '#7cc8ec', 2.5, op(.8)));
        for (const x of [150, 550, 950, 1350]) z.mas(G(flechas('#2f6ff0'), `translate(${x} 0)`), P(t`M${x - 74} 717h44v8h-52ZM${x - 128} 717h32v8h-40Z`, '#2f6ff0', op(.5)));
        z.mas(P('M0 744H1600V900H0Z', z.deg([['#8ce0f7', 0], ['#4aa8e6', .45], ['#2461bd', 1]])));
        /* facetas y reflejos dentro del hielo */
        let f1 = '', f2 = '', f3 = '', bu = '';
        const lados = 10, paso = ANCHO / lados, picos = [...Array(lados)].map((_, i) => [(i + r.entre(.3, .7)) * paso, r.entre(790, 836)]);
        for (let i = -1; i < lados; i++) {
          const en = k => { const q = picos[(k + lados) % lados]; return [q[0] + Math.floor(k / lados) * ANCHO, q[1]]; }, [a, y] = en(i), [b, y2] = en(i + 1), m = (i + 1) * paso;
          f1 += t`M${m - paso} 744L${a} ${y}L${m} 744Z`; f2 += t`M${m} 744L${a} ${y}L${m - 20} 900L${b} ${y2}Z`; f3 += t`M${a} ${y}L${m - 20} 900H${m - paso - 20}Z`;
          if (i % 2) for (let j = 0; j < 4; j++) bu += t`M${m + r.entre(20, 130)} ${r.entre(790, 876)}h.1`;
        }
        z.mas(P(f1, '#ffffff', op(.26)), P(f2, '#ffffff', op(.1)), P(f3, '#143f96', op(.2)), P('M250 744h34L196 900h-34ZM300 744h12L224 900h-12ZM1010 744h40L962 900h-40ZM1066 744h12L990 900h-12Z', '#ffffff', op(.3)), R(bu, '#d9f8ff', 7, op(.6)), R('M210 800l26 22l-12 24l30 20M820 790l-22 26l18 20l-20 26M1270 806l24 18l-8 26l26 16', '#d9f8ff', 3.5, op(.8)));
        const n0 = chorreo(azar(83), 0, ANCHO, 738, 762, [2, 30], 66), n1 = chorreo(azar(83), 0, ANCHO, 738, 757, [0, 22], 66);
        z.mas(P(n0.d, '#8cc3ee'), P(n1.d, z.deg([['#ffffff', 0], ['#e4f5fd', 1]])));
        z.pon(k1, 460, 906, .95, 0, { medio: 60 }).pon(k2, 1060, 906, 1, 0, { medio: 60 }).pon(k2, 60, 908, .9, 0, { medio: 60 }).pon(k1, 1430, 906, .9, 0, { medio: 60 });
        z.mas(P(loma(onda(85, 878, 9, [2, 5, 7]), 910), '#a9d6f5'), P(loma(onda(87, 889, 6, [3, 4, 8]), 910), '#eefaff'));
      }) },
    };

    adornos[3] = [
      [210, 330, z => pino(z, 310, 5, NIEVE)],
      [320, 230, z => G(iglu(z), 'translate(-12 -12) scale(.96)')],
      [230, 210, z => G(cristales([[-34, 34, 74, -20], [36, 36, 88, 18], [0, 46, 130, -2]], HIELO), 'translate(0 -14) scale(1.35)') + P(mata(azar(8), 190, 30, 7), '#ffffff') + P(mata(azar(9), 110, 16, 5), '#d5ebf8', 'transform="translate(34 0)"')],
      [190, 176, z => G(cristales([[-26, 28, 60, -22], [28, 30, 70, 20], [0, 36, 104, 3]], HIELO2), 'translate(0 -12) scale(1.35)') + P(mata(azar(11), 160, 26, 6), '#ffffff') + P(mata(azar(12), 90, 14, 5), '#d5ebf8', 'transform="translate(-26 0)"')],
      [210, 190, z => G(muneco(z), 'translate(0 -6)')],
      [300, 230, z => pico(z, azar(4), -10, -214, -136, 136, 0, ['#7cc4ea', '#3f7fc4', '#ffffff', '#b7dcf5'], '#c4e9f7')],
      [260, 130, z => R('M-104 -46V-12M-40 -46V-10M40 -46V-10', '#c98a1e', 9) + R('M-112 -6H70C104 -6 116 -34 100 -62', '#ffc02e', 11) + R('M-108 -8H70', '#ffe58a', 3) + P(redondo([[-118, -70], [92, -70], [100, -46], [-118, -46]], 11), '#ff6b4a') + P(redondo([[-118, -70], [92, -70], [94, -63], [-118, -63]], 5), '#ff9a7d') + P(redondo([[20, -70], [92, -70], [100, -46], [8, -46]], 11), '#dc4643', op(.6)) + R('M94 -60C120 -84 104 -106 74 -100', '#7a4dff', 6)],
    ];
  }

  /* ═════════════ 4 · LUNA NEÓN: noche violeta con planetas, cráteres y setas que brillan ═════════════ */
  {
    const CIAN = ['#d6fffb', '#3df0e6', '#138fc2'], MAGENTA = ['#ffd6f3', '#ff4fc4', '#a51fb8'], LIMA = ['#f6ffcf', '#b6f542', '#35a86a'], AMBAR = ['#fff3c9', '#ffc23f', '#f0653f'];
    const halo = (z, color, r, x = 0, y = 0, k = .5) => C(x, y, r, z.rad([[color, 0, k], [color, .45, k * .4], [color, 1, 0]]));
    /* Seta luminosa: w de sombrero, h de alto. */
    const seta = (z, w, h, [luz, base, sombra], pie = ['#f3e6ff', '#a884ff', '#5a35c4'], brillo = .5) => {
      const a = w / 2, y = -h + a * .5, p = w * .085;
      const gorro = t`M${-a} ${y}C${-a * 1.02} ${y - a * .7} ${-a * .55} ${y - a * 1.06} 0 ${y - a * 1.06}S${a * 1.02} ${y - a * .7} ${a} ${y}C${a * .9} ${y + a * .2} ${-a * .9} ${y + a * .2} ${-a} ${y}Z`;
      const tallo = t`M${-p * 1.7} 0C${-p * .6} ${-h * .3} ${-p * 1.1} ${y * .7} ${-p} ${y + a * .07}Q0 ${y + a * .02} ${p} ${y + a * .07}C${p * 1.1} ${y * .7} ${p * .8} ${-h * .3} ${p * 1.9} 0Q0 ${p * .7} ${-p * 1.7} 0Z`;
      let lam = '';
      for (let i = -4; i <= 4; i++) lam += t`M${i * a * .05} ${y + a * .03}L${i * a * .2} ${y + a * .13}`;
      return halo(z, base, w * .95, 0, y - a * .4, brillo) + z.forma(gorro, z.deg([[base, .1], [sombra, 1]]), E(-a * .28, y - a * .66, a * .66, a * .36, luz, op(.5)) + P(t`M${a * .3} ${y - a * 1.2}C${a * .9} ${y - a * .7} ${a * .8} ${y - a * .1} ${a * .3} ${y + a * .3}H${a * 1.2}V${y - a * 1.2}Z`, sombra, op(.75)) +
          [[-.52, -.5, .15], [.06, -.74, .19], [.52, -.4, .13], [-.14, -.28, .1], [-.8, -.2, .07], [.8, -.16, .06], [.24, -.16, .06]].map(([x, v, r]) => E(x * a, y + v * a, r * a, r * a * .8, luz)).join('')) +
        E(0, y + a * .05, a * .9, a * .115, luz) + z.forma(t`M${-a * .8} ${y + a * .07}a${a * .8} ${a * .085} 0 0 1 ${a * 1.6} 0a${a * .8} ${a * .085} 0 0 1 ${-a * 1.6} 0Z`, base, R(lam, luz, a * .025, op(.8))) +
        z.forma(tallo, z.deg([[pie[0], .1], [pie[1], .5], [pie[2], 1]]), P(t`M${p * .25} 4C${p * .2} ${-h * .3} ${p * .3} ${y * .7} ${p * .2} ${y * 1.1}H${p * 3}V4Z`, pie[2], op(.55)));
    };
    /* Cráter visto en perspectiva; el fondo puede brillar. */
    const crater = (z, rx, ry, [borde, hondo, luz], neon) => E(0, 0, rx, ry, borde) + E(rx * .02, ry * .1, rx * .86, ry * .8, hondo) + P(t`M${-rx * .84} ${ry * .1}A${rx * .86} ${ry * .8} 0 0 0 ${rx * .88} ${ry * .1}A${rx * .86} ${ry * .62} 0 0 1 ${-rx * .84} ${ry * .1}`, luz) +
      (neon ? E(0, ry * .3, rx * .58, ry * .42, neon[1]) + E(-rx * .08, ry * .22, rx * .38, ry * .2, neon[0]) : '');
    /* Tallos con bolitas de luz. */
    const farolillos = (z, [luz, base, sombra]) => R('M0 0C-6 -40 -30 -60 -34 -104M4 0C4 -50 16 -90 8 -150M10 0C18 -30 40 -44 46 -78', '#6b3fd6', 7) + R('M-2 -4C-8 -40 -32 -60 -36 -100M2 -4C2 -50 14 -90 6 -146', '#a884ff', 2.5) +
      [[-34, -112, 15], [8, -160, 19], [47, -86, 13]].map(([x, y, r]) => halo(z, base, r * 3, x, y, .5) + C(x, y, r, base) + P(t`M${x + r * .1} ${y - r}A${r} ${r} 0 0 1 ${x + r * .1} ${y + r}A${r * 1.5} ${r * 1.5} 0 0 0 ${x + r * .1} ${y - r}`, sombra) + E(x - r * .32, y - r * .34, r * .34, r * .26, luz)).join('');
    /* Planeta con franjas y, si se pide, anillo. */
    const planeta = (z, r, [luz, base, sombra, franja], anillo) => {
      const id = nuevoId();
      z.defs += `<clipPath id="${id}">${C(0, 0, r, '#000')}</clipPath>`;
      const medio = (lado, w, c, k = 1) => R(t`M${-r * 1.75 * k} 0A${r * 1.75 * k} ${r * .42 * k} 0 0 ${lado} ${r * 1.75 * k} 0`, c, w, 'transform="rotate(-18)"');
      const aro = lado => medio(lado, r * .2, anillo[1]) + medio(lado, r * .07, anillo[0]) + medio(lado, r * .05, anillo[2], .84);
      return (anillo ? aro(1) : '') + C(0, 0, r, base) + G(G(P(t`M${-r} ${-r * .5}Q0 ${-r * .3} ${r} ${-r * .5}V${-r * .22}Q0 ${-r * .02} ${-r} ${-r * .22}ZM${-r} ${r * .1}Q0 ${r * .32} ${r} ${r * .1}V${r * .22}Q0 ${r * .44} ${-r} ${r * .22}ZM${-r} ${r * .5}Q0 ${r * .7} ${r} ${r * .5}V${r}H${-r}Z`, franja), 'rotate(-18)') +
        P(mediaLuna(r, -.24, -.24), sombra, PAR + ' ' + op(.72)) + E(-r * .4, -r * .5, r * .3, r * .18, luz, `opacity=".7" transform="rotate(-38 ${num(-r * .4)} ${num(-r * .5)})"`), '', `clip-path="url(#${id})"`) + (anillo ? aro(0) : '');
    };
    /* Islote de roca que flota. */
    const islote = (z, r, w, h, [luz, base, sombra]) => {
      const d = redondo([[-w * .5, -4], [-w * .3, -14], [w * .3, -14], [w * .5, -4], [w * .34, h * .34], [w * .2, h * .5], [w * .06, h], [-w * .1, h * .72], [-w * .3, h * .4]], 12);
      return z.forma(d, base, P(t`M${-w * .5} -20H${-w * .06}L${-w * .2} ${h * .3}L${-w * .08} ${h}H${-w * .5}Z`, luz, op(.45)) + P(t`M${w * .16} 0L${w * .1} ${h * .5}L${w * .04} ${h * 1.1}H${w}V-10Z`, sombra)) + E(0, -9, w * .47, 9, luz);
    };
    const ROCA = ['#9a6cff', '#5b34c0', '#351a8a'];

    J.escena[4] = {
      cielo: 'linear-gradient(180deg,#0d0630 0%,#1d0d56 28%,#351a86 52%,#6b2aa8 70%,#c8449f 88%)',
      velo: '#28127a', oscuro: true, acento: '#3df0e6', tinta: '#1b0c4d',
      capas: [
        capa(0, 790, .05, z => {
          z.borde(E(330, 330, 420, 200, z.rad([['#b23bd0', 0, .42], ['#b23bd0', 1, 0]])) , -90, 750);
          z.borde(E(1260, 260, 440, 230, z.rad([['#2f7be8', 0, .4], ['#2f7be8', 1, 0]])), 820, 1700);
          const r = azar(5);
          let e1 = '', e2 = '', e3 = '';
          for (let i = 0; i < 130; i++) { const p = t`M${r.entre(5, 1590)} ${r.entre(8, 620) * r.entre(.5, 1)}h.1`; i % 5 === 0 ? e3 += p : i % 5 === 1 ? e2 += p : e1 += p; }
          z.mas(R(e1, '#d9d0ff', 3, op(.7)), R(e2, '#8ff5ff', 4.5, op(.85)), R(e3, '#ffffff', 6));
          const chispa = z.guarda(P('M0 -16Q2 -2 16 0Q2 2 0 16Q-2 2 -16 0Q-2 -2 0 -16', '#ffffff'));
          for (const [x, y, e] of [[92, 90, 1], [420, 70, .8], [640, 190, .7], [820, 90, 1.1], [1010, 230, .7], [1190, 320, .8], [1500, 110, 1], [1420, 330, .7], [540, 330, .6], [40, 330, .7]]) z.pon(chispa, x, y, e, 0, { medio: 20 });
          z.mas(G(halo(z, '#ff8ad0', 190, 0, 0, .35) + planeta(z, 92, ['#fff0d8', '#ff8a6b', '#a02a8f', '#ffb27a'], ['#d6fffb', '#3dd8e6', '#ff9be0']), 'translate(262 196)'));
          z.mas(G(halo(z, '#3df0e6', 120, 0, 0, .3) + planeta(z, 58, ['#eafff8', '#35d3c4', '#1a5fae', '#63e8c4']), 'translate(1288 178)'), G(planeta(z, 24, ['#fff6d0', '#ffc861', '#d8586f', '#ffe08a']), 'translate(1100 92)'), G(planeta(z, 15, ['#f3e0ff', '#c79bff', '#6b3fd6', '#e0c4ff']), 'translate(700 66)'));
          z.mas(G(P('M0 0L-170 -9Q-60 -1 0 -5Z', z.deg([['#ffffff', 0, 0], ['#ffffff', 1, .9]], 'h')) + C(0, -2, 6, '#ffffff'), 'translate(960 150) rotate(24)'));
          z.mas(P(loma(onda(4, 640, 34, [1, 2, 3, 5]), 800), z.deg([['#7a35bd', 0], ['#d052a8', 1]])), R(loma(onda(4, 640, 34, [1, 2, 3, 5]), 640).replace(/V.*/, ''), '#ff9be0', 4, op(.6)));
        }),
        capa(430, 790, .15, z => {
          const f = onda(11, 664, 30, [1, 2, 3, 4]);
          const b = z.guarda(cristales([[-26, 28, 74, -18], [30, 30, 90, 16], [0, 36, 136, -2]], ['#d9a8ff', '#a35fe8', '#6e35c4', '#ffd6ff'])), a = z.guarda(seta(z, 120, 150, ['#f7c9ff', '#d667e0', '#7a35c4'], ['#d9b0ff', '#a35fe0', '#6a2fb5'], .3)), s = z.guarda(seta(z, 120, 150, ['#c4f5ff', '#55bfe8', '#4a5cd0'], ['#d9b0ff', '#a35fe0', '#6a2fb5'], .3));
          z.pon(a, 470, 690, .9, 0, { medio: 120 }).pon(s, 560, 694, .56, 0, { medio: 120 }).pon(b, 660, 700, .56, 0, { medio: 60 }).pon(s, 1000, 700, .7, 0, { medio: 120 }).pon(a, 1100, 690, 1.1, 0, { medio: 120 }).pon(b, 1190, 704, .8, 0, { medio: 60 }).pon(s, 1390, 700, 1, 0, { medio: 120 }).pon(b, 170, 704, .9, 0, { medio: 60 }).pon(s, 70, 700, .8, 0, { medio: 120 }).pon(b, 860, 704, .4, 0, { medio: 60 });
          z.mas(P(loma(f, 800), z.deg([['#7434c4', 0], ['#9a3fc0', 1]])), R(loma(f, 640).replace(/V.*/, ''), '#c88aff', 4, op(.7)));
          for (const [x, y, w] of [[330, 694, 46], [760, 692, 60], [930, 706, 34], [1290, 690, 52], [1520, 698, 44]]) z.mas(G(crater(z, w, w * .22, ['#a85fe0', '#4a1f9a', '#6a30b8']), t`translate(${x} ${y})`));
        }),
        capa(350, 790, .32, z => {
          const f = onda(15, 704, 16, [1, 3, 4]);
          const m = z.guarda(seta(z, 170, 220, MAGENTA)), c = z.guarda(seta(z, 170, 220, CIAN)), l = z.guarda(seta(z, 170, 220, LIMA)), fa = z.guarda(farolillos(z, AMBAR));
          z.pon(c, 300, 716, 1, 0, { medio: 170 }).pon(m, 196, 718, .7, 0, { medio: 170 }).pon(l, 392, 720, .5, 0, { medio: 170 }).pon(fa, 96, 718, .9, 0, { medio: 70 }).pon(fa, 520, 720, .5, 0, { medio: 70 });
          z.pon(m, 1216, 716, 1.06, 0, { medio: 170 }).pon(c, 1100, 720, .6, 0, { medio: 170 }).pon(l, 1336, 720, .74, 0, { medio: 170 }).pon(fa, 1010, 720, .7, 0, { medio: 70 }).pon(c, 1500, 720, .7, 0, { medio: 170 }).pon(m, 716, 722, .32, 0, { medio: 170 });
          z.mas(P(loma(f, 800), z.deg([['#5a2bbd', 0], ['#3a1a92', 1]])), R(loma(f, 640).replace(/V.*/, ''), '#9a6cff', 5));
          for (const [x, y, w, n] of [[446, 742, 60, LIMA], [840, 738, 66, CIAN], [1180, 748, 50, MAGENTA], [1420, 742, 46, AMBAR]]) z.mas(G(crater(z, w, w * .24, ['#8a5cff', '#2a1070', '#4a24a8'], n), t`translate(${x} ${y})`));
        }),
        capa(0, 900, .62, z => {
          const r = azar(51), m = z.guarda(seta(z, 340, 560, MAGENTA, undefined, .42)), c = z.guarda(seta(z, 200, 250, CIAN)), l = z.guarda(seta(z, 200, 250, LIMA)), fa = z.guarda(farolillos(z, AMBAR)), fc = z.guarda(farolillos(z, CIAN));
          const k = z.guarda(halo(z, '#3df0e6', 120, 0, -50, .4) + cristales([[-34, 34, 74, -20], [36, 36, 88, 18], [0, 46, 130, -2]], ['#c4fff8', '#3dd8e6', '#1f7fd0', '#ffffff']));
          z.pon(m, -4, 800, 1, -2, { medio: 340 }).pon(c, 1448, 800, 1.02, 5, { medio: 200 }).pon(l, 150, 804, .62, 6, { medio: 200 }).pon(fc, 1356, 800, 1, 0, { medio: 80 }).pon(fa, 232, 804, .86, 0, { medio: 80 }).pon(l, 1540, 806, .6, -4, { medio: 200 });
          /* islotes flotantes */
          const i1 = z.guarda(islote(z, r, 170, 84, ROCA) + G(cristales([[-22, 22, 40, -16], [10, 26, 62, 6], [36, 18, 34, 20]], ['#ffd6f3', '#ff6fd0', '#b52fc0', '#ffffff']), 'translate(0 -10)')), i2 = z.guarda(islote(z, r, 120, 60, ROCA) + G(farolillos(z, LIMA), 'translate(-6 -10) scale(.42)'));
          z.pon(i1, 1236, 470, .9, -3, { medio: 100 }).pon(i2, 372, 440, .82, 4, { medio: 80 }).pon(i2, 1064, 150, .7, 0, { medio: 80 }).pon(i1, 520, 150, .55, 3, { medio: 100 });
          z.mas(P(loma(onda(18, 758, 14, [1, 2, 4]), 910), z.deg([['#4a22ac', 0], ['#260f6c', .8]])), R(loma(onda(18, 758, 14, [1, 2, 4]), 640).replace(/V.*/, ''), '#8a5cff', 5));
          z.pon(k, 306, 806, .74, 0, { medio: 120 }).pon(k, 1290, 806, .86, 0, { medio: 120 }).pon(k, 60, 812, .6, 0, { medio: 120 });
          for (const [x, y, w, n] of [[480, 806, 80, MAGENTA], [800, 820, 100, CIAN], [1110, 808, 74, AMBAR], [180, 838, 60, CIAN], [1440, 834, 80, MAGENTA], [620, 862, 50], [980, 866, 60], [330, 870, 54]]) z.mas(G(crater(z, w, w * .24, ['#7a4dff', '#1c0a55', '#3a1a92'], n), t`translate(${x} ${y})`));
        }),
      ],
      /* pista: carril de cristal con tubos de luz sobre paneles de metal */
      suelo: { ...capa(640, 900, 1, z => {
        const r = azar(91), k = z.guarda(cristales([[-20, 22, 40, -20], [22, 22, 48, 18], [0, 28, 72, -2]], ['#c4fff8', '#3dd8e6', '#1f7fd0', '#ffffff'])), s = z.guarda(seta(z, 60, 62, MAGENTA)), l = z.guarda(seta(z, 60, 62, LIMA));
        for (const [q, x, e] of [[s, 80, .7], [k, 318, .5], [l, 480, .7], [s, 700, .6], [k, 905, .5], [l, 1130, .75], [s, 1290, .7], [k, 1480, .5]]) z.pon(q, x, 700, e, 0, { medio: 60 });
        z.mas(P('M0 690H1600V752H0Z', z.deg([['#6a45e0', 0], ['#3c1f9e', 1]])));
        let refl = '';
        for (let i = 0; i < 16; i++) { const x = i * 100 + r.entre(0, 40), w = r.entre(14, 50); refl += t`M${x + 24} 694h${w}l-24 50h${-w}Z`; }
        z.mas(P(refl, '#b79bff', op(.2)));
        const tubo = (y, c, claro) => P(`M0 ${y - 12}H1600V${y + 12}H0Z`, z.deg([[c, 0, 0], [c, .5, .6], [c, 1, 0]])) + P(`M0 ${y - 3.5}H1600V${y + 3.5}H0Z`, claro);
        z.mas(tubo(692, '#3df0e6', '#d6fffb'));
        for (const x of [150, 550, 950, 1350]) z.mas(P(t`M${x - 22} 702H${x + 124}L${x + 146} 721L${x + 124} 740H${x - 22}Z`, '#3df0e6', op(.16)), G(flechas('#5ffbf0'), `translate(${x} 0)`), P(t`M${x - 74} 717h44v8h-52ZM${x - 128} 717h32v8h-40Z`, '#5ffbf0', op(.55)));
        /* paneles */
        z.mas(P('M0 744H1600V900H0Z', z.deg([['#5836c9', 0], ['#2f1788', .7]])));
        const panel = z.guarda(P(redondo([[6, 762], [194, 762], [194, 826], [178, 842], [22, 842], [6, 826]], 8), z.deg([['#7350ea', 0], ['#4426ae', 1]])) + P('M14 764H186V769H14Z', '#a98dff') + P('M130 769L194 769V826L178 842H96Z', '#35198f', op(.45)) +
          R('M24 780h.1M176 780h.1M30 830h.1M170 830h.1', '#b9a3ff', 8) + R('M52 792H112', '#1f0d63', 15) + R('M52 792H112', '#ff4fc4', 7) + R('M52 791H96', '#ffd6f3', 2.5) + R('M54 818h34M100 818h12', '#2a1478', 6));
        const p2 = z.guarda(P(redondo([[6, 762], [194, 762], [194, 826], [178, 842], [22, 842], [6, 826]], 8), z.deg([['#6a45e0', 0], ['#3c1f9e', 1]])) + P('M14 764H186V769H14Z', '#a98dff') + E(100, 804, 48, 26, '#1f0d63') + E(100, 804, 40, 20, '#3df0e6') + P('M62 804A40 20 0 0 1 138 804A40 14 0 0 0 62 804', '#d6fffb') + R('M24 780h.1M176 780h.1M30 830h.1M170 830h.1', '#b9a3ff', 8));
        for (let i = 0; i < 8; i++) z.pon(i % 2 ? p2 : panel, i * 200, 0, 1, 0, { medio: 0 });
        z.mas(tubo(748, '#ff4fc4', '#ffd6f3'));
        /* suelo lunar debajo */
        const f = onda(95, 860, 7, [2, 3, 7]);
        z.mas(P(loma(f, 910), z.deg([['#3a1a92', 0], ['#1a0a50', 1]])), R(loma(f, 640).replace(/V.*/, ''), '#7a4dff', 4));
        for (const [x, y, w, n] of [[130, 884, 50, CIAN], [420, 882, 36], [700, 886, 56, MAGENTA], [980, 882, 34], [1240, 885, 52, LIMA], [1500, 883, 40]]) z.mas(G(crater(z, w, w * .22, ['#5b34c0', '#12063c', '#2c1478'], n), t`translate(${x} ${y})`));
      }) },
    };

    adornos[4] = [
      [280, 300, z => halo(z, '#ff4fc4', 136, 0, -156, .5) + seta(z, 180, 236, MAGENTA, undefined, 0)],
      [270, 230, z => halo(z, '#3df0e6', 100, -32, -122, .5) + halo(z, '#b6f542', 66, 66, -70, .45) + G(seta(z, 130, 170, CIAN, undefined, 0), 'translate(-34 -2) rotate(-4)') + G(seta(z, 80, 100, LIMA, undefined, 0), 'translate(62 -2) rotate(7)')],
      [230, 210, z => halo(z, '#3df0e6', 100, 0, -96, .45) + G(cristales([[-34, 34, 74, -20], [36, 36, 88, 18], [0, 46, 130, -2]], ['#c4fff8', '#3dd8e6', '#1f7fd0', '#ffffff']), 'scale(1.3)')],
      [260, 110, z => G(crater(z, 116, 42, ['#9a6cff', '#2a1070', '#5a30c0'], CIAN), 'translate(0 -44)')],
      [190, 220, z => farolillos(z, AMBAR)],
      [360, 240, z => G(planeta(z, 88, ['#fff0d8', '#ff8a6b', '#a02a8f', '#ffb27a'], ['#d6fffb', '#3dd8e6', '#ff9be0']), 'translate(0 -112)')],
      [230, 240, z => G(islote(z, azar(3), 200, 100, ROCA) + G(cristales([[-26, 26, 50, -16], [12, 32, 80, 6], [44, 22, 42, 20]], ['#ffd6f3', '#ff6fd0', '#b52fc0', '#ffffff']), 'translate(0 -12)'), 'translate(0 -110)')],
    ];
  }


  /* ───────────── Uso desde la página ───────────── */

  /* svg → valor de background-image. */
  J.fondoCSS = svg => 'url("data:image/svg+xml,' + svg.replace(/[%#"<>\n\r\t{}|\\^`]/g, c => c === '"' ? "'" : c === '\n' || c === '\r' || c === '\t' ? ' ' : '%' + c.charCodeAt(0).toString(16).padStart(2, '0')) + '")';
  const fondos = new Map();
  const fondo = svg => { if (!fondos.has(svg)) fondos.set(svg, J.fondoCSS(svg)); return fondos.get(svg); };

  /* Altura de la línea por la que patina el héroe, como fracción desde abajo. */
  J.pista = (ALTO - PISTA) / ALTO;

  /* Pinta el mundo n dentro de el.
     suelo: con o sin pista · brillo: 0 nada … 1 velo suave en el centro para que se lean las letras.
     mueve: false = fondo quieto, sin capas propias en la tarjeta gráfica; true = todo el paisaje en un
     solo lienzo. Cinco capas gigantes moviéndose por separado agotan la memoria de un teléfono. */
  const imagenes = new Map();
  const imagenDe = svg => {
    if (!imagenes.has(svg)) imagenes.set(svg, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = fondo(svg).slice(5, -2); }));
    return imagenes.get(svg);
  };
  let fino = 1; // baja una sola vez, si el aparato no llega: el paisaje que corre se pinta con menos puntos
  J.pintarEscena = (el, n, { suelo = true, brillo = 0, mueve = false } = {}) => {
    const e = J.escena[n];
    if (el._escena) el._escena.quitar();
    if (['static', ''].includes(getComputedStyle(el).position)) el.style.position = 'relative';
    el.style.overflow = 'hidden';
    el.style.isolation = 'isolate';   // las capas van con z-index −1: siempre detrás de lo que ponga la página
    el.style.background = e.cielo;
    const datos = suelo ? [...e.capas, e.suelo] : e.capas, hechas = [];
    let px = 0, medir, mover, vivo = true;

    if (mueve) {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.className = 'capa'; c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;width:100%;height:100%;z-index:-1;pointer-events:none';
      el.prepend(c); hechas.push(c);
      let tejas = [], turno = 0, antes = 0, suma = 0, van = 0, malas = 0;
      mover = (nuevo = px) => {
        px = nuevo;
        if (fino === 1) { const a = performance.now(), d = a - antes; antes = a; if (d < 200 && ++van) suma += d; if (van > 80) { malas = suma / van > 25 ? malas + 1 : 0; if (malas > 1) { fino = 0.75; medir(); } suma = van = 0; } }
        g.clearRect(0, 0, c.width, c.height);
        for (const t of tejas) {
          let x = -Math.round((((px * t.r * t.vel) % t.w) + t.w) % t.w);
          for (; x < c.width; x += t.w) g.drawImage(t.lienzo, x, t.y);
        }
      };
      medir = async () => {
        const w = el.clientWidth, h = el.clientHeight, yo = ++turno;
        if (!w || !h) return;
        const r = Math.min(globalThis.devicePixelRatio || 1, w * h > 700000 ? 1.25 : 1.75) * fino, nuevas = [];
        for (const q of datos) {
          const img = await imagenDe(q.svg);
          if (!vivo || yo !== turno) return;
          if (!img) continue;
          const alto = Math.round(h * r * q.alto), ancho = Math.round(alto * ANCHO / (q.alto * ALTO)), t = document.createElement('canvas');
          t.width = ancho; t.height = alto; t.getContext('2d').drawImage(img, 0, 0, ancho, alto);
          nuevas.push({ lienzo: t, w: ancho, y: Math.round(h * r * (1 - q.base)) - alto, vel: q.vel, r });
        }
        c.width = Math.round(w * r); c.height = Math.round(h * r); tejas = nuevas; mover();
      };
    } else {
      const raiz = document.createDocumentFragment();
      datos.forEach((q, i) => {
        if (brillo > 0 && i === e.capas.length - 1) {
          const velo = document.createElement('div');
          velo.className = 'capa-velo';
          velo.style.cssText = `position:absolute;left:0;top:0;right:0;bottom:0;z-index:-1;pointer-events:none;opacity:${brillo};background:radial-gradient(ellipse 72% 44% at 50% 42%, ${e.velo} 0 38%, ${e.velo}99 62%, ${e.velo}00 100%)`;
          raiz.append(velo); hechas.push(velo);
        }
        const d = document.createElement('div');
        d.className = 'capa'; d.setAttribute('aria-hidden', 'true');
        d.style.cssText = `position:absolute;left:0;right:0;bottom:${q.base * 100}%;height:${q.alto * 100}%;z-index:-1;pointer-events:none;background:0 0 / auto 100% repeat-x`;
        d.style.backgroundImage = fondo(q.svg);
        raiz.append(d); hechas.push(d);
      });
      el.prepend(raiz); mover = () => {}; medir = () => {};
    }
    const vigia = mueve ? new ResizeObserver(() => medir()) : null;
    vigia?.observe(el);
    const quitar = () => { vivo = false; vigia?.disconnect(); hechas.forEach(d => d.remove()); delete el._escena; };
    return el._escena = { mover, medir, quitar };
  };

  /* Dibujitos sueltos del mundo n para decorar el mapa. */
  J.adornos = n => adornos[n].map(([w, h, pintar]) => {
    const z = new Lienzo();
    z.mas(G(pintar(z), `translate(${w / 2} ${h - 6})`));
    return z.svg(0, 0, w, h).replace(' preserveAspectRatio="none"', '');
  });
}
