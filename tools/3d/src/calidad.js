/* Cuánto puede este aparato. Primero se supone por el nombre de la gráfica; con la portada puesta se cronometra lo que tarda de verdad en pintarla (sin que se
   note) y se elige el escalón de una vez; y jugando se vigila cada segundo por si hace falta bajar. Subir, solo en la portada o en el mapa y con pruebas.
   mpx: millones de puntos del lienzo como mucho · dpr: puntos por píxel como mucho · som: lado del mapa de sombras · cada: cuadros entre sombra y sombra
   cuando el mundo no corre · ligera: mundos con menos plantas · sencilla: materiales sin entorno (sencillo.js), cielo cocido y sombra solo de las figuras
   p, f: lo que cuesta cada punto y lo que cuesta la escena aunque no se pinte ninguno, comparado con el escalón 0 (medido en las doce pantallas) */
export const NIVELES = [
  { mpx: 99, dpr: 2, som: 2048, cada: 1, p: 1, f: 1 }, { mpx: 3, dpr: 2, som: 2048, cada: 2, p: 1, f: 1 }, { mpx: 1.6, dpr: 2, som: 2048, cada: 2, p: 1, f: 1 }, { mpx: 1.2, dpr: 1.6, som: 1024, cada: 2, p: 1, f: .9 },
  { mpx: 1.5, dpr: 2, som: 1024, cada: 2, sencilla: true, p: .5, f: .8 }, { mpx: 1.1, dpr: 1.5, som: 1024, cada: 2, ligera: true, sencilla: true, p: .5, f: .7 },
  { mpx: .85, dpr: 1.2, som: 512, cada: 2, ligera: true, sencilla: true, p: .5, f: .65 }, { mpx: .6, dpr: 1, som: 512, cada: 3, ligera: true, sencilla: true, p: .5, f: .6 },
];
const ULTIMO = NIVELES.length - 1, PRIMERO_SENCILLO = NIVELES.findIndex(q => q.sencilla), CLAVE = 'rapi-3d-nivel', TECHO = 'rapi-3d-techo', GRAFICA = 'rapi-3d-grafica', SEMANA = 6048e5;
const lee = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin memoria: vale para esta vez */ } };
const pide = (k, d = null) => new URLSearchParams(location.search).get(k) ?? d;
/* puntos por píxel que tocan en un escalón. En la letra se nota por debajo de .9: de ahí no baja casi nunca */
export const dprDe = (n, W, H) => { const q = NIVELES[n], d = globalThis.devicePixelRatio || 1; return Math.min(q.dpr, d, Math.max(Math.min(d, .8), Math.sqrt(q.mpx * 1e6 / (W * H || 1)))); };

/* ---------- 1. por el nombre ---------- Safari dice solo «Apple GPU»: ahí manda el cronómetro */
export const nombreGrafica = gl => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch { return ''; } };
export function supone(g) {
  const m = +(g.match(/Mali-[GT]?(\d+)/i)?.[1] || 0), a = +(g.match(/Adreno[^\d]*(\d+)/i)?.[1] || 0), ram = navigator.deviceMemory || 4, nucleos = navigator.hardwareConcurrency || 4; let n = navigator.maxTouchPoints ? 2 : 1;
  if (/swiftshader|llvmpipe|software|basic render/i.test(g)) n = ULTIMO;
  else if (/Mali-T|Mali-4|PowerVR|SGX|Tegra|Vivante|VideoCore/i.test(g)) n = 6; else if (/Mali-G/i.test(g)) n = [31, 51, 52].includes(m) ? 6 : [57, 68, 71, 72].includes(m) ? 5 : m === 76 ? 3 : 2;
  else if (a) n = a < 530 || a === 610 || a === 605 || a === 608 ? 6 : a < 620 ? 5 : a < 640 ? 4 : 2;
  else if (/NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d|Arc/i.test(g)) n = 0; else if (/Intel/i.test(g)) n = /Iris|UHD|Xe/i.test(g) ? 2 : 4;
  /* los núcleos que diga un iPhone o un iPad no cuentan: Safari puede decir menos de los que tiene */
  if (ram <= 2 || nucleos <= 2 && navigator.maxTouchPoints && !/Apple/i.test(g)) n = Math.max(n, 4); else if (ram <= 3) n = Math.max(n, 3); return n;
}

