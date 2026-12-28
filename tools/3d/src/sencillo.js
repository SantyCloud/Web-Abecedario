import * as T from 'three';
/* Pintar más barato sin tocar ningún material.
   - Para todos: la sombra suave gira sus cinco muestras de una vez (el dibujo sale igual, con ocho senos menos por punto).
   - Aparatos flojos: si la escena no tiene entorno (M.E.environment = null), los mismos materiales de juguete usan una cuenta sencilla: luz difusa, un
     brillo redondo y el reflejo del cielo sacado de la luz de relleno. Sin mapa de entorno, sin capa de barniz aparte y con una sola muestra de sombra.
     Los retoques de cada figura (zonas, filo de luz, viento…) siguen valiendo: cambian el color y suman luz igual que antes. */
const K = T.ShaderChunk, si = (a, b) => `#ifdef SENCILLO\n${a}\n#else\n${b}\n#endif`;
K.common += `
#if defined(STANDARD) && !defined(USE_ENVMAP)
  #define SENCILLO
  #undef STANDARD
  #ifdef USE_CLEARCOAT
    #define BARNIZ
    #undef USE_CLEARCOAT
  #endif
  #undef USE_IRIDESCENCE
#endif
`;
K.clearcoat_normal_fragment_begin = '#ifdef BARNIZ\n vec3 clearcoatNormal = nonPerturbedNormal;\n#endif\n' + K.clearcoat_normal_fragment_begin; // Borrón la retoca
const MUESTRAS = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + .5) / 5), a = i * 2.399963229728653; return `texture(shadowMap, vec3(shadowCoord.xy + giro * vec2(${(r * Math.cos(a)).toFixed(6)}, ${(r * Math.sin(a)).toFixed(6)}), shadowCoord.z))`; });
{ const c = K.shadowmap_pars_fragment, i = c.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), j = c.indexOf(') * 0.2;', i); if (i < 0 || j < 0) console.warn('three ha cambiado la sombra');
  else K.shadowmap_pars_fragment = c.slice(0, i) + si('shadow = texture(shadowMap, shadowCoord.xyz);', `float phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, cg = cos(phi), sg = sin(phi); mat2 giro = mat2(cg, sg, -sg, cg) * (shadowRadius / shadowMapSize.x); shadow = (${MUESTRAS.join(' + ')}) * .2;`) + '\n' + c.slice(j + 8); }
K.lights_physical_fragment = si(`PhysicalMaterial material; { float a = max(roughnessFactor, .16); a *= a; material.agudo = min(2. / (a * a) - 2., 900.); }
  material.diffuseColor = diffuseColor.rgb * (1. - metalnessFactor); material.specularColor = mix(vec3(.04), diffuseColor.rgb, metalnessFactor); material.liso = 1. - roughnessFactor;
  #ifdef BARNIZ
    material.barniz = clearcoat;
  #endif`, K.lights_physical_fragment);
K.lights_physical_pars_fragment = si(`struct PhysicalMaterial { vec3 diffuseColor, specularColor; float agudo, liso, barniz; };
  void RE_Direct_Physical(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
    float dotNL = saturate(dot(geometryNormal, directLight.direction)), nh = saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)));
    vec3 irradiance = dotNL * directLight.color;
    reflectedLight.directDiffuse += irradiance * material.diffuseColor * (.95 * RECIPROCAL_PI);
    reflectedLight.directSpecular += irradiance * material.specularColor * (pow(nh, material.agudo) * (material.agudo + 2.) * .0398);
    #ifdef BARNIZ
      reflectedLight.directSpecular += irradiance * material.barniz * smoothstep(.9965, .9985, nh) * .6;
    #endif
  }
  void RE_IndirectDiffuse_Physical(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
    reflectedLight.indirectDiffuse += irradiance * material.diffuseColor * RECIPROCAL_PI; float q = 1. - saturate(dot(geometryNormal, geometryViewDir)), q2 = q * q, f = q2 * q2 * q;
    #if NUM_HEMI_LIGHTS > 0
      vec3 cielo = getHemisphereLightIrradiance(hemisphereLights[0], reflect(-geometryViewDir, geometryNormal)) * RECIPROCAL_PI;
      reflectedLight.indirectSpecular += cielo * (material.specularColor * .9 + f * material.liso * .5);
      #ifdef BARNIZ
        reflectedLight.indirectSpecular += cielo * material.barniz * (.04 + .7 * f);
      #endif
    #endif
  }
  #define RE_Direct RE_Direct_Physical
  #define RE_IndirectDiffuse RE_IndirectDiffuse_Physical`, K.lights_physical_pars_fragment);
/* La luz que daría el entorno, resumida en dos colores (arriba y abajo) para sumarla al relleno. Se calcula una vez: el mismo cielo de tres colores
   con sus tres ventanas de luz (ver entorno() en motor.js), promediado para las caras que se ven. */
const hechas = new Map();
export function luzDe(ventanas, [abajo, medio, arriba]) {
  const k = abajo + medio + arriba; if (hechas.has(k)) return hechas.get(k); const a = new T.Color(abajo), b = new T.Color(medio), d = new T.Color(arriba), q = new T.Color(), v = new T.Vector3(), n = new T.Vector3(), rayos = [], N = 600;
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), g = i * 2.39996; v.set(Math.cos(g) * r, y, Math.sin(g) * r); if (y < 0) q.copy(a).lerp(b, T.MathUtils.smoothstep(y, -.35, .02)); else q.copy(b).lerp(d, T.MathUtils.smoothstep(y, 0, .7)); rayos.push([v.clone(), q.r, q.g, q.b, 4 * Math.PI / N]); }
  const bl = new T.Color('#fff6e0'); for (const [x, y, z, w, h, i] of ventanas) { v.set(x, y, z); const r2 = v.lengthSq(); rayos.push([v.normalize().clone(), bl.r * i, bl.g * i, bl.b * i, w * h / r2]); }
  /* recta que mejor pasa por la luz de las caras visibles según lo que miran hacia arriba */
  let s = 0, sy = 0, syy = 0; const S = [0, 0, 0], Sy = [0, 0, 0]; for (let i = 0; i < 80; i++) { const y = 1 - 2 * (i + .5) / 80, r = Math.sqrt(1 - y * y), g = i * 2.39996; n.set(Math.cos(g) * r, y, Math.sin(g) * r); if (n.z < 0) continue; const e = [0, 0, 0]; for (const [u, R, G, B, w] of rayos) { const c = u.dot(n) * w; if (c > 0) { e[0] += R * c; e[1] += G * c; e[2] += B * c; } } s++; sy += y; syy += y * y; for (let j = 0; j < 3; j++) { S[j] += e[j]; Sy[j] += e[j] * y; } }
  const D = s * syy - sy * sy, en = y => new T.Color(...S.map((t, j) => Math.max(0, (t * syy - Sy[j] * sy + (s * Sy[j] - sy * t) * y) / D))), l = [en(1), en(-1)]; hechas.set(k, l); return l;
}
