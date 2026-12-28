import { pinta, mezcla, muelle } from './comun.js';
/* Capi, el capibara: tranquilo y tierno, con los ojos a media asta y una mandarina en equilibrio sobre el casco, que bota con él y siempre vuelve a su sitio. */
const { sin, cos, max, min, exp } = Math;
const huesos = { orejaD: ['cabeza', .318, 1.955, -.06], orejaI: ['cabeza', -.318, 1.955, -.06], flequi: ['cabeza', 0, 1.99, .40], fruta: ['cabeza', 0, 2.215, -.03] };
/* con cada casco: [orejas: tamaño, cuánto se abren, cuánto suben, cuánto salen · flequillo: tamaño · mandarina: alto, fondo, tamaño, ladeo] */
const BAJO = [1.05, .62, -.19, .075], SITIO = { clasico: [1, 0, 0, 0, 1, 2.215, -.03, 1, 0], aviador: [1, 0, 0, .01, 0, 2.18, -.06, 1, 0], pirata: [...BAJO, 0, 2.23, -.15, 1, 0], vikingo: [...BAJO, 0, 2.24, -.05, 1, 0], mago: [...BAJO, 0, 2.40, -.05, .85, 0], rey: [1, 0, 0, 0, 0, 2.16, -.05, 1, 0], astronauta: [.8, 0, -.02, 0, 0, 2.20, .02, .74, 0], lazo: [1, 0, 0, 0, 1, 2.325, -.03, .85, 0], flores: [1, 0, 0, 0, 1, 2.215, -.03, 1, 0], unicornio: [.001, 0, 0, 0, 0, 2.26, -.15, 1, 0] };
export const capi = {
  id: 'capi', huesos, ojos: { iris: ['#43200c', '#c47a2c'], ceja: [.74, 1.05, .85], grande: 1.14 }, alto: c => { const [, , , , , y, , e] = SITIO[c] || SITIO.clasico; return y + .36 * e; },
  piezas: [['cabeza', 'boquita', 'linea'], ['cabeza', 'narices', 'hoyo'], ['cabeza', 'paletas', 'diente'], ['fruta', 'mandarina', 'fruta', 1]],
  pintura: pinta(
    { piel: '#dba36c', panza: '#ffeccb', raya: '#85502f', boca: '#4d1622', pluma: '#85502f', plumas: ['#dba36c', '#ffbba0'], mejilla: '#ff7a62', filo: '#ffe6c0', ceja: '#6b3d20', mas: (c, plastico, luz) => ({
      linea: plastico({ color: mezcla(c.ceja, '#2b1540', .35), roughness: .6, sombra: false, fuerza: .1 }), hoyo: plastico({ color: mezcla(c.ceja, '#1c0a14', .72), roughness: .5, sombra: false, fuerza: .1 }), diente: plastico({ color: '#ffffff', roughness: .3, fuerza: .2, calor: .3 }), fruta: plastico({ color: '#ff8f1c', zonas: ['#5ccf3a', '#7a5a2a'], roughness: .38, brillo: .6, filo: '#ffe08a', fuerza: .6, calor: .22 }),
      ovillo: plastico({ color: c.piel, zonas: [c.panza, '#ff8f1c', '#5ccf3a'], ...luz, roughness: .45 }) }) },
    c => ({ piel: mezcla(c.piel, '#ffffff', .06), panza: c.panza, raya: mezcla(c.piel, c.ceja, .55), pluma: mezcla(c.piel, c.ceja, .55), plumas: [mezcla(c.piel, '#ffffff', .06), c.claro], mejilla: c.mejilla, filo: c.filo, ceja: c.ceja })),
  gorro(R, casco) { R.pliegue = SITIO[casco] || SITIO.clasico; },
  mueve(R, { pose, fase, t, dt, v }) {
    const m = R.mem ||= { y: 0, h: 0, vh: 0, oreja: muelle(150, 9), pelo: muelle(110, 8), cae: muelle(70, 7), lado: muelle(60, 6) }, { H } = R, y = R.yo.position.y, vy = dt > .004 ? max(-3, min(3, (y - m.y) / dt)) : 0, [eo, abre, so, xo, ef, fy, fz, e, ladeo] = R.pliegue;
    const corre = pose === 'correr', duerme = v('duerme'), q = t % 4.3, tic = q < .3 ? sin(q / .3 * Math.PI * 2) * .20 : 0, a = m.oreja.va((corre ? .22 : pose === 'uy' ? .40 : pose === 'dormir' ? .34 : 0) + vy * .10, dt), p = m.pelo.va((corre ? -.30 : 0) - vy * .10, dt);
    for (const [k, l] of [['D', 1], ['I', -1]]) { const o = H['oreja' + k]; o.rotation.set(-a * .5, 0, -l * (a + abre) + (l > 0 ? tic : 0)); o.scale.setScalar(eo); o.position.y = R.pos['oreja' + k].y - R.pos.cabeza.y + so; o.position.x = l * (.318 + xo); } H.flequi.rotation.set(p + .03 * sin(t * 2.2), 0, corre ? .07 * sin(fase * 2) : .025 * sin(t * 1.6)); H.flequi.scale.setScalar(max(.001, ef));
    /* la mandarina: si la cabeza frena de golpe, ella sigue un poco; cae, bota y se aplasta */
    if (dt > 0 && dt < .2) { const sube = vy - (m.vy || 0); if (sube < -.25 && m.h < .02) m.vh = max(m.vh, min(1.5, -sube * .55)); for (let r = dt; r > 0; r -= .016) { const d = min(r, .016); m.vh -= 7.5 * d; m.h += m.vh * d; if (m.h < 0) { m.golpe = min(.2, -m.vh * .12); m.h = 0; m.vh = m.vh < -.7 ? -m.vh * .35 : 0; } } m.golpe = (m.golpe || 0) * exp(-dt * 11); m.vy = vy; } m.y = y;
    const da = v('mareo'), f = H.fruta, z = m.lado.va(-H.cabeza.rotation.z * .7 - H.pecho.rotation.z * .5, dt), x = m.cae.va(corre ? .16 + .05 * sin(fase * 2 + .8) : 0, dt), g = 1 + .02 * sin(t * 2.4) - (m.golpe || 0);
    f.position.set(R.pos.fruta.x + .05 * da * sin(t * 7), fy + m.h * e + .012 * (corre ? Math.abs(sin(fase)) : 0), fz + .05 * da * cos(t * 7)).sub(R.pos.cabeza); f.rotation.set(x + .12 * da * cos(t * 7), da * t * 3 % 6.283, z + ladeo + .05 * sin(t * 1.3) - .12 * da * sin(t * 7) - .10 * duerme); f.scale.set(e / Math.sqrt(g), e * g, e / Math.sqrt(g));
    /* mirada tranquila: el párpado baja un poco, más por fuera, y las cejas se arquean con ternura */
    const cal = pose === 'quieto' ? .20 : corre ? .13 : 0; R.parp.forEach((o, i) => { o.rotation.x = max(o.rotation.x, -1.1 + 2.5 * cal * (1 - v('esp'))); o.rotation.z = o.rotation.x < .3 ? (i ? 1 : -1) * .30 : 0; }); R.cejas.forEach((o, i) => { o.position.y += .022; o.rotation.z -= (i ? -1 : 1) * .20; });
  },
};
