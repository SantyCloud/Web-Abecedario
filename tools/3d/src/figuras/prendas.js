import { T } from '../piezas.js';
import { M } from '../motor.js';
import { viste, posa, zapato, mat, cristal, traeRopa, ESTELAS } from './rapi.js';
import { creaHeroe, traeHeroe, altoDe } from './heroes.js';
/* Las tarjetas del taller: cada prenda de cerca, para elegirla de un vistazo. Solo se usan como foto (M.foto).
   par = casco|<id>|<color>|<personaje> (la cabeza, con ese casco) · color|<id>|<casco>|<personaje> (el muñeco entero)
         patines|<id> (el par, solos) · estela|<id> (unas cuantas piezas) */
/* piezas sueltas de cada estela: [x, y, z, tamaño, giro, material]. Sirven para la tarjeta; piezaEstela, para quien quiera otras */
const TROZOS = {
  polvo: [[.26, .14, .1, 1.25, 0], [-.42, -.16, .2, .95, .2], [.42, -.46, .3, .66, -.2], [-.66, .42, -.1, .5, .3]], estrellas: [[.20, .06, .1, 1.18, -.14], [-.58, -.32, .2, .72, .3], [-.50, .52, 0, .52, -.3], [.86, -.52, .2, .40, .2]],
  burbujas: [[.20, .06, 0, .56, 0], [-.56, -.34, .3, .33, 0], [-.52, .44, .1, .22, 0], [.74, -.56, .3, .19, 0]], arcoiris: [[0, -.38, 0, 1.36, 0]],
  fuego: [[.16, -.14, .1, 1.12, -.05], [-.58, -.36, .2, .66, .12], [.76, -.40, .2, .52, -.12]], corazones: [[.18, .0, .1, 1.22, -.12, 0], [-.60, -.34, .3, .74, .22, 1], [-.52, .50, 0, .54, -.2, 2], [.88, -.54, .3, .42, .25, 1]],
};
const TONOS = [null, '#ff9fcf', '#b27dff'];
const tono = (id, i = 0) => (id === 'burbujas' ? cristal('pompa', '#8fe0ff', '#3fb0ff', .62) : TONOS[i] ? mat('e:corazon' + i, { color: TONOS[i], roughness: .26, brillo: 1, filo: '#ffffff', fuerza: .7, calor: .35 }) : ESTELAS[id].m());
/* La pieza de una estela con volumen de verdad: → promesa de { geo, mats, e (tamaño para que mida ~1), y } */
export const piezaEstela = id => { if (!ESTELAS[id]) id = 'polvo'; return traeRopa([id]).then(() => { const d = ESTELAS[id]; return { geo: d.g(), mats: id === 'corazones' ? [0, 1, 2].map(i => tono(id, i)) : [tono(id)], e: d.u / 40, y: -d.y / 40 }; }); };
const ANCHO = { pirata: .84, vikingo: .88, mago: .78, astronauta: .80, rey: .70, lulu: .88 }; // medio ancho de los cascos y cabezas que sobresalen
const HACE = {
  casco(o, id, color, quien) { // un busto: sin cola ni brazos que distraigan, tan grande como quepa
    const R = creaHeroe(quien, M), alto = altoDe({ casco: id, personaje: quien }) + .05, e = Math.min(1.68, 2 / (alto - 1.05), 1.19 / Math.max(ANCHO[id] || .68, ANCHO[quien] || 0)); viste(R, { casco: id, color }); posa(R, 'quieto', 0, 1.2, .05, { fija: true }); R.H.cola1.scale.setScalar(.001);
    for (const [l, d] of [['D', 1], ['I', -1]]) { R.H['brazo' + l].rotation.set(.2, 0, -.12 * d); R.H['ante' + l].rotation.set(0, 0, 0); } R.yo.rotation.y = .56; R.yo.position.set(-.07, R.yo.position.y - alto + 1 / e, 0); o.add(R.yo); o.scale.setScalar(e); return R;
  },
  color(o, id, casco, quien) { const R = creaHeroe(quien, M), e = 1.96 / (altoDe({ casco, personaje: quien }) + .06); viste(R, { casco, color: id }); posa(R, 'quieto', 0, 1.2, .05, { fija: true }); R.yo.rotation.y = .73; R.yo.position.y += .02 - .98 / e; o.add(R.yo); o.scale.setScalar(e); return R; },
  patines(o, id) {
    const G = { ...M.geos.rapi, P: M.geos.ropa }; for (const [l, x, y, z, g] of [[1, .02, -.02, .18, 0], [-1, .14, .10, -.26, .10]]) { const s = new T.Group(), q = zapato(G, id), f = q.userData.llama; q.scale.x = l; if (f) f.scale.set(f.userData.e, f.userData.e * f.userData.l, f.userData.e * .8); s.add(q); s.position.set(z, y, -x); s.rotation.set(0, g, 0); o.add(s); }
    o.children.forEach(s => { s.position.y -= .29; }); const g = new T.Group(); g.add(...o.children); g.rotation.set(.26, 1.02, 0, 'XYZ'); const [dx, e] = { fuego: [.15, 1.95], cohete: [.19, 1.78] }[id] || [.05, 2.28]; g.position.x = dx; o.add(g); o.scale.setScalar(e); // con llamas hace falta más sitio detrás
  },
  estela(o, id) { const d = ESTELAS[id] || ESTELAS.polvo; for (const [x, y, z, e, r, m = 0] of TROZOS[id] || TROZOS.polvo) { const q = new T.Mesh(d.g(), tono(id, m)); q.position.set(x, y, z); q.rotation.set(-.08, -.32, r); q.scale.setScalar(e); q.renderOrder = 1 - z; o.add(q); } },
};
const prenda = {
  capa: 'mesa', caja: [240, 200], ancla: [120, 100], unidad: 100, reserva: 0, px: 330, clave: p => p,
  trae: p => { const [q, id, otro, quien] = p.split('|'), l = [traeRopa([id, otro])]; if (quien) l.push(traeHeroe(quien, M)); return l.every(x => x.hecho) ? l[0] : Promise.all(l); },
  crea(p) { const [q, id, otro, quien] = p.split('|'), o = new T.Group(), R = HACE[q](o, id, otro, quien); return { o, suelta() { R?.suelta(); } }; },
};
export const tipos = { prenda };
/* Con el taller abierto y tranquilo, va haciendo las fotos de las otras pestañas para que salgan al instante. */
export const guiones = [{ sel: '.taller .cosas-t', crea(el) {
  let vivo = true; const espera = ms => new Promise(ok => setTimeout(ok, ms));
  (async () => { await espera(1500); for (const tab of Object.keys(J.tienda)) for (const x of J.tienda[tab]) { if (!vivo) return; const par = J.parPrenda(tab, x.id); if (M.fotoYa('prenda', par)) continue; await M.foto('prenda', par); await espera(120); } })();
  return { cierra() { vivo = false; } };
} }];
