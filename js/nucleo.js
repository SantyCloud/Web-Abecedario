/* Núcleo: pantallas que se limpian solas, barra superior, partículas y piezas comunes. */
globalThis.J = globalThis.J || {};
{
  const $ = s => document.querySelector(s);
  document.documentElement.lang = J.idioma; // index.html ya puso «en»: si el inglés no llegó, vuelve a «es»
  J.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  J.esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  J.n = (html, padre) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; padre?.append(e); return e; };

  const ic = p => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${p}</svg>`;
  J.ic = {
    casa: ic('<path d="M12 3.2 2.6 11.4a1 1 0 0 0 .7 1.7H5V19a2 2 0 0 0 2 2h3v-5a2 2 0 0 1 4 0v5h3a2 2 0 0 0 2-2v-5.9h1.7a1 1 0 0 0 .7-1.7z"/>'),
    voz: ic('<path d="M3 9.5v5a1 1 0 0 0 1 1h3l4.3 3.8a1 1 0 0 0 1.7-.8v-13a1 1 0 0 0-1.7-.8L7 8.5H4a1 1 0 0 0-1 1z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
    musica: ic('<path d="M9 4.8v9.7a3.6 3.6 0 1 0 2 3.2V9l7-1.6v5.1a3.6 3.6 0 1 0 2 3.2V3.8a1 1 0 0 0-1.2-1L9.8 3.9a1 1 0 0 0-.8.9z"/>'),
    jugar: ic('<path d="M7 4.3v15.4a1.3 1.3 0 0 0 2 1.1l12-7.7a1.3 1.3 0 0 0 0-2.2L9 3.2a1.3 1.3 0 0 0-2 1.1z"/>'),
    seguir: ic('<path d="M4 10h9V5.6a1 1 0 0 1 1.7-.7l6.4 6.4a1 1 0 0 1 0 1.4l-6.4 6.4a1 1 0 0 1-1.7-.7V14H4a1.5 1.5 0 0 1-1.5-1.5v-1A1.5 1.5 0 0 1 4 10z"/>'),
    niveles: ic('<rect x="3" y="3" width="8" height="8" rx="2.4"/><rect x="13" y="3" width="8" height="8" rx="2.4"/><rect x="3" y="13" width="8" height="8" rx="2.4"/><rect x="13" y="13" width="8" height="8" rx="2.4"/>'),
    ajustes: ic('<path d="M10.3 2.5h3.4l.6 2.6 1.9.8 2.3-1.4 2.4 2.4-1.4 2.3.8 1.9 2.6.6v3.4l-2.6.6-.8 1.9 1.4 2.3-2.4 2.4-2.3-1.4-1.9.8-.6 2.6h-3.4l-.6-2.6-1.9-.8-2.3 1.4-2.4-2.4 1.4-2.3-.8-1.9-2.6-.6v-3.4l2.6-.6.8-1.9-1.4-2.3 2.4-2.4 2.3 1.4 1.9-.8zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z" transform="translate(0 -.2) scale(1)"/>'),
    si: ic('<path d="m4.5 12.5 5 5 10-11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
    candado: ic('<path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10zm2.5 0h5V8a2.5 2.5 0 0 0-5 0z"/>'),
    mano: ic('<path d="M9.5 2.5A1.7 1.7 0 0 0 7.8 4.2v9.3l-1.6-1.7a1.8 1.8 0 0 0-2.7 2.4l4.3 5.7a5 5 0 0 0 4 2h2.7a5 5 0 0 0 5-5v-5a1.6 1.6 0 0 0-3.2 0 1.6 1.6 0 0 0-3.2 0 1.6 1.6 0 0 0-1.9-1.5V4.2a1.7 1.7 0 0 0-1.7-1.7z" fill="#fff" stroke="#2b1540" stroke-width="1.3"/>'),
  };

  /* ---------- Pantallas ----------
     Cada pantalla recibe p: todo lo que registra (toques, relojes, animaciones) se
     apaga al cerrarla, y sus esperas dejan de responder. */
  J.enPausa = () => document.hidden || $('#mayores').open;
  /* La hora de cada cuadro, pareja: hay navegadores que la dan a saltitos de uno o dos milisegundos y todo lo que corre tiembla. Aquí cada paso vale un cuadro justo de la pantalla
     (o dos, si se ha perdido alguno) y lo que falte o sobre se devuelve poco a poco: el total es el de verdad. La usan el juego y el 3D. mira: solo saber qué hora sería */
  const hora = { u: 0, s: 0, debe: 0, T: 16.7, raro: 0 };
  J.reloj = (t, mira) => {
    const h = hora, real = t - h.u; if (mira || real <= 0) return h.s + real; h.u = t; const n = Math.round(real / h.T); let paso = real;
    if (n && real < 100 && Math.abs(real - n * h.T) < h.T * .3) { paso = n * h.T; h.raro = 0; if (n === 1) h.T += (real - h.T) * .08; } else if (real < 40 && ++h.raro > 5) { h.T = real; h.raro = 0; }
    h.debe += real - paso; const d = Math.abs(h.debe) > h.T ? h.debe : h.debe * .12; h.debe -= d; return h.s += paso + d;
  };
  const contexto = (padreEl, clase) => {
    const el = J.n(`<div class="${clase}"></div>`, padreEl), ab = new AbortController(), relojes = new Set(), hijos = new Set();
    let vivo = true, ayuda = null, tAyuda;
    const p = {
      el, senal: ab.signal, get vivo() { return vivo; },
      al(o, ev, fn, op = {}) { (typeof o === 'string' ? el.querySelector(o) : o).addEventListener(ev, fn, { ...op, signal: ab.signal }); return p; },
      despues(ms, fn) { const t = setTimeout(() => { relojes.delete(t); if (vivo) fn(); }, ms); relojes.add(t); return t; },
      cancela(t) { clearTimeout(t); relojes.delete(t); },
      espera: ms => new Promise(ok => p.despues(ms, ok)),
      cuadro(fn) {
        let ant = J.reloj(performance.now(), true), sigue = true;
        const f = t => { if (!vivo || !sigue) return; t = J.reloj(t); const dt = J.tres?.M.telon ? 0 : Math.min(0.05, Math.max(0, t - ant) / 1000); ant = t; let r; try { r = fn(dt); } catch (e) { console.error(e); } if (r !== false) requestAnimationFrame(f); }; // un fallo suelto no congela el juego
        requestAnimationFrame(f);
        return () => { sigue = false; };
      },
      /* Una pantalla cerrada ya no habla. El reloj de la ayuda cuenta desde que acaba la voz. */
      di: (...r) => (vivo ? new Promise(ok => J.di(...r).then(b => { if (vivo) { p.rearma(); ok(b); } })) : new Promise(() => {})),
      /* Ayuda: si no toca nada en un rato, se repite la instrucción y se da una pista. */
      ayuda(fn, ms = 9000) { ayuda = fn; p._ms = ms; p.rearma(); },
      rearma() { p.cancela(tAyuda); if (ayuda) tAyuda = p.despues(p._ms, () => { if (!J.hablando() && !J.enPausa()) ayuda(); p.rearma(); }); },
      hijo(clase2 = 'etapa') { const h = contexto(el, clase2); hijos.add(h); return h; },
      alCerrar(fn) { ab.signal.addEventListener('abort', fn); },
      cerrar() { if (!vivo) return; vivo = false; hijos.forEach(h => h.cerrar()); ab.abort(); relojes.forEach(clearTimeout); el.remove(); },
    };
    p.al(el, 'pointerdown', () => p.rearma(), { capture: true });
    return p;
  };
  /* Colores de los mundos: 'aventura' (los de siempre) o 'rosita'. Lo lleva <html> como clase, y el motor 3D si está. */
  J.ponTema = id => {
    if (!J.temas.some(x => x.id === id)) id = 'aventura';
    document.documentElement.classList.toggle('rosita', id === 'rosita');
    if (J.E.tema !== id) { J.E.tema = id; J.guarda(); }
    const M = J.tres?.M; if (M && M.tema !== id) M.ponTema?.(id);
  };
  J.ponTema(J.E.tema);
  let actual = null, abierta = -1e3;
  J.pantallas = {};
  J.ir = (nombre, arg) => {
    J.calla(); actual?.cerrar(); J.barra({}); J.ponTema(J.E.tema); // el progreso puede haber llegado de otro aparato
    J.dondeEstoy = nombre; abierta = actual ? performance.now() : -1e3;
    document.body.dataset.pantalla = nombre;
    actual = contexto($('#escena'), 'pantalla p-' + nombre); { const c = $('.cargando'); if (!(J.tresd && J.tres.M.guardaCarga?.(c))) c?.remove(); } // en 3D la quita el motor, cuando la portada ya está pintada
    /* Un dedo en la pantalla siempre recibe respuesta, también mientras la voz explica algo y no hay nada que pulsar: unas chispitas, sin sonido. (La carrera ya contesta a su manera.) */
    actual.al(actual.el, 'pointerdown', e => { if (!e.target.closest('button, .carrera, .pega, .pegada')) J.chispas(e.clientX, e.clientY, { n: 4, vel: 130 }); });
    J.pantallas[nombre](actual, arg);
  };

  /* El toque que cierra una pantalla («Seguir» responde al bajar el dedo) no pulsa, al levantarlo, lo que ha aparecido debajo en la siguiente.
     Ni el segundo toque de quien toca dos veces seguidas: con «¡Vamos!» se saltaba elegir personaje. */
  let bajo = null;
  addEventListener('pointerdown', () => { bajo = performance.now() - abierta < 500 ? {} : actual; }, { capture: true });
  addEventListener('click', e => { if (e.detail && bajo && bajo !== actual) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });

  /* ---------- Barra superior ---------- */
  let repetir = null, atras = null;
  J.barra = ({ salir, repite, centro = '', rayitos = true, ver = true }) => {
    atras = salir; repetir = repite;
    $('#barra').hidden = !ver;
    $('#b-casa').hidden = !salir; $('#b-voz').hidden = !repite;
    $('#rayitos').hidden = !rayitos; $('#centro').innerHTML = centro;
    J.pintaRayitos();
  };
  J.repite = fn => { repetir = fn; $('#b-voz').hidden = !fn; };
  J.centro = html => { $('#centro').innerHTML = html; };
  J.pintaRayitos = () => {
    const e = $('#rayitos'), b = e.querySelector('b');
    if (b.textContent !== String(J.E.rayitos)) { b.textContent = J.E.rayitos; e.classList.remove('late'); void e.offsetWidth; e.classList.add('late'); }
  };
  const pintaMusica = () => { const b = $('#b-musica'); b.dataset.n = J.E.musica; b.setAttribute('aria-label', J.t('Música: {0}', [J.t('apagada'), J.t('bajita'), J.t('normal')][J.E.musica])); };
  J.ponMusica = n => { J.E.musica = n; J.guarda(); J.nivelMusica(n); pintaMusica(); };
  J.iniciaBarra = () => {
    $('#b-casa').innerHTML = J.ic.casa; $('#b-voz').innerHTML = J.ic.voz; $('#b-musica').innerHTML = J.ic.musica;
    $('#rayitos').insertAdjacentHTML('afterbegin', J.rayito());
    $('#b-casa').onclick = () => { J.fx.toque(); atras?.(); };
    $('#b-voz').onclick = () => repetir?.();
    $('#b-musica').onclick = () => { J.ponMusica((J.E.musica + 2) % 3); J.fx.toque(); };
    pintaMusica();
  };

  /* ---------- Partículas (un solo lienzo encima de todo) ---------- */
  const lienzo = $('#particulas'), g = lienzo.getContext('2d');
  let ps = [], anda = false, W = 0, H = 0, R = 0;
  /* El lienzo ocupa toda la pantalla y mezclarlo con lo de debajo cuesta: solo existe para el navegador mientras vuela algo. En un aparato flojo va con menos puntos (el escalón lo sabe el motor 3D). */
  const finura = () => Math.min(J.tresd && J.tres?.M?.nivel > 3 ? 1.25 : 2, devicePixelRatio || 1), alDia = () => { if (!anda && (!W || R !== finura())) mide(); };
  const mide = () => { R = finura(); W = innerWidth; H = innerHeight; lienzo.width = W * R; lienzo.height = H * R; };
  lienzo.width = lienzo.height = 1; lienzo.style.display = 'none'; addEventListener('resize', () => { if (anda) mide(); else W = 0; });
  /* al girar, el teléfono puede avisar antes de haber recolocado las muescas: un momento después se mide otra vez */
  let giro = 0; addEventListener('resize', e => { if (!e.isTrusted) return; clearTimeout(giro); giro = setTimeout(() => dispatchEvent(new Event('resize')), 400); });
  const COLORES = ['#ffd23f', '#ff6b4a', '#19c3b1', '#7a4dff', '#ff5fa2', '#fff'];
  const pinta = t => {
    const dt = Math.min(0.04, (t - pinta.t) / 1000 || 0.016), tres = J.tresd && J.chispa3d; pinta.t = t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lienzo.width, lienzo.height);
    let n = 0; for (const q of ps) {
      if ((q.v -= dt) <= 0 || q.y >= H + 40) continue; ps[n++] = q;
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; q.vx *= 1 - q.r * dt; if (q.y < -40) continue; // aún no ha entrado
      g.globalAlpha = Math.min(1, q.v * 2.5); if (tres) { J.chispa3d(g, q, R); continue; }
      const c = Math.cos(q.a) * R, s = Math.sin(q.a) * R; g.setTransform(c, s, -s, c, q.x * R, q.y * R); g.fillStyle = q.c;
      if (q.f === 'e') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? q.s * 0.45 : q.s, k = i * Math.PI / 5; g.lineTo(Math.sin(k) * r, -Math.cos(k) * r); } g.fill(); }
      else if (q.f === 'c') { g.beginPath(); g.arc(0, 0, q.s, 0, 7); g.fill(); }
      else if (q.f === 'h') { const s = q.s / 10; g.rotate(-q.a + Math.sin(q.a) * 0.35); g.beginPath(); g.moveTo(0, 10 * s); g.bezierCurveTo(-16 * s, -1 * s, -9 * s, -14 * s, 0, -5 * s); g.bezierCurveTo(9 * s, -14 * s, 16 * s, -1 * s, 0, 10 * s); g.fill(); }
      else g.fillRect(-q.s / 2, -q.s / 3, q.s * Math.abs(Math.cos(q.a * 2)) + 1, q.s * 0.66);
    }
    ps.length = n; if (n) requestAnimationFrame(pinta); else { anda = false; lienzo.style.display = 'none'; }
  };
  const lanza = q => { if (ps.length < 420) ps.push(q); if (!anda) { alDia(); anda = true; lienzo.style.display = ''; pinta.t = performance.now(); requestAnimationFrame(pinta); } };
  const az = (a, b) => a + Math.random() * (b - a);
  J.chispas = (x, y, { n = 16, colores = COLORES, forma = 'e', vel = 320 } = {}) => {
    if (J.quieto) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = az(0, 6.3), v = az(0.3, 1) * vel; lanza({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 500, r: 1.5, a: az(0, 6), w: az(-6, 6), s: az(5, 11), c: J.uno(colores), f: forma, v: az(0.4, 0.9) }); }
  };
  J.confeti = (n = 130) => {
    if (J.quieto) n = 24; alDia();
    for (let i = 0; i < n; i++) lanza({ x: az(0, W), y: az(-H * 0.4, -10), vx: az(-60, 60), vy: az(120, 320), g: 120, r: 0.5, a: az(0, 6), w: az(-7, 7), s: az(8, 15), c: J.uno(COLORES), f: Math.random() < 0.2 ? 'e' : 'r', v: az(2, 3.6) });
  };
  J.centroDe = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  J.chispasEn = (el, o) => J.chispas(...J.centroDe(el), o);
  /* Rayitos que vuelan hasta el contador. */
  J.vuelaRayitos = (el, n = 3) => {
    const [x, y] = el.nodeType ? J.centroDe(el) : el, [cx, cy] = J.centroDe($('#rayitos'));
    for (let i = 0; i < n; i++) {
      const r = J.n(`<i class="vuela">${J.rayito()}</i>`, document.body);
      const a = r.animate([{ transform: `translate(${x - 18}px,${y - 18}px) scale(.4)` }, { transform: `translate(${x - 18 + az(-70, 70)}px,${y - 18 + az(-80, 20)}px) scale(1.25)`, offset: 0.35 }, { transform: `translate(${cx - 18}px,${cy - 18}px) scale(.6)` }], { duration: 650 + i * 70, delay: i * 45, easing: 'ease-in-out', fill: 'both' });
      a.onfinish = () => { r.remove(); J.fx.rayito(i); };
    }
    setTimeout(() => J.gana(n), 600);
  };

  /* ---------- Teléfono ---------- */
  J.vertical = () => innerHeight > innerWidth;
  J.vibra = ms => { try { if (!J.quieto) navigator.vibrate?.(ms); } catch {} };
  /* Pantalla completa al tocar «jugar» (Android; en iPhone, «Añadir a pantalla de inicio»). En iPad no: Safari pone una X flotante arriba a la izquierda, donde está el botón de la casa. */
  J.inmersion = () => {
    try { if (!/Apple/.test(navigator.vendor) && matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch {}
    /* El botón «atrás» del teléfono vuelve al mapa en vez de cerrar el juego. En el icono de iPad y iPhone (standalone) no hay ese botón, y la entrada de más es lo que
       deja que un dedo desde el borde lo saque de la carrera. */
    try { if (!J.conAtras && navigator.standalone !== true) { J.conAtras = true; history.pushState({ rapi: 1 }, ''); } } catch {}
  };
  addEventListener('popstate', () => {
    if (!J.conAtras) return;
    J.conAtras = false;
    if (document.querySelector('#mayores').open) document.querySelector('#mayores').close();
    else if (['mapa', 'historia', 'descanso'].includes(J.dondeEstoy)) { J.ir('titulo'); return; }
    else if (J.dondeEstoy === 'titulo') return; // la próxima vez, sale del juego
    else if (J.dondeEstoy === 'elige') { if (atras) atras(); else J.ir('titulo'); if (J.dondeEstoy === 'titulo') return; }
    else if (J.dondeEstoy === 'calentamiento' && atras) atras(); // si no, el mapa lo volvería a abrir
    else J.ir('mapa', { recien: true });
    try { J.conAtras = true; history.pushState({ rapi: 1 }, ''); } catch {}
  });

  /* Toque inmediato: responde al apoyar el dedo. «click» se pierde si hay otro dedo en la
     pantalla o si resbala, y a los niños les pasa siempre. El click suelto es del teclado. */
  J.toque = (el, fn, op = {}) => {
    el.addEventListener('pointerdown', e => { if (e.button > 0) return; fn(e); }, op);
    el.addEventListener('click', e => { if (e.detail === 0) fn(e); }, op);
  };

  /* ---------- Piezas comunes ---------- */
  J.heroe = (pose, extra = {}) => J.rapi({ pose, ...J.E.puesto, ...extra });
  /* lo que enseña cada tarjeta del taller */
  J.prenda = (tab, id) => (tab === 'estela' ? J.estela(id) : J.heroe('quieto', { [tab]: id, dibujo: true }));
  J.may = id => J.L[id].may; J.min = id => J.L[id].min;
  /* Ficha redonda con una letra. forma: 'M' mayúscula, 'm' minúscula. */
  J.bola = (id, forma = 'M', clase = '', color = '') =>
    `<button class="bola ${clase}" data-id="${id}" data-f="${forma}" aria-label="${forma === 'M' ? J.may(id) : J.min(id)}" ${color ? `style="--c:${color}"` : ''}>${J.glifo(forma === 'M' ? J.may(id) : J.min(id), { grosor: 18 })}</button>`;
  J.GLOTON = ['#ff8a3d', '#5cc94f', '#2fb8d6', '#8f7bff', '#ffc233']; // el dino comilón de cada mundo, de un color que no sea el del paisaje
  J.COLOR = ['#ff6b4a', '#19c3b1', '#7a4dff', '#ff5fa2', '#ff9f1c', '#2f9bff'];
  J.bien = () => 'comun:bien' + (1 + Math.floor(Math.random() * 10));
  J.casi = () => 'comun:casi' + (1 + Math.floor(Math.random() * 4));
  J.anima = (el, clase, ms = 600) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); setTimeout(() => el.classList.remove(clase), ms); };
  J.señala = el => { if (!el?.isConnected) return; el.querySelector(':scope > .manita')?.remove(); const h = J.n(`<i class="manita">${J.ic.mano}</i>`, el); setTimeout(() => h.remove(), 2600); };
  J.palabraHTML = (pal, id) => {
    const t = J.palabras[pal][0], l = J.min(id), sin = t.normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC');
    const i = sin.indexOf(l);
    return i < 0 ? J.esc(t) : J.esc(t.slice(0, i)) + `<em>${J.esc(t[i])}</em>` + J.esc(t.slice(i + 1));
  };
  J.imagen = pal => J.dibujo(J.palabras[pal][1]);
  J.packDe = pal => J.palabras[pal]?.[2] || J.letras.find(l => l.palabras.includes(pal)).id;
  J.vozPalabra = pal => `${J.packDe(pal)}:p_${pal}`;
}