/* ---------- 2 y 3. cronómetro y vigilancia ---------- */
export function vigilante(M, pon) {
  /* sujeta: ¿hay que quedarse en 30? Solo si lo hemos elegido nosotros; si el tope es del navegador sobra, y mientras se mira cuánto da el aparato falsearía la cuenta */
  const fijo = pide('calidad'), V = { get meta() { return Math.max(propia, tope); }, get sujeta() { return propia > .03 && tope < .02 && !mira; }, fijo: fijo !== null, gpu: nombreGrafica(M.r.getContext()), q: 0 }, gl = M.r.getContext(), dato = new Uint8Array(4);
  let desde = 0, propia = 1 / 60, tope = 1 / 60, /* segundos por cuadro: lo que elegimos nosotros y lo que deja el navegador; manda el mayor */ mira = 0, mirado = -99, libre = 9, flojo = 0, malo = 0, l = [], suma = 0, F = 0, P = 0, pesados = 0, prueba = null, probado = -99, bajado = -99, espera = null, primera = true, progs = -1; const viejo = lee(CLAVE);
  /* un escalón del que ya hubo que bajar dos veces esta semana no se vuelve a probar */
  const [tn, tv, tf] = lee(TECHO).split(':').map(Number); let techo = tv > 1 && Date.now() - tf < SEMANA ? tn + 1 : 0; const caida = n => { const [a, b, c] = lee(TECHO).split(':').map(Number); guarda(TECHO, `${n}:${a === n && Date.now() - c < SEMANA ? b + 1 : 1}:${Date.now()}`); techo = Math.max(techo, n + 1); };
  /* lo guardado vale si lo guardó esta versión con esta misma gráfica (en la de mentira de las pruebas, siempre) */
  V.empieza = () => { if (V.fijo) return Math.max(0, Math.min(ULTIMO, +fijo || 0)); const mia = V.gpu || '?', vale = viejo && (lee(GRAFICA) === mia || /swiftshader/i.test(mia)); guarda(GRAFICA, mia); return vale ? Math.max(0, Math.min(ULTIMO, +viejo || 0)) : supone(V.gpu); };
  const mpx = n => dprDe(n, M.W, M.H) ** 2 * M.W * M.H / 1e6;
  /* lo que tardaría (ms) en otro escalón, según lo medido en este */
  const calcula = n => { const a = NIVELES[M.nivel], b = NIVELES[n]; return F * b.f / a.f + P * b.p / a.p * mpx(n); };
  /* el mejor que llega a 60 con holgura; si ni el penúltimo llega, el mejor que aguanta 30 seguidos (30 constantes se ven mejor que 45 a saltos) */
  const elige = (n0, ms60, ms30) => { for (let n = n0; n < ULTIMO; n++) if (calcula(n) <= ms60) return [n, 1 / 60]; for (let n = Math.max(n0, PRIMERO_SENCILLO); n < ULTIMO; n++) if (calcula(n) <= ms30) return [n, 1 / 30]; return [ULTIMO, 1 / 30]; };
  const tranquilo = () => ['titulo', 'mapa'].includes(globalThis.J?.dondeEstoy);
  /* Pasar a los materiales sencillos (o volver) obliga a compilar: se compila aparte, sin parar el juego, y se cambia cuando está. */
  function cambia(n, meta = propia) {
    propia = meta; if (n === M.nivel) { espera = null; return; } if (espera?.n === n) return;
    if (!!NIVELES[n].sencilla !== !!M.sencilla) { const o = []; M.E.traverse(q => { if (q.material) o.push(q); }); espera = { n, o, l: [], t: M.t }; return; }
    espera = null; pon(n);
  }
  /* cronometra pintar la escena: v = parte del ancho y el alto que se pinta. Leer un punto obliga a la gráfica a terminar */
  const acaba = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dato), tarda = v => { const r = M.r; acaba(); if (v < 1) r.setViewport(0, 0, M.W * v, M.H * v); r.shadowMap.needsUpdate = true; const t = performance.now(); M.pinta(); acaba(); const d = performance.now() - t; if (v < 1) r.setViewport(0, 0, M.W, M.H); return d; };
  /* se llama en vez de pintar mientras dura la prueba: cinco cuadros normales, pero cronometrados */
  function cronometra() {
    const c = prueba; if (c.b.length < 2 && c.a.length > 1) c.b.push(tarda(.5)); const a = tarda(1); c.a.push(a);
    /* si el primero ya tarda una barbaridad no hace falta ni acabar */
    if (c.a.length < 5 && !(c.a.length > 1 && Math.min(...c.a) > 45)) return;
    prueba = null; probado = M.t; const ta = Math.min(...c.a), tb = c.b.length ? Math.min(...c.b) : ta * .5; P = Math.max(0, (ta - tb) / .75) / mpx(M.nivel); F = Math.max(.5, ta - P * mpx(M.nivel)); V.ms = [ta, F, P, M.nivel]; decide(ta);
  }
  /* Bajar solo se baja si de verdad no llega (una gráfica descansada va más despacio a propósito y el cronómetro engaña); el cronómetro dice cuánto bajar y si se puede subir. */
  function decide(ta) {
    const n = M.nivel, alPrincipio = primera; primera = false; if (V.fijo) return;
    if (V.q > V.meta * 1.32) { if (M.t - mirado > 20) { mira = 8; mirado = M.t; libre = 9; } return; }
    if (ta < 15) propia = 1 / 60; if (V.meta > .02) return; let k = n; while (k > techo && calcula(k - 1) < 9) k--; if (k === n) return;
    /* a los materiales buenos solo se vuelve al empezar; si no, queda apuntado para la próxima vez */
    if (n >= PRIMERO_SENCILLO && k < PRIMERO_SENCILLO && !alPrincipio) { if (n > PRIMERO_SENCILLO) cambia(PRIMERO_SENCILLO); guarda(CLAVE, PRIMERO_SENCILLO - 1); } else cambia(k);
  }
  /* Va justo: mejor perder finura que fluidez, y de una vez lo que haga falta. */
  function baja(q) {
    const n = M.nivel, ta = V.ms?.[0] && V.ms[3] === n ? V.ms[0] : 99, ms = Math.max(17.5, Math.min(q * 1000, ta)), k = (F + P * mpx(n)) || 0; if (k) { F *= ms / k; P *= ms / k; } else { F = ms * .35; P = ms * .65 / mpx(n); }
    let [m, meta] = elige(Math.min(ULTIMO, n + 1), 14, 26); if (m >= PRIMERO_SENCILLO && n < PRIMERO_SENCILLO - 1 && q < V.meta * 1.7 && !tranquilo()) m = PRIMERO_SENCILLO - 1; /* en mitad de un juego, los materiales solo se cambian si va mal de verdad */
    caida(n); bajado = M.t; cambia(m, meta);
  }
  V.olvida = () => { tope = 1 / 60; mirado = -99; l = []; suma = 0; };
  V.pinta = () => { if (prueba) cronometra(); else M.pinta(); };
  V.calla = () => { l = []; suma = 0; };
  /* cada cuadro, antes de pintar. real: segundos desde el anterior. Devuelve false si este cuadro no hay que pintarlo */
  V.cuadro = real => {
    if (espera) {
      const { o } = espera, fin = performance.now() + Math.min(60, Math.max(6, real * 250)), e = M.E.environment; M.E.environment = NIVELES[espera.n].sencilla ? null : M.entornoYa(); while (o.length && performance.now() < fin) espera.l.push(...M.compila(o.splice(0, 6))); M.E.environment = e;
      if (!o.length) espera.l = espera.l.filter(p => performance.now() > fin || !M.estrena(p));
    }
    if (espera && (!espera.o.length && !espera.l.length || M.t - espera.t > 8)) { const n = espera.n; espera = null; pon(n); V.calla(); }
    if (V.fijo) return true;
    /* Pero si es el navegador el que no pasa de 30 (modo de bajo consumo del iPhone, teléfono caliente), bajar no arregla nada: antes de la primera bajada se dejan 8 cuadros sin pintar y, si ni así corre más, ese es el tope del aparato. */
    if (mira) { if (--mira < 5) libre = Math.min(libre, real); if (mira) return false; tope = libre > .026 ? libre : 1 / 60; V.calla(); if (tope < .02) baja(V.q); return true; }
    /* la primera prueba, cuando la portada lleva un segundo y medio puesta y ya no compila nada; después, solo en la portada o el mapa y si hace falta subir */
    const n = M.r.info.programs.length, quieto = n === progs; progs = n; if (!desde && n > 5) desde = M.t;
    if (!prueba && !espera && desde && quieto && (primera ? M.t - desde > 1.5 || V.q > .05 : (M.nivel > techo || V.meta > .02) && M.t - Math.max(probado, bajado) > 25 && V.q < V.meta * 1.15 && tope < .02 && tranquilo())) prueba = { a: [], b: [] };
    if (prueba) { V.calla(); return true; }
    /* ventanas de casi un segundo, sin contar los peores cuadros (el tirón de abrir una pantalla). Dos flojas seguidas, o una si va muy lento */
    if (M.t < .4) return true; if (real > 1.2) { if (!pesados++) return true; real = 1.2; } else pesados = 0; /* una parada suelta no cuenta; dos seguidas, sí */ l.push(real); suma += real; if (suma < .75 || l.length < 10 && suma < 2.4) return true;
    l.sort((a, b) => a - b); const k = Math.max(1, Math.floor(l.length * .88)), q = V.q = l.slice(0, k).reduce((a, b) => a + b) / k, dura = suma; V.calla(); if (q < .026) tope = 1 / 60;
    if (espera) return true; if (q > V.meta * 1.32) {
      if ((flojo += q > V.meta * 2 ? 2 : 1) < 2) return true; flojo = 0;
      if (M.nivel < ULTIMO) { if (M.t - mirado < 20 || q > .05) baja(q); else { mira = 8; mirado = M.t; libre = 9; } return true; }
      if (V.meta < .03) propia = 1 / 30; else if (q > .06 && (malo += dura) > 12) { malo = 0; M.alAtascarse?.(); }
    } else { flojo = 0; if (q < .05) malo = 0; } return true;
  };
  return V;
}

