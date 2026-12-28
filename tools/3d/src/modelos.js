import * as T from 'three';
/* Lee las esculturas de un .bin: posiciones de 16 bits, normales de 8, sombra propia, máscaras de color y huesos. */
export async function carga(url) {
  const ya = globalThis.YA?.[url]; if (ya) delete globalThis.YA[url]; // index.html ya había pedido lo de la portada
  try { return abre(await baja(url, ya)); } catch { await new Promise(ok => setTimeout(ok, 700)); if (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', ok, { once: true })); return abre(await baja(url)); } // un corte de red (o volver de otra aplicación) se arregla casi siempre pidiéndolo otra vez
}
/* Baja un archivo entero. Si pasan 15 segundos sin que llegue nada, se da por perdido: nadie se queda esperando para siempre. */
function baja(url, ya) {
  return new Promise((ok, no) => {
    const corta = new AbortController(); let reloj; const vive = () => { clearTimeout(reloj); reloj = setTimeout(() => { no(Error('sin red: ' + url)); corta.abort(); }, 15000); }; vive();
    (async () => {
      const r = await ya || await fetch(url, { signal: corta.signal }); if (!r.ok) throw Error(url); if (!r.body?.getReader) return r.arrayBuffer();
      const lee = r.body.getReader(), l = []; let n = 0; for (;;) { vive(); const { done, value } = await lee.read(); if (done) break; l.push(value); n += value.length; } const u = new Uint8Array(n); n = 0; for (const x of l) { u.set(x, n); n += x.length; } return u.buffer;
    })().then(ok, no).finally(() => clearTimeout(reloj));
  });
}
export function abre(ab) {
  const n = new DataView(ab).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), B = 4 + n, geos = {};
  for (const [k, e] of Object.entries(h)) {
    const g = new T.BufferGeometry(), q = new Int16Array(ab, B + e.p, e.v * 4), p = new Float32Array(e.v * 3);
    for (let i = 0; i < e.v; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = q[i * 4 + j] / 32767 * e.esc + e.cen[j];
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    const nb = new T.InterleavedBuffer(new Int8Array(ab, B + e.n, e.v * 4), 4);
    g.setAttribute('normal', new T.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('sombra', new T.InterleavedBufferAttribute(nb, 1, 3, true));
    if (e.m !== undefined) g.setAttribute('masc', new T.BufferAttribute(new Int8Array(ab, B + e.m, e.v * 4), 4, true));
    if (e.h !== undefined) { g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(ab, B + e.h, e.v * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(ab, B + e.w, e.v * 4), 4, true)); }
    g.setIndex(new T.BufferAttribute(e.i32 ? new Uint32Array(ab, B + e.i, e.t * 3) : new Uint16Array(ab, B + e.i, e.t * 3), 1)); g.userData = e; geos[k] = g;
  }
  return geos;
}
const lin = c => new T.Color(c);
/* Material de juguete: colores por zonas con el borde siempre nítido, sombra propia horneada y un filo de luz.
   zonas: hasta 3 colores nítidos; difusa: una zona suave (mejillas). hondo: sin brillos del sol dentro de los huecos (bocas). */
export function plastico({ color, zonas = [], difusa, filo = '#ffd9b0', fuerza = .35, brillo = 0, sombra = true, calor = 0, hondo = false, ...o } = {}) {
  const M = brillo ? T.MeshPhysicalMaterial : T.MeshStandardMaterial, m = new M({ color, roughness: .55, metalness: 0, ...(brillo ? { clearcoat: brillo, clearcoatRoughness: .12 } : {}), ...o });
  const masc = zonas.length || difusa, U = { uFilo: { value: lin(filo).multiplyScalar(fuerza) }, uCalor: { value: calor } }; zonas.forEach((c, i) => c && (U['uZ' + i] = { value: lin(c) })); if (difusa) U.uD = { value: lin(difusa) };
  m.customProgramCacheKey = () => ['pl', zonas.map(c => +!!c).join(''), !!difusa, sombra, !!calor, hondo].join();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${sombra ? 'attribute float sombra; varying float vSo;' : ''}${masc ? 'attribute vec4 masc; varying vec4 vMa;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sombra ? 'vSo = sombra;' : ''}${masc ? 'vMa = masc;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uFilo; uniform float uCalor; ${sombra ? 'varying float vSo;' : ''}${masc ? 'varying vec4 vMa;' : ''}${zonas.map((c, i) => c ? `uniform vec3 uZ${i};` : '').join('')}${difusa ? 'uniform vec3 uD;' : ''}
      float zona(float d) { float w = fwidth(d) * .75 + .002; return smoothstep(-w, w, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${difusa ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uD, smoothstep(-.1, .75, vMa.w) * .8);' : ''}${zonas.map((c, i) => c ? `diffuseColor.rgb = mix(diffuseColor.rgb, uZ${i}, zona(vMa.${'xyz'[i]}));` : '').join('\n')}`)
      .replace('#include <aomap_fragment>', `${sombra ? 'reflectedLight.indirectDiffuse *= vSo; reflectedLight.indirectSpecular *= vSo * vSo; reflectedLight.directDiffuse *= mix(1., vSo, .45);' + (hondo ? ' reflectedLight.directSpecular *= smoothstep(.45, .85, vSo);' : '') : ''}
        float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.indirectDiffuse += uFilo * fr * (.35 + .65 * saturate(normal.y * .5 + .5)) * ${sombra ? 'vSo' : '1.'} * diffuseColor.rgb * 2.;
        ${calor ? 'reflectedLight.indirectDiffuse += diffuseColor.rgb * diffuseColor.rgb * uCalor;' : ''}`);
  };
  return m;
}
