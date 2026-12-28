import { T } from '../piezas.js';
import { plastico } from '../modelos.js';
/* Letras de caramelo: cada J.glifo del juego se dibuja aquí con volumen, en el mismo sitio y con el color que diga el CSS.
   El modelo usa las medidas del trazo: 1 unidad = 100, con el centro en la mitad de la caja de mayúsculas. */
const mats = new Map();
export const caramelo = c => { if (!mats.has(c)) { const m = plastico({ color: c, roughness: .3, brillo: 1, filo: '#ffffff', fuerza: .5, calor: .16 }); m.fog = false; mats.set(c, m); } return mats.get(c); };
const hex = new T.Color();
export const letra = {
  capa: 'mesa', caja: [100, 100], ancla: [50, 50], unidad: 100, reserva: 2, clave: par => par, trae: (_, M = letra.M) => M.trae('abc'),
  crea(par, M) {
    const o = new T.Group(), m = new T.Mesh(M.geos.abc['l_' + par], caramelo('#2b1540')); o.add(m); m.position.z = .03; let color = '', luz = null;
    return { o, m, cuadro(dt, t, info, el) { if (!el) return; luz ||= el.querySelector('.gl-t') || el; const c = getComputedStyle(luz).stroke; if (c !== color) { color = c; try { hex.setStyle(c.startsWith('rgb') ? c : '#2b1540'); m.material = caramelo('#' + hex.getHexString()); } catch {} } } };
  },
};
