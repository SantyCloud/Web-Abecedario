import { creaRapi, viste, altoCon, traeRopa, deRopa, rapi as base } from './rapi.js';
import { M } from '../motor.js';
import { lulu } from './heroes/lulu.js';
import { mimi } from './heroes/mimi.js';
import { capi } from './heroes/capi.js';
import { draki } from './heroes/draki.js';
/* Con quién se juega. Todos llevan el esqueleto, las poses, los cascos y los patines de Rapi (figuras/rapi.js); cada amigo es
   un archivo de heroes/ (colores, ojos, articulaciones de más) y una escultura 3d/heroe-<id>.bin (escultura/heroes/<id>.py).
     await traeHeroe(id, M); const R = creaHeroe(id, M); algo.add(R.yo); viste(R, J.E.puesto); … posa(R, …) … R.suelta()
   Un personaje que no existe, o cuya escultura no llega, es Rapi: nunca falta el protagonista. */
const AMIGOS = { lulu, mimi, capi, draki };
const COMUN = ['casco', 'ribete', 'rayo', 'bota', 'rayobota', 'puno', 'chasis', 'rueda'], hechos = new Map(), geos = new Map();
/* el personaje de un par «pose|casco|color|patines|estela|personaje» o de lo que lleva puesto */
export const quien = p => { const id = typeof p === 'string' ? p.split('|')[5] : p?.personaje; return AMIGOS[id] ? id : 'rapi'; };
export const traeHeroe = (id, m = M) => {
  if (!AMIGOS[id]) id = 'rapi'; if (hechos.has(id)) return hechos.get(id);
  const p = Promise.all([m.trae('rapi'), id === 'rapi' ? null : m.trae('heroe-' + id).catch(() => { hechos.delete(id); })]).then(() => { p.hecho = true; });
  hechos.set(id, p); return p;
};
export const creaHeroe = (id, m = M) => {
  const suyo = AMIGOS[id] && m.geos['heroe-' + id]; if (!suyo) return creaRapi(m.geos.rapi);
  if (!geos.has(id)) geos.set(id, { ...Object.fromEntries(COMUN.map(k => [k, m.geos.rapi[k]])), ...suyo }); return creaRapi(geos.get(id), AMIGOS[id]);
};
/* personaje y ropa de un puesto (o de un par), de una vez. Con la ropa de siempre no se espera al armario (3d/ropa.bin, lo más pesado); y si el armario no llega, sale con la de siempre */
export const traePuesto = (puesto, cosas = Object.values(puesto || {})) => { const h = traeHeroe(quien(puesto)), r = cosas.some(deRopa) ? traeRopa(cosas) : h; return h.hecho && r.hecho ? h : Promise.all([h, r.catch(() => {})]); };
/* lo alto que es con ese casco (orejas y cuerno incluidos) */
export const altoDe = (puesto = {}) => altoCon(puesto.casco, AMIGOS[quien(puesto)]);
/* la figura 'rapi' de los espejos: Rapi o quien se haya elegido */
export const rapi = { ...base, clave: quien, trae: p => traePuesto(p, p.split('|')), crea: (p, m) => base.crea(p, m, creaHeroe(quien(p), m)) };
/* El protagonista de un guion: se cuelga de «padre» y cambia solo si se elige otro personaje u otra ropa.
     const yo = protagonista(padre, R => …al cambiar…); cada cuadro (o al empezar, tras traePuesto): const R = yo.mira(J.E.puesto); */
export const protagonista = (padre, alCambiar) => {
  const caja = new Map(); let id = '', R = null, lleva = '';
  return { get R() { return R; }, mira(puesto = {}) {
    const q = quien(puesto), k = [puesto.casco, puesto.color, puesto.patines].join('|');
    if (q !== id) { const pon = () => { if (id !== q) return; if (R) padre.remove(R.yo); R = caja.get(q) || creaHeroe(q); if (R.Q || q === 'rapi') caja.set(q, R); R.pose = null; padre.add(R.yo); viste(R, puesto); lleva = k; alCambiar?.(R); }, p = traePuesto(puesto); id = q; if (p.hecho || !R && traeHeroe(q).hecho) pon(); else p.then(pon); /* sin nadie en escena no se espera a la ropa: sale y se viste al llegar */ }
    else if (R && k !== lleva) { lleva = k; viste(R, puesto); alCambiar?.(R); } return R;
  } };
};
