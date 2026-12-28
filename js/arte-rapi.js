/* Dibujos de los dos personajes: Rapi (el héroe) y Borrón (la mancha de tinta),
   más las estelas y el rayito que se colecciona. Todo es SVG original hecho a mano.
   El movimiento está en css/arte.css; aquí solo se dibuja. */
globalThis.J = globalThis.J || {};
{
  let cuenta = 0;
  /* quita decimales sobrantes y saltos de línea del SVG final */
  const pulir = svg => svg.replace(/-?\d+\.\d{3,}/g, n => Math.round(n * 100) / 100).replace(/\s*\n\s*/g, '');
  const nuevoId = () => 'ra' + (++cuenta).toString(36);

  /* ---------- Colores de Rapi ---------- */
  const COLORES = {
    coral: {
      base: '#ff6b4a', mejilla: '#ff4a5c', cerca: '#ff7d58', claro: '#ff9068', sombra: '#ea4a3c', lejos: '#d9453f', lejosSombra: '#bf3340', ceja: '#a82336',
      raya: '#19c3b1', rayaClaro: '#5ce3d0', rayaSombra: '#0c9c9c', panza: '#fff0d0', panzaSombra: '#fad09c',
    },
    lima: {
      base: '#8fd932', mejilla: '#ffe15a', cerca: '#a0e33f', claro: '#b8ee5c', sombra: '#62b92e', lejos: '#55a835', lejosSombra: '#418f34', ceja: '#2c6a34',
      raya: '#8a4dff', rayaClaro: '#b184ff', rayaSombra: '#6430d8', panza: '#fffbd6', panzaSombra: '#eadf98',
    },
    violeta: {
      base: '#a066ff', mejilla: '#ff7ad0', cerca: '#ae79ff', claro: '#c093ff', sombra: '#7f43e6', lejos: '#7038d2', lejosSombra: '#5a27b4', ceja: '#431a94',
      raya: '#2fd3f7', rayaClaro: '#96eeff', rayaSombra: '#119fd6', panza: '#ffeafa', panzaSombra: '#efbfe8',
    },
    turquesa: {
      base: '#1fcab7', mejilla: '#ff9f98', cerca: '#38d8c4', claro: '#6be8d4', sombra: '#0fa6a4', lejos: '#0c949a', lejosSombra: '#097b86', ceja: '#075a68',
      raya: '#ff6b4a', rayaClaro: '#ff9b74', rayaSombra: '#dd4038', panza: '#fff3d4', panzaSombra: '#f5d49a',
    },
    dorado: {
      base: '#ffc42b', mejilla: '#ff8f3a', cerca: '#ffd04a', claro: '#ffe277', sombra: '#f59a1c', lejos: '#e38a18', lejosSombra: '#c97012', ceja: '#93480c',
      raya: '#f0407a', rayaClaro: '#ff7fa4', rayaSombra: '#c92468', panza: '#fffae2', panzaSombra: '#ffdf98',
    },
    rosa: {
      base: '#ff78b8', mejilla: '#ff3f86', cerca: '#ff8cc3', claro: '#ffaad4', sombra: '#ee559f', lejos: '#dd4791', lejosSombra: '#c0357a', ceja: '#8f1a5c',
      raya: '#a56bff', rayaClaro: '#d0adff', rayaSombra: '#8148e0', panza: '#fff3f6', panzaSombra: '#ffcfe0',
    },
  };

  /* Los amigos de Rapi: mismo dibujo con sus colores y su adorno en la cabeza (con otro color de la tienda, se tiñen como él) */
  const AMIGOS = {
    lulu: { base: '#ff9ccb', mejilla: '#ff5a9c', cerca: '#ffabd3', claro: '#ffc3e0', sombra: '#f27db4', lejos: '#e56ba6', lejosSombra: '#cd5590', ceja: '#a52a68', raya: '#ff4f93', rayaClaro: '#ff93bd', rayaSombra: '#d92f78', panza: '#fff1f7', panzaSombra: '#ffd3e6' },
    capi: { base: '#cc8d58', mejilla: '#ff8f6a', cerca: '#d89b66', claro: '#e4ae7c', sombra: '#ae7040', lejos: '#9c6238', lejosSombra: '#82502c', ceja: '#5a3218', raya: '#a5673a', rayaClaro: '#c58553', rayaSombra: '#7d4a26', panza: '#ffe9c8', panzaSombra: '#eccb9c',
      detras: '<g transform="translate(-2 -22)"><path fill="#9c6238" d="M94 58C84 44 96 30 110 36C122 41 122 58 112 66C104 70 97 66 94 58Z"/><path fill="#ffb59a" d="M100 56C96 48 102 41 109 45C115 49 114 57 109 61C105 62 102 60 100 56Z"/></g><path fill="#82502c" d="M168 14C168 0 182 -4 189 6C194 16 190 26 182 28Z"/>', cresta: 0 },
    mimi: { base: '#cdaaff', mejilla: '#ff7ad0', cerca: '#d8baff', claro: '#e6d1ff', sombra: '#ab82ee', lejos: '#9a70e0', lejosSombra: '#8259c8', ceja: '#5b2fa8', raya: '#ff8fd0', rayaClaro: '#ffc2e8', rayaSombra: '#e060b0', panza: '#fff6ff', panzaSombra: '#ecd9fb',
      detras: '<path fill="#ab82ee" d="M96 52C92 30 94 12 100 8C108 6 124 20 134 34Z"/><path fill="#ff9fd6" d="M103 40C101 28 102 20 105 18C110 18 118 26 123 34Z"/><path fill="#9a70e0" d="M164 24C172 12 184 0 190 2C196 6 196 24 192 40Z"/>', encima: '<path fill="#ffd23f" d="M196 50L226 14C229 11 231 13 230 17L214 62C208 60 200 56 196 50Z"/><path fill="none" stroke="#e59a00" stroke-width="3" stroke-linecap="round" d="M205 42L218 50M213 32L223 38"/>' },
    draki: { base: '#3fa9ff', mejilla: '#ff8fb0', cerca: '#56b6ff', claro: '#86cdff', sombra: '#2487e6', lejos: '#1c78d2', lejosSombra: '#1562b4', ceja: '#0d3f86', raya: '#ffb52e', rayaClaro: '#ffd873', rayaSombra: '#e58a00', panza: '#fff3cf', panzaSombra: '#f3d79c',
      detras: '<path fill="#ffe9bd" d="M100 50C84 40 76 22 82 6C84 2 88 3 89 7C92 20 104 30 122 34Z"/><path fill="#e8bf7c" d="M100 50C88 42 79 26 81 10C86 26 98 36 114 38Z"/>' },
  };
  const colores = o => (o.color === undefined || o.color === 'coral') && AMIGOS[o.personaje] || COLORES[o.color] || COLORES.coral;

  /* ---------- Piezas pequeñas ---------- */
  /* Pluma redondeada: nace en (0,0) y apunta hacia la izquierda, con largo L y ancho A. */
  const pluma = (x, y, giro, L, A, c1, c2, c3) => `<g transform="translate(${x} ${y}) rotate(${giro})">
    <path fill="${c1}" d="M4 ${-A * .3}C${-L * .3} ${-A * .72} ${-L * .82} ${-A * .62} ${-L} ${-A * .1}C${-L * 1.05} ${A * .24} ${-L * .86} ${A * .42} ${-L * .62} ${A * .46}C${-L * .3} ${A * .54} 0 ${A * .5} 4 ${A * .3}Z"/>
    <path fill="${c2}" d="M4 ${A * .05}C${-L * .3} ${A * .02} ${-L * .7} ${A * .1} ${-L * 1.0} ${A * .06}C${-L} ${A * .3} ${-L * .82} ${A * .42} ${-L * .62} ${A * .46}C${-L * .3} ${A * .54} 0 ${A * .5} 4 ${A * .3}Z"/>
    ${c3 ? `<path fill="${c3}" d="M${-L * .28} ${-A * .4}C${-L * .5} ${-A * .5} ${-L * .74} ${-A * .4} ${-L * .84} ${-A * .2}C${-L * .7} ${-A * .22} ${-L * .45} ${-A * .22} ${-L * .28} ${-A * .4}Z"/>` : ''}</g>`;
  const ESTRELLA = 'M0 -9C1 -9 1.6 -8.3 2 -7.5L3.700 -4L7.600 -3.4C9.400 -3.1 9.9 -1.4 8.7 -.2L6 2.5L6.700 6.4C7 8.1 5.5 9.1 4 8.3L0 6.3L-4 8.3C-5.5 9.1 -7 8.1 -6.7 6.4L-6 2.5L-8.7 -.2C-9.9 -1.4 -9.4 -3.1 -7.6 -3.4L-3.7 -4L-2 -7.5C-1.6 -8.3 -1 -9 0 -9Z';
  const rayoForma = 'M6 -13L-8 2.5C-9 3.7 -8.2 5 -6.8 5L-1.5 5L-5 13.5C-5.6 15.2 -3.8 16.2 -2.6 15L9.500 1.5C10.600 .2 9.8 -1.4 8.2 -1.4L3.400 -1.4L8.200 -11.5C9 -13.3 7.3 -14.4 6 -13Z';

  /* ---------- Patines ----------
     El tobillo es el (0,0); la suela mira a la derecha y las ruedas tocan y=34. */
  const rueda = (x, c) => `<g transform="translate(${x} 24)">
    <circle r="10" fill="${c.goma}"/><path fill="${c.gomaClaro}" d="M-8 -1.5A8 8 0 0 1 3 -7.5A10 10 0 0 0 -8 -1.5Z"/>
    <g class="r-rueda"><circle r="5.6" fill="${c.eje}"/><path fill="${c.ejeSombra}" d="M0 0L-2 -5.2A5.600 5.6 0 0 1 2 -5.2ZM0 0L5.500 .9A5.600 5.6 0 0 1 3.5 4.3ZM0 0L-3.5 4.3A5.600 5.6 0 0 1 -5.5 .9Z"/><circle r="2" fill="${c.centro}"/></g></g>`;

  const PATINES = {
    amarillo: { bota: '#ffd23f', claro: '#ffee9a', sombra: '#f9a826', puno: '#ffffff', punoSombra: '#e3d8f5', plancha: '#7a4dff', planchaSombra: '#5a2fd6', goma: '#19c3b1', gomaClaro: '#7deedd', eje: '#ffffff', ejeSombra: '#c9bdf0', centro: '#7a4dff' },
    fuego: { bota: '#f0353f', claro: '#ff7a5c', sombra: '#bf1f45', puno: '#ffd23f', punoSombra: '#f9a826', plancha: '#5c1a3c', planchaSombra: '#3f0f2c', goma: '#ff8a1f', gomaClaro: '#ffd23f', eje: '#ffe98a', ejeSombra: '#ff8a1f', centro: '#bf1f45' },
    hielo: { bota: '#e9fbff', claro: '#ffffff', sombra: '#a9dcf7', puno: '#5cb8ff', punoSombra: '#2f8be6', plancha: '#2f8be6', planchaSombra: '#1c66c2' },
    neon: { bota: '#3a1d6e', claro: '#6b3fc0', sombra: '#26104d', puno: '#ff3fa4', punoSombra: '#d01c86', plancha: '#1de9ff', planchaSombra: '#0fb2e0', goma: '#ff3fa4', gomaClaro: '#ffc2e4', eje: '#fff36b', ejeSombra: '#ff3fa4', centro: '#ffffff' },
    cohete: { bota: '#f4f1fb', claro: '#ffffff', sombra: '#c4b8e2', puno: '#ff4b55', punoSombra: '#cf2747', plancha: '#4a3a78', planchaSombra: '#32265a', goma: '#4a3a78', gomaClaro: '#8d7cc4', eje: '#ffd23f', ejeSombra: '#f9a826', centro: '#ff4b55' },
    corazones: { bota: '#ff5fa8', claro: '#ffa3cf', sombra: '#e03b88', puno: '#fff5fa', punoSombra: '#f3cfe2', plancha: '#b48cff', planchaSombra: '#8f62e6', goma: '#ff8fcb', gomaClaro: '#ffd3ea', eje: '#ffffff', ejeSombra: '#ffc4e2', centro: '#ff3f93' },
  };
  const CORAZON = 'M0 10C-3 8 -11 3 -11 -3.5C-11 -8 -8 -10.5 -5 -10.5C-2.6 -10.5 -1 -9.4 0 -7.6C1 -9.4 2.6 -10.5 5 -10.5C8 -10.5 11 -8 11 -3.500C11 3 3 8 0 10Z';
  const FORMA_BOTA = 'M-14 -10L12 -10C12 -5 17 -4 25 -3.5C38 -2.5 44 5 43 13C43 15.5 41 17 38 17L-15 17C-19 17 -20.5 14.5 -20 11C-19.5 4 -14 0 -14 -10Z';

  const patin = (tipo, lejos) => {
    const c = PATINES[tipo] || PATINES.amarillo, id = nuevoId();
    let detras = '', adorno = '', abajo = '';
    if (tipo === 'fuego') {
      detras = `<g class="r-llama"><path fill="#ff8a1f" d="M-10 -8C-20 -14 -27 -11 -36 -18C-34 -9 -39 -6 -47 -7C-42 0 -45 5 -50 9C-40 9 -36 13 -28 14C-20 15 -12 14 -8 12Z"/><path fill="#ffd23f" d="M-12 -1C-19 -5 -24 -3 -30 -7C-29 -1 -33 1 -38 2C-32 5 -29 9 -22 10L-10 10Z"/></g>`;
      adorno = `<path fill="#ff8a1f" d="M-22 18L-22 4C-14 8 -12 1 -5 -3C-5 3 0 5 5 0C6 6 13 7 19 3C19 9 26 10 33 8C31 13 28 18 24 18Z"/><path fill="#ffd23f" d="M-22 18L-22 11C-15 13 -11 8 -6 5C-5 10 0 11 4 7C6 11 11 13 17 10C17 13 20 15 24 14L20 18Z"/>`;
    } else if (tipo === 'neon') {
      adorno = `<path fill="none" stroke="#1de9ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M-13 9L-2 9L3 1L9 9L34 9"/>`;
      abajo = `<circle cx="-8" cy="24" r="14" fill="#ff3fa4" opacity=".28"/><circle cx="30" cy="24" r="14" fill="#ff3fa4" opacity=".28"/>`;
    } else if (tipo === 'cohete') {
      detras = `<g class="r-llama"><path fill="#ff8a1f" d="M-30 -5C-40 -8 -46 -2 -56 1C-46 4 -40 10 -30 7Z"/><path fill="#ffe26b" d="M-30 -2.5C-36 -4 -40 -1 -46 1C-40 3 -36 6 -30 4.5Z"/></g>
        <path fill="#cf2747" d="M-24 -4L-33 -13C-35 -9 -34 -3 -31 1Z"/><path fill="#4a3a78" d="M-32 -6L-26 -6L-26 8L-32 8C-33.5 4 -33.5 -2 -32 -6Z"/>
        <path fill="#ff4b55" d="M-28 -8C-16 -11 -2 -8 5 1C-2 10 -16 13 -28 10Z"/><path fill="#ff8d86" d="M-26 -5.5C-17 -8 -8 -6.5 -2 -3C-10 -3.5 -18 -3 -26 -2Z"/>`;
      adorno = `<path fill="#ff4b55" d="M28 -3.5C40 -1 44.5 6 43 13C43 15.5 41 17 38 17L30 17C24 11 23 3 28 -3.5Z"/><circle cx="8" cy="5" r="5.5" fill="#4a3a78"/><circle cx="8" cy="5" r="3.5" fill="#5cc8ff"/>`;
    } else if (tipo === 'corazones') {
      adorno = `<g fill="#fff5fa"><path transform="translate(-2 5) scale(.8)" d="${CORAZON}"/><path transform="translate(27 5.5) rotate(10) scale(.42)" d="${CORAZON}"/></g>`;
      abajo = `<g fill="#ff7cc4" opacity=".3"><circle cx="-8" cy="24" r="14.5"/><circle cx="30" cy="24" r="14.5"/></g>`;
    } else if (tipo === 'amarillo') {
      adorno = `<g transform="translate(-2 5) rotate(12) scale(.68)"><path fill="#7a4dff" d="${rayoForma}"/></g>`;
    }
    const base = tipo === 'hielo'
      ? `<path fill="${c.planchaSombra}" d="M-14 17L-8 17L-6 25L-13 25ZM24 17L31 17L31 25L25 25Z"/>
         <path fill="#5fcbf8" d="M-24 23L44 23C49 23 51 19 50 14C56 20 53 34 42 34L-18 34C-24 34 -27 29 -24 23Z"/><path fill="#e4f9ff" d="M-24 23L44 23C46 23 47.5 22.3 48.5 21L46 27L-25 27C-25 25.5 -24.7 24 -24 23Z"/><path fill="#5cb8ff" d="M2 34L9 27L15 34ZM24 34L29 29L34 34Z" opacity=".7"/>`
      : `${rueda(-8, c)}${rueda(30, c)}<path fill="${c.planchaSombra}" d="M40 16L47 16C50 17 50 24 46 25C43 25 40 22 40 16Z"/>`;
    return `<g>${detras}${abajo}${base}
      <clipPath id="${id}"><path d="${FORMA_BOTA}"/></clipPath>
      <path fill="${c.bota}" d="${FORMA_BOTA}"/>
      <g clip-path="url(#${id})"><path fill="${c.sombra}" d="M-24 20L-24 9C-8 13 20 12 46 4L46 20Z"/><path fill="${c.claro}" d="M15 -7C27 -5 36 -2 39 5C32 0 24 0 14 -1Z"/>${adorno}${lejos ? `<rect x="-24" y="-14" width="72" height="34" fill="${c.sombra}" opacity=".55"/>` : ''}</g>
      <rect x="-22" y="14" width="67" height="6.5" rx="3.2" fill="${c.plancha}"/><rect x="-19" y="14.6" width="40" height="2" rx="1" fill="#fff" opacity=".35"/>
      <rect x="-18" y="-15" width="33" height="10" rx="5" fill="${c.puno}"/><path fill="${c.punoSombra}" d="M-17.5 -8.5C-6 -7 8 -7.5 15 -10.5C15 -7 13 -5 10 -5L-13 -5C-15 -5 -17 -6.5 -17.5 -8.5Z"/>
</g>`;
  };

  /* ---------- Pierna: cadera (0,0) → rodilla (0,36) → tobillo (0,34) ---------- */
  const pierna = (c, lado, tipoPatin) => {
    const lejos = lado === 'l', base = lejos ? c.lejos : c.cerca, som = lejos ? c.lejosSombra : c.sombra, id = nuevoId(), id2 = nuevoId();
    const muslo = 'M-19 -2C-22 -24 16 -27 21 -7C25 9 16 24 12 36C9 47 -8 48 -11 37C-14 24 -17 12 -19 -2Z';
    const canilla = 'M-11.5 -2C-12 -13 11 -14 12 0C13 13 9 22 8.5 34C8 42 -8 42 -8.5 34C-9 23 -11 10 -11.5 -2Z';
    return `<g class="r-muslo r-muslo-${lado}">
      <g transform="translate(0 36)"><g class="r-canilla r-canilla-${lado}">
        <clipPath id="${id2}"><path d="${canilla}"/></clipPath><path fill="${base}" d="${canilla}"/>
        <g clip-path="url(#${id2})"><path fill="${som}" d="M14 -14L14 46L2 46C5 30 8 12 6 -14Z"/></g>
        <g transform="translate(0 34)"><g class="r-pie r-pie-${lado}">${patin(tipoPatin, lejos)}</g></g>
      </g></g>
      <clipPath id="${id}"><path d="${muslo}"/></clipPath><path fill="${base}" d="${muslo}"/>
      <g clip-path="url(#${id})"><path fill="${som}" d="M-26 -14C-12 -8 -13 12 -5 26C-1 34 5 40 13 41L-20 54L-34 10Z"/>${lejos ? '' : `<path fill="${c.claro}" d="M0 -18.5C14 -19 21 -9 17.5 7C16 -4 11 -13 0 -18.5Z"/>`}</g>
    </g>`;
  };

  /* ---------- Brazo: hombro (0,0) → codo (0,19) → mano ---------- */
  const brazo = (c, lado) => {
    const lejos = lado === 'l', base = lejos ? c.lejos : c.cerca, som = lejos ? c.lejosSombra : c.sombra, garra = lejos ? '#f3d9c4' : '#fff6e4';
    const r1 = lejos ? c.rayaSombra : c.raya, r2 = c.rayaSombra;
    return `<g class="r-brazo r-brazo-${lado}">
      <g transform="translate(0 19)">${pluma(-4, -3, -34, 18, 12, r1, r2)}${pluma(-2, 4, -80, 15, 11, r1, r2)}</g>
      <path fill="${base}" d="M-10 0C-10.5 -13 10.5 -13 10 0C10 8 9.5 13 8.5 20C7 29 -7 29 -8.5 20C-9.5 13 -10 8 -10 0Z"/>
      <path fill="${som}" d="M-10 0C-10 8 -9.5 13 -8.5 20C-7.5 25.5 -2 28 2 26C-4 20 -6 8 -5 -8C-8 -7 -10 -4 -10 0Z"/>
      <g transform="translate(0 20)"><g class="r-antebrazo r-antebrazo-${lado}">
        <path fill="${garra}" d="M-11.5 23C-15 29 -16 33 -14.5 37.5C-10 36 -6.5 32.5 -4 27.5ZM-3.3 28C-4 34 -2 38.5 2 41.5C5 37.5 6 33 5.3 28ZM5.500 27C10 31.5 14 33.5 19 33C18.500 28.5 16 24 11.5 20.5Z"/>
        <path fill="none" stroke="${base}" stroke-width="8.5" stroke-linecap="round" d="M-2 17L-7.5 25M0 17L1 28M2 17L9 23.5"/>
        <path fill="${base}" d="M-8.5 0C-8.5 -11 8.5 -11 8.5 0C8.500 7 7.5 12 8.5 16C9 24 -9 24 -8.5 16C-7.5 12 -8.5 7 -8.5 0Z"/>
        <path fill="${som}" d="M-8.5 0C-8.5 7 -7.5 12 -8.5 16C-8.7 19 -6 21 -3 21.7C-4 14 -3 4 -5 -6.5C-7 -5.3 -8.5 -3 -8.5 0Z"/>
      </g></g></g>`;
  };

  /* ---------- Cola en dos tramos: base en (0,0), se curva hacia arriba a la izquierda ---------- */
  const cola = c => {
    const a = nuevoId(), b = nuevoId();
    const A = 'M22 -26C8 -20 -4 -9 -18 -8C-25 -7.5 -29 -8.5 -34 -10.5A12 12 0 0 0 -46 10.5C-36 18 -20 22 -4 23C8 24 16 24 22 24Z';
    const B = 'M6 -10.5C-4 -16 -11 -26 -14 -42C-15.5 -48 -26 -48 -27 -41C-28 -20 -20 0 -6 10.5A12 12 0 0 0 6 -10.5Z';
    return `<g class="r-cola"><g transform="translate(-40 0)"><g class="r-cola2">
        <g transform="translate(-20 -40)"><g class="r-cola3">${pluma(-1, 3, 22, 25, 15, c.raya, c.rayaSombra)}${pluma(3, 0, 104, 24, 15, c.raya, c.rayaSombra)}${pluma(1, 4, 62, 34, 18, c.rayaClaro, c.raya)}</g></g>
        <clipPath id="${b}"><path d="${B}"/></clipPath><path fill="${c.base}" d="${B}"/>
        <g clip-path="url(#${b})"><path fill="${c.sombra}" d="M-10 14C-22 2 -24 -18 -22.5 -50L-34 -50L-34 14Z"/>
        <path fill="${c.raya}" d="M-32 -34C-24 -30 -16 -30 -8 -34L-6 -24C-16 -20 -24 -21 -32 -24ZM-30 -14C-20 -8 -8 -10 2 -18L10 -8C-2 2 -14 4 -28 0Z"/></g>
      </g></g>
      <clipPath id="${a}"><path d="${A}"/></clipPath><path fill="${c.base}" d="${A}"/>
      <g clip-path="url(#${a})"><path fill="${c.sombra}" d="M24 12C4 14 -26 14 -52 2L-50 26L24 30Z"/><path fill="${c.raya}" d="M-26 -14C-33 -4 -33 6 -25 17C-17 8 -13 -2 -12 -16ZM4 -26C-6 -10 -6 6 3 18C11 8 15 -6 18 -30Z"/></g></g>`;
  };

  /* ---------- Cuerpo ---------- */
  const cuerpo = c => {
    const id = nuevoId(), g = nuevoId();
    const forma = 'M120 86C110 104 83 112 76 134C70 157 90 169 112 169C139 169 160 155 163 133C165 117 163 104 160 86Z';
    return `<clipPath id="${id}"><path d="${forma}"/></clipPath>
      <linearGradient id="${g}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${c.claro}"/><stop offset=".55" stop-color="${c.base}"/></linearGradient>
      <path fill="url(#${g})" d="${forma}"/>
      <g clip-path="url(#${id})">
        <path fill="${c.sombra}" d="M88 128C98 156 124 164 150 150L140 190L60 180Z"/>
        <path fill="${c.panza}" d="M146 84C147 108 142 122 131 136C122 148 114 158 108 174L176 178L180 84Z"/>
        <path fill="${c.panzaSombra}" d="M108 174C128 168 148 156 156 131C159 121 160 112 159 102L182 94L182 184Z"/>
        <path fill="none" stroke="${c.panzaSombra}" stroke-width="3" stroke-linecap="round" d="M143 126C148 129 153 130 158 129M136 138C142 142 148 143 154 142M128 150C134 153 140 154 146 153"/>
        <path fill="${c.sombra}" d="M108 82C120 104 132 112 144 115C146 104 146 94 146 82Z" opacity=".8"/><path fill="${c.panzaSombra}" d="M146 82C146 98 146 106 143 115C152 118 162 117 172 112L172 82Z"/>
        <path fill="${c.raya}" d="M96 94C100 104 107 112 121 115C115 106 113 99 114 88ZM78 108C84 116 94 125 110 126C103 118 99 111 97 98Z"/>
      </g>`;
  };

  /* ---------- Cascos ----------
     Cada uno: { detras, delante } en las coordenadas de la cabeza. */
  /* el casco liso de siempre en otros colores: claro, base, sombra, brillo y ribete */
  const liso = (c1, c2, s, b, r) => {
    const id = nuevoId(), g = nuevoId(), f = 'M89 78C83 40 112 14 147 14C173 14 193 27 200 43C202 49 198 52 193 50C168 42 130 48 105 82C100 89 90 87 89 78Z';
    return `<clipPath id="${id}"><path d="${f}"/></clipPath><linearGradient id="${g}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/></linearGradient><path fill="url(#${g})" d="${f}"/>
        <g clip-path="url(#${id})"><path fill="${s}" d="M84 88C104 56 156 26 208 38L208 62L98 96Z"/><path fill="${b}" d="M110 36C120 26 134 20 146 20C134 25 122 33 115 43C111 47 106 42 110 36Z"/></g><path fill="none" stroke="${r}" stroke-width="6" stroke-linecap="round" d="M94 80C119 46 164 38 196 46.5"/>`;
  };
  const CASCOS = {
    lazo: () => {
      const ala = `<path fill="#ff3f95" d="M-3 -5C-15 -21 -36 -27 -46 -20C-52 -8 -51 9 -43 17C-31 19 -14 11 -3 5Z"/><path fill="#dd1f74" d="M-3 3C-18 7 -33 7 -48 3C-47.500 9 -46 14 -43 17C-31 19 -14 11 -3 5ZM-6 -2C-16 -9 -25 -12 -33 -12C-25 -7 -16 -3 -6 0Z"/><path fill="#ff9ccb" d="M-24 -17C-32 -20 -40 -20 -43 -16C-45 -11 -45.500 -6 -45 -2C-41 -9 -34 -14 -24 -17Z"/>`;
      return { delante: `${liso('#ffbddd', '#ff94c8', '#f071ad', '#ffe6f2', '#ffffff')}<path fill="#ff5aa6" d="M146 16L128 41C133 40.500 137 41 141 43L153 20ZM152 16L172 34C166.500 34.500 163 36 160 39L148 20Z"/>
        <g transform="translate(149 11) rotate(6)">${ala}<g transform="scale(-1 1)">${ala}</g><rect x="-9" y="-10" width="18" height="20" rx="7" fill="#ff7fba"/><path fill="#ffc6e1" d="M-5 -5C-4 -8 0 -9 3 -8C0 -6 -2 -3 -3 0C-5 0 -6 -2 -5 -5Z"/></g>` };
    },
    flores: () => {
      const flor = (x, y, e, c1, c2) => `<g transform="translate(${x} ${y}) scale(${e})">${[0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cy="-7.4" rx="5.800" ry="6.800" fill="${c1}"/>`).join('')}${[0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cy="-5" rx="1.600" ry="3.600" fill="${c2}"/>`).join('')}<circle r="4.200" fill="#ffc62e"/><circle cx="-1" cy="-1.200" r="1.600" fill="#fff0a8"/></g>`;
      const hoja = (x, y, g) => `<path fill="#3fbf66" transform="translate(${x} ${y}) rotate(${g})" d="M0 5C-7 0 -7 -9 0 -15C7 -9 7 0 0 5Z"/>`;
      return { delante: `${liso('#fffaf2', '#fff0dd', '#ecd3c4', '#ffffff', '#ffb7d6')}<path fill="none" stroke="#3fbf66" stroke-width="6" stroke-linecap="round" d="M93 68C116 38 158 29 194 37"/>${hoja(108, 50, -52)}${hoja(134, 34, 10)}${hoja(158, 30, -24)}${hoja(178, 31, 34)}${hoja(99, 62, 10)}
        ${flor(95, 66, .95, '#b78bff', '#8e5be8')}${flor(118, 44, 1.1, '#ffffff', '#ffd0e4')}${flor(146, 31, 1.25, '#ff6fb3', '#e23f8c')}${flor(171, 30, 1.02, '#ffffff', '#ffd0e4')}${flor(192, 35, .9, '#b78bff', '#8e5be8')}` };
    },
    unicornio: () => {
      const mechon = (d, c1, c2, sombra) => `<path fill="${c1}" d="${d}"/><path fill="none" stroke="${c2}" stroke-width="2.600" stroke-linecap="round" d="${sombra}"/>`;
      return { cresta: .8, delante: `${mechon('M104 62C84 74 74 92 80 114C72 112 70 104 71 98C62 118 74 134 90 132C82 120 88 108 98 98C108 88 112 74 110 62Z', '#8fe6dc', '#5cc7bd', 'M99 72C88 84 80 98 82 116')}${mechon('M112 34C92 38 78 56 80 78C74 78 70 74 69 69C64 88 76 100 92 96C86 86 92 74 104 66C114 58 120 44 118 34Z', '#ff9ccf', '#ea6bae', 'M106 42C92 52 84 66 86 84')}
        ${liso('#ffffff', '#f8f0ff', '#dccdf3', '#ffffff', '#cdb0ff')}
        <path fill="#fbf5ff" d="M122 30C116 14 118 -4 124 -11C136 -7 146 6 146 20Z"/><path fill="#ff9ccf" d="M127 22C123 11 124 0 127 -4C134 0 139 8 139.500 17Z"/>
        <path fill="#ffd23f" d="M157 22L184 -24C186 -27 190 -26 189.500 -22L182 25C174 29 162 28 157 22Z"/><path fill="none" stroke="#f0982a" stroke-width="3" stroke-linecap="round" d="M164 11C170 15 178 15 183.500 12M170 0C175 4 181 4 185.500 1M176.500 -10C180 -7 184 -7 187 -9"/>
        ${mechon('M138 14C118 14 100 28 98 50C104 48 108 44 110 40C108 52 114 60 124 58C120 50 124 40 134 34C146 28 152 20 150 14Z', '#b99bff', '#9370e6', 'M138 20C122 24 110 34 108 48')}${mechon('M150 14C140 20 134 30 138 43C142 40 144 37 145 34C147 42 154 45 162 42C156 38 156 31 162 26C168 21 166 15 162 13Z', '#ff9ccf', '#ea6bae', 'M154 19C147 24 143 31 145 39')}` };
    },
    clasico: () => {
      const id = nuevoId(), g = nuevoId();
      const f = 'M89 78C83 40 112 14 147 14C173 14 193 27 200 43C202 49 198 52 193 50C168 42 130 48 105 82C100 89 90 87 89 78Z';
      return { delante: `<clipPath id="${id}"><path d="${f}"/></clipPath><linearGradient id="${g}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#9d78ff"/><stop offset=".6" stop-color="#7a4dff"/></linearGradient>
        <path fill="url(#${g})" d="${f}"/><g clip-path="url(#${id})"><path fill="#5a2fd6" d="M84 88C104 56 156 26 208 38L208 62L98 96Z"/>
        <path fill="#c7b2ff" d="M110 36C120 26 134 20 146 20C134 25 122 33 115 43C111 47 106 42 110 36Z"/></g>
        <path fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" d="M94 80C119 46 164 38 196 46.5"/>
        <g transform="translate(150 29) rotate(8) scale(.95)"><path fill="#ffd23f" d="${rayoForma}"/><path fill="#fff3b0" d="M5.500 -11L-5 1.5L-1 1.5L4 -7Z"/></g>` };
    },
    aviador: () => {
      const id = nuevoId(), f = 'M88 82C82 40 112 14 147 14C173 14 193 27 200 43C202 49 198 52 193 50C168 42 138 46 122 68C120 82 126 96 124 110C121 124 104 122 98 110C92 102 89 92 88 82Z';
      const lente = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffc42b"/><ellipse cx="${x + 1}" cy="${y + 1.5}" rx="${rx - 1}" ry="${ry - 1.5}" fill="#f08a1c"/><ellipse cx="${x}" cy="${y}" rx="${rx - 4.5}" ry="${ry - 4.5}" fill="#18b6d6"/><path fill="#7ff0f2" d="M${x - rx + 6} ${y + 2}C${x - rx + 6} ${y - ry * .5} ${x - 3} ${y - ry + 5} ${x + 3} ${y - ry + 6}C${x - 1} ${y - 3} ${x - 4} ${y + 1} ${x - rx + 6} ${y + 2}Z"/>`;
      return { delante: `<path fill="none" stroke="#7a3518" stroke-width="5" stroke-linecap="round" d="M112 116C112 124 108 130 104 134"/><rect x="98" y="130" width="10" height="8" rx="3" fill="#ffc42b"/>
        <clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#b5622c" d="${f}"/>
        <g clip-path="url(#${id})"><path fill="#8f4520" d="M80 84C100 58 156 26 208 38L208 62L128 70L130 124L90 124Z"/><path fill="#d98a4c" d="M108 38C118 27 132 20 146 20C134 26 122 34 114 45C110 50 104 44 108 38Z"/></g>
        <path fill="none" stroke="#fff0d0" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="M194 46C166 38 134 44 118 67C115 82 121 96 120 107C117 116 107 115 102 106"/>
        <path fill="none" stroke="#4b2a63" stroke-width="8" d="M89 66C100 44 120 32 142 31"/>${lente(183, 27, 12, 14)}${lente(151, 27, 17, 17)}<rect x="166" y="24" width="7" height="6" rx="3" fill="#ffc42b"/>` };
    },
    pirata: () => {
      const id = nuevoId(), f = 'M72 68C70 62 74 58 80 57C98 52 108 28 124 12C140 -3 164 -3 178 12C188 23 198 31 212 32C218 33 220 38 216 43C206 55 188 54 170 50C142 45 114 56 94 78C86 84 74 78 72 68Z';
      return { detras: `<path fill="#f0353f" d="M98 74C84 78 74 88 70 102C80 100 90 94 98 88ZM96 80C88 90 86 102 92 114C100 108 104 96 104 86Z"/><path fill="#bf1f45" d="M96 80C88 90 86 102 92 114C96 106 97 92 104 86Z"/>`,
        delante: `<path fill="#f0353f" d="M90 88C88 70 92 58 100 48L196 36C200 40 203 46 204 52C170 40 128 50 102 88C98 94 91 94 90 88Z"/><circle cx="118" cy="60" r="3" fill="#ffd0c8"/><circle cx="136" cy="51" r="3" fill="#ffd0c8"/><circle cx="106" cy="73" r="3" fill="#ffd0c8"/>
        <clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#4a2f8a" d="${f}"/><g clip-path="url(#${id})"><path fill="#34206a" d="M66 74C104 34 160 22 224 34L224 70L70 90Z"/><path fill="#7d5cc8" d="M106 36C114 24 124 12 138 7C130 16 122 28 116 38C112 44 103 42 106 36Z"/>
        <path fill="none" stroke="#ffc42b" stroke-width="11" d="M76 74C108 40 164 34 218 40"/></g>
        <g transform="translate(150 21) rotate(-8)" fill="none" stroke-linecap="round"><path stroke="#fff" stroke-width="5.5" d="M-11 -8L11 8M11 -8L-11 8"/><path stroke="#fff" stroke-width="7" d="M-14 -7L-14 -7M-10.5 -11L-10.5 -11M14 7L14 7M10.500 11L10.500 11M14 -7L14 -7M10.500 -11L10.500 -11M-14 7L-14 7M-10.5 11L-10.5 11"/></g>` };
    },
    vikingo: () => {
      const id = nuevoId(), f = 'M89 78C83 40 112 12 147 12C173 12 193 26 200 42C202 49 198 52 193 50C168 42 130 48 105 82C100 89 90 87 89 78Z';
      const cuerno = `<path fill="#fff0d0" d="M-12 6C-28 0 -40 -14 -37 -33C-36 -41 -27 -43 -23 -36C-18 -27 -8 -22 5 -21L12 0Z"/><path fill="#f2c98a" d="M-12 6C-26 1 -36 -9 -37.3 -24C-28 -10 -12 -6 8 -10L12 0Z"/><path fill="#ffc42b" d="M-15 3C-17 -8 -10 -20 1 -24C5 -25 8 -22 7 -18L-3 6C-6 11 -14 9 -15 3Z"/><path fill="#f08a1c" d="M-15 3C-15 -1 -14 -5 -12 -9C-11 -4 -6 -2 0 -2L-3 6C-6 11 -14 9 -15 3Z"/>`;
      return { detras: `<g transform="translate(187 34) scale(-.78 .78) rotate(-4)">${cuerno}</g>`,
        delante: `<clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#c9c4e6" d="${f}"/><g clip-path="url(#${id})"><path fill="#a099cc" d="M84 88C104 56 156 26 208 38L208 62L98 96Z"/><path fill="#f3f1ff" d="M112 34C122 24 134 18 146 18C134 24 122 32 116 41C112 46 107 40 112 34Z"/>
        <path fill="none" stroke="#ffc42b" stroke-width="11" d="M152 8C152 22 158 34 166 44"/></g>
        <path fill="none" stroke="#ffc42b" stroke-width="12" stroke-linecap="round" d="M96 78C121 44 164 36 195 44"/><path fill="none" stroke="#f08a1c" stroke-width="3.5" stroke-linecap="round" d="M99 82C123 49 164 41 194 49"/>
        ${[[101, 70], [118, 54], [139, 44], [162, 39.5], [185, 41]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#fff3b0"/>`).join('')}
        <g transform="translate(116 40) rotate(-16) scale(.95)">${cuerno}</g>` };
    },
    mago: () => {
      const id = nuevoId(), f = 'M100 74C104 50 106 34 98 22C94 15 86 13 78 14C73 14 71 8 76 5C94 -5 122 -6 142 6C164 18 182 32 192 46Z';
      const est = (x, y, e, g) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${e})"><path fill="#ffd23f" d="${ESTRELLA}"/></g>`;
      return { delante: `<clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#4b5cf0" d="${f}"/><g clip-path="url(#${id})"><path fill="#3340c4" d="M70 16C92 8 104 18 108 34C110 48 104 66 98 80L210 60C170 58 150 60 128 66C136 40 124 12 96 4L70 4Z"/><path fill="#8794ff" d="M112 4C132 6 150 16 162 28C146 20 130 12 112 4Z"/>
        <path fill="none" stroke="#ffc42b" stroke-width="10" d="M96 72C122 46 160 36 198 46"/>${est(136, 27, .95, 10)}${est(160, 34, .5, -10)}${est(113, 13, .5, 20)}</g>
        <path fill="#5f70ff" d="M74 88C70 82 74 76 82 74C112 50 160 36 204 38C214 38 218 44 212 48C208 51 200 50 194 49.5C160 46 128 58 104 84C96 92 80 96 74 88Z"/><path fill="#3340c4" d="M76 90C84 88 92 84 98 78C126 52 160 42 194 45C202 45.5 210 46 215 43C214 47 210 50 204 50C200 50 197 49.7 194 49.5C160 46 128 58 104 84C96 92 82 95 76 90Z"/>` };
    },
    rey: () => {
      const id = nuevoId(), f = 'M96 28C95 22 102 20 105 24L117 37L126 8C128 3 134 3 136 7L149 29L165 2C168 -2 174 -1 175 4L178 29L192 18C196 15 201 18 200 23L194 52C164 42 132 48 108 66Z';
      return { delante: `<path fill="#d87a14" d="M100 34C124 14 168 6 198 24L194 50C164 42 132 48 108 66Z"/>
        <clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#ffc72e" d="${f}"/><g clip-path="url(#${id})"><path fill="#f59a1c" d="M102 56C130 34 168 30 200 38L200 60L104 74Z"/><path fill="#fff0a0" d="M98 26L108 50L113 46L105 24ZM130 6L122 38L128 35L134 14ZM170 0L154 29L160 28L172 10Z"/></g>
        <circle cx="131" cy="6" r="5.5" fill="#ff4b7d"/><circle cx="170" cy="1" r="5.5" fill="#19c3b1"/><circle cx="101" cy="24" r="4.5" fill="#7a4dff"/><circle cx="196" cy="19" r="4.5" fill="#7a4dff"/>
        <path fill="#f0353f" transform="translate(0 -3)" d="M143 41C143 36 146 33 151 33C156 33 159 36 159 40C159 45 156 48 151 48C146 48 143 46 143 41Z"/><path fill="#ff9a94" transform="translate(0 -3)" d="M146 40C146 37 148.5 35.5 151 35.5C150.500 38 149 39.5 146 40Z"/><circle cx="122" cy="51" r="4.5" fill="#19c3b1"/><circle cx="178" cy="39.5" r="4.5" fill="#19c3b1"/>` };
    },
    astronauta: () => {
      const id = nuevoId(), f = 'M89 78C83 40 112 17 147 17C173 17 193 28 200 43C202 49 198 52 193 50C168 42 130 48 105 82C100 89 90 87 89 78Z';
      return { cresta: .62,
        fondo: `<ellipse cx="160" cy="74" rx="94" ry="80" fill="#8fd8ff" opacity=".35"/>`,
        delante: `<clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#ffffff" d="${f}"/><g clip-path="url(#${id})"><path fill="#cfc6ea" d="M84 88C104 56 156 28 208 38L208 62L98 96Z"/><path fill="none" stroke="#7a4dff" stroke-width="12" d="M92 44C118 28 160 16 204 32"/></g>
        <circle cx="112" cy="76" r="13" fill="#7a4dff"/><circle cx="110" cy="74" r="8" fill="#a584ff"/><path fill="none" stroke="#7a4dff" stroke-width="4.5" stroke-linecap="round" d="M114 86C118 102 128 110 140 112"/><circle cx="142" cy="112" r="4.5" fill="#ff6b4a"/>`,
        encima: `<ellipse cx="160" cy="74" rx="94" ry="80" fill="#d6f4ff" opacity=".1"/><path fill="#fff" opacity=".85" d="M84 62C88 34 110 11 136 3C141 2 143 7 138 10C116 21 100 40 93 63C91 69 83 69 84 62Z"/><circle cx="86" cy="80" r="4.5" fill="#fff" opacity=".85"/><path fill="#fff" opacity=".5" d="M252 86C248 112 230 132 206 142C228 126 240 108 245 84C246 79 253 80 252 86Z"/>` };
    },
  };

  /* Aro del casco espacial: va sujeto al torso, no gira con la cabeza */
  const ARO = '<path fill="#fff" d="M96 122C116 144 158 152 198 140C205 138 211 144 207 151C196 168 116 168 92 138C85 129 90 117 96 122Z"/><path fill="#cfc6ea" d="M89 133C116 158 170 164 208.5 146C209 148 208.5 149.5 207 151C196 168 116 168 92 138C90.500 136 89.5 134.5 89 133Z"/><circle cx="116" cy="146" r="4.5" fill="#ff6b4a"/><circle cx="180" cy="152" r="4.5" fill="#19c3b1"/>';

  /* ---------- Cabeza ---------- */
  const FORMA_CABEZA = 'M95 82C93 46 118 26 148 26C176 26 198 42 204 66C205 71 207 74 212 75C224 76 238 80 242 92C246 106 238 118 222 122C204 127 182 133 156 133C120 133 97 116 95 82Z';

  const ojo = (cx, cy, rx, ry, giro, o) => {
    const id = nuevoId(), k = rx / 17;
    const iris = o.iris === undefined ? '#7a4dff' : o.iris;
    return `<g transform="translate(${cx} ${cy}) rotate(${giro})"><clipPath id="${id}"><ellipse rx="${rx + .6}" ry="${ry + .6}"/></clipPath>
      <ellipse rx="${rx}" ry="${ry}" fill="#fff"/><g clip-path="url(#${id})">
      <path fill="#e6def7" d="M${-rx - 2} ${-ry - 2}L${rx + 2} ${-ry - 2}L${rx + 2} ${-ry * .5}C${rx * .5} ${-ry * .95} ${-rx * .5} ${-ry * .85} ${-rx - 2} ${-ry * .4}Z"/>
      <g class="r-pupila"><ellipse cx="${o.dx * k}" cy="${o.dy}" rx="${o.r * k}" ry="${o.r * 1.22}" fill="${iris}"/><ellipse cx="${o.dx * k + .8 * k}" cy="${o.dy}" rx="${o.r * .68 * k}" ry="${o.r * .9}" fill="#2b1540"/>
      <circle cx="${(o.dx - o.r * .3) * k}" cy="${o.dy - o.r * .5}" r="${o.r * .36}" fill="#fff"/><circle cx="${(o.dx + o.r * .4) * k}" cy="${o.dy + o.r * .55}" r="${o.r * .16}" fill="#fff"/></g>
      ${o.parpado ? `<path fill="${o.color}" d="${o.parpado(rx, ry)}"/>` : ''}
      <rect class="r-parpadeo" x="${-rx - 2}" y="${-ry * 3 - 2}" width="${rx * 2 + 4}" height="${ry * 2 + 2}" fill="${o.color}"/></g></g>`;
  };

  /* Boca abierta: labio de arriba, fondo oscuro, dientes y lengua recortados. */
  const bocaAbierta = (forma, dientes, lengua, colmillo = '') => {
    const id = nuevoId();
    return `<clipPath id="${id}"><path d="${forma}"/></clipPath><path fill="#6b1239" d="${forma}"/><g clip-path="url(#${id})"><path fill="#ff5d86" d="${lengua}"/><path fill="#fff" d="${dientes}"/>${colmillo}</g>`;
  };

  const caraDe = (c, tipo) => {
    /* párpado de arriba, recto y con chulería */
    const medio = (rx, ry) => `M${-rx - 2} ${-ry - 3}L${rx + 2} ${-ry - 3}L${rx + 2} ${-ry * .44}C${rx * .3} ${-ry * .6} ${-rx * .5} ${-ry * .7} ${-rx - 2} ${-ry * .7}Z`;
    const cejas = { /* cerca y lejos, en alto o decidida */
      cercaAlta: 'M139 49C148 41 162 40 173 46C178 50 175 56 170 54C161 50 152 51 144 56C138 59 134 53 139 49Z',
      cercaBaja: 'M143 50C153 48 166 52 175 59C179 63 175 68 170 65C162 60 153 58 145 59C139 59 138 52 143 50Z',
      lejosAlta: 'M184 46C190 40 199 42 205 49C207 53 204 56 200 53C196 50 192 50 188 52C183 54 180 50 184 46Z',
      lejosBaja: 'M183 57C189 52 198 51 205 55C208 58 206 62 202 61C196 59 191 60 186 63C182 65 179 60 183 57Z',
    };
    const ceja = cual => `<path fill="${c.ceja}" d="${cejas[cual]}"/>`;
    const comisura = `<path fill="none" stroke="${c.ceja}" stroke-width="3.4" stroke-linecap="round" d="M154 91C151 94 151 99 154 102"/>`;
    const colmillo = (x, y) => `<path fill="#fff" d="M${x - 6} ${y}C${x - 4} ${y + 6} ${x - 2} ${y + 9.5} ${x} ${y + 9.5}C${x + 2} ${y + 9.5} ${x + 4} ${y + 6} ${x + 6} ${y}Z"/>`;
    if (tipo === 'correr') return `
      ${ojo(192, 76, 12, 18, 4, { dx: 5, dy: 1, r: 10, color: c.sombra, parpado: medio })}${ojo(161, 79, 17, 21, 4, { dx: 5, dy: 1, r: 11.5, color: c.sombra, parpado: medio })}
      ${ceja('lejosBaja')}${ceja('cercaAlta')}
      ${bocaAbierta('M156 97C176 107 208 108 232 99C235 98 237 100 236 103C231 119 210 128 190 127C172 126 158 115 153 101C152 98 154 96 156 97Z', 'M150 92L240 92L234 103C210 113 178 112 155 100Z', 'M168 130C174 113 194 111 208 118C214 121 218 124 220 132Z', colmillo(181, 106))}${comisura}`;
    if (tipo === 'salto') return `
      ${ojo(192, 74, 12, 19, 4, { dx: 4, dy: -2, r: 10.5, color: c.sombra })}${ojo(161, 77, 17, 22.5, 4, { dx: 4, dy: -2, r: 12, color: c.sombra })}
      ${ceja('lejosAlta')}<g transform="translate(0 -3)">${ceja('cercaAlta')}</g>
      ${bocaAbierta('M158 98C178 107 208 107 230 99C233 98 235 100 234 103C230 122 210 132 192 130C174 129 160 117 155 102C154 99 156 97 158 98Z', 'M150 92L240 92L233 103C210 112 178 112 156 100Z', 'M170 135C174 118 194 114 208 121C214 124 217 128 218 135Z', colmillo(182, 106))}${comisura}`;
    if (tipo === 'fiesta') return `
      <path fill="none" stroke="#2b1540" stroke-width="6.5" stroke-linecap="round" d="M145 85C149 68 169 67 176 83M184 80C187 67 199 67 203 78"/>
      ${ceja('lejosAlta')}<g transform="translate(0 1)">${ceja('cercaAlta')}</g>
      ${bocaAbierta('M156 95C178 104 210 104 232 96C236 95 238 97 237 101C233 125 212 135 192 133C172 132 157 117 152 100C151 96 153 94 156 95Z', 'M150 88L242 88L236 102C210 111 178 111 154 99Z', 'M168 137C173 119 196 115 210 123C216 127 220 131 220 139Z', colmillo(180, 105))}${comisura}`;
    if (tipo === 'habla') return `
      ${ojo(192, 75, 12, 18.5, 4, { dx: 4, dy: 1, r: 10, color: c.sombra })}${ojo(161, 78, 17, 22, 4, { dx: 4, dy: 1, r: 12, color: c.sombra })}
      ${ceja('lejosAlta')}${ceja('cercaAlta')}
      <g class="r-boca">${bocaAbierta('M158 97C178 106 208 107 230 100C233 99 235 101 234 104C229 120 210 128 192 127C174 126 160 115 155 102C154 99 156 96 158 97Z', 'M150 92L240 92L233 104C210 113 178 112 156 100Z', 'M170 132C174 116 194 112 208 119C214 122 217 126 218 133Z', colmillo(181, 106))}</g>${comisura}`;
    if (tipo === 'uy') return `
      ${ojo(192, 74, 13, 20, 4, { dx: 0, dy: 1, r: 5, color: c.sombra, iris: '#2b1540' })}${ojo(160, 77, 19, 24, 4, { dx: 2, dy: 2, r: 6.5, color: c.sombra, iris: '#2b1540' })}
      <g transform="translate(0 -3)">${ceja('lejosAlta')}${ceja('cercaAlta')}</g><g transform="translate(142 6)">${[0, 1, 2].map(n => `<g class="r-mareo" style="--n:${n}"><path fill="${n === 1 ? '#fff' : '#ffd23f'}" d="${ESTRELLA}"/></g>`).join('')}</g>
      ${bocaAbierta('M180 109C186 101 192 112 199 105C205 99 210 109 217 103C222 99 226 103 224 109C221 120 212 126 202 126C190 126 181 119 179 113C179 111 179 110 180 109Z', 'M0 0Z', 'M188 129C191 117 204 115 214 123L214 131Z')}`;
    if (tipo === 'dormir') return `
      <path fill="none" stroke="#2b1540" stroke-width="5.5" stroke-linecap="round" d="M145 80C150 92 168 92 175 81M184 79C188 88 199 87 203 77"/>
      <path fill="none" stroke="${c.ceja}" stroke-width="4.5" stroke-linecap="round" d="M176 108C188 114 204 113 216 106"/>`;
    /* quieto: media sonrisa chula, una ceja levantada y un colmillo */
    return `
      ${ojo(192, 75, 12, 18.5, 4, { dx: 4, dy: 1, r: 10, color: c.sombra, parpado: medio })}${ojo(161, 78, 17, 22, 4, { dx: 4, dy: 1, r: 12, color: c.sombra })}
      ${ceja('lejosBaja')}${ceja('cercaAlta')}
      ${bocaAbierta('M157 97C174 109 200 112 226 104C229 103 231 105 229 108C221 116 206 120 191 118C173 116 159 109 153 101C152 98 154 95 157 97Z', 'M150 92L240 92L236 108C214 118 182 117 154 100Z', 'M0 0Z')}${comisura}`;
  };

  const cabeza = (c, casco, caras, q = {}) => {
    const id = nuevoId(), g = nuevoId(), k = (CASCOS[casco] || CASCOS.clasico)();
    return `${k.fondo || ''}${q.detras || ''}<g class="r-cresta"${q.cresta === 0 ? ' display="none"' : ''}><g${k.cresta ? ` transform="translate(${106 - 106 * k.cresta} ${84 - 84 * k.cresta}) scale(${k.cresta})"` : ''}>${pluma(108, 66, 34, 40, 22, c.raya, c.rayaSombra, c.rayaClaro)}${pluma(102, 104, -22, 34, 19, c.raya, c.rayaSombra, c.rayaClaro)}${pluma(101, 85, 6, 44, 23, c.raya, c.rayaSombra, c.rayaClaro)}</g></g>
      ${k.detras || ''}
      <clipPath id="${id}"><path d="${FORMA_CABEZA}"/></clipPath>
      <linearGradient id="${g}" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="${c.claro}"/><stop offset=".6" stop-color="${c.base}"/></linearGradient>
      <path fill="url(#${g})" d="${FORMA_CABEZA}"/>
      <g clip-path="url(#${id})">
        <path fill="${c.sombra}" d="M88 92C104 118 128 124 150 122L150 140L88 140Z"/>
        <path fill="${c.panza}" d="M122 140C134 128 140 112 156 101C190 116 220 112 250 98L250 140Z"/>
        <path fill="${c.panzaSombra}" d="M122 140C160 134 214 128 246 102L250 140Z"/>
        <path fill="${c.claro}" d="M206 78C220 78 233 82 238 90C228 85 216 84 206 85Z"/>
      </g>
      <path fill="${c.ceja}" d="M226 88C228 85.5 232 86 232.5 89C232 91.5 226 91.5 226 88Z"/>
      <ellipse cx="141" cy="104" rx="10" ry="6.5" fill="${c.mejilla}" opacity=".85"/>
      ${k.delante || ''}
      ${caras}
      ${k.encima || ''}${q.encima || ''}`;
  };

  /* ---------- Rapi dormido: hecho un ovillo ---------- */
  const zetas = `<g fill="none" stroke="#7a4dff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(204 88)">${[0, 1, 2].map(n => `<g class="r-zeta" style="--n:${n}"><path d="M-7 -8L7 -8L-6 8L7 8"/></g>`).join('')}</g>`;
  const dormido = (c, casco, patines, q) => {
    const id = nuevoId(), g = nuevoId(), t = nuevoId();
    const lomo = 'M24 196C16 144 66 104 118 108C172 112 206 154 206 196C206 220 188 226 160 226L66 226C40 226 28 216 24 196Z';
    const rabo = 'M34 164C22 182 14 206 32 218C44 229 80 229 120 229C150 229 176 228 196 226C204 225 204 214 196 213C164 212 128 210 100 206C76 202 60 194 58 182Z';
    return `<g class="r-ovillo"><clipPath id="${id}"><path d="${lomo}"/></clipPath><linearGradient id="${g}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${c.claro}"/><stop offset=".5" stop-color="${c.base}"/></linearGradient>
        <path fill="url(#${g})" d="${lomo}"/><g clip-path="url(#${id})"><path fill="${c.sombra}" d="M110 226C140 200 150 150 140 100L220 100L220 230Z" opacity=".8"/>
        <path fill="${c.raya}" d="M34 134C48 142 58 154 74 156C68 142 62 130 60 112ZM66 104C76 116 86 130 102 134C98 120 98 108 100 92ZM16 170C30 170 40 178 54 176C46 164 38 158 28 148Z"/></g></g>
      <path fill="${c.cerca}" d="M58 196C52 166 74 146 98 150C122 154 130 178 118 196C110 208 100 212 88 212C70 212 60 206 58 196Z"/><path fill="${c.claro}" d="M70 164C78 152 94 150 104 156C92 156 80 162 74 170C70 174 66 170 70 164Z"/>
      <g transform="translate(200 220)">${pluma(4, 0, 150, 26, 15, c.raya, c.rayaSombra)}${pluma(2, 2, 180, 36, 18, c.rayaClaro, c.raya)}</g>
      <clipPath id="${t}"><path d="${rabo}"/></clipPath><path fill="${c.base}" d="${rabo}"/><g clip-path="url(#${t})"><path fill="${c.sombra}" d="M10 200C40 222 120 222 210 220L210 234L10 234Z"/>
        <path fill="${c.raya}" d="M8 184C24 184 34 190 44 200L30 216C24 206 16 200 6 200ZM70 192C70 206 66 220 58 234L78 234C84 222 90 212 90 200ZM118 204C118 214 114 224 108 234L124 234C130 226 134 216 134 206ZM156 206C156 216 154 224 150 234L162 234C168 226 170 216 170 208Z"/></g>
      <g transform="translate(46 197) scale(.9)">${patin(patines, false)}</g>
      <g class="r-siesta"><g transform="translate(28 96) rotate(5) scale(.88)">${cabeza(c, casco, `<g class="r-cara r-cara-dormir">${caraDe(c, 'dormir')}</g>`, q)}
        <g transform="translate(234 90)"><g class="r-pompa"><circle cx="9" cy="-3" r="12" fill="#bdeeff" opacity=".85"/><path fill="#fff" d="M1 -5C2 -10 6 -13 10 -13C8 -9 5 -6 1 -5Z"/></g></g></g></g>
      ${zetas}`;
  };

  /* ---------- Rapi entero ---------- */
  const CARAS = ['quieto', 'correr', 'salto', 'fiesta', 'uy', 'habla'];
  /* Solo la cara, para los botones donde se elige con quién jugar: foto fija (TIPO=cara node tools/3d/fotos.mjs) y, si no llega, la dibujada */
  J.cara = id => `<svg class="retrato" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><image href="3d/fotos/cara-${id}.webp" width="100" height="100" onerror="this.parentNode.outerHTML=J.caraDibujada('${id}')"/></svg>`;
  J.caraDibujada = id => { const c = colores({ personaje: id }); return pulir(`<svg class="retrato" viewBox="78 -6 170 170" aria-hidden="true" focusable="false"><path fill="${c.sombra}" d="M96 170C96 140 116 122 146 122C178 122 196 142 198 170Z"/><path fill="${c.panza}" d="M130 170C132 146 144 134 160 134C178 136 186 150 188 170Z"/>${cabeza(c, 'clasico', `<g>${caraDe(c, 'quieto')}</g>`, AMIGOS[id])}</svg>`); };
  /* Los amigos salen en foto (3d/fotos/heroe-<id>-<pose>.webp: TIPO=heroe node tools/3d/fotos.mjs). La foto va con la ropa de siempre: si estrena
     casco, color o patines, si se pide {dibujo: true} (la tienda) o si no llega, sale su dibujo, que sí se viste. */
  const POSES_F = ['quieto', 'correr', 'salto', 'fiesta', 'uy', 'dormir'], sinFoto = new Set(), deSerie = o => Object.entries({ casco: 'clasico', color: 'coral', patines: 'amarillo' }).every(([k, v]) => (o[k] || v) === v);
  J.sinHeroe = (im, personaje, pose) => { sinFoto.add(personaje); const s = im.closest('svg'); if (s) s.outerHTML = J.rapi({ personaje, pose }); };
  const deFoto = (id, pose) => { const f = POSES_F.includes(pose) ? pose : 'quieto';
    return `<svg class="rapi rapi-${pose}" viewBox="0 0 260 240" aria-hidden="true" focusable="false"><g class="${f === 'dormir' || f === 'quieto' ? 'r-ovillo' : 'r-todo'}"><image href="3d/fotos/heroe-${id}-${f}.webp" x="-8" y="-20" width="220" height="264" onerror="J.sinHeroe(this,'${id}','${pose}')"/></g>${f === 'dormir' ? zetas : ''}</svg>`; };
  J.rapi = (opts = {}) => {
    const pose = opts.pose || 'quieto', c = colores(opts), q = AMIGOS[opts.personaje];
    if (q && !opts.dibujo && deSerie(opts) && !sinFoto.has(opts.personaje)) return deFoto(opts.personaje, pose);
    const casco = CASCOS[opts.casco] ? opts.casco : 'clasico', patines = PATINES[opts.patines] ? opts.patines : 'amarillo';
    if (pose === 'dormir') return pulir(`<svg class="rapi rapi-dormir" viewBox="0 0 260 240" aria-hidden="true" focusable="false">${dormido(c, casco, patines, q)}</svg>`);
    const caras = CARAS.map(p => `<g class="r-cara r-cara-${p}"${p === pose ? '' : ' display="none"'}>${caraDe(c, p)}</g>`).join('');
    return pulir(`<svg class="rapi rapi-${pose}" viewBox="0 0 260 240" aria-hidden="true" focusable="false">
      <g class="r-todo">
        <g class="r-torso"><g transform="translate(86 141)">${cola(c)}</g><g transform="translate(154 128)">${brazo(c, 'l')}</g></g>
        <g transform="translate(126 138)">${pierna(c, 'l', patines)}</g>
        <g class="r-torso">${cuerpo(c)}</g>
        <g transform="translate(103 140)">${pierna(c, 'c', patines)}</g>
        <g class="r-torso"><g class="r-cabeza"><g transform="translate(17 3) scale(.9)">${cabeza(c, casco, caras, q)}</g></g>${casco === 'astronauta' ? `<g transform="translate(12 5) scale(.9)">${ARO}</g>` : ''}<g transform="translate(130 128)">${brazo(c, 'c')}</g></g>
      </g></svg>`);
  };

  /* ==================== Borrón ==================== */
  const TINTA = 'M146 40C172 30 186 40 202 50C216 44 232 44 236 58C239 70 236 78 240 90C252 110 262 126 262 152C262 172 268 182 264 200C262 214 246 214 243 204C241 198 236 200 235 208C234 226 234 246 230 262C227 276 209 276 207 262C205 250 204 240 198 240C190 240 190 250 188 258C185 272 168 270 167 256C166 246 162 242 155 243C147 244 148 258 146 274C143 290 123 290 121 273C119 258 120 244 111 241C102 239 101 248 98 254C94 264 78 262 77 250C76 236 72 226 66 214C62 206 56 208 54 214C49 224 35 221 35 208C35 190 40 176 40 152C40 124 48 102 62 84C60 72 62 60 74 58C84 56 92 60 98 54C112 46 128 44 146 40Z';
  const GOTA = 'M168 142C164 160 166 172 178 184C196 200 210 214 210 238C210 270 184 288 150 288C116 288 90 270 90 238C90 210 108 196 126 182C140 171 146 158 154 144C158 137 169 134 168 142Z';

  /* mezcla dos colores #rrggbb */
  const mezcla = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

  const ojoTinta = (cx, cy, rx, ry, o) => {
    const id = nuevoId(), k = rx / 32;
    return `<g transform="translate(${cx} ${cy}) rotate(${o.giro || 0})"><clipPath id="${id}"><ellipse rx="${rx + .9}" ry="${ry + .9}"/></clipPath><ellipse rx="${rx}" ry="${ry}" fill="#fff"/>
      <g clip-path="url(#${id})"><path fill="#dccdf5" d="M${-rx - 2} ${-ry - 2}L${rx + 2} ${-ry - 2}L${rx + 2} ${-ry * .4}C${rx * .5} ${-ry * .95} ${-rx * .5} ${-ry * .85} ${-rx - 2} ${-ry * .3}Z"/>
      <g class="b-pupila"><circle cx="${o.dx * k}" cy="${o.dy * k}" r="${o.r * k}" fill="#b4ea2e"/><path fill="#7fc41c" d="M${(o.dx - o.r) * k} ${o.dy * k}A${o.r * k} ${o.r * k} 0 0 0 ${(o.dx + o.r) * k} ${o.dy * k}C${(o.dx + o.r * .5) * k} ${(o.dy + o.r * .5) * k} ${(o.dx - o.r * .5) * k} ${(o.dy + o.r * .5) * k} ${(o.dx - o.r) * k} ${o.dy * k}Z"/>
      <circle cx="${o.dx * k}" cy="${o.dy * k}" r="${o.r * .62 * k}" fill="#1d0a3c"/><circle cx="${(o.dx - o.r * .36) * k}" cy="${(o.dy - o.r * .4) * k}" r="${o.r * .32 * k}" fill="#fff"/><circle cx="${(o.dx + o.r * .34) * k}" cy="${(o.dy + o.r * .36) * k}" r="${o.r * .15 * k}" fill="#fff"/></g>
      ${o.parpado === undefined ? '' : `<path fill="${o.color}" d="M${-rx - 4} ${-ry - 6}L${rx + 4} ${-ry - 6}L${rx + 4} ${o.parpado * ry + (o.caida || 0)}C${rx * .4} ${o.parpado * ry + (o.caida || 0) * .4 + 4} ${-rx * .4} ${o.parpado * ry - (o.caida || 0) * .4 + 4} ${-rx - 4} ${o.parpado * ry - (o.caida || 0)}Z"/>`}
      <rect class="b-parpadeo" x="${-rx - 2}" y="${-ry * 3 - 4}" width="${rx * 2 + 4}" height="${ry * 2 + 4}" fill="${o.color}"/></g></g>`;
  };
  const cejaTinta = (x, y, g, l = 1) => `<path fill="#ff5fc4" transform="translate(${x} ${y}) rotate(${g}) scale(${l})" d="M-27 5C-20 -8 6 -14 25 -5C32 -1 28 8 20 6C6 1 -6 3 -17 11C-24 15 -31 12 -27 5Z"/>`;
  const bocaTinta = (forma, extra) => {
    const id = nuevoId();
    return `<clipPath id="${id}"><path d="${forma}"/></clipPath><path fill="#8c0f5a" d="${forma}"/><g clip-path="url(#${id})">${extra}</g>`;
  };
  const diente = (x, y, g = 0) => `<path fill="#fff" transform="translate(${x} ${y}) rotate(${g})" d="M-9 -4L9 -4C10 4 10 10 8 15C6 19 -5 19 -7 15C-10 10 -10 4 -9 -4Z"/><path fill="#dccdf5" transform="translate(${x} ${y}) rotate(${g})" d="M3 -4L9 -4C10 4 10 10 8 15C7 17 4 18 1 18C4 12 4 4 3 -4Z"/>`;
  const lagrima = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><g class="b-sudor"><path fill="#7fe3ff" d="M0 -12C3 -5 8 0 8 6C8 11 4 14 0 14C-4 14 -8 11 -8 6C-8 0 -3 -5 0 -12Z"/><path fill="#fff" d="M-4.5 5C-4.5 2 -3 0 -1.5 -2C-1 2 -1.5 5 -3 7.5C-4 7.5 -4.5 6.5 -4.5 5Z"/></g></g>`;

  /* Brazo de tinta: trazo gordo con mano de tres dedos */
  const brazoTinta = (d, mx, my, g, c, dedos) => `<path fill="none" stroke="${c}" stroke-width="15" stroke-linecap="round" d="${d}"/>
    <g transform="translate(${mx} ${my}) rotate(${g})"><path fill="none" stroke="${c}" stroke-width="10.5" stroke-linecap="round" d="${dedos === 'dedo' ? 'M-3 -6L-6 -27M7 -3L10 -9M-8 0L-14 -4' : dedos === 'puno' ? 'M-9 -3L-9.5 -9M0 -6L0 -13M9 -3L9.500 -9' : 'M-6 -4L-16 -17M0 -6L1 -23M7 -4L17 -14'}"/><circle r="13" fill="${c}"/><path fill="#ff8fd8" opacity=".55" d="M-9 -3C-8 -8 -4 -10 1 -10C-2 -7 -5 -4 -6 0C-8 1 -9.5 0 -9 -3Z"/></g>`;
  const BRAZOS = {
    burlon: c => brazoTinta('M50 172C28 178 18 196 36 208', 44, 210, 100, c, 'puno') + brazoTinta('M250 168C274 164 280 146 272 126', 270, 116, 8, c, 'dedo'),
    risa: c => brazoTinta('M50 168C22 182 30 218 62 214', 74, 212, 86, c) + brazoTinta('M250 168C278 182 270 218 238 214', 226, 212, -86, c),
    golpe: c => brazoTinta('M48 160C30 150 20 136 18 118', 17, 108, -24, c) + brazoTinta('M252 160C270 150 280 136 282 118', 283, 108, 24, c),
    preocupado: c => brazoTinta('M50 178C38 212 66 232 98 216', 108, 208, 14, c, 'puno') + brazoTinta('M250 178C262 212 234 232 202 216', 192, 208, -14, c, 'puno'),
    feliz: c => brazoTinta('M48 160C28 152 18 138 18 120', 17, 110, -16, c) + brazoTinta('M252 160C272 152 282 138 282 120', 283, 110, 16, c),
  };
  BRAZOS.triste = BRAZOS.disculpa = BRAZOS.preocupado;

  const caraTinta = (tipo, piel) => {
    const I = (o) => ojoTinta(112, 118, 35, 39, { color: piel, giro: -4, ...o }), D = (o) => ojoTinta(191, 116, 30, 34, { color: piel, giro: 4, ...o });
    const lengua = d => `<path fill="#ff5d9e" d="${d}"/>`;
    const mofletes = `<ellipse cx="70" cy="160" rx="14" ry="9" fill="#ff5fc4" opacity=".6"/><ellipse cx="228" cy="156" rx="13" ry="8.5" fill="#ff5fc4" opacity=".6"/>`;
    if (tipo === 'risa') return `<path fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" d="M82 124C88 94 132 92 142 120M166 118C172 92 210 92 218 118"/>${cejaTinta(110, 82, -8)}${cejaTinta(194, 82, 14, .9)}${mofletes}
      ${bocaTinta('M84 148C98 158 118 150 138 155C160 160 184 150 212 146C222 145 226 152 223 162C214 192 184 210 152 210C116 210 88 192 78 162C75 151 78 144 84 148Z', lengua('M108 214C114 184 148 178 160 192C174 180 200 190 200 214Z') + diente(126, 154, -4))}${lagrima(62, 128, .9)}${lagrima(238, 122, .9)}`;
    if (tipo === 'golpe') return `<path fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" d="M88 98L136 118L90 140M218 96L172 116L216 138"/>${cejaTinta(108, 78, 12)}${cejaTinta(198, 76, -2, .9)}
      ${bocaTinta('M108 172C114 154 130 168 142 160C154 152 166 166 180 158C194 152 204 164 202 178C200 198 178 206 154 206C128 206 104 194 108 172Z', lengua('M124 212C128 190 150 186 160 194C172 188 186 196 186 212Z') + diente(164, 162, 8))}`;
    if (tipo === 'triste') return `${I({ dx: 2, dy: 6, r: 22 })}${D({ dx: -2, dy: 6, r: 22 })}${cejaTinta(104, 74, -24)}<g transform="translate(200 72) scale(-1 1) rotate(-24)">${cejaTinta(0, 0, 0, .9)}</g>
      <path fill="none" stroke="#ff8fd8" stroke-width="8" stroke-linecap="round" d="M118 188C126 174 134 184 144 176C154 170 162 182 172 176C180 173 186 180 188 188"/><g transform="translate(150 180)">${diente(0, 2, 0)}</g>${lagrima(82, 168)}`;
    if (tipo === 'feliz') return `${I({ dx: 3, dy: 1, r: 24 })}${D({ dx: 1, dy: 1, r: 24 })}${cejaTinta(108, 70, -6)}${cejaTinta(196, 70, 12, .9)}${mofletes}
      ${bocaTinta('M108 164C120 172 136 166 152 169C168 172 182 166 194 162C201 160 204 166 202 173C196 194 174 204 152 204C130 204 110 194 104 174C101 165 103 161 108 164Z', lengua('M124 210C128 188 148 184 156 192C166 184 182 192 182 210Z') + diente(140, 167, -2))}`;
    if (tipo === 'preocupado') return `${I({ dx: 9, dy: 3, r: 17 })}${D({ dx: 9, dy: 3, r: 17 })}${cejaTinta(104, 74, -20)}<g transform="translate(200 72) scale(-1 1) rotate(-20)">${cejaTinta(0, 0, 0, .9)}</g>
      ${bocaTinta('M106 172C116 162 126 174 138 167C150 161 160 174 172 167C182 161 192 164 194 173C196 184 188 192 178 187C166 182 158 194 146 188C134 183 124 194 114 189C106 185 101 178 106 172Z', diente(158, 172, 4))}${lagrima(236, 108)}${lagrima(60, 122, .8)}`;
    if (tipo === 'disculpa') return `${I({ dx: 6, dy: -4, r: 27 })}${D({ dx: 0, dy: -4, r: 27 })}${cejaTinta(102, 70, -22)}<g transform="translate(202 68) scale(-1 1) rotate(-22)">${cejaTinta(0, 0, 0, .9)}</g>
      <g opacity="1">${mofletes}</g><path fill="none" stroke="#ff8fd8" stroke-width="8" stroke-linecap="round" d="M124 172C132 182 142 176 150 178C160 180 168 180 176 170"/><g transform="translate(142 180) scale(.8)">${diente(0, 0, 0)}</g>`;
    /* burlón: un ojo entornado, ceja arriba y sonrisa torcida con su único diente */
    return `${I({ dx: 8, dy: 6, r: 21, parpado: -.18, caida: 7 })}${D({ dx: 6, dy: 2, r: 20, parpado: -.62, caida: -3 })}${cejaTinta(110, 88, 16)}${cejaTinta(196, 66, 4, .95)}
      ${bocaTinta('M92 162C106 176 122 168 138 173C158 179 176 172 196 158C206 150 212 144 220 143C228 143 229 151 226 159C216 184 188 202 154 202C124 202 98 188 86 168C83 160 87 157 92 162Z', lengua('M124 208C130 188 152 186 162 192C176 184 196 188 200 204Z') + diente(120, 170, 4))}<path fill="none" stroke="#ff8fd8" stroke-width="5" stroke-linecap="round" d="M216 137C222 135 229 138 231 144"/>`;
  };

  /* Disfraces: dibujados para la mancha grande; en la gota se encogen con su ancla */
  const DISFRACES = {
    hojas: () => {
      const hoja = (x, y, g, e, c1, c2) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${e})"><path fill="${c1}" d="M0 6C-20 -4 -22 -34 0 -56C22 -34 20 -4 0 6Z"/><path fill="${c2}" d="M0 6C20 -4 22 -34 0 -56C-1 -36 -1 -14 0 6Z"/></g>`;
      const v = ['#4fcf5a', '#25a84a'], w = ['#a4e23c', '#6fc22c'];
      return { ancla: [148, 74, 150, 200, .5], delante: hoja(66, 88, -66, .8, ...v) + hoja(236, 86, 66, .8, ...v) + hoja(84, 72, -46, .95, ...w) + hoja(218, 70, 46, .95, ...w) + hoja(108, 60, -26, 1, ...v) + hoja(194, 58, 26, 1, ...v) + hoja(150, 58, 0, 1.08, ...w) + hoja(128, 62, -14, .72, ...v) + hoja(174, 62, 14, .72, ...v) +
        '<path fill="#1f8f45" d="M56 88C84 62 118 52 150 52C184 52 220 60 246 84C250 90 244 97 237 92C210 72 180 66 150 66C120 66 90 74 66 97C59 101 52 95 56 88Z"/>' +
        [[96, 72, '#ff4b55'], [150, 60, '#ffd23f'], [206, 70, '#ff4b55']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${c}"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#fff" opacity=".7"/>`).join('') };
    },
    flotador: () => {
      const a = nuevoId(), aro = 'M22 204C22 184 44 176 60 182C52 194 90 210 150 210C210 210 248 194 240 182C256 176 278 184 278 204C278 236 222 252 150 252C78 252 22 236 22 204Z';
      return { ancla: [150, 214, 150, 270, .5], detras: '<path fill="#c93a34" d="M34 196C40 172 92 160 150 160C208 160 260 172 266 196L240 200C226 184 192 178 150 178C108 178 74 184 60 200Z"/>',
        delante: `<clipPath id="${a}"><path d="${aro}"/></clipPath><path fill="#ffffff" d="${aro}"/><g clip-path="url(#${a})"><path fill="#ff6b4a" d="M10 170L52 170L58 258L10 258ZM92 196L132 200L130 262L84 262ZM170 200L210 194L218 260L172 262ZM248 170L292 170L292 258L242 258Z"/><path fill="#7a2f6a" opacity=".28" d="M18 214C40 238 96 240 150 240C204 240 260 238 282 212L282 260L18 260Z"/><path fill="#fff" opacity=".65" d="M34 200C40 214 76 222 104 224C110 225 110 230 104 230C70 229 34 220 28 206C26 198 32 194 34 200Z"/></g>` };
    },
    cocinero: () => {
      const a = nuevoId(), copa = 'M98 58C76 56 66 36 78 20C86 8 104 8 112 14C118 -4 140 -14 160 -8C174 -4 180 4 182 12C196 2 216 8 222 24C228 42 216 58 200 58L198 82C166 72 132 74 104 86Z';
      return { ancla: [150, 76, 150, 200, .5], delante: `<g transform="translate(-3 -8) rotate(-6 150 80) translate(150 84) scale(1.18) translate(-150 -84)"><clipPath id="${a}"><path d="${copa}"/></clipPath><path fill="#ffffff" d="${copa}"/><g clip-path="url(#${a})"><path fill="#d8cdee" d="M228 10C224 40 196 52 178 52C190 40 186 22 182 12C200 0 226 0 228 10ZM112 14C104 26 108 40 118 48C110 50 104 54 98 58L106 74L200 66L202 44C170 56 130 60 98 50C120 44 112 26 112 14Z" opacity=".75"/></g>
        <path fill="#ff4b55" d="M99 62C98 58 101 55 105 54C136 44 168 43 196 50C200 51 203 54 203 58L202 78C202 83 198 85 194 84C166 76 136 78 108 90C104 92 100 89 100 84Z"/><path fill="#cf2747" d="M100 78C132 64 168 62 202.5 70L202 78C202 83 198 85 194 84C166 76 136 78 108 90C104 92 100 89 100 84Z"/></g>` };
    },
    bufanda: () => {
      const a = nuevoId(), b = nuevoId(), gorro = 'M60 88C58 44 100 14 150 14C200 14 244 42 242 86C216 66 184 60 150 60C116 60 84 68 60 88Z';
      const tela = 'M40 192C36 184 44 178 52 182C80 202 114 208 150 208C188 208 222 200 250 180C258 176 266 184 262 192C258 214 214 234 150 234C86 234 44 214 40 192Z', cabo = 'M196 216L232 210C240 230 246 250 246 270C246 276 242 279 236 279L214 279C208 279 205 276 205 270C204 250 202 232 196 216Z';
      const rayas = '<path fill="#ffd23f" d="M78 190L98 196L92 240L70 236ZM136 200L160 200L162 240L134 240ZM204 196L224 190L234 236L210 238Z"/>';
      return { ancla: [150, 74, 150, 200, .5], ancla2: [150, 200, 150, 266, .44],
        delante: `<circle cx="150" cy="6" r="19" fill="#ffd23f"/><path fill="#f9a826" d="M134 16C146 20 162 14 168 0C172 14 162 25 150 25C143 25 137 22 134 16Z"/><clipPath id="${a}"><path d="${gorro}"/></clipPath><path fill="#1fcab7" d="${gorro}"/><g clip-path="url(#${a})"><path fill="#0c9c9c" d="M250 96C240 50 210 30 172 16L260 10Z"/><path fill="#7deedd" d="M82 52C92 36 110 27 128 24C116 32 104 42 98 54C92 62 78 60 82 52Z"/><path fill="none" stroke="#ffd23f" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" d="M70 54L88 38L104 50L122 32L140 44L158 30L176 44L194 34L212 52L228 46"/></g>
          <path fill="#fff" d="M50 88C48 78 54 72 62 68C90 52 120 46 150 46C182 46 212 52 238 66C247 71 252 78 250 88C248 96 240 98 233 93C208 76 180 70 150 70C120 70 92 77 67 95C59 99 52 96 50 88Z"/><path fill="#d3e6fb" d="M50 88C80 66 112 58 150 58C190 58 222 66 250 87C248 96 240 98 233 93C208 76 180 70 150 70C120 70 92 77 67 95C59 99 52 96 50 88Z"/>`,
        delante2: `<g transform="translate(0 60) scale(1 .72)"><path fill="#0c9c9c" d="${cabo}"/><path fill="#ffd23f" d="M205 246L243 240L245 256L205 262Z"/><path fill="#0c9c9c" d="M206 276L214 276L212 288L206 288ZM219 276L228 276L228 288L220 288ZM234 276L244 276L243 287L236 288Z"/></g><clipPath id="${b}"><path d="${tela}"/></clipPath><path fill="#1fcab7" d="${tela}"/><g clip-path="url(#${b})">${rayas}<path fill="#7a1f5a" opacity=".22" d="M36 200C70 222 110 224 150 224C194 224 236 220 266 196L266 240L36 240Z"/></g>` };
    },
    astronauta: () => ({ ancla: [150, 120, 150, 208, .68],
      detras: '<path fill="#fff" d="M147 -8L153 -8L153 12L147 12Z"/><circle cx="150" cy="-12" r="9" fill="#ff4b55"/><circle cx="147" cy="-15" r="3" fill="#ffc2b8"/><ellipse cx="150" cy="116" rx="132" ry="112" fill="#8fd8ff" opacity=".38"/>',
      delante: '<ellipse cx="150" cy="116" rx="132" ry="112" fill="#d6f4ff" opacity=".12"/><path fill="#fff" opacity=".88" d="M34 104C38 66 68 32 104 20C110 19 113 25 107 29C76 44 54 70 46 104C44 112 33 112 34 104Z"/><circle cx="40" cy="126" r="6" fill="#fff" opacity=".88"/><path fill="#fff" opacity=".5" d="M270 132C264 162 246 188 222 202C244 180 256 158 261 130C263 124 271 124 270 132Z"/><path fill="#fff" d="M50 192C78 214 112 220 150 220C188 220 224 213 250 192C258 188 266 196 261 204C240 232 196 242 150 242C104 242 60 232 39 204C34 196 42 188 50 192Z"/><path fill="#c9bfe8" d="M37 198C66 226 108 232 150 232C194 232 236 226 263 198C263 200 262.5 202 261 204C240 232 196 242 150 242C104 242 60 232 39 204C37.500 202 37 200 37 198Z"/><circle cx="92" cy="223" r="6" fill="#ff6b4a"/><circle cx="150" cy="230" r="6" fill="#ffd23f"/><circle cx="208" cy="223" r="6" fill="#19c3b1"/>' }),
  };

  J.borron = (opts = {}) => {
    const vida = Math.max(0, Math.min(1, opts.vida === undefined ? 1 : opts.vida)), gota = vida < .15;
    const cara = opts.cara || (gota ? 'disculpa' : vida < .7 ? 'preocupado' : 'burlon');
    const id = nuevoId(), g = nuevoId(), t = 1 - vida, forma = gota ? GOTA : TINTA;
    const base = mezcla('#3b1475', '#7a3fd6', t * .8), claro = mezcla('#6a27b4', '#a868f2', t * .8), hondo = mezcla('#220b48', '#5626a8', t * .8), piel = mezcla('#5a22a0', '#9558e6', t * .8), brazo = mezcla('#54209a', '#8a4be0', t * .8);
    const d = DISFRACES[opts.disfraz] ? DISFRACES[opts.disfraz]() : {};
    const poner = (dib, a) => !dib ? '' : gota ? `<g transform="translate(${a[2]} ${a[3]}) scale(${a[4]}) translate(${-a[0]} ${-a[1]})">${dib}</g>` : dib;
    const enCara = dib => gota ? `<g transform="translate(150 230) scale(.56) translate(-151 -128)">${dib}</g>` : dib;
    const brazos = (BRAZOS[cara] || BRAZOS.burlon)(brazo), golpe = cara !== 'golpe';
    const letras = [['a', 92, 214, -14, 30], ['m', 128, 226, 8, 26], ['e', 166, 220, -8, 32], ['s', 204, 216, 16, 28], [J.idioma === 'en' ? 'n' : 'ñ', 226, 186, 12, 22], ['o', 64, 186, -10, 24], ['b', 150, 66, 10, 22], ['u', 246, 132, 18, 20]];
    const escala = gota ? 1 : .68 + .22 * vida;
    return pulir(`<svg class="borron" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
      <g transform="translate(150 292) scale(${escala}) translate(-150 -290)"><g class="b-todo">
        ${poner(d.detras, d.ancla)}
        <g class="b-gotas" fill="${base}">${gota ? '' : '<path class="b-cae" style="--n:0" d="M133 268C137 276 141 280 141 285C141 290 137 293 133 293C129 293 125 290 125 285C125 280 129 276 133 268Z"/><path class="b-cae" style="--n:1" d="M219 256C222 263 226 267 226 271C226 276 223 278 219 278C215 278 212 276 212 271C212 267 216 263 219 256Z"/>'}</g>
        <clipPath id="${id}"><path d="${forma}"/></clipPath>
        <linearGradient id="${g}" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset=".6" stop-color="${base}"/></linearGradient>
        <path fill="url(#${g})" d="${forma}"/>
        <g clip-path="url(#${id})">${gota
          ? `<path fill="${hondo}" d="M214 200C214 252 180 272 130 270C112 269 98 262 88 250L88 292L214 292Z"/><path fill="#ff5fc4" d="M96 238C96 214 112 200 130 186C116 206 106 220 106 242C106 250 97 248 96 238Z"/><path fill="#fff" opacity=".8" d="M158 146C156 156 154 162 149 169C147 172 143 169 145 166C150 159 152 153 155 146C156 143 159 143 158 146Z"/>`
          : `<path fill="${hondo}" d="M246 84C262 150 226 214 150 222C104 226 66 214 36 190L30 300L280 300L280 90Z"/><path fill="#ff5fc4" d="M46 156C46 122 56 98 74 82C84 73 94 66 106 61C110 59.5 112 62.5 109 65C92 78 78 92 69 110C60 128 57 146 56 168C55 177 46 172 46 156Z"/><path fill="#ffc4ec" d="M57 122C60 110 66 99 75 91C79 88 82 91 79.5 94C72 103 67 112 64 123C62 129 55.5 128 57 122Z"/>
            <g fill="${mezcla('#c78bff', '#ffffff', t * .5)}" opacity=".42" font-family="'Lilita One', 'Andika', sans-serif" font-weight="700" text-anchor="middle">${letras.map(([l, x, y, r, z], n) => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="b-letra" style="--n:${n}"><text font-size="${z}" dy=".35em">${l}</text></g></g>`).join('')}</g>
            <g fill="#ff8fd8" opacity=".55"><rect x="126" y="250" width="4.5" height="20" rx="2.2"/><rect x="211.5" y="240" width="4.5" height="18" rx="2.2"/><rect x="81" y="236" width="4" height="13" rx="2"/><rect x="39" y="194" width="4" height="12" rx="2"/></g>`}</g>
        ${cara === 'preocupado' || cara === 'triste' || cara === 'disculpa' ? '' : `<g class="b-brazos">${enCara(brazos)}</g>`}
        <g class="b-cara">${enCara(caraTinta(cara, piel))}</g>${golpe ? `<g class="b-cara-golpe" display="none">${enCara(BRAZOS.golpe(brazo) + caraTinta('golpe', piel))}</g>` : ''}
        ${d.ancla2 ? poner(d.delante2, d.ancla2) : ''}${poner(d.delante, d.ancla)}
        ${cara === 'preocupado' || cara === 'triste' || cara === 'disculpa' ? `<g class="b-brazos">${enCara(brazos)}</g>` : ''}
      </g></g></svg>`);
  };

  /* ==================== Estelas y rayito ==================== */
  const peque = d => `<svg class="particula" viewBox="0 0 40 40" aria-hidden="true" focusable="false">${d}</svg>`;
  const ESTELAS = {
    corazones: () => peque(`<g transform="translate(18 21) rotate(-8) scale(1.500)"><path fill="#ff4f9a" d="${CORAZON}"/><path fill="#d92a78" d="M0 10C3 8 11 3 11 -3.500C11 -5 10.700 -6.300 10.200 -7.300C9 0 2 5 -4 7.200C-2.500 8.500 -1 9.400 0 10Z"/><path fill="#ffb3d5" d="M-8.500 -4C-8.500 -7 -6.500 -8.500 -4.500 -8.300C-6 -7 -7 -5 -7 -3C-7.500 -2.500 -8.500 -3 -8.500 -4Z"/></g><path fill="#b78bff" transform="translate(34 8) rotate(14) scale(.5)" d="${CORAZON}"/>`),
    polvo: () => peque('<path fill="#fff3dc" d="M8 30C2 29 1 20 8 18C6 9 17 5 21 11C27 5 37 10 34 18C41 21 38 31 31 30C27 35 21 34 19 31C15 34 10 34 8 30Z"/><path fill="#eccb9c" d="M8 30C4.500 29.4 2.7 26 3.4 23C8 27 14 26 17 23C21 28 29 28 33 22C35 22 36.5 21 37.2 20.5C39.500 25 37 30.7 31 30C27 35 21 34 19 31C15 34 10 34 8 30Z"/>'),
    estrellas: () => peque(`<g transform="translate(20 21) scale(1.9)"><path fill="#ffd23f" d="${ESTRELLA}"/><path fill="#ffa928" d="M6.700 6.4C7 8.1 5.5 9.1 4 8.3L0 6.3L-4 8.3C-5.5 9.1 -7 8.1 -6.7 6.4L-6.5 5.2C-2 5.4 4 3 6.8 -3.5L7.600 -3.4C9.400 -3.1 9.9 -1.4 8.7 -.2L6 2.5Z"/><path fill="#fff6c4" d="M-1.2 -5.5L-2.6 -2.6L-5.6 -2.1C-4 -4 -2.8 -5 -1.2 -5.5Z"/></g>`),
    burbujas: () => peque('<circle cx="18" cy="21" r="14" fill="#8be3ff" opacity=".6"/><path fill="#4db8ff" opacity=".6" d="M31.900 19A14 14 0 0 1 5 26C14 32 27 28 31.9 19Z"/><path fill="#fff" d="M8 20C8 14 12 10.5 17 10C13 13 11.5 16 11 20.5C10.700 22.5 8 22.5 8 20Z"/><circle cx="24" cy="27" r="1.8" fill="#fff"/><circle cx="34" cy="8" r="4.5" fill="#8be3ff" opacity=".8"/><circle cx="32.7" cy="6.7" r="1.4" fill="#fff"/>'),
    arcoiris: () => peque('<g fill="none" stroke-width="5.6"><path stroke="#ff4b55" d="M4.500 31C4.500 6 35.5 6 35.5 31"/><path stroke="#ffb52e" d="M9.200 31C9.200 13 30.8 13 30.8 31"/><path stroke="#3fcf6a" d="M13.600 31C13.600 19 26.4 19 26.4 31"/></g><path fill="#fff" d="M2 34C-1 30 2 26 6 27C8 23 15 25 14 29C17 31 15 35 12 35L5 35C4 35 3 34.7 2 34ZM26 34C23 30 26 26 30 27C32 23 39 25 38 29C41 31 39 35 36 35L29 35C28 35 27 34.7 26 34Z"/>'),
    fuego: () => peque('<path fill="#ff5a2e" d="M20 2C22 9 33 14 33 25C33 33 27 38 20 38C13 38 7 33 7 25C7 19 10 16 12 12C14 14 15 16 15 18C19 14 21 8 20 2Z"/><path fill="#ff9d1f" d="M21 11C22 17 29 19 29 27C29 33 25 37 20 37C15 37 11 33 11 27C11 24 12 22 13.5 20C15 22 16 23 16.5 24C19.500 21 21.5 17 21 11Z"/><path fill="#ffe26b" d="M20 23C21 27 25 27 25 31.5C25 35 23 37 20 37C17 37 15 35 15 31.5C15 28 18.5 27 20 23Z"/>'),
  };
  J.estela = id => (ESTELAS[id] || ESTELAS.polvo)();
  J.patin = tipo => pulir(`<svg viewBox="-27 -19 82 57" aria-hidden="true" focusable="false">${patin(tipo)}</svg>`); // uno suelto, para la pestaña del taller

  J.rayito = () => {
    const id = nuevoId(), f = 'M21 3.5C22.500 1.5 24.5 1 27 1L32 1C35 1 36.2 3.5 34.7 6L29.500 14.5L33 14.5C36.500 14.5 37.5 18 35.2 20.5L18.500 37.5C15.800 40 12.2 37.8 13.2 34.5L16 25L9 25C5.500 25 4 22 5.8 19.2Z';
    return `<svg class="rayito" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><clipPath id="${id}"><path d="${f}"/></clipPath><path fill="#ffd023" d="${f}"/><g clip-path="url(#${id})"><path fill="#ff9d1f" d="M40 12C32 20 24 20 18 21L4 21.5L4 26L15 26L10 40L20 40L40 18Z"/><path fill="#fff5b8" d="M22 6.5C23 5 24.3 4.3 26 4.3L28 4.3C24 8 17 14 12.5 19.5C11.500 21 8.8 20 10 18.2Z"/></g></svg>`;
  };
}
