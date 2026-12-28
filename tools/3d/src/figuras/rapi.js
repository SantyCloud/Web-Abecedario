import * as T from 'three';
import { plastico } from '../modelos.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const HUESOS = { cadera: [null, 0, .86, -.07], pecho: ['cadera', 0, 1.08, 0], cabeza: ['pecho', 0, 1.42, .02], mandibula: ['cabeza', 0, 1.44, .1], brazoD: ['pecho', .205, 1.19, .03], anteD: ['brazoD', .36, 1.03, .06], manoD: ['anteD', .40, 1.04, .27], brazoI: ['pecho', -.205, 1.19, .03], anteI: ['brazoI', -.36, 1.03, .06], manoI: ['anteI', -.40, 1.04, .27],
  musloD: ['cadera', .2, .84, 0], piernaD: ['musloD', .2, .64, .05], musloI: ['cadera', -.2, .84, 0], piernaI: ['musloI', -.2, .64, .05], cola1: ['cadera', 0, .80, -.36], cola2: ['cola1', 0, .71, -.72], cola3: ['cola2', 0, .765, -1.04], cola4: ['cola3', 0, .97, -1.21] };
/* El muñeco: esqueleto, ojos y patines. */
export function creaRapi(G) {
  const yo = new T.Group(), H = {}, pos = {}, lista = [];
  for (const [k, [pa, x, y, z]] of Object.entries(HUESOS)) { const b = new T.Bone(); b.name = k; pos[k] = V(x, y, z); if (pa) { b.position.copy(pos[k]).sub(pos[pa]); H[pa].add(b); } else b.position.copy(pos[k]); H[k] = b; lista.push(b); }
  const piel = plastico({ color: '#ff7447', zonas: ['#ffe9c4', '#16bfac', '#5a0f2c'], difusa: '#ff3f6e', roughness: .5, filo: '#ffb27a', fuerza: .6, calor: .20 });
  const cuerpo = new T.SkinnedMesh(G.cuerpo, piel); cuerpo.add(H.cadera); cuerpo.updateMatrixWorld(true); cuerpo.bind(new T.Skeleton(lista)); cuerpo.frustumCulled = false; yo.add(cuerpo);
  const pon = (h, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.copy(pos[h]).negate().add(V(x, y, z)); H[h].add(o); return o; };
  const morado = plastico({ color: '#7d4dff', roughness: .28, brillo: 1, filo: '#c9b4ff', fuerza: .5 });
  const verde = plastico({ color: '#16c7b4', zonas: ['#74f0de'], roughness: .5, filo: '#a8fff0', fuerza: .5, side: T.DoubleSide }), verdeL = plastico({ color: '#16c7b4', roughness: .5, filo: '#a8fff0', fuerza: .5 });
  pon('cabeza', G.casco, morado); pon('cabeza', G.ribete, plastico({ color: '#ffffff', roughness: .45, fuerza: .2 })); const oro = plastico({ color: '#ffd02e', roughness: .3, brillo: .8, filo: '#fff0b0', fuerza: .4 }), lila = plastico({ color: '#7040ff', roughness: .35, filo: '#c9b4ff', fuerza: .3 }); pon('cabeza', G.rayo, oro); pon('cabeza', G.plumas, verde); pon('cola4', G.punta, verde);
  pon('cabeza', G.dientes, plastico({ color: '#ffffff', roughness: .3, fuerza: .1 })); pon('mandibula', G.lengua, plastico({ color: '#ff5b8a', roughness: .4, fuerza: .1 }));
  pon('anteD', G.codo, verdeL); const ci = pon('anteI', G.codo, verdeL); ci.scale.x = -1; ci.position.x = -pos.anteI.x;
  // ojos: el iris se dibuja en el propio material y mira hacia donde se le diga
  const mira = { value: new T.Vector2(0, 0) }, esf = new T.SphereGeometry(1, 40, 28), ojos = new T.Group(), parp = [];
  const blanco = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .18, clearcoat: 1, clearcoatRoughness: .04 });
  blanco.onBeforeCompile = s => { s.uniforms.uMira = mira; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec2 uMira; float disco(vec2 p, float r) { float d = length(p) - r, w = fwidth(d) * .8 + .001; return 1. - smoothstep(-w, w, d); }')
      .replace('#include <color_fragment>', `vec2 q = vL.xy * vec2(1., 1.3) - uMira; float fre = step(0., vL.z); float ir = disco(q, .66) * fre; vec3 iris = mix(vec3(.10, .03, .42), vec3(.42, .20, 1.), smoothstep(.45, -.62, q.y)); iris = mix(iris, vec3(.05, .01, .18), smoothstep(.52, .66, length(q)));
        diffuseColor.rgb = mix(vec3(.96, .97, 1.), iris, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .004, .03), disco(q - vec2(0., .02), .40) * fre); diffuseColor.rgb *= mix(.62, 1., smoothstep(.98, .5, vL.y));`)
      .replace('#include <emissivemap_fragment>', 'float luz = max(disco(q - vec2(-.20, .27), .185), disco(q - vec2(.22, -.26), .085)) * fre; totalEmissiveRadiance += vec3(1.) * luz; diffuseColor.rgb *= 1. - luz;'); };
  const parpado = plastico({ color: '#ff7447', roughness: .5, sombra: false, side: T.DoubleSide, filo: '#ffb27a', fuerza: .4 }), ceja = plastico({ color: '#8e1530', roughness: .55, sombra: false, filo: '#ff8a7a', fuerza: .3 });
  for (const l of [1, -1]) {
    const o = new T.Group(); o.position.set(l * .168, 1.742, .318); o.rotation.set(-.08, l * .34, l * -.05); const e = new T.Mesh(esf, blanco); e.scale.set(.158, .205, .115); o.add(e);
    const pa = new T.Mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), parpado); pa.scale.set(.165, .213, .123); pa.rotation.x = -1.1; o.add(pa); parp.push(pa);
    const cv = new T.CatmullRomCurve3([V(-.125, -.01, .0), V(-.045, .032, .02), V(.045, .034, .02), V(.13, -.012, -.01)].map(p => (p.x *= l, p))), cj = new T.Mesh(new T.TubeGeometry(cv, 20, 0.027, 12), ceja); [0, 1].forEach(i => { const b = new T.Mesh(new T.SphereGeometry(0.027, 12, 10), ceja); b.position.copy(cv.getPoint(i)); cj.add(b); });
    cj.position.set(l * .008, .205, .085); cj.rotation.z = l * -.02; cj.scale.set(.95, 1, 1); o.add(cj); o.userData.ceja = cj; ojos.add(o);
  }
  ojos.position.copy(pos.cabeza).negate(); H.cabeza.add(ojos);
  // patines
  const amar = plastico({ color: '#ffc92e', zonas: ['#fff3d6'], roughness: .38, brillo: .6, filo: '#fff0b0', fuerza: .4 }), blan = plastico({ color: '#ffffff', roughness: .85, fuerza: .2 }), mor2 = plastico({ color: '#6234f0', roughness: .3, brillo: .8, filo: '#c9b4ff', fuerza: .4 }), rued = plastico({ color: '#14c2ae', zonas: ['#ffffff', '#6f3dff'], roughness: .4, filo: '#a8fff0', fuerza: .4 }), ruedas = [], pies = {};
  for (const [k, l] of [['D', 1], ['I', -1]]) {
    const f = new T.Group(); f.position.set(l * .2, .45, 0).sub(pos['pierna' + k]); H['pierna' + k].add(f); pies[k] = f; const d = new T.Group(); d.position.y = -.45; f.add(d); const c = new T.Group(); c.scale.x = l; d.add(c);
    c.add(new T.Mesh(G.bota, amar), new T.Mesh(G.rayobota, lila), new T.Mesh(G.puno, blan), new T.Mesh(G.chasis, mor2));
    for (const z of [-.10, .215]) for (const x of [-.082, .082]) { const r = new T.Mesh(G.rueda, rued); r.position.set(x, .10, z); c.add(r); ruedas.push(r); }
  }
  yo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); parp.forEach(p => { p.castShadow = false; });
  return { yo, H, mira, parp, ojos, ruedas, pies, pos, cuerpo };
}