/* ---------- ?fps ---------- etiqueta para mirar cómo va en un aparato de verdad: se enseña en la pantalla y no se manda a ningún sitio */
export function medidor(M, V) {
  if (pide('fps') === null) return null;
  const e = document.createElement('pre'); e.style.cssText = 'position:fixed;left:max(4px,env(safe-area-inset-left));bottom:max(4px,env(safe-area-inset-bottom));z-index:99999;margin:0;padding:5px 8px;border-radius:8px;background:rgba(20,8,40,.72);color:#fff;font:600 10px/1.3 ui-monospace,Menlo,monospace;white-space:pre-wrap;max-width:min(86vw,360px);pointer-events:none;text-align:left'; document.body.append(e);
  let c = 0, ms = 0, t0 = performance.now(), peor = 0, l = [], total = 0, largo = 0, ult = t0;
  return { cuadro(antes) { const t = performance.now(); c++; ms += t - antes; largo = Math.max(largo, t - ult); ult = t; if (t - t0 < 1000) return; const f = c * 1000 / (t - t0); l.push(f); if (l.length > 30) l.shift(); total = l.reduce((a, b) => a + b) / l.length; peor = Math.min(...l); const i = M.r.info.render, q = NIVELES[M.nivel];
    e.textContent = `${f.toFixed(0)} por segundo · media ${total.toFixed(0)} · peor ${peor.toFixed(0)} · tirón ${largo.toFixed(0)} ms\ncalidad ${M.nivel} de ${ULTIMO}${q.sencilla ? ' sencilla' : q.ligera ? ' ligera' : ''} · objetivo ${Math.round(1 / V.meta)} · código ${(ms / c).toFixed(1)} ms${V.ms ? ` · prueba ${V.ms.slice(0, 3).map(x => x.toFixed(1)).join('/')}` : ''}\nlienzo ${M.lienzo.width}×${M.lienzo.height} · pantalla ${innerWidth}×${innerHeight} a ${devicePixelRatio}\n${(i.triangles / 1000).toFixed(0)}k triángulos · ${i.calls} dibujos · ${M.r.info.programs.length} programas\n${(V.gpu.match(/^ANGLE \([^,]*, *(.*?)(?:,[^,]*)?\)$/)?.[1] || V.gpu || 'gráfica sin nombre').slice(0, 48)}`; c = 0; ms = 0; largo = 0; t0 = t; } };
}
