import { pinta, mezcla, muelle } from './comun.js';
/* Lulú, la ajolota: rosa, pecosa y con tres plumitas (branquias) a cada lado que se abren y se cierran al respirar, al correr y al saltar. */
const { sin, max, min } = Math, RAIZ = [[.355, 1.725, -.10], [.415, 1.60, -.07], [.385, 1.475, -.03]];
const huesos = {}; for (const [k, l] of [['D', 1], ['I', -1]]) RAIZ.forEach(([x, y, z], i) => { huesos['ag' + k + (i + 1)] = ['cabeza', l * x, y, z]; });
/* con cada casco, las plumitas de arriba se apartan: [bajar cada una (radianes), tamaño] */
const PLIEGUE = { clasico: [[0, 0, 0], 1], aviador: [[-.10, 0, 0], .96], pirata: [[-.62, -.16, 0], .96], vikingo: [[-.55, -.12, 0], .96], mago: [[-.52, -.12, 0], .96], astronauta: [[.18, .10, .04], .74] };
export const lulu = {
  id: 'lulu', huesos, ojos: { iris: ['#0b4f8f', '#3fe6e0'], ceja: [.72, .8, .72], pestanas: true, grande: 1.13 },
  piezas: [['cabeza', 'pecas', 'peca'], ['cabeza', 'boquita', 'linea']],
  pintura: pinta(
    { piel: '#ffa3d3', panza: '#fff0f8', raya: '#ff7fbf', peca: '#f2559f', boca: '#861a49', pluma: '#ff4fa0', plumas: ['#ffa3d3', '#ffc4e4'], mejilla: '#ff5a9d', filo: '#fff0f8', ceja: '#d2387f', mas: (c, plastico, luz) => ({ peca: plastico({ color: c.peca || c.raya, ...luz, sombra: false }), linea: plastico({ color: mezcla(c.ceja, '#4a0f3a', .55), roughness: .6, sombra: false, fuerza: .1 }), ovillo: plastico({ color: c.piel, zonas: [c.panza, null, c.pluma], ...luz, roughness: .45 }) }) },
    c => ({ peca: null, piel: mezcla(c.piel, '#ffffff', .10), panza: c.panza, raya: mezcla(c.piel, c.ceja, .22), pluma: c.pluma, plumas: [mezcla(c.piel, '#ffffff', .10), c.claro], mejilla: c.mejilla, filo: c.filo, ceja: c.ceja })),
  gorro(R, casco) { R.pliegue = PLIEGUE[casco] || PLIEGUE.clasico; },
  mueve(R, { pose, fase, t, dt, v }) {
    const m = R.mem ||= { y: 0, abre: muelle(120, 8), atras: muelle(60, 9) }, y = R.yo.position.y, vy = dt > .004 ? max(-3, min(3, (y - m.y) / dt)) : 0; m.y = y;
    const corre = pose === 'correr', duerme = v('duerme'), a = m.abre.va(-vy * .22 + (pose === 'salto' ? .22 : pose === 'fiesta' ? .16 : 0) - duerme * .30, dt), b = m.atras.va(corre ? .42 : .06, dt), [baja, e] = R.pliegue;
    for (const [k, l] of [['D', 1], ['I', -1]]) for (let i = 0; i < 3; i++) { const h = R.H['ag' + k + (i + 1)], r = sin(t * (corre ? 9 : 2.1) - i * .9 + (l > 0 ? 0 : .5)), s = pose === 'uy' ? .16 * sin(t * 17 + i * 2) : 0; h.rotation.set(.05 * r, l * (b * (1 - .12 * i) + .07 * r), l * ((1 - i * .8) * (a + .05 * r) + baja[i] + s)); h.scale.setScalar(e * (1 + .03 * r)); }
  },
};
