import { pinta, mezcla, muelle } from './comun.js';
/* Draki, el dragoncito azul: aletea al correr y al saltar, tiene cuernitos, orejas de abanico, cresta y cola con punta. */
const { sin, max, min } = Math;
const huesos = { orejaD: ['cabeza', .385, 1.64, -.09], orejaI: ['cabeza', -.385, 1.64, -.09], cuernoD: ['cabeza', .20, 2.05, .04], cuernoI: ['cabeza', -.20, 2.05, .04], alaD: ['pecho', .08, 1.215, -.185], alaD2: ['alaD', .355, 1.515, -.255], alaI: ['pecho', -.08, 1.215, -.185], alaI2: ['alaI', -.355, 1.515, -.255] };
/* con cada casco: [cuernitos: tamaño, cuánto suben, cuánto se abren · orejas: bajan (radianes), tamaño] */
const PLIEGUE = { clasico: [1, 0, 0, 0, 1], aviador: [1, .01, .05, .20, .96], pirata: [1, .10, .10, .42, .96], vikingo: [.001, 0, 0, .30, .96], mago: [1, .02, .16, .36, .96], rey: [1, .04, -.02, 0, 1], astronauta: [.8, 0, 0, .10, .72], lazo: [1, -.03, .52, 0, 1], flores: [1, 0, 0, .10, 1], unicornio: [.001, 0, 0, 0, 1] };
export const draki = {
  id: 'draki', huesos, ojos: { iris: ['#b8400a', '#ffcf33'], ceja: [.80, .95, .85], grande: 1.10 }, alto: c => ({ vikingo: 0, unicornio: 0, pirata: 2.55, lazo: 0, astronauta: 0 }[c] ?? 2.47),
  piezas: [['cuernoD', 'cuernoD', 'cuerno', 1], ['cuernoI', 'cuernoI', 'cuerno', 1], ['cabeza', 'pecas', 'peca'], ['cabeza', 'boquita', 'linea'], ['cabeza', 'narices', 'linea']],
  pintura: pinta(
    { piel: '#3da4ff', panza: '#fff3cf', raya: '#1f7fe8', boca: '#6d1238', pluma: '#ffa928', plumas: ['#3199fb', '#ffd36b'], mejilla: '#ff7fb2', filo: '#c4eaff', ceja: '#0f3f94', mas: (c, plastico, luz) => ({
      peca: plastico({ color: c.raya, ...luz, sombra: false }), linea: plastico({ color: mezcla(c.ceja, '#2b1540', .5), roughness: .6, sombra: false, fuerza: .1 }), cuerno: plastico({ color: '#fff3d6', zonas: ['#f2c479'], roughness: .32, brillo: .7, filo: '#ffffff', fuerza: .5, calor: .1 }) }) },
    c => ({ piel: c.piel, panza: c.panza, raya: mezcla(c.piel, c.ceja, .28), pluma: c.pluma, plumas: [mezcla(c.piel, c.ceja, .10), c.claro], mejilla: c.mejilla, filo: c.filo, ceja: c.ceja })),
  gorro(R, casco) { R.pliegue = PLIEGUE[casco] || PLIEGUE.clasico; },
  mueve(R, { pose, fase, t, dt, v }) {
    const m = R.mem ||= { y: 0, oreja: muelle(140, 10), abre: muelle(90, 11), atras: muelle(80, 11), bate: muelle(60, 12), w: 0 }, { H } = R, y = R.yo.position.y, vy = dt > .004 ? max(-3, min(3, (y - m.y) / dt)) : 0, corre = pose === 'correr', [ec, sc, ac, bo, eo] = R.pliegue; m.y = y;
    /* alas: [abiertas, hacia atrás, cuánto baten, aleteos por segundo] */
    const [ab, at, ba, fr] = { quieto: [-.10, .10, .07, 2.2], correr: [.12, .34, .42, 15], salto: [.26, .05, .62, 19], fiesta: [.24, 0, .50, 17], uy: [.05, 0, .55, 23], dormir: [-.62, .42, .03, 1.7] }[pose] || [0, 0, .1, 3]; m.w += dt * fr;
    const a = m.abre.va(ab - vy * .06, dt), b = m.atras.va(at, dt), k = m.bate.va(ba, dt), s = sin(m.w), s2 = sin(m.w - 1.1), o = m.oreja.va(corre ? .42 : pose === 'uy' ? .30 : pose === 'dormir' ? .38 : pose === 'salto' || pose === 'fiesta' ? -.18 : 0, dt);
    const gira = sin(R.yo.rotation.y + (R.yo.parent?.rotation.y || 0)); // el ala de lejos se adelanta un poco para que siempre se vean las dos
    for (const [q, l] of [['D', 1], ['I', -1]]) {
      const b1 = b - .75 * max(0, gira * l) * (1 - v('duerme'));
      H['ala' + q].rotation.set(-.10 * k * s, l * (b1 - .25 * k * s), l * (a + k * s)); H['ala' + q + '2'].rotation.set(0, l * (b * .8 + .25 * k * s2), l * (a * .5 + k * .75 * s2));
      const e = H['oreja' + q], tic = t % 3.7 < .3 && l > 0 ? sin(t % 3.7 / .3 * Math.PI * 2) * .16 : 0; e.rotation.set(0, l * (o + .05 * sin(t * 2.1 + l)), l * (-o * .45 - bo - vy * .05 + tic)); e.scale.setScalar(eo);
      const c = H['cuerno' + q]; c.scale.setScalar(max(.001, ec)); c.rotation.z = -l * ac; c.position.y = R.pos['cuerno' + q].y - R.pos.cabeza.y + sc;
    }
  },
};
