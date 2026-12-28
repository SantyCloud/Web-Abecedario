import { pinta, mezcla, muelle } from './comun.js';
/* Mimi, la gatita unicornio: blanca y lila, con cuernito dorado, orejas que escuchan y crin y cola de helado pastel. */
const { sin, max, min } = Math;
const huesos = { orejaD: ['cabeza', .262, 2.00, -.03], orejaI: ['cabeza', -.262, 2.00, -.03], cuerno: ['cabeza', 0, 2.15, .09], crin1: ['cabeza', 0, 1.72, -.30], crin2: ['crin1', 0, 1.33, -.50], mecD: ['cabeza', .33, 1.74, -.17], mecI: ['cabeza', -.33, 1.74, -.17] };
/* con cada casco: [orejas hacia fuera (radianes), tamaño de las orejas, cuánto suben, tamaño del cuerno, cuánto sube]. Asoman por fuera; el gorro de unicornio ya trae los suyos. */
const PLIEGUE = { clasico: [0, 1, 0, 1, 0], pirata: [.10, 1.05, .20, 1, .10], rey: [.06, 1, .10, 1, .06], mago: [.06, 1, .02, 1, .02], lazo: [.62, 1.05, -.03, .9, .16], astronauta: [0, .8, 0, .78, 0], unicornio: [0, .001, 0, .001, 0] };
const pastel = { pluma: '#cdaeff', plumas: ['#ff9fd2', '#8fdcff', '#a5f0d0'] };
export const mimi = {
  id: 'mimi', huesos, ojos: { iris: ['#6a1fa8', '#f08bff'], ceja: [.72, .8, .72], pestanas: true, grande: 1.18 }, alto: c => ({ astronauta: 0, unicornio: 0, pirata: 2.7, lazo: 2.7 }[c] ?? 2.6),
  piezas: [['cuerno', 'cuerno', 'cuerno', 1], ['cabeza', 'nariz', 'nariz'], ['cabeza', 'boquita', 'linea'], ['cabeza', 'bigotes', 'bigote']],
  pintura: pinta(
    { piel: '#dcc8ff', panza: '#f8f0ff', raya: '#f8f0ff', boca: '#861a49', ...pastel, mejilla: '#ff8ec4', filo: '#ffffff', ceja: '#8a5bd6', mas: (c, plastico, luz) => ({
      ovillo: plastico({ color: c.piel, zonas: [c.panza, c.plumas[0], c.plumas[1]], ...luz, roughness: .45 }), cuerno: plastico({ color: '#ffd45a', zonas: ['#fff3c0'], roughness: .25, brillo: 1, filo: '#fff8dc', fuerza: .7, calor: .3 }), nariz: plastico({ color: '#ff6fae', roughness: .3, brillo: .8, filo: '#ffd6ea', fuerza: .4, sombra: false }),
      linea: plastico({ color: c.linea || '#6b2a6e', roughness: .6, sombra: false, fuerza: .1 }), bigote: plastico({ color: mezcla(c.piel, '#8a5bd6', .30), roughness: .6, sombra: false, fuerza: .3 }) }) },
    c => ({ piel: mezcla(c.piel, '#ffffff', .30), panza: '#ffffff', raya: c.pluma, pluma: c.pluma, plumas: ['#ff9fd2', c.claro, mezcla(c.piel, '#ffffff', .62)], mejilla: c.mejilla, filo: c.filo, ceja: c.ceja })),
  gorro(R, casco) { R.pliegue = PLIEGUE[casco] || PLIEGUE.clasico; },
  mueve(R, { pose, fase, t, dt, v }) {
    if (pose === 'quieto' || pose === 'correr') for (const o of R.parp) o.rotation.x = max(o.rotation.x, -.80); // mirada dulce: el párpado, un pelín bajo
    const m = R.mem ||= { y: 0, cae: muelle(110, 8), vuela: muelle(70, 8), oreja: muelle(160, 11) }, y = R.yo.position.y, vy = dt > .004 ? max(-3, min(3, (y - m.y) / dt)) : 0, { H } = R; m.y = y;
    const corre = pose === 'correr', q = t % 3.1, tic = q < .28 ? sin(q / .28 * Math.PI * 2) * .22 : 0, [abre, eo, so, ec, sc] = R.pliegue;
    const o = m.oreja.va(corre ? -.30 : pose === 'uy' ? -.55 : pose === 'dormir' ? -.45 : pose === 'fiesta' || pose === 'salto' ? .12 : 0, dt), c = m.cae.va(-vy * .16, dt), z = m.vuela.va(corre ? .55 : .0, dt);
    for (const [k, l] of [['D', 1], ['I', -1]]) { const e = H['oreja' + k], w = H['mec' + k]; e.rotation.set(o * .8 - c * .5, 0, l * (o * .35 - abre) + (l > 0 ? tic : 0) - (l < 0 && q > 1.5 && q < 1.78 ? sin((q - 1.5) / .28 * Math.PI * 2) * .22 : 0)); e.scale.setScalar(eo); e.position.y = R.pos['oreja' + k].y - R.pos.cabeza.y + so; w.rotation.set(z * .5 + c * .5 + .05 * sin(t * 2 + l), 0, l * (.05 + c * .3 + .04 * sin(t * 1.7 + l))); }
    H.cuerno.scale.setScalar(ec); H.cuerno.position.y = R.pos.cuerno.y - R.pos.cabeza.y + sc; H.crin1.rotation.set(z * .42 + c * .6 + .04 * sin(t * 1.9), 0, corre ? .10 * sin(fase) : .04 * sin(t * 1.3)); H.crin2.rotation.set(z * .35 + c * .8 + .07 * sin(t * 1.9 - .9), 0, corre ? .14 * sin(fase - .8) : .06 * sin(t * 1.3 - .8));
  },
};
