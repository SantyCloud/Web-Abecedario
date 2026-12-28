import * as T from 'three';
import { plastico } from './modelos.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const HUESOS = { cadera: [null, 0, .86, -.07], pecho: ['cadera', 0, 1.08, 0], cabeza: ['pecho', 0, 1.42, .02], mandibula: ['cabeza', 0, 1.44, .1], brazoD: ['pecho', .205, 1.19, .03], anteD: ['brazoD', .36, 1.03, .06], manoD: ['anteD', .40, 1.04, .27], brazoI: ['pecho', -.205, 1.19, .03], anteI: ['brazoI', -.36, 1.03, .06], manoI: ['anteI', -.40, 1.04, .27],
  musloD: ['cadera', .2, .84, 0], piernaD: ['musloD', .2, .64, .05], musloI: ['cadera', -.2, .84, 0], piernaI: ['musloI', -.2, .64, .05], cola1: ['cadera', 0, .80, -.36], cola2: ['cola1', 0, .71, -.72], cola3: ['cola2', 0, .765, -1.04], cola4: ['cola3', 0, .97, -1.21] };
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