/* patinar: una pierna empuja mientras la otra lleva el peso */
const Q = new T.Vector3();
export function patina(R, f, t, extra) {
  const H = R.H, S = Math.sin(f), k = (a, b, x) => a + (b - a) * x, emp = x => { const s = Math.max(0, Math.sin(x)); return s * s * (3 - 2 * s); };
  for (const [l, d, x] of [['D', 1, emp(f)], ['I', -1, emp(f + Math.PI)]]) { const m = k(-.42, .62, x), n = k(.62, .55, x), z = k(.03, .30, x) * d; H['muslo' + l].rotation.set(m, 0, z); H['pierna' + l].rotation.x = n; R.pies[l].rotation.set(-(m + n) + k(0, .42, x) - H.cadera.rotation.x, 0, -z * .8 - H.cadera.rotation.z); }
  H.cadera.rotation.set(.16, S * .10, S * .07); H.cadera.position.x = S * .07; H.pecho.rotation.set(.10 + .03 * Math.sin(2 * f), -S * .20, -S * .05); H.cabeza.rotation.set(-.23 + .035 * Math.sin(2 * f + .6) + extra.y * .18, S * .07 - .30 + extra.x * .3, -S * .03 + .05 * Math.sin(t * .9));
  for (const [l, d] of [['D', 1], ['I', -1]]) { H['brazo' + l].rotation.set(-.15 + d * S * .55, 0, d * (.18 + .10 * Math.sin(2 * f)) + extra.alza * d * 1.3); H['ante' + l].rotation.set(-.35 + d * S * .28 - extra.alza * .7, 0, 0); H['mano' + l].rotation.x = Math.sin(f * 2 + d) * .15; }
  [1, 2, 3, 4].forEach(i => H['cola' + i].rotation.set(.05 * Math.sin(2 * f - i * .7) - .05, -S * .05 + .19 * Math.sin(f - i * .75), 0));
  H.mandibula.rotation.x = .02 + .05 * Math.max(0, Math.sin(t * 2.1)) + extra.alza * .12; const c = t % 3.7, b = c < .16 ? Math.sin(c / .16 * Math.PI) : 0; R.parp.forEach(p => { p.rotation.x = -1.1 + 2.5 * b; });
  R.yo.position.y = 0; R.yo.updateMatrixWorld(true); let y = 9; for (const l of ['D', 'I']) for (const z of [-.10, .215]) { Q.set(0, .008 - .45, z); R.pies[l].localToWorld(Q); if (R.yo.parent) R.yo.parent.worldToLocal(Q); y = Math.min(y, Q.y); } R.yo.position.y = -y + extra.salto; R.yo.updateMatrixWorld(true);
}

/* ---------- la figura que usa el espejo ---------- par = pose|casco|color|patines|estela */
const GIROS = { quieto: 38, correr: 52, salto: 50, uy: 30, fiesta: 28, dormir: 40, bola: 60 };
export const rapi = {
  caja: [260, 240], ancla: [133, 229], unidad: 94, reserva: 2,
  trae: () => Promise.resolve(),
  crea(par, M) {
    const R = creaRapi(M.geos.rapi), o = new T.Group(); o.add(R.yo); let pose = 'quieto', fase = 0;
    return { o, R, cambia(p) { [pose] = p.split('|'); }, cuadro(dt, t, info) { const corre = pose === 'correr'; fase += dt * (corre ? 7 : 1.6); patina(R, fase, t, { x: .2, y: 0, salto: 0, alza: pose === 'fiesta' ? 1 : pose === 'salto' ? .7 : 0 }); R.mira.value.set(-.05, .02); if (corre) for (const w of R.ruedas) w.rotation.x += dt * 24; o.rotation.y = (info.izq ? -1 : 1) * GIROS[pose] * Math.PI / 180; } };
  },
};
