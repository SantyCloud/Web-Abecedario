import { plastico } from '../../modelos.js';
import { T } from '../../piezas.js';
import { COLORES } from '../rapi.js';
/* Lo que comparten los amigos de Rapi: pinturas a partir de los colores de la tienda y muelles para orejas, crines y branquias. */
/* Pinturas de un personaje. propio: sus colores de siempre (el «coral» de la tienda); los demás colores tiñen la piel y combina
   el resto a su manera: mezcla(c, propio) → colores, donde c es el color de la tienda { piel, panza, raya, pluma, claro, mejilla, filo, ceja }. */
export const pinta = (propio, mezcla) => n => {
  const c = n === 'coral' || !COLORES[n] ? propio : { ...propio, ...mezcla(COLORES[n], propio) }, luz = { filo: c.filo, fuerza: .6, calor: .2, roughness: .5 };
  return { piel: plastico({ color: c.piel, zonas: [c.panza, c.raya, c.boca], difusa: c.mejilla, ...luz, hondo: true }), pluma: plastico({ color: c.pluma, zonas: c.plumas, ...luz, calor: .16 }), parpado: plastico({ color: c.parpado || c.piel, ...luz, sombra: false, side: T.DoubleSide, fuerza: .4 }),
    ceja: plastico({ color: c.ceja, roughness: .55, sombra: false, filo: c.filo, fuerza: .3 }), ovillo: plastico({ color: c.piel, zonas: [c.panza, c.raya, c.pluma], ...luz, roughness: .45 }), ...c.mas?.(c, plastico, luz) };
};
export const mezcla = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
/* Muelle: algo blando que va detrás del movimiento. s = muelle(); s.va(meta, dt) → valor que llega con rebote. */
export const muelle = (k = 90, f = 9) => { let x = null, v = 0; return { va(meta, dt) { if (x === null || dt <= 0 || dt > .2) { x = meta; v = 0; return x; } for (let q = dt; q > 0; q -= .016) { const h = Math.min(q, .016); v += ((meta - x) * k - v * f) * h; x += v * h; } return x; }, toca(g) { v += g; } }; };
