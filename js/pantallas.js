/* Pantallas: título, mapa, lección, premios, colecciones, taller, recreo y panel de mayores. */
globalThis.J = globalThis.J || {};
{
  const P = J.pantallas;
  const mundoActual = () => { const s = J.siguiente(); return s ? J.L[s].mundo : 4; };
  const boton = (clase, icono, texto, extra = '') => `<button class="btn ${clase}" ${extra}>${icono}<span>${texto}</span></button>`;

  const conCodigo = () => (J.hayNube() && !J.E.codigo ? 'codigo' : 'mapa'); // la primera vez se le da su código

  /* Quien juega. El botón de la cara (portada y taller) lleva a elegirlo; brilla para quien ya jugaba y todavía no ha elegido. */
  const quien = () => J.P[J.E.puesto.personaje] || J.personajes[0];
  const botonPersonajes = () => `<button class="quien-b${J.E.eligio || !J.E.conocido ? '' : ' nuevo-p'}" style="--c:${quien().color}" aria-label="${J.t('Personajes: {0}', quien().nombre)}"><i>${J.cara(quien().id)}</i><span>${J.t('Personajes')}</span></button>`;
  const empieza = () => { J.nuevaVisita = true; J.ir(J.E.conocido ? conCodigo() : 'historia'); };

  /* Idioma: una pastilla arriba a la derecha, con cada uno escrito en su lengua. Lo pulsado es lo que hay (J.idioma), no lo guardado: si el inglés no
     cargó se ve «Español» y se puede volver a tocar. Cada idioma tiene su progreso; cambiar no borra nada. El otro idioma se pone manteniendo el dedo
     (el botón se llena): un toque suelto, que puede ser de un niño, solo saca el aviso, escrito en la lengua de ese botón. */
  const botonIdiomas = () => J.eligeIdioma ? `<div class="idiomas" role="group" aria-label="${J.t('Idioma del juego')}">${[['es', 'Español'], ['en', 'English']].map(([k, t]) => `<button lang="${k}" data-idioma="${k}" aria-pressed="${k === J.idioma}"${k === 'en' && J.quizaIngles && !J.E.conocido ? ' class="tuyo"' : ''}>${t}</button>`).join('')}<b class="manten" role="status"></b></div>` : '';
  const eligeIdioma = p => {
    const caja = p.el.querySelector('.idiomas'), aviso = caja.querySelector('.manten'), boton = e => e.target.closest('button'), puesto = b => b.getAttribute('aria-pressed') === 'true'; let va = null, quita = 0;
    const cambia = b => { va = null; p.cancela(quita); aviso.textContent = ''; J.fx.toque(); caja.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); J.ponIdioma(b.dataset.idioma); };
    const deja = () => { if (!va) return; const { b, t } = va; va = null; p.cancela(t); b.classList.remove('va'); aviso.lang = b.lang; aviso.textContent = { es: 'Mantén pulsado', en: 'Press and hold' }[b.lang]; p.cancela(quita); quita = p.despues(2600, () => { aviso.textContent = ''; }); };
    p.al(caja, 'pointerdown', e => { const b = boton(e); deja(); if (!b || puesto(b)) return; b.classList.add('va'); va = { b, t: p.despues(700, () => cambia(b)) }; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) p.al(caja, ev, deja);
    p.al(caja, 'pointermove', e => { if (!va) return; const r = va.b.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) deja(); }); // un dedo que se escurre fuera del botón no avisa él solo
    p.al(caja, 'contextmenu', e => e.preventDefault()); // en Android, mantener el dedo abriría un menú
    p.al(caja, 'click', e => { const b = boton(e); if (b && (puesto(b) || !e.detail)) cambia(b); }); // con teclado o lector de pantalla (detail 0) no hace falta mantener
  };

  /* ============ Título ============ */
  P.titulo = p => {
    J.barra({ ver: false });
    const n = mundoActual(), quien = J.E.nombre ? `<p class="quien">${J.t('El juego de {0}', J.esc(J.E.nombre))}</p>` : '';
    p.el.innerHTML = `<div class="paisaje"></div><div class="velocidad"></div>
      <div class="logo"><h1><b>RAPI</b><span>${J.t('y las letras perdidas')}</span></h1>${quien}</div>
      <div class="vuelan">${J.vuelan.split('').map((c, i) => `<i style="--i:${i};--c:${J.COLOR[i]}">${J.glifo(c, { grosor: 18 })}</i>`).join('')}</div>
      <div class="corre-t">${J.heroe('correr')}</div>
      <button class="play" aria-label="${J.t('Jugar')}">${J.ic.jugar}</button>
      <button class="mayores-b" aria-label="${J.t('Zona de mayores')}">${J.ic.ajustes}<span>${J.t('Mayores')}</span></button>${botonPersonajes()}${J.hayNube() && !J.E.codigo ? `<button class="codigo-b">${J.t('Ya tengo código')}</button>` : ''}${botonIdiomas()}`;
    if (J.hayNube() && !J.E.codigo) p.al('.codigo-b', 'click', () => { J.fx.toque(); J.ir('entrar'); });
    const esc = J.pintarEscena(p.el.querySelector('.paisaje'), n, { suelo: true, mueve: true, viva: true }); let x = 0;
    p.el.style.setProperty('--suelo', J.pista * 100 + '%');
    p.cuadro(dt => { x += dt * Math.min(innerWidth * 0.34, 400); esc.mover(x); });
    p.al('.play', 'click', async () => {
      navigator.storage?.persist?.().catch(() => {}); // que el navegador no borre el progreso para hacer sitio
      J.despierta(); J.inmersion(); J.fx.turbo(); J.musica(J.mundos[n].id); J.chispasEn(p.el.querySelector('.play'), { n: 40, vel: 600 });
      empieza();
    });
    p.al('.quien-b', 'click', () => { J.despierta(); J.inmersion(); J.fx.toque(); J.ir('elige', { de: 'titulo' }); });
    p.al('.mayores-b', 'click', () => J.mayores());
    if (J.eligeIdioma) eligeIdioma(p);
  };
  /* ============ Historia (solo la primera vez) ============ */
  P.historia = async p => {
    J.barra({ rayitos: false });
    p.el.innerHTML = `<div class="paisaje"></div><div class="vineta"><div class="v-rapi">${J.heroe('quieto', { personaje: 'rapi' })}</div><div class="v-borron">${J.borron({ vida: 1, cara: 'burlon' })}</div>
      <div class="v-letras">${J.baraja(J.alfabeto).slice(0, 12).map((x, i) => `<i data-l="${J.may(x)}" style="--i:${i};--c:${J.COLOR[i % 6]}">${J.glifo(J.may(x), { grosor: 18 })}</i>`).join('')}</div></div>
      <button class="btn grande si" hidden>${J.ic.seguir}<span>${J.t('¡Vamos!')}</span></button>`;
    J.pintarEscena(p.el.querySelector('.paisaje'), 0, { suelo: true, viva: true });
    const b = p.el.querySelector('.btn'), v = p.el.querySelector('.vineta');
    p.al(b, 'click', () => { J.fx.turbo(); J.E.conocido = true; J.guarda(); J.ir(J.E.eligio ? conCodigo() : 'elige'); });
    p.despues(1500, () => { b.hidden = false; });
    if (J.E.nombre) await J.diNombre(J.t('¡Hola, {0}!', J.E.nombre));
    await p.di('comun:hola'); v.classList.add('traga'); J.fx.risa(); p.despues(700, () => J.fx.nam());
    await p.di('comun:historia'); J.repite(() => J.di('comun:historia')); J.señala(b); p.ayuda(() => J.señala(b), 4000);
  };

  /* ============ ¿Con quién juegas? ============
     El elegido, en grande sobre su peana; los demás, en fila para tocarlos (o flechas, o deslizar). Abajo, los colores de los mundos.
     Lo que se toca queda puesto al momento. de: 'titulo' o 'taller' si se llega desde ahí; si no, es la primera vez y después va el mapa. */
  const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5 16 12 8 19.5" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const VISTA = { /* lo que se ve por la ventanita de cada ambiente */
    aventura: '<rect width="100" height="100" fill="#5cc8ff"/><circle cx="74" cy="26" r="13" fill="#ffd92e"/><path d="M12 34a8 8 0 0 1 15-4 7 7 0 0 1 11 6 6 6 0 0 1-2 0H14a5 5 0 0 1-2-2z" fill="#fff"/><path d="M0 62Q28 38 58 58T100 52V100H0z" fill="#38b554"/><path d="M0 78Q36 60 100 80V100H0z" fill="#8fdc4a"/><path d="M27 58h7v20h-7z" fill="#a4622f"/><circle cx="30" cy="48" r="15" fill="#1f9447"/><circle cx="26" cy="43" r="6" fill="#5cc95a"/><circle cx="66" cy="80" r="5" fill="#ff5b3a"/><circle cx="82" cy="86" r="4" fill="#fff"/><circle cx="50" cy="88" r="4" fill="#ffd92e"/>',
    rosita: '<rect width="100" height="100" fill="#ffc4e2"/><path d="M0 0h100v40Q50 22 0 40z" fill="#d9b8ff"/><path d="M50 58C20 40 28 16 42 18c5 1 8 5 8 9 0-4 3-8 8-9 14-2 22 22-8 40z" fill="#ff4f95"/><path d="M37 27c1-3 4-4 6-3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M0 66Q28 48 58 64T100 58V100H0z" fill="#c79bff"/><path d="M0 80Q36 64 100 82V100H0z" fill="#ff9dc9"/><g fill="#fff"><circle cx="24" cy="75" r="5"/><circle cx="33" cy="75" r="5"/><circle cx="21" cy="83" r="5"/><circle cx="36" cy="83" r="5"/><circle cx="28.5" cy="88" r="5"/></g><circle cx="28.5" cy="81" r="4.5" fill="#ffc93a"/><g fill="#ff4f95"><circle cx="71" cy="84" r="4"/><circle cx="78" cy="84" r="4"/><circle cx="69" cy="90" r="4"/><circle cx="80" cy="90" r="4"/><circle cx="74.5" cy="94" r="4"/></g><circle cx="74.5" cy="88.5" r="3.5" fill="#fff"/>',
  };
  P.elige = (p, { de } = {}) => {
    const L = J.personajes, vuelve = () => J.ir(de); let id = quien().id, sale = false;
    const di = () => J.di('comun:elige_quien'); J.barra({ salir: de && vuelve, rayitos: false, repite: di }); J.musica(J.mundos[mundoActual()].id); di();
    p.el.innerHTML = `<div class="elige"><div class="visto"><h2 class="cartel-e" aria-live="polite"></h2><div class="heroe-e" data-suyo></div>
        <button class="flecha-e izq" aria-label="${J.t('Anterior')}">${FLECHA}</button><button class="flecha-e" aria-label="${J.t('Siguiente')}">${FLECHA}</button></div>
      <div class="mandos"><div class="fila-e">${L.map((x, i) => `<button data-id="${x.id}" style="--c:${x.color};--i:${i}" aria-label="${x.nombre}, ${x.que}"><i>${J.cara(x.id)}</i></button>`).join('')}</div>
        <div class="abajo-e">${J.temas.map(t => `<button class="tema-e" data-tema="${t.id}" aria-label="${t.nombre}"><i><svg viewBox="0 0 100 100" aria-hidden="true">${VISTA[t.id]}</svg></i><b>${J.ic.si}</b></button>`).join('')}<button class="btn grande si">${de === 'taller' ? J.ic.si : J.ic.jugar}<span>${de === 'taller' ? J.t('¡Listo!') : J.t('¡A jugar!')}</span></button></div></div></div>`;
    const el = p.el.firstElementChild, heroe = el.querySelector('.heroe-e'), visto = el.querySelector('.visto'), cartel = el.querySelector('.cartel-e'), fila = el.querySelector('.fila-e'), va = el.querySelector('.btn'); let t1, t2;
    const pinta = (pose = 'quieto') => {
      const x = J.P[id]; heroe.innerHTML = J.heroe(pose); el.style.setProperty('--c', x.color); if (cartel.textContent !== x.nombre) { cartel.innerHTML = `<span>${x.nombre}</span>`; J.anima(cartel, 'gira-e', 500); }
      fila.querySelectorAll('button').forEach(b => { const si = b.dataset.id === id; b.classList.toggle('sel', si); b.setAttribute('aria-pressed', si); });
    };
    const temas = () => el.querySelectorAll('.tema-e').forEach(b => { const si = b.dataset.tema === J.E.tema; b.classList.toggle('sel', si); b.setAttribute('aria-pressed', si); });
    /* salta de su ficha a la peana, cae con chispas y lo celebra */
    const elige = n => {
      if (sale) return; const b = fila.querySelector(`[data-id="${n}"]`); b.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      if (n === id) { saluda(); return; }
      id = n; J.E.puesto.personaje = n; J.E.eligio = true; J.guarda(); J.preparaVoz('comun');
      p.cancela(t1); p.cancela(t2); J.fx.salto(); J.anima(b, 'late', 400); pinta('salto');
      t1 = p.despues(560, () => { pinta('fiesta'); J.fx.bien(); const [x, y] = J.centroDe(heroe); J.chispas(x, y + heroe.offsetHeight * 0.28, { n: 34, vel: 520, colores: ['#ffd23f', '#fff', J.P[id].color] }); J.di('comun:estreno'); t2 = p.despues(2100, () => pinta()); });
    };
    const saluda = () => { J.E.eligio = true; J.guarda(); p.cancela(t1); /* quedarse con el que ya está también es elegir */ p.cancela(t2); J.fx.rizo(); heroe.dataset.brinca = 1 + (+heroe.dataset.brinca || 0); J.anima(heroe, 'brinca', 500); J.chispasEn(heroe, { n: 14 }); pinta('fiesta'); t2 = p.despues(1500, () => pinta()); };
    const mueve = n => elige(L[(L.findIndex(x => x.id === id) + n + L.length) % L.length].id);
    pinta(); temas(); p.despues(60, () => fila.querySelector('.sel')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
    p.al(fila, 'click', e => { const b = e.target.closest('button'); if (b) elige(b.dataset.id); });
    el.querySelectorAll('.flecha-e').forEach((b, i) => J.toque(b, e => { e.stopPropagation(); mueve(i ? 1 : -1); }, { signal: p.senal }));
    let x0 = null; /* deslizar cambia de personaje; tocar al del centro lo hace bailar */
    p.al(visto, 'pointerdown', e => { if (e.target.closest('.flecha-e')) return; x0 = [e.pointerId, e.clientX, e.clientY]; });
    p.al(window, 'pointermove', e => { if (x0?.[0] === e.pointerId) el.style.setProperty('--tira', Math.max(-60, Math.min(60, e.clientX - x0[1])) + 'px'); });
    for (const ev of ['pointerup', 'pointercancel']) p.al(window, ev, e => { if (x0?.[0] !== e.pointerId) return; const d = e.clientX - x0[1], s = Math.hypot(d, e.clientY - x0[2]); x0 = null; el.style.setProperty('--tira', '0px'); if (Math.abs(d) > 36) mueve(d < 0 ? 1 : -1); else if (s < 12 && ev === 'pointerup') saluda(); });
    p.al('.abajo-e', 'click', e => {
      const b = e.target.closest('.tema-e'); if (!b || sale) return; const nuevo = b.dataset.tema !== J.E.tema; J.anima(b, 'late', 400);
      J.fx[nuevo ? 'regalo' : 'toque'](); if (nuevo) J.chispasEn(b, { n: 22, forma: 'c', colores: b.dataset.tema === 'rosita' ? ['#ff7fbd', '#ffd1ec', '#d9b0ff', '#fff'] : ['#7fe05a', '#ffd23f', '#5cc8ff', '#fff'] });
      J.ponTema(b.dataset.tema); temas();
    });
    p.al(va, 'click', () => {
      if (sale) return; sale = true; p.cancela(t1); p.cancela(t2); J.E.puesto.personaje = id; J.E.eligio = true; J.guarda(); J.despierta(); if (de !== 'taller') J.inmersion();
      J.fx.turbo(); pinta('fiesta'); heroe.dataset.brinca = 1 + (+heroe.dataset.brinca || 0); J.chispasEn(va, { n: 40, vel: 600 }); p.despues(700, () => (de === 'taller' ? vuelve() : de ? empieza() : J.ir(conCodigo())));
    });
    p.ayuda(() => { if (J.E.eligio) J.señala(va); else { di(); J.señala(J.uno([...fila.querySelectorAll('button:not(.sel)')])); } }, 6000);
  };

  /* Con todas rescatadas, la letra que más conviene repasar: las que aún no domina o ya vencieron; delante las vencidas y luego las más flojas. Las que ha
     practicado hoy, detrás; y la que acaba de hacer, nunca: al volver al mapa brilla otra o, si era la única, ninguna. Sin azar: el mapa y los niveles tienen que decir la misma. */
  let repasada = '';
  const aRepasar = () => {
    const t = Date.now(), hoy = J.hoy(), f = J.ficha, peso = id => (f(id).dias.at(-1) === hoy ? 1e3 : 0) + (f(id).vence <= t ? 0 : 200) + f(id).fuerza;
    return J.letras.map(l => l.id).filter(id => id + hoy !== repasada && (J.nivel(id) < 3 || f(id).vence <= t)).sort((a, b) => peso(a) - peso(b))[0];
  };
  /* ¿Qué toca ahora? Lo usan el mapa y la pantalla de niveles. */
  const toca = () => {
    const sig = J.siguiente(), jefeListo = J.mundos.find((m, n) => !J.E.jefes[n] && m.letras.every(J.rescatada));
    const finPend = !!J.E.jefes[4] && !J.E.final; // falta cruzar el puente de la A a la Z
    const rep = sig || jefeListo || finPend ? undefined : aRepasar();
    return { sig, jefeListo, finPend, rep, que: finPend ? 'comun:elige_puente' : jefeListo ? 'comun:elige_jefe' : sig ? 'comun:elige' : rep ? `${rep}:toca` : 'comun:elige_fin' };
  };
  /* ¿Toca calentar? Tras cada tres letras nuevas (esas tres y una de antes), si no espera un jefe o el puente, que ya son un repaso; y si no, la primera vez de cada día. */
  const calentar = espera => {
    const c = J.conocidas(); if (J.E.calentado && !J.E.calentadas) J.E.calentadas = c.length; // progreso de antes de llevar esta cuenta
    if (c.length < 3) return null;
    if (c.length - (J.E.calentadas || 0) >= 3 && !espera) { const u = c.slice(-3), ids = [...J.baraja(u), ...J.repaso(1, c.filter(x => !u.includes(x)))]; return { n: ids.length, ids }; }
    if (J.E.calentado === J.hoy()) return null;
    const v = c.filter(id => J.ficha(id).vence <= Date.now()).length; return { n: v > 8 ? 6 : v > 4 ? 5 : 4 };
  };
  const entra = (b, finPend) => (b.dataset.jefe ? finPend && b.dataset.jefe === '4' ? J.ir('final') : J.ir('jefe', { n: +b.dataset.jefe }) : J.ir('leccion', { id: b.dataset.id }));

  /* ============ Mapa ============ */
  P.mapa = async (p, { recien } = {}) => {
    if (J.E.debe.startsWith('nace:')) { const id = J.E.debe.slice(5); if (J.L[id]) { J.ir('nace', { id }); return; } J.E.debe = ''; J.guarda(); } // se fue con el huevo sin abrir
    const { sig, jefeListo, finPend, rep, que } = toca(), alto = J.vertical(); if (rep) J.preparaVoz(rep);
    J.barra({ repite: () => J.di(que) });
    p.el.classList.toggle('alto', alto);
    p.el.innerHTML = `<div class="tira">${J.mundos.map((m, n) => {
      const abierto = J.E.todo || n === 0 || J.E.jefes[n - 1], N = m.letras.length + 1;
      const pos = i => alto ? [50 + [-24, 22][(i + n) % 2] * (i === N - 1 ? 0.2 : 1), 17 + i * (72 / (N - 1))] : [8 + i * (84 / (N - 1)), 54 + Math.sin(i * 1.9 + n) * 15];
      const pts = [...Array(N)].map((_, i) => pos(i));
      const linea = alto ? pts.map(([x, y], i) => i ? `C${pts[i - 1][0]} ${(pts[i - 1][1] + y) / 2} ${x} ${(pts[i - 1][1] + y) / 2} ${x} ${y}` : `M50 ${n ? -2 : y - 4} Q50 ${y - 6} ${x} ${y}`).join(' ') + (n < 4 ? ` Q${pts.at(-1)[0]} 97 50 102` : '')
        : pts.map(([x, y], i) => i ? `C${(pts[i - 1][0] + x) / 2} ${pts[i - 1][1]} ${(pts[i - 1][0] + x) / 2} ${y} ${x} ${y}` : `M${n ? -3 : x} ${y} L${x} ${y}`).join(' ') + (n < 4 ? ` L103 ${pts.at(-1)[1]}` : '');
      return `<section class="zona ${abierto ? '' : 'cerrada'}" data-n="${n}" style="--n:${N}"><div class="paisaje"></div>
        <h2>${m.nombre}</h2><svg class="camino" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${linea}"/><path d="${linea}"/></svg>
        ${m.letras.map((id, i) => { const ya = J.rescatada(id), va = J.abierta(id), es = id === rep || id === sig && va; return `<button class="nodo ${ya ? 'ya' : va ? 'va' : 'no'} ${es ? 'es' : ''} ${pts[i][0] < 30 ? 'a-izq' : ''}" data-id="${id}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" aria-label="${J.t('Letra {0}', J.may(id))}${ya ? J.t(', rescatada') : va ? '' : J.t(', cerrada')}">
          <span class="fig">${ya ? J.dino(id) : J.huevo(id, Math.min(2, J.E.letras[id]?.paso || 0))}</span><span class="placa">${J.glifo(J.may(id), { grosor: 18 })}</span>${es ? `<span class="aqui">${J.heroe('quieto')}</span>` : ''}</button>`; }).join('')}
        <button class="nodo jefe-n ${finPend && n === 4 ? 'ya es' : J.E.jefes[n] ? 'ya' : J.jefeAbierto(n) ? 'va es' : 'no'}" data-jefe="${n}" style="left:${pts[N - 1][0]}%;top:${pts[N - 1][1]}%" aria-label="${J.t('Jefe Borrón')}"><span class="fig">${J.E.jefes[n] ? J.trofeo(n) : J.borron({ vida: 0.8, cara: 'burlon', disfraz: m.disfraz })}</span></button></section>`;
    }).join('')}</div>
    <button class="mayores-b" aria-label="${J.t('Zona de mayores')}">${J.ic.ajustes}</button><button class="niveles-b" aria-label="${J.t('Niveles')}">${J.ic.niveles}</button><nav class="menu">${[['album', 'sauropod', J.t('Mis dinos')], ['squishies', '', J.t('Squishies')], ['mundo', 'artist-palette', J.t('Mi mundo')], ['taller', 'crown', J.t('Taller')], ['recreo', 'soccer-ball', J.t('Recreo')], ['abc', 'open-book', J.t('ABC')]].map(([k, d, t]) => `<button data-ir="${k}">${d ? J.dibujo(d) : J.fotoSquishy(J.squishyNuevo || 'c')}<span>${t}</span></button>`).join('')}</nav>`;
    /* Quien toca dos veces seguidas la casa o «Seguir» da el segundo toque ya en el mapa, y ahí debajo están la zona de mayores y el menú: ese no cuenta. */
    const abre = performance.now(); p.al(p.el, 'click', e => { if (e.detail && performance.now() - abre < 600) e.stopPropagation(); }, { capture: true });
    p.al('.mayores-b', 'click', () => J.mayores()); p.al('.niveles-b', 'click', () => { J.fx.toque(); J.ir('niveles'); });
    const tira = p.el.querySelector('.tira');
    p.el.querySelectorAll('.zona').forEach((z, n) => {
      J.pintarEscena(z.querySelector('.paisaje'), n, { suelo: false, brillo: 0.15 });
      if (!J.tresd) J.baraja(J.adornos(n)).slice(0, 5).forEach((a, i) => J.n(`<i class="adorno" style="${alto ? `left:${(i + n) % 2 ? 6 : 68}%;top:${19 + i * 72 / J.mundos[n].letras.length}%` : `left:${6 + i * 20}%;bottom:${3 + (i % 2) * 5}%`}">${a}</i>`, z));
    });
    if (!J.tresd && !CSS.supports('content-visibility', 'auto')) { /* Safari hasta el 17 y Chrome hasta el 84: los mundos que no se ven también se movían, y gastaban */
      const ojo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lejos', !e.isIntersecting)), { root: tira, rootMargin: '20%' }); p.el.querySelectorAll('.zona').forEach(z => ojo.observe(z)); p.alCerrar(() => ojo.disconnect());
    }
    const meta = p.el.querySelector(finPend ? '[data-jefe="4"]' : jefeListo ? `[data-jefe="${jefeListo.n}"]` : `.nodo.es`) || p.el.querySelector('.zona:last-child .nodo'), guia = que === 'comun:elige_fin' ? p.el.querySelector('[data-ir=recreo]') : meta;
    const centra = suave => { const z = meta.parentElement, behavior = suave ? 'smooth' : 'auto'; tira.scrollTo(alto ? { top: z.offsetTop + meta.offsetTop - tira.clientHeight * 0.52, behavior } : { left: z.offsetLeft + meta.offsetLeft - tira.clientWidth / 2, behavior }); };
    p.al(window, 'resize', () => { if (J.vertical() !== alto) J.ir('mapa', { recien: true }); });
    centra(false);
    const nz = +meta.parentElement.dataset.n; J.musica(J.mundos[nz].id);
    p.al(tira, 'click', e => {
      const b = e.target.closest('.nodo'); if (!b) return;
      if (b.classList.contains('no')) { J.fx.mal(); J.anima(b, 'no-n', 500); J.di(jefeListo ? que : 'comun:bloqueada'); centra(true); return; }
      J.fx.turbo(); J.chispasEn(b, { n: 24 });
      p.despues(260, () => entra(b, finPend));
    });
    p.al('.menu', 'click', e => { const b = e.target.closest('button'); if (!b) return; J.fx.toque(); J.ir(b.dataset.ir); });
    const compra = Object.entries(J.tienda).some(([t, xs]) => xs.some(x => !J.E.tiene[t].includes(x.id) && x.precio <= J.E.rayitos)), bTaller = p.el.querySelector('[data-ir=taller]');
    bTaller.classList.toggle('nuevo', compra); p.el.querySelector('[data-ir=squishies]').classList.toggle('nuevo', !!J.squishyNuevo || (!J.E.vioSquishies && J.letras.some(l => J.tieneSquishy(l.id)))); // acaba de ganar uno, o ya tiene y nunca ha entrado: que vaya a verlos
    p.ayuda(() => { centra(true); J.di(que); J.señala(guia); }, 9000);

    /* Repaso corto con premio. */
    const cal = calentar(jefeListo || finPend); if (cal) { await p.espera(500); const saluda = J.nuevaVisita; J.nuevaVisita = false; J.ir('calentamiento', { ...cal, saluda }); return; } // el saludo del día, allí
    if (recien === undefined && J.nuevaVisita) {
      J.nuevaVisita = false;
      if (J.E.nombre && J.conocidas().length) await J.diNombre(J.t('¡Hola, {0}!', J.E.nombre));
      if (!await p.di(J.conocidas().length ? 'comun:hola2' : `comun:mundo${nz}`)) return;
    }
    if (recien === 'mundo' && nz) await p.di(`comun:mundo${nz}`);
    if (compra && !J.E.vioTaller && J.conocidas().length) { J.E.vioTaller = true; J.guarda(); J.señala(bTaller); if (!await p.di('comun:hay_compra')) return; }
    J.di(que);
  };

  /* ============ Niveles: todas las letras de un vistazo, en el orden en que se aprenden ============ */
  P.niveles = p => {
    const { sig, jefeListo, finPend, rep } = toca(); let k = 0;
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:niveles') });
    const estrellas = id => `<span class="estrellas">${[1, 2, 3].map(i => `<i class="${J.nivel(id) >= i ? 'si' : ''}">${J.dibujo('star')}</i>`).join('')}</span>`;
    p.el.innerHTML = `<div class="hoja"><h2>${J.t('Niveles <small>{0} de {1}</small>', J.conocidas().length, J.alfabeto.length)}</h2>${J.mundos.map((m, n) => `<section style="background:${J.escena[n].cielo}"><h3>${m.nombre}</h3><div class="rejilla">${m.letras.map(id => {
      const ya = J.rescatada(id), va = J.abierta(id), es = id === rep || id === sig && va, paso = J.E.letras[id]?.paso || 0; k++;
      return `<button class="nivel ${ya ? 'ya' : va ? 'va' : 'no'} ${es ? 'es' : ''}" data-id="${id}" aria-label="${J.t('Nivel {0}, letra {1}', k, J.may(id))}${ya ? J.t(', ganado') : va ? '' : J.t(', cerrado')}"><u>${k}</u><span class="letra-n">${J.glifo(J.may(id), { linea: true })}${J.glifo(J.min(id), { linea: true })}</span>${ya ? estrellas(id) : va ? `<span class="puntos">${[0, 1, 2, 3].map(i => `<i class="${i < paso ? 'si' : ''}"></i>`).join('')}</span>` : `<span class="llave">${J.ic.candado}</span>`}</button>`;
    }).join('')}<button class="nivel jefe-v ${finPend && n === 4 ? 'ya es' : J.E.jefes[n] ? 'ya' : J.jefeAbierto(n) ? 'va es' : 'no'}" data-jefe="${n}" aria-label="${J.t('Jefe Borrón')}">${J.E.jefes[n] ? J.trofeo(n) : J.borron({ vida: 0.8, cara: 'burlon', disfraz: m.disfraz })}</button></div></section>`).join('')}</div>`;
    const es = p.el.querySelector('.es'); es?.scrollIntoView({ block: 'center' });
    let ancho = innerWidth; p.al(window, 'resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; for (const t of [0, 450]) p.despues(t, () => es?.scrollIntoView({ block: 'center' })); }); // al girar, el nivel que toca sigue a la vista
    p.al('.hoja', 'click', e => {
      const b = e.target.closest('.nivel'); if (!b) return;
      if (b.classList.contains('no')) { J.fx.mal(); J.anima(b, 'no-n', 400); J.di(jefeListo ? 'comun:elige_jefe' : 'comun:bloqueada'); return; }
      J.fx.turbo(); J.chispasEn(b, { n: 24 }); p.despues(260, () => entra(b, finPend));
    });
    J.di('comun:niveles'); if (es) p.ayuda(() => { es.scrollIntoView({ block: 'center', behavior: 'smooth' }); J.señala(es); }, 7000);
  };

  /* ============ Código secreto: dos dibujos para seguir jugando en otro aparato ============ */
  const trasCodigo = () => J.ir('mapa');
  const cartaCodigo = w => `<div class="carta-c" data-w="${w}">${J.imagen(w)}<b>${J.palabras[w][0]}</b></div>`;
  P.codigo = async p => {
    J.barra({ rayitos: false });
    p.el.innerHTML = `<div class="rayos"></div><div class="codigo"><h2>${J.t('Tu código secreto')}</h2><div class="dos"></div><button class="otro" hidden>${J.t('Quiero otro')}</button></div>`;
    const dos = p.el.querySelector('.dos'), otro = p.el.querySelector('.otro'); let par;
    const saca = async () => {
      par = await J.codigoLibre(); if (!p.vivo) return;
      dos.innerHTML = par.map(cartaCodigo).join('<i>+</i>'); J.fx.regalo(); J.chispasEn(dos, { n: 30 });
      const di = () => J.di('comun:codigo', ...par.map(J.vozPalabra)); J.repite(di); di();
    };
    try { await saca(); } catch { trasCodigo(); return; } // sin conexión: se pide otro día
    if (!p.vivo) return;
    p.al(otro, 'click', () => { J.fx.voltea(); saca().catch(trasCodigo); });
    p.al(dos, 'click', e => { const c = e.target.closest('.carta-c'); if (c) { J.anima(c, 'late', 400); J.di(J.vozPalabra(c.dataset.w)); } });
    p.despues(1500, () => {
      otro.hidden = false; const b = J.n(boton('grande si', J.ic.si, J.t('¡Listo!')), p.el); p.ayuda(() => J.señala(b), 9000);
      p.al(b, 'click', async () => { b.disabled = true; try { if (await J.estrenaCodigo(J.hazCodigo(...par))) { J.fx.bien(); trasCodigo(); return; } await saca(); b.disabled = false; } catch { trasCodigo(); } });
    });
  };
  P.entrar = p => {
    J.barra({ salir: () => J.ir('titulo'), rayitos: false, repite: () => J.di('comun:pon_codigo') });
    p.el.innerHTML = `<div class="hoja entrar"><div class="dos"><div class="carta-c vacia"></div><i>+</i><div class="carta-c vacia"></div></div><p class="aviso" role="status">${J.t('Toca los dos dibujos de tu código.')}</p><div class="rejilla">${J.dibujosCodigo().map(w => `<button data-w="${w}">${J.imagen(w)}<b>${J.palabras[w][0]}</b></button>`).join('')}</div></div>`;
    const dos = p.el.querySelector('.dos'), aviso = p.el.querySelector('.aviso'); let par = [], ocupado = false;
    const pinta = () => { dos.innerHTML = [0, 1].map(i => par[i] ? cartaCodigo(par[i]) : '<div class="carta-c vacia"></div>').join('<i>+</i>'); };
    p.al(dos, 'click', e => { const c = e.target.closest('[data-w]'); if (c && !ocupado) { par = par.filter(w => w !== c.dataset.w); J.fx.toque(); pinta(); } });
    p.al('.rejilla', 'click', async e => {
      const b = e.target.closest('button'); if (!b || ocupado || par.includes(b.dataset.w)) return;
      par.push(b.dataset.w); J.fx.encaja(); pinta(); J.di(J.vozPalabra(b.dataset.w)); if (par.length < 2) return;
      ocupado = true; aviso.textContent = J.t('Buscando…');
      try {
        if (await J.usaCodigo(J.hazCodigo(...par))) { J.fx.fanfarria(); J.confeti(120); J.pintaRayitos(); await p.di(J.bien()); J.nuevaVisita = true; J.ir('mapa'); return; }
        aviso.textContent = J.t('No encuentro ese código. Prueba otra vez.'); J.di('comun:codigo_no');
      } catch { aviso.textContent = J.t('Hace falta internet para buscar el código.'); }
      J.fx.mal(); J.anima(dos, 'no-n', 500); ocupado = false; par = []; p.despues(900, pinta);
    });
    J.di('comun:pon_codigo');
  };

  /* ============ Lección: cuatro pruebas por letra, un premio tras cada una ============ */
  /* El tercer juego va por turno (la «a» estrena los squishies). El cuarto lo completa: si uno es de buscar la letra,
     el otro es de oír palabras o de juntar parejas, y nunca se repite. */
  const DOS = ['squishy', 'globos', 'popit', 'comilon', 'palabra'], BUSCA = ['globos', 'squishy', 'popit'];
  J.planDe = id => {
    const i = J.letras.findIndex(l => l.id === id), v = Math.floor(i / 5), dos = DOS[i % 5];
    const pal = J.armables([...J.conocidas(), id]).some(w => J.palabras[w][0].includes(J.min(id)));
    const tres = i >= 7 && i % 2 && pal ? 'arma' : { squishy: 'comilon', globos: 'parejas', popit: v % 2 ? 'parejas' : 'palabra', comilon: BUSCA[(v + 1) % 3], palabra: BUSCA[v % 3] }[dos];
    return ['aprende', 'carrera', tres === 'arma' && dos === 'palabra' ? 'parejas' : dos, tres];
  };
  const pasos = (n, ds, fin = '') => `<div class="pasos">${ds.map((d, i) => `<i class="${i < n ? 'si' : i === n ? 'va' : ''}">${J.dibujo(d)}</i>`).join('')}${fin}</div>`;
  const pasosHTML = (n, id) => pasos(n, ['pencil', 'rocket', 'star'], `<i class="${n > 3 ? 'si' : n === 3 ? 'va' : ''}">${J.huevo(id, Math.min(2, n))}</i>`);
  const tras = n => (J.mundos[n].letras.every(J.rescatada) && !J.E.jefes[n] ? 'jefe' : true); // cómo se vuelve al mapa tras nacer un dino
  P.leccion = async (p, { id }) => {
    const n = J.L[id].mundo, plan = J.planDe(id), salir = () => J.ir('mapa', { recien: true });
    J.musica(J.mundos[n].id);
    const fondo = J.n('<div class="paisaje"></div>', p.el); J.pintarEscena(fondo, n, { suelo: false, brillo: 0.2 });
    J.preparaVoz(id, 'comun');
    if (J.rescatada(id)) { /* ya es suya: repaso corto, dos juegos y dos regalos. El segundo la pregunta siempre de memoria. */
      for (const [k, juego] of ['carrera', J.uno(['comilon', 'palabra', 'parejas'])].entries()) {
        const ve = k => pasos(k, ['rocket', 'star', 'wrapped-gift']); J.barra({ salir, centro: ve(k), repite: () => {} });
        let q = p.hijo(); await J.juegos[juego](q, { id, repaso: true }); q.cerrar(); if (k) repasada = id + J.hoy();
        J.centro(ve(k + 1)); J.repite(null); q = p.hijo(); await J.premio(q, k ? 'pegatina' : 'rayitos', true); q.cerrar();
      }
      J.descansa(salir); return;
    }
    if (J.E.debe && !J.E.debe.startsWith('nace:')) { /* salió antes de abrir el último regalo: lo tiene esperando */
      J.barra({ salir }); const q = p.hijo(); await J.premio(q, J.E.debe); q.cerrar();
    }
    for (let k = J.ficha(id).paso; k < 4; k++) {
      J.barra({ salir, centro: pasosHTML(k, id), repite: () => {} });
      if (plan[k] === 'aprende') {
        let q = p.hijo(); await J.juegos.conoce(q, { id }); q.cerrar();
        q = p.hijo(); await J.juegos.traza(q, { id }); q.cerrar();
      } else { const q = p.hijo(); await J.juegos[plan[k]](q, { id }); q.cerrar(); }
      const regala = ['squishy:' + id, 'rayitos', 'pegatina', 'nace:' + id][k]; // la primera prueba trae su squishy; la última, su dino
      J.ficha(id).paso = k + 1; J.E.debe = regala; J.guarda();
      J.centro(pasosHTML(k + 1, id)); J.repite(null);
      const q = p.hijo(); await (k < 3 ? J.premio(q, regala) : J.nacimiento(q, id)); q.cerrar();
    }
    J.descansa(() => J.ir('mapa', { recien: tras(n) }));
  };
  /* El huevo que se quedó sin abrir: sale solo al volver al mapa, una vez. Salir de aquí, por donde sea, es dejarlo. */
  P.nace = async (p, { id }) => {
    const n = J.L[id].mundo, sale = () => J.ir('mapa', { recien: tras(n) }); let ya = false; p.despues(600, () => { ya = true; }); J.barra({ salir: () => ya && sale() }); /* si tocó la casa dos veces seguidas, el huevo no se va con ella */ J.musica(J.mundos[n].id);
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), n, { suelo: false, brillo: 0.2 }); p.alCerrar(() => abierto(id));
    J.preparaVoz(id, 'comun'); await J.nacimiento(p.hijo(), id); sale();
  };
  const abierto = id => { if (J.E.debe === 'nace:' + id) { J.E.debe = ''; J.guarda(); } };

  /* ---- Regalo: se abre tocando ---- */
  J.premio = async (p, tipo, aparte) => { // aparte: no es el de una lección, así que el que quedó sin abrir sigue esperando
    p.el.classList.add('premio');
    p.el.innerHTML = `<div class="rayos"></div><button class="caja" aria-label="${J.t('Regalo')}">${J.regalo(0)}</button><div class="dentro"></div><div class="rapi-lado">${J.heroe('fiesta')}</div>`;
    const caja = p.el.querySelector('.caja'), dentro = p.el.querySelector('.dentro');
    J.fx.regalo(); J.di('comun:regalo'); p.ayuda(() => { J.di('comun:regalo'); J.señala(caja); }, 4500);
    let n = 0;
    await new Promise(ok => p.al(caja, 'pointerdown', () => {
      if (n >= 3) return; n++; J.fx.huevo(); J.anima(caja, 'tiembla', 350); J.chispasEn(caja, { n: 12 });
      if (n === 2) caja.innerHTML = J.regalo(1);
      if (n === 3) ok();
    }));
    if (!aparte) J.E.debe = ''; p.ayuda(null); let ms = 700; /* «Seguir» sale enseguida, con la voz aún sonando */ caja.innerHTML = J.regalo(2); caja.classList.add('abierta'); J.fx.fanfarria(); J.confeti(110);
    const sq = tipo.startsWith('squishy:') ? tipo.slice(8) : '';
    if (J.squishies[sq]) { /* sale botando de la caja, cae en su sitio y ya se puede apachurrar */
      caja.classList.add('se-va'); dentro.classList.add('con-squishy'); J.squishyNuevo = sq;
      dentro.innerHTML = `<button class="mimo sq-bota" aria-label="${J.t('Squishy: {0}', J.palabras[J.squishies[sq]][0])}">${J.squishy(sq)}</button>`; const m = dentro.firstElementChild, pon = () => { const w = caja.offsetWidth, k = J.tresd ? 1.2 : 1; m.style.cssText = `left:${caja.offsetLeft - w * (k - 1) / 2}px;top:${caja.offsetTop + w * (0.92 - 0.9275 * k)}px;width:${w * k}px`; }; // pisa donde pisaba la caja
      pon(); p.al(window, 'resize', pon); m.firstElementChild.dataset.z = 0;
      let suyo = false; const mano = J.apachurra(p, m, { alApretar: () => { suyo = true; }, alSoltar: () => J.chispasEn(m, { n: 6, vel: 300 }) });
      p.despues(2700, () => { if (!suyo) { J.señala(m); p.despues(450, () => { if (!suyo) mano.solo(); }); } }); // si no se le ocurre, la mano enseña que se apachurra
      [840, 1230, 1440].forEach((ms, i) => p.despues(ms, () => J.fx.squish(0.8 - i * 0.25))); J.vuelaRayitos(caja, 3); p.di(`${sq}:de_${J.squishies[sq]}`); ms = 1500;
    } else if (tipo === 'pegatina') {
      const x = J.nuevaPegatina(); dentro.innerHTML = `<div class="pega sale" ${J.f3('pega', x)}>${J.dibujo(x)}</div>`;
      J.vuelaRayitos(caja, 3); p.di('comun:pegatina');
    } else {
      const c = tipo === 'enorme' ? 40 : 15; dentro.innerHTML = `<div class="monton sale">${J.rayito()}<b>+${c}</b></div>`;
      J.vuelaRayitos(caja, 10); J.gana(c - 10); p.di('comun:rayitos');
    }
    await p.espera(ms); await siguiente(p);
  };
  const siguiente = (p, texto = J.t('Seguir')) => new Promise(ok => {
    const b = J.n(boton('grande si', J.ic.seguir, texto), p.el); J.repite(null);
    p.despues(350, () => J.toque(b, () => { J.fx.toque(); J.calla(); ok(); }, { signal: p.senal })); p.ayuda(() => J.señala(b), 5000);
  });

  /* ---- Nace el dino de la letra ---- */
  J.nacimiento = async (p, id) => {
    const l = J.L[id];
    p.el.classList.add('premio', 'nace');
    p.el.innerHTML = `<div class="rayos"></div><div class="nido"><div class="bebe"></div><button class="huevo-g" aria-label="${J.t('Huevo')}">${J.huevo(id, 0)}</button></div><h2 class="nombre-d"></h2>`;
    const h = p.el.querySelector('.huevo-g'), bebe = p.el.querySelector('.bebe');
    J.fx.regalo(); J.di(`${id}:rescate`, 'comun:huevo'); p.ayuda(() => { J.di('comun:huevo'); J.señala(h); }, 5000);
    const tiembla = () => { h.firstElementChild?.classList.add('huevo-tiembla'); }; tiembla();
    let n = 0;
    await new Promise(ok => p.al(h, 'pointerdown', () => { if (n >= 3) return; n++; J.fx.huevo(); J.anima(h, 'tiembla', 300); h.innerHTML = J.huevo(id, n); tiembla(); J.chispasEn(h, { n: 14, colores: ['#fff', '#ffe9a8', '#ffd23f'] }); if (n === 3) ok(); }));
    abierto(id); p.ayuda(null); h.classList.add('roto'); bebe.innerHTML = J.dino(id, { animado: true }); bebe.classList.add('sale'); bebe.firstElementChild.classList.add('dino-salta');
    p.el.querySelector('.nombre-d').innerHTML = l.dino.replace(new RegExp(l.min, 'i'), '<em>$&</em>');
    J.fx.fanfarria(); J.confeti(170); J.vuelaRayitos(bebe, 10); let dicho = false; p.di(`${id}:dino`, J.bien()).then(() => { dicho = true; });
    await p.espera(1500); p.al(bebe, 'click', () => { J.fx.salto(); J.anima(bebe, 'brinca', 500); if (dicho) J.di(`${id}:nombre`); }); /* quien sigue tocando el huevo ya roto no le corta el nombre al dino */
    await siguiente(p);
  };

  /* ============ Calentamiento: cada día y cada tres letras ============ */
  P.calentamiento = async (p, { n, ids, saluda } = {}) => {
    const hecho = () => { J.E.calentado = J.hoy(); J.E.calentadas = J.conocidas().length; J.guarda(); };
    J.barra({ salir: () => { hecho(); J.ir('mapa', { recien: true }); } }); J.musica(J.mundos[mundoActual()].id);
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), mundoActual(), { suelo: false, brillo: 0.2 });
    if (saluda && J.E.nombre) { await J.diNombre(J.t('¡Hola, {0}!', J.E.nombre)); if (!p.vivo) return; }
    let q = p.hijo(); await J.juegos.calienta(q, { n, ids, saluda }); q.cerrar(); hecho();
    q = p.hijo(); await J.premio(q, 'pegatina', true); q.cerrar(); J.ir('mapa', { recien: true });
  };

  /* ============ Jefe ============ */
  P.jefe = async (p, { n }) => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }) }); J.musica('jefe');
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), n, { suelo: false, brillo: 0 });
    let q = p.hijo(); await J.juegos.jefe(q, { n }); q.cerrar();
    const primera = !J.E.jefes[n]; J.E.jefes[n] = true; J.E.calentadas = J.conocidas().length; /* el jefe ya es un repaso */ J.guarda(); J.musica(J.mundos[n].id);
    q = p.hijo('etapa premio trofeo'); /* trofeo y una pieza nueva para Rapi */
    let regalo = null, pegas = [];
    if (primera) { const libres = Object.entries(J.tienda).flatMap(([t, a]) => a.filter(x => !J.E.tiene[t].includes(x.id)).map(x => [t, x])).sort((a, b) => b[1].precio - a[1].precio); if (libres[0]) { regalo = libres[0]; J.E.tiene[regalo[0]].push(regalo[1].id); J.E.puesto[regalo[0]] = regalo[1].id; J.gana(40); } else { J.gana(40); pegas = [0, 1, 2].map(() => J.nuevaPegatina()); } }
    q.el.innerHTML = `<div class="rayos"></div><div class="podio"><div class="copa sale">${J.trofeo(n)}</div><div class="rapi-p">${J.heroe('fiesta')}</div></div>${pegas.length ? `<div class="trio">${pegas.map(x => `<div class="pega" ${J.f3('pega', x)}>${J.dibujo(x)}</div>`).join('')}</div>` : ''}${regalo ? `<h2 class="nombre-d">${J.esc(regalo[1].nombre)}</h2>` : ''}`;
    J.fx.fanfarria(); J.confeti(200); q.di(J.bien(), regalo ? 'comun:estreno' : pegas.length ? 'comun:pegatina' : 'comun:bien7'); await q.espera(1500); await siguiente(q); q.cerrar();
    if (n === 4 && !J.E.final) J.ir('final'); else J.descansa(() => J.ir('mapa', { recien: 'mundo' }));
  };

  /* ============ Gran final: el puente de la A a la Z ============ */
  P.final = async p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }) });
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), 4, { suelo: false, brillo: 0.1 });
    let q = p.hijo(); await J.juegos.puente(q, { desde: 0, hasta: J.alfabeto.length, llega: Math.min(J.alfabeto.length - 2, J.E.puente), alPasar: i => { J.E.puente = i; J.guarda(); } }); q.cerrar();
    J.E.final = true; J.E.puente = 0; J.guarda();
    q = p.hijo('etapa premio fin');
    q.el.innerHTML = `<div class="rayos"></div><div class="coro" data-suyo>${J.alfabeto.map((x, i) => `<i style="--i:${i}">${J.dino(x)}</i>`).join('')}</div><div class="podio"><div class="rapi-p">${J.heroe('fiesta')}</div><div class="v-borron">${J.borron({ vida: 0, cara: 'feliz' })}</div></div>`;
    J.confeti(260); J.fx.fanfarria(); q.di('comun:final', 'comun:final_borron'); q.despues(4500, () => J.confeti(200)); await q.espera(3000); await siguiente(q); J.ir('mapa', { recien: true });
  };

  /* ============ Squishies ============ */
  /* La foto de su figura, también en dibujo. Si no llega, el dibujo de su palabra. */
  const FOTO = id => `3d/fotos/squishy-${J.archivoSq(id)}.webp`, SOMBRA = id => J.sinFotoSq?.includes(id) ? '3d/fotos/mochi1-rosa.webp' : FOTO(id); // sinFotoSq: letras en inglés cuyo squishy aún no está esculpido
  J.fotoSquishy = (id, { silueta = false } = {}) => silueta ? `<span class="squishy sil"><i style="-webkit-mask-image:url(${SOMBRA(id)});mask-image:url(${SOMBRA(id)})"></i><b>?</b></span>`
    : `<svg class="squishy" viewBox="0 0 200 200" aria-hidden="true"><image href="${FOTO(id)}" width="200" height="200" data-fija onerror="J.sinFoto(this,'${id}')"/></svg>`;
  J.sinFoto = async (im, id) => { im.onerror = null; im.removeAttribute('href'); im.setAttribute('href', J.tresd && await J.tres.foto('squishy', J.archivoSq(id)) || 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 38 38">${J.dibujos[J.palabras[J.squishies[id]][1]]}</svg>`)); };
  J.squishy = J.fotoSquishy;
  /* Mochi: un bichito sin nombre (forma 1..5, color de J.mochis) con una letra en la panza. */
  J.fotoMochi = (forma, color, letra) => `<svg class="squishy" viewBox="0 0 200 200" aria-hidden="true"><image href="3d/fotos/mochi${forma}-${color}.webp" width="200" height="200" data-fija onerror="this.outerHTML='<ellipse cx=100 cy=112 rx=84 ry=76 fill=${J.mochis[color].piel2} /><ellipse cx=100 cy=136 rx=58 ry=44 fill=${J.mochis[color].tripa} />'"/>${letra ? J.glifo(letra, { grosor: 20 }).replace('<svg ', `<svg x="48" y="96" width="104" height="80" style="--tinta:${J.mochis[color].letra}" `) : ''}</svg>`;
  J.mochi = J.fotoMochi;
  /* Apachurrar con uno o varios dedos. En la caja queda dataset.dedo = «x,y,fuerza» (−1..1, y hacia arriba) y dataset.dedos con todos, para la figura 3D;
     aquí la caja entera se estira, se tuerce y tiembla como gelatina, y dibujada además se aplasta. La fuerza crece mientras se aprieta y al arrastrar. */
  J.apachurra = (p, caja, { alApretar, alSoltar } = {}) => {
    const D = new Map(), s = [1, 0, 0, 1, 0, 0], v = [0, 0, 0, 0, 0, 0], cede = x => x / (1 + Math.abs(x)), blando = J.tresd ? [0.05, 0.07] : [0.17, 0.25]; let pesa = 0, anda = false, sono = 0, veces = 0;
    const lugar = e => { const r = caja.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; };
    const paso = dt => {
      const l = [...D.values()], m = [1, 0, 0, 1, 0, 0]; let f = 0;
      for (const d of l) { d.t += dt; d.f = Math.min(1, 0.45 + 0.4 * (1 - Math.exp(-d.t * 2.4)) + 0.3 * Math.hypot(d.x - d.x0, d.y - d.y0)); f = Math.max(f, d.f); m[4] += (d.x - d.x0) / l.length; m[5] += (d.y - d.y0) / l.length; }
      if (l.length) {
        const q = l.at(-1), dice = d => `${Math.max(-1, Math.min(1, d.x)).toFixed(2)},${Math.max(-1, Math.min(1, -d.y)).toFixed(2)},${d.f.toFixed(2)}`; caja.dataset.dedo = dice(q); caja.dataset.dedos = l.map(dice).join(';');
        let a = Math.atan2(m[5], m[4]), k = 1 + 0.3 * cede(Math.hypot(m[4], m[5])), g = 0; // un dedo: se estira hacia donde tira
        if (l.length > 1) { const [b, c] = l, u = [c.x - b.x, c.y - b.y], o = [c.x0 - b.x0, c.y0 - b.y0], w = Math.hypot(...o) || 1; a = Math.atan2(u[1], u[0]); k = Math.max(0.62, Math.min(1.42, 1 + ((Math.hypot(...u) || w) / w - 1) * 0.6)); g = a - Math.atan2(o[1], o[0]); g = 0.6 * Math.atan2(Math.sin(g), Math.cos(g)); a -= g; } // dos: pellizca, estira y tuerce
        const h = 1 / Math.pow(k, 0.7), x = Math.cos(a), y = Math.sin(a), A = k * x * x + h * y * y, B = (k - h) * x * y, C = k * y * y + h * x * x, X = Math.cos(g), Y = Math.sin(g);
        m[0] = X * A - Y * B; m[1] = Y * A + X * B; m[2] = X * B - Y * C; m[3] = Y * B + X * C; m[4] = 0.34 * cede(m[4]); m[5] = 0.3 * cede(m[5]);
      }
      pesa += (f - pesa) * Math.min(1, dt * (f > pesa ? 14 : 2.4)); const [K, R] = l.length ? [340, 27] : [190, 8.5]; let quieto = !l.length && pesa < 0.004;
      for (let i = 0; i < 6; i++) { v[i] += ((m[i] - s[i]) * K - v[i] * R) * dt; s[i] += v[i] * dt; if (Math.abs(v[i]) > 0.01 || Math.abs(m[i] - s[i]) > 0.002) quieto = false; }
      const c = caja.firstElementChild, W = caja.offsetWidth / 2, u = 1 + blando[0] * pesa, w = 1 - blando[1] * pesa; if (!c) return anda = false;
      c.style.transform = quieto ? '' : `matrix(${[s[0] * u, s[1] * u, s[2] * w, s[3] * w].map(n => n.toFixed(4)).join()},${(s[4] * W).toFixed(1)},${(s[5] * W).toFixed(1)})`; if (quieto) return anda = false;
    };
    const baja = (id, x, y) => { D.set(id, { x, y, x0: x, y0: y, t: 0, f: 0.45, r: 0 }); veces++; J.fx.squish(0.6); sono = performance.now(); if (!anda) { anda = true; p.cuadro(paso); } alApretar?.(veces); };
    const sube = id => { const d = D.get(id); if (!d) return; D.delete(id); if (!D.size) { delete caja.dataset.dedo; delete caja.dataset.dedos; } J.fx.despega(d.f); alSoltar?.(d, D.size); };
    p.al(caja, 'pointerdown', e => { if (e.button > 0 || D.size > 4) return; baja(e.pointerId, ...lugar(e)); });
    p.al(window, 'pointermove', e => { const d = D.get(e.pointerId); if (!d) return; const [x, y] = lugar(e); d.r += Math.hypot(x - d.x, y - d.y); d.x = x; d.y = y; if (d.r > 0.5 && performance.now() - sono > 210) { d.r = 0; sono = performance.now(); J.fx.squish(0.3); } });
    for (const ev of ['pointerup', 'pointercancel']) p.al(window, ev, e => sube(e.pointerId));
    const limpia = menos => [...D.keys()].forEach(id => { if (id !== menos) sube(id); }); // si el sistema se traga el final de un toque, que el dedo no se quede pegado
    p.al(window, 'pointerdown', e => { if (e.isPrimary) limpia(e.pointerId); }, { capture: true }); p.al(document, 'visibilitychange', () => { if (document.hidden) limpia(); });
    const solo = () => { if (D.size) return; baja('solo', 0.1, -0.1); p.despues(600, () => sube('solo')); }; p.al(caja, 'click', e => { if (e.detail === 0) solo(); }); // teclado y demostración
    return { solo, get dedos() { return D.size; } };
  };

  /* Mis squishies: la vitrina con todos y, delante, uno grande para apretar. */
  P.squishies = p => {
    const mios = J.alfabeto.filter(J.tieneSquishy), ult = [J.squishyNuevo, J.squishySel, ...J.letras.map(l => l.id).reverse()].find(x => x && J.tieneSquishy(x)); let id = '', turno = 0, hablo = 0; J.squishyNuevo = ''; if (!J.E.vioSquishies) { J.E.vioSquishies = true; J.guarda(); }
    const di = () => { if (id) { hablo = performance.now(); J.di(`${id}:de_${J.squishies[id]}`); } };
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: ult && di });
    p.el.innerHTML = `<div class="mimos"><div class="escaparate"><div class="letras-s"></div><button class="mimo"></button><button class="palabra-s"></button></div>
      <div class="vitrina" data-suyo><h2>${J.t('Mis squishies <small>{0} de {1}</small>', mios.length, J.alfabeto.length)}</h2><div class="baldas">${J.alfabeto.map((x, i) => { const ya = J.tieneSquishy(x); return `<button class="sq ${ya ? 'ya' : 'aun'} ${ya && J.nivel(x) === 3 ? 'oro' : ''}" data-id="${x}" style="--c:${J.COLOR[i % 6]};--i:${i % 7}" aria-label="${J.may(x)}: ${ya ? J.palabras[J.squishies[x]][0] : J.t('squishy por descubrir')}">${J.fotoSquishy(x, { silueta: !ya })}<b class="etiq">${J.glifo(J.may(x), { grosor: 18 })}</b></button>`; }).join('')}</div></div></div>`;
    const caja = p.el.querySelector('.mimo'), baldas = p.el.querySelector('.baldas'), pal = p.el.querySelector('.palabra-s'), let2 = p.el.querySelector('.letras-s');
    const mano = J.apachurra(p, caja, { alApretar: n => { if (n % 7 === 0 && performance.now() - hablo > 9000 && !J.hablando()) di(); }, alSoltar: () => { if (!J.tresd) J.chispasEn(caja, { n: 5, forma: 'c', colores: ['#ff9ecb', '#ffd1e6', '#c9b2ff', '#fff'], vel: 260 }); } });
    const elige = async (x, habla = true) => {
      const yo = ++turno; p.el.querySelectorAll('.sq').forEach(b => b.classList.toggle('sel', b.dataset.id === x)); id = J.squishySel = x;
      const trae = J.tresd && J.tres.M.tipos.squishy?.trae?.(J.archivoSq(x)); if (trae && !trae.hecho) await Promise.race([trae, new Promise(ok => setTimeout(ok, 900))]).catch(() => {}); if (!p.vivo || yo !== turno) return;
      const w = J.squishies[x]; caja.innerHTML = J.squishy(x); caja.setAttribute('aria-label', J.t('Apachurrar: {0}', J.palabras[w][0])); caja.classList.toggle('oro', J.nivel(x) === 3); pal.innerHTML = J.palabraHTML(w, x); let2.dataset.l = J.may(x) + J.min(x); let2.innerHTML = J.glifo(J.may(x), { linea: true }) + J.glifo(J.min(x), { linea: true });
      J.anima(caja, 'sq-llega', 900); p.despues(430, () => J.fx.squish(0.5)); if (habla) di();
    };
    p.al(baldas, 'click', e => { const b = e.target.closest('.sq'); if (!b) return; const x = b.dataset.id; if (b.classList.contains('aun')) { J.fx.toque(); J.anima(b, 'no-n', 400); J.di(`${x}:nombre`); return; } J.fx.salto(); J.anima(b, 'brinca', 500); elige(x); });
    p.al(let2, 'click', () => { if (id) { J.anima(let2, 'late', 400); J.di(`${id}:nombre`, `${id}:suena`); } });
    p.al(pal, 'click', () => { J.fx.toque(); J.anima(pal, 'late', 400); if (id) J.di(J.vozPalabra(J.squishies[id])); });
    const rellena = () => { baldas.querySelectorAll('.resto').forEach(e => e.remove()); const n = getComputedStyle(baldas).gridTemplateColumns.split(' ').length; for (let i = J.alfabeto.length % n; i && i < n; i++) J.n('<i class="sq resto"></i>', baldas); }; rellena(); p.al(window, 'resize', rellena); // que la última tabla llegue hasta el borde
    if (ult) { elige(ult); const b = p.el.querySelector('.sq.sel'); baldas.scrollTop = b.offsetTop - baldas.clientHeight / 2 + b.offsetHeight / 2; } else { caja.innerHTML = J.squishy('a', { silueta: true }); caja.classList.add('vacia'); pal.hidden = true; J.di('a:nombre'); }
    p.ayuda(() => { if (ult) mano.solo(); J.señala(ult ? caja : document.querySelector('#b-casa')); }, 9000); // sin ninguno todavía, lo que toca es volver a jugar
  };

  /* ============ Mis dinos ============ */
  P.album = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:album') });
    const c = J.conocidas();
    p.el.innerHTML = `<div class="hoja"><h2>${J.t('Mis dinos <small>{0} de {1}</small>', c.length, J.alfabeto.length)}</h2><div class="rejilla dinos">${J.alfabeto.map(id => { const ya = c.includes(id); return `<button class="${ya ? 'ya' : ''}" data-id="${id}" aria-label="${ya ? J.L[id].dino : J.t('Dino por descubrir')}">${J.dino(id, ya ? {} : { silueta: true })}<b>${ya ? J.L[id].dino.replace(new RegExp(J.min(id), 'i'), '<em>$&</em>') : J.may(id)}</b></button>`; }).join('')}</div></div>`;
    J.di('comun:album');
    p.al('.rejilla', 'click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; if (b.classList.contains('ya')) { J.fx.salto(); J.anima(b, 'brinca', 500); J.chispasEn(b, { n: 10 }); J.di(`${id}:nombre`, `${id}:de_${J.uno(J.L[id].palabras)}`); } else { J.fx.toque(); J.anima(b, 'no-n', 400); J.di(`${id}:nombre`); } });
  };

  /* ============ ABC: escuchar cualquier letra, o el abecedario entero de corrido ============ */
  const PARAR = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="3.8"/></svg>';
  P.abc = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => {} });
    p.el.innerHTML = `<div class="hoja"><div class="visor"><div class="grande-l"></div>${boton('si corrido', '', '')}<div class="fotos"></div></div><div class="rejilla letras">${J.alfabeto.map((id, i) => `<button class="${J.rescatada(id) ? 'ya' : ''}" data-id="${id}" style="--c:${J.COLOR[i % 6]}" aria-label="${J.may(id)}">${J.glifo(J.may(id), { grosor: 18 })}</button>`).join('')}</div></div>`;
    const visor = p.el.querySelector('.visor'), bs = [...p.el.querySelectorAll('.letras button')], corrido = p.el.querySelector('.corrido'); let turno = 0, va = false;
    const enciende = id => { bs.forEach(b => b.classList.toggle('sel', b.dataset.id === id)); visor.querySelector('.grande-l').innerHTML = J.glifo(J.may(id), { linea: true }) + J.glifo(J.min(id), { linea: true }); };
    const pon = si => { va = si; turno++; visor.classList.toggle('va', si); corrido.innerHTML = `${si ? PARAR : J.ic.jugar}<span>${si ? J.t('Parar') : J.t('Todo seguido')}</span>`; corrido.setAttribute('aria-label', si ? J.t('Parar') : J.t('Oír todo el abecedario')); };
    const ver = (id, habla = true) => {
      pon(false); enciende(id); const di = () => J.di(`${id}:nombre`, `${id}:suena`);
      visor.querySelector('.fotos').innerHTML = J.L[id].palabras.slice(0, 3).map(w => `<button data-w="${w}">${J.imagen(w)}<b style="--n:${J.palabras[w][0].length}">${J.palabraHTML(w, id)}</b></button>`).join('');
      J.repite(di); if (habla) di();
      visor.querySelector('.fotos').onclick = e => { const b = e.target.closest('button'); if (b) { J.anima(b, 'late', 500); J.di(`${id}:de_${b.dataset.w}`); } };
    };
    /* De la A a la Z, a compás: 800 ms por letra (o lo que dure su voz) y un respiro tras unas pocas, para que las repita. Las voces van todas en un archivo pequeño;
       si no está, las de cada letra, pidiendo tres por delante. Se para en cuanto habla otra cosa. */
    const recita = async () => {
      pon(true); J.calla(); const yo = turno, voz = J.E.voz + '/nombres', llega = (...l) => Promise.race([J.preparaVoz(...l), p.espera(6000)]); let id = 'a'; J.repite(() => ver(id));
      await llega('nombres'); const juntas = !!J.audio[voz];
      for (const [i, b] of bs.entries()) {
        if (!juntas) { J.preparaVoz(...J.alfabeto.slice(i + 1, i + 4)); await llega(J.alfabeto[i]); }
        if (yo !== turno) return; id = b.dataset.id; enciende(id); J.anima(b, 'brinca', 500); b.scrollIntoView({ block: 'nearest', behavior: J.quieto ? 'auto' : 'smooth' });
        const [dicha] = await Promise.all([p.di(juntas ? `nombres:${id}` : `${id}:nombre`), p.espera(800)]);
        if (dicha && (J.idioma === 'en' ? 'gpv' : 'gnt').includes(id)) await p.espera(1200);
        if (yo !== turno) return; if (!dicha) { ver(id, false); return; }
      }
      ver(id, false); J.fx.fanfarria(); J.confeti(170);
    };
    ver('a', false); J.di('comun:abc'); J.preparaVoz('nombres');
    p.al('.letras', 'click', e => { const b = e.target.closest('button'); if (b) { J.fx.toque(); J.anima(b, 'late', 400); ver(b.dataset.id); } });
    let hace = -1e3; p.al(corrido, 'click', () => { const t = performance.now(); if (t - hace < 500) return; hace = t; /* dos toques seguidos son uno: si no, empezaba y se paraba */ J.fx.toque(); if (!va) { recita(); return; } J.calla(); ver(bs.find(b => b.matches('.sel')).dataset.id, false); });
  };

  /* ============ Taller ============ */
  P.taller = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:taller') });
    /* cada pestaña, con su dibujo: quien juega aún no lee */ const TABS = [['casco', J.t('Cascos'), J.dibujo('crown')], ['color', J.t('Colores'), J.dibujo('artist-palette')], ['patines', J.t('Patines'), J.tresd ? J.prenda('patines', 'amarillo') : J.patin('amarillo')], ['estela', J.t('Estelas'), J.estela('estrellas')]]; let tab = 'casco';
    p.el.innerHTML = `<div class="taller"><div class="modelo"><div class="rapi-t" data-suyo></div><div class="estela-t"></div></div>${botonPersonajes()}<div class="estante"><div class="tabs">${TABS.map(([k, t, d]) => `<button data-t="${k}">${d}<span>${t}</span></button>`).join('')}</div><div class="rejilla cosas-t"></div></div></div>`;
    const modelo = p.el.querySelector('.rapi-t'), est = p.el.querySelector('.cosas-t');
    const pinta = pose => {
      modelo.innerHTML = J.heroe(pose || 'quieto'); p.el.querySelector('.estela-t').innerHTML = J.estela(J.E.puesto.estela).repeat(3);
      p.el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('sel', b.dataset.t === tab));
      est.innerHTML = J.tienda[tab].map(x => { const tiene = J.E.tiene[tab].includes(x.id), puesto = J.E.puesto[tab] === x.id, nombre = x.id === 'coral' && quien().id !== 'rapi' ? J.t('Su color') : x.nombre; return `<button data-x="${x.id}" class="${puesto ? 'sel' : ''} ${tiene ? 'ya' : J.E.rayitos >= x.precio ? 'puede' : 'caro'}" aria-label="${nombre}">${J.prenda(tab, x.id)}<b>${nombre}</b><span class="precio">${puesto ? J.ic.si : tiene ? J.t('Ponérmelo') : J.rayito() + x.precio}</span></button>`; }).join('');
    };
    pinta(); J.di('comun:taller'); p.al('.quien-b', 'click', () => { J.fx.toque(); J.ir('elige', { de: 'taller' }); });
    p.al('.tabs', 'click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; J.fx.toque(); pinta(); } });
    p.al(est, 'click', e => {
      const b = e.target.closest('button'); if (!b) return; const x = J.tienda[tab].find(q => q.id === b.dataset.x), tiene = J.E.tiene[tab].includes(x.id);
      if (!tiene && J.E.rayitos < x.precio) { J.fx.mal(); J.anima(b, 'no-n', 400); J.di('comun:faltan'); return; }
      if (!tiene) { J.E.tiene[tab].push(x.id); J.gana(-x.precio); J.fx.compra(); J.confeti(70); }
      J.E.puesto[tab] = x.id; J.guarda(); J.fx.bien(); pinta('fiesta'); J.di(tiene ? '' : 'comun:estreno'); p.despues(1800, () => { modelo.innerHTML = J.heroe('quieto'); });
    });
    p.al(modelo, 'click', () => { J.fx.salto(); J.anima(modelo, 'brinca', 500); });
  };

  /* ============ Mi mundo: escena libre con pegatinas ============ */
  P.mundo = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:mimundo') });
    p.el.innerHTML = `<div class="paisaje"></div><div class="tablero" data-vivo></div><div class="fondos">${J.mundos.map((m, n) => J.E.todo || !n || J.E.jefes[n - 1] ? `<button data-n="${n}" style="background:${J.escena[n].cielo}" aria-label="${m.nombre}"></button>` : '').join('')}</div><div class="cajon"></div>`;
    const tab = p.el.querySelector('.tablero'), cajon = p.el.querySelector('.cajon'), paisaje = p.el.querySelector('.paisaje');
    const fondo = () => { paisaje.innerHTML = ''; J.pintarEscena(paisaje, J.E.fondoMundo, { suelo: true, viva: true }); }; fondo();
    const esS = k => k.startsWith('squishy:'), figura = k => k.startsWith('dino:') ? J.dino(k.slice(5)) : esS(k) ? J.squishy(k.slice(8)) : J.dibujo(k);
    const pintaCajon = () => {
      const usadas = {}; J.E.mundo.forEach(o => { usadas[o.k] = (usadas[o.k] || 0) + 1; });
      const todo = [...J.alfabeto.filter(J.tieneSquishy).map(id => ['squishy:' + id, 1]), ...Object.entries(J.E.pegatinas), ...J.conocidas().map(id => ['dino:' + id, 1])].filter(([k, c]) => c > (usadas[k] || 0));
      cajon.innerHTML = todo.map(([k, c]) => `<div class="pega" data-k="${k}">${figura(k)}${c - (usadas[k] || 0) > 1 ? `<b>${c - (usadas[k] || 0)}</b>` : ''}</div>`).join('') || (J.E.mundo.length ? '' : `<p>${J.t('Gana pegatinas jugando y pégalas aquí.')}</p>`);
    };
    const pintaTab = () => { tab.innerHTML = J.E.mundo.map((o, i) => `<div class="pegada${esS(o.k) ? ' blanda' : ''}" ${o.k.includes(':') ? '' : J.f3('pega', o.k)} data-i="${i}" style="left:${o.x * 100}%;top:${o.y * 100}%">${figura(o.k)}</div>`).join(''); };
    pintaCajon(); pintaTab(); J.di('comun:mimundo');
    p.al('.fondos', 'click', e => { const b = e.target.closest('button'); if (b) { J.E.fondoMundo = +b.dataset.n; J.guarda(); J.fx.toque(); fondo(); } });
    let a = null; /* arrastre en curso */
    p.al(p.el, 'pointerdown', e => {
      const d = e.target.closest('.cajon .pega, .pegada'); if (!d || a) return;
      a = { d, k: d.dataset.k, i: d.dataset.i, x0: e.clientX, y0: e.clientY, fuera: d.classList.contains('pegada'), id: e.pointerId };
      if (a.fuera) { a.k = J.E.mundo[a.i].k; e.preventDefault(); if (esS(a.k)) hunde(a, e); else levanta(e); }
    });
    /* un squishy se aplasta mientras se aprieta sin mover; si se arrastra, se levanta como las demás */
    const hunde = (yo, e) => { const r = yo.d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; let f = 0.55; J.fx.squish(0.7); p.cuadro(dt => { if (a !== yo || yo.f) return delete yo.d.dataset.dedo && false; f = Math.min(1, f + dt); yo.d.dataset.dedo = `${x.toFixed(2)},${y.toFixed(2)},${f.toFixed(2)}`; }); };
    const levanta = e => { a.f = J.n(`<div class="arrastra">${figura(a.k)}</div>`, document.body); a.d.style.opacity = 0.25; mueve(e); J.fx.toque(); };
    const mueve = e => { a.f.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`; };
    p.al(document, 'pointermove', e => {
      if (!a || e.pointerId !== a.id) return;
      if (!a.f && a.fuera) { if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > 12) levanta(e); return; }
      if (!a.f) { /* hacia arriba, aunque sea en diagonal, saca la pegatina; de lado desliza el cajón */
        if (a.y0 - e.clientY > 14) levanta(e); else if (a.des || Math.abs(e.clientX - a.x0) > 10) { a.des = true; cajon.scrollLeft -= e.clientX - (a.xu ?? a.x0); }
        a.xu = e.clientX; return;
      }
      mueve(e);
    });
    const suelta = e => {
      if (!a || e.pointerId !== a.id) return; const b = a; a = null;
      if (!b.f && b.fuera) { J.fx.despega(0.8); if (e.type === 'pointerup' && !J.hablando()) J.di(`${b.k.slice(8)}:de_${J.squishies[b.k.slice(8)]}`); return; }
      if (!b.f) { if (e.type === 'pointerup' && !b.fuera && !b.des && Math.hypot(e.clientX - b.x0, e.clientY - b.y0) < 10) { J.E.mundo.push({ k: b.k, x: 0.25 + Math.random() * 0.5, y: 0.35 + Math.random() * 0.3 }); J.fx.encaja(); J.guarda(); pintaTab(); pintaCajon(); } return; }
      b.f.remove(); const r = tab.getBoundingClientRect(), dentro = e.type === 'pointerup' && e.clientY < cajon.getBoundingClientRect().top;
      const quieta = b.fuera && Math.hypot(e.clientX - b.x0, e.clientY - b.y0) < 8;
      if (b.fuera && !quieta) J.E.mundo.splice(b.i, 1);
      if (dentro && !quieta) { J.E.mundo.push({ k: b.k, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); J.fx.encaja(); J.chispas(e.clientX, e.clientY, { n: 10 }); }
      J.guarda(); pintaTab(); pintaCajon();
      if (quieta) { const n = tab.children[b.i]; J.anima(n, 'brinca', 500); J.fx.salto(); if (b.k.startsWith('dino:')) J.di(`${b.k.slice(5)}:nombre`); }
    };
    p.al(document, 'pointerup', suelta); p.al(document, 'pointercancel', suelta);
    p.alCerrar(() => a?.f?.remove());
  };

  /* ============ Recreo: juegos sueltos con las letras que toca repasar ============ */
  P.recreo = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:recreo') });
    const c = J.conocidas(), n = c.length;
    const JUEGOS = [['squishy', J.t('Squishies'), () => J.fotoMochi(1, 'rosa', J.may(c.at(-1) || 'a')), 1], ['popit', J.t('Pop pop'), () => J.fotoPopit(), 1], ['carrera', J.t('Carrera'), 'rocket', 1], ['globos', J.t('Globos'), 'balloon', 1], ['traza', J.t('Escribir'), 'pencil', 1], ['comilon', J.t('Dino comilón'), 't-rex', 2], ['parejas', J.t('Parejas'), 'game-die', 3], ['palabra', J.t('Letra perdida'), 'open-book', 4], ['arma', J.t('Armar palabras'), 'package', J.idioma === 'en' ? 7 : 8], ['puente', J.t('Puente ABC'), 'locomotive', 10]];
    p.el.innerHTML = `<div class="hoja"><h2>${J.t('Recreo')}</h2><div class="rejilla juegos">${JUEGOS.map(([k, t, d, min]) => { const va = n >= min || J.E.todo; return `<button data-j="${k}" class="${va ? 'ya' : 'no'}">${d.call ? d() : J.dibujo(d)}<b>${t}</b>${va ? '' : `<span class="falta">${J.ic.candado}${min} ${min === 1 ? J.t('letra') : J.t('letras')}</span>`}</button>`; }).join('')}</div></div>`;
    J.di('comun:recreo');
    p.al('.rejilla', 'click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('no')) { J.fx.mal(); J.anima(b, 'no-n', 400); J.di('comun:bloqueada'); return; } J.fx.turbo(); J.ir('suelto', { juego: b.dataset.j }); });
  };
  P.suelto = async (p, { juego }) => {
    const ids = J.conocidas(); let letras; // la carrera larga: ocho puertas, cada una con su letra
    if (juego === 'carrera' && ids.length >= 5) { letras = J.repaso(8, ids); while (letras.length < 8) letras.push(...J.baraja(ids).filter((x, i) => i || x !== letras.at(-1))); letras.length = 8; }
    const id = letras?.[0] || J.repaso(1, ids.length ? ids : ['a'])[0], n = J.L[id].mundo;
    J.barra({ salir: () => J.ir('recreo'), repite: () => {} }); J.musica(J.mundos[n].id);
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), n, { suelo: false, brillo: 0.2 });
    const sabe = ([a, b]) => J.alfabeto.slice(a, b).filter(x => ids.includes(x)).length, trozos = J.baraja([[0, 9], [9, 18], [18, J.alfabeto.length]]).sort((a, b) => sabe(b) - sabe(a)), trozo = J.uno([trozos[0], ...trozos.slice(1).filter(x => sabe(x) >= 5)]);
    let q = p.hijo(); await J.juegos[juego](q, juego === 'puente' ? { desde: trozo[0], hasta: trozo[1] } : { id, letras, repaso: true }); q.cerrar();
    q = p.hijo(); await J.premio(q, Math.random() < 0.5 ? 'pegatina' : 'rayitos', true); q.cerrar();
    J.descansa(() => J.ir('recreo'));
  };

  /* ============ Descanso: se propone al acabar una prueba, sin cortar el juego ============ */
  let rato = 0;
  let dia = J.hoy();
  document.addEventListener('visibilitychange', () => { /* otro día con la página abierta: empieza de nuevo por la portada */
    if (document.hidden || dia === J.hoy()) return;
    dia = J.hoy(); rato = 0; if (J.dondeEstoy === 'mapa') J.ir('titulo');
  });
  setInterval(() => {
    if (J.enPausa() || !J.dondeEstoy || J.dondeEstoy === 'titulo') return;
    rato += 5; const h = J.hoy(); J.E.tiempo[h] = (J.E.tiempo[h] || 0) + 5;
    const ds = Object.keys(J.E.tiempo).sort(); while (ds.length > 30) delete J.E.tiempo[ds.shift()];
    if (rato % 30 === 0) J.guarda();
  }, 5000);
  J.descansa = seguir => { if (J.E.descanso && rato >= J.E.descanso * 60) { rato = 0; J.ir('descanso', { seguir }); } else seguir(); };
  P.descanso = async (p, { seguir }) => {
    J.barra({ rayitos: false });
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), 4, { suelo: true });
    J.n(`<div class="siesta"><div>${J.heroe('dormir')}</div><div class="dos">${boton('grande si', J.ic.si, J.t('Descansar'))}${boton('mas', J.ic.seguir, J.t('Una más'))}</div></div>`, p.el);
    const [a, b] = p.el.querySelectorAll('.btn');
    p.al(a, 'click', async () => { J.fx.bien(); await p.di('comun:adios'); J.ir('titulo'); }); p.al(b, 'click', () => { J.fx.toque(); seguir(); });
    J.di('comun:descanso' + (J.E.puesto.personaje === 'rapi' ? '' : '2'));
  };

  /* ============ Zona de mayores ============ */
  J.mayores = () => {
    const d = document.querySelector('#mayores'); J.calla();
    const a = 6 + Math.floor(Math.random() * 4), b = 5 + Math.floor(Math.random() * 5), bien = a * b;
    const ops = J.baraja([bien, bien + a, bien - b, bien + 10 - (bien % 3)].filter((x, i, s) => s.indexOf(x) === i));
    d.innerHTML = `<div class="puerta"><h2 tabindex="-1" autofocus>${J.t('Zona de mayores')}</h2><p>${J.t('¿Cuánto es {0} × {1}?', a, b)}</p><div class="cuentas">${ops.map(x => `<button data-v="${x}">${x}</button>`).join('')}</div><button class="cierra">${J.t('Volver al juego')}</button></div>`;
    d.showModal();
    d.onclick = e => { const v = e.target.dataset?.v; if (v) { if (+v === bien) panel(d); else d.close(); } if (e.target.closest('.cierra')) d.close(); };
  };
  const panel = d => {
    const min = s => Math.round(s / 60), hoy = J.E.tiempo[J.hoy()] || 0, dias = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return [x, J.E.tiempo[J.hoy(x)] || 0]; });
    const max = Math.max(600, ...dias.map(x => x[1])), c = J.conocidas(), NIV = [J.t('Sin empezar'), J.t('Empezando'), J.t('La reconoce'), J.t('La domina')];
    const dudas = J.letras.flatMap(l => Object.entries(J.E.letras[l.id]?.conf || {}).map(([o, n]) => [n, l.id, o])).filter(x => x[0] >= 2).sort((x, y) => y[0] - x[0]).slice(0, 4);
    d.innerHTML = `<div class="panel"><header><h2>${J.t('Zona de mayores')}</h2><button class="cierra">${J.t('Volver al juego')}</button></header>
      <section><h3>${J.t('Cómo va')}</h3><p>${J.t('Ha rescatado <b>{0} de {1}</b> letras y domina <b>{2}</b>. Hoy ha jugado <b>{3} min</b>.', c.length, J.alfabeto.length, J.letras.filter(l => J.nivel(l.id) === 3).length, min(hoy))}</p>
        <div class="niveles">${J.alfabeto.map(id => `<span data-n="${J.nivel(id)}" title="${J.may(id)}: ${NIV[J.nivel(id)]}">${J.may(id)}</span>`).join('')}</div>
        <p class="leyenda">${NIV.map((t, i) => `<i><span data-n="${i}"></span>${t}</i>`).join(' ')}</p>
        <p class="nota">${J.t('Para dominar una letra tiene que acertarla de memoria en tres días distintos.')}</p>
        <p>${dudas.length ? J.t('Letras que confunde: {0}. Búsquenlas juntos en un cuento o en un cartel.', dudas.map(([, x, o]) => J.t('<b>{0}</b> con <b>{1}</b>', J.may(x), J.may(o))).join(', ')) : J.t('Todavía no hay letras que confunda a menudo.')}</p>
        <div class="dias">${dias.map(([x, s]) => `<div><i style="height:${Math.round(s / max * 100)}%"></i><b>${min(s)}</b><span>${x.toLocaleDateString(J.idioma === 'en' ? 'en-US' : 'es', { weekday: 'short' })}</span></div>`).join('')}</div><p class="nota">${J.t('Minutos de juego en los últimos siete días.')}</p></section>
      <section><h3>${J.t('Ajustes')}</h3>
        <label>${J.t('Nombre del niño')} <input id="aj-nombre" maxlength="20" autocomplete="off" value="${J.esc(J.E.nombre)}" placeholder="${J.t('Aparece en la portada')}"></label>
        
        <label>${J.t('Música')} <select id="aj-musica"><option value="2">${J.t('Normal')}</option><option value="1">${J.t('Bajita')}</option><option value="0">${J.t('Apagada')}</option></select></label>
        <label>${J.t('Proponer un descanso')} <select id="aj-descanso"><option value="10">${J.t('A los 10 minutos')}</option><option value="15">${J.t('A los 15 minutos')}</option><option value="20">${J.t('A los 20 minutos')}</option><option value="30">${J.t('A los 30 minutos')}</option><option value="0">${J.t('Nunca')}</option></select></label>
        <label>${J.t('Gráficos')} <select id="aj-graficos"><option value="3d">${J.t('En 3D')}</option><option value="dibujo">${J.t('Dibujados (si va lento)')}</option></select></label>
        <label class="fila-c"><input type="checkbox" id="aj-todo"> ${J.t('Abrir todas las letras y mundos')}</label></section>
      <section><h3>${J.t('Cómo enseña')}</h3><p>${J.t('Cada letra tiene cuatro pruebas cortas: conocerla y escribirla, atraparla en la carrera y dos juegos de buscarla, de parejas o de palabras. Empieza por las vocales, sigue con las consonantes más frecuentes y no junta letras parecidas hasta que las domina. Cada día, antes de seguir, repasa las que más le cuestan.')}</p>
        <p>${J.t('Diez o quince minutos al día enseñan más que una hora seguida. Si juegan juntos, pídele que busque en casa cosas que empiecen con la letra del día.')}</p>${J.idioma === 'en' ? `<p>${J.t('En inglés cada letra tiene un nombre y un sonido, y no se parecen: la E se llama «i», pero en «elephant» suena «e». Si mezcla la A, la E y la I de los dos idiomas, es normal: se le pasa solo.')}</p>` : ''}</section>
      <section><h3>${J.t('En la tableta y el celular')}</h3><p>${J.t('Para jugar a pantalla completa, como una aplicación: en iPad o iPhone abre el juego en Safari y toca Compartir y «Añadir a pantalla de inicio»; en Android, el menú de Chrome y «Añadir a pantalla de inicio».')}</p>
        ${J.E.codigo ? '' : `<p>${J.t('En iPad y iPhone, el icono guarda su propio progreso: ponlo antes de que empiece a jugar o tráele una copia.')}</p>`}
        <p>${J.t('Para que no se salga sin querer: «Acceso guiado» en iPad y iPhone (Ajustes, Accesibilidad) o «Fijar pantalla» en Android.')}</p></section>
      ${J.aparato?.panel?.() || ''}
      ${J.hayNube() ? `<section><h3>${J.t('Su código secreto')}</h3>${J.E.codigo ? `<div class="dos">${J.E.codigo.split('-').map(cartaCodigo).join('<i>+</i>')}</div><p>${J.t('Para seguir en otro celular o tableta: abre allí el juego, toca «Ya tengo código» en la portada y elige estos dos dibujos. El nombre del niño no se envía. Quien sepa el código puede ver y cambiar su progreso.')}</p>` : `<p>${J.t('Todavía no tiene código. Se le da al tocar Jugar, con internet.')}</p>`}<button class="otro-codigo">${J.t('Entrar con otro código')}</button></section>` : ''}
      <section><h3>${J.t('Empezar de cero')}</h3><p>${J.t('Borra letras, dinos, squishies, pegatinas, ropa y rayitos de este juego.')}</p><button class="borra">${J.t('Borrar el progreso')}</button></section></div>`;
    const $ = s => d.querySelector(s);
    $('#aj-musica').value = J.E.musica; $('#aj-descanso').value = J.E.descanso; $('#aj-todo').checked = J.E.todo; $('#aj-graficos').value = J.graficos();
    $('#aj-nombre').oninput = e => { J.E.nombre = e.target.value.trim(); J.guarda(); };
    $('#aj-musica').onchange = e => J.ponMusica(+e.target.value);
    $('#aj-descanso').onchange = e => { J.E.descanso = +e.target.value; J.guarda(); };
    $('#aj-graficos').onchange = e => J.graficos(e.target.value, true);
    $('#aj-todo').onchange = e => { J.E.todo = e.target.checked; J.guarda(); };
    const oc = $('.otro-codigo'); if (oc) oc.onclick = () => { destino = 'entrar'; d.close(); };
    let seguro = false; $('.borra').onclick = e => { if (!seguro) { seguro = true; e.target.textContent = J.t('Toca otra vez para borrarlo todo'); return; } J.borraTodo(); destino = 'titulo'; d.close(); }; // y se empieza por la portada, con su cuento
    J.aparato?.lista?.(d); d.scrollTop = 0;
  };
  let destino = '';
  J.cierraMayores = () => destino ? (J.ir(destino), destino = '') : J.ir(['mapa', 'titulo'].includes(J.dondeEstoy) ? J.dondeEstoy : 'mapa', J.dondeEstoy === 'mapa' ? { recien: true } : undefined);
}
