/* Arranque. */
{
  J.iniciaBarra();
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => J.despierta(), { capture: true });
  addEventListener('contextmenu', e => { if (!e.target.closest?.('textarea, input')) e.preventDefault(); }); // donde los mayores escriben, sí: es el menú de pegar
  addEventListener('dblclick', e => e.preventDefault());
  addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('dragstart', e => e.preventDefault()); // con ratón, que no se lleve un dibujo pegado al cursor
  /* Con el teclado del ordenador, lo que responde al dedo responde también a Intro y a la barra. */
  addEventListener('click', e => {
    const b = !e.detail && e.isTrusted && e.target.closest?.('.duo, .caja, .huevo-g, .flota'); if (!b) return;
    const r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
  });
  /* En iPhone, tocar dos veces seguidas y dejar el dedo puede sacar la lupa de texto encima del juego. Donde se aprieta y se arrastra, no. */
  addEventListener('touchstart', e => { if (e.cancelable && e.target.closest?.('.blando, .popit, .mimo, .traza, .cielo, .carrera') && !e.target.closest('.btn')) e.preventDefault(); }, { passive: false });
  document.querySelector('#mayores').addEventListener('close', () => J.cierraMayores());
  /* La pantalla no se apaga mientras juega: se pide con cada toque, si no está ya, y se suelta a los 3 minutos sin tocar. Al salir del juego la suelta el navegador. */
  let luz = null, pidiendo = false, sinTocar = 0;
  for (const ev of ['pointerdown', 'pointerup']) addEventListener(ev, async () => {
    if (!navigator.wakeLock) return; clearTimeout(sinTocar); sinTocar = setTimeout(() => { luz?.release().catch(() => {}); luz = null; }, 18e4);
    if (ev === 'pointerdown' || pidiendo || (luz && !luz.released)) return; // se pide al levantar el dedo: apoyarlo aún no cuenta como permiso
    pidiendo = true; try { luz = await navigator.wakeLock.request('screen'); } catch { luz = null; } pidiendo = false;
  }, { capture: true });
  /* La voz se va bajando mientras mira la portada; cada letra trae la suya. Detrás de lo que hace falta para verla, para no frenarla
     (salvo que tarde demasiado: entonces, a la vez). */
  const voces = () => J.preparaVoz('comun', J.siguiente() || 'a'), tarde = setTimeout(voces, 12000);
  J.arranca3d().then(async si => {
    J.ir('titulo'); try { localStorage.removeItem('rapi-arranques'); } catch {}
    await J.preparaVoz('comun0'); // habla nada más tocar jugar: las primeras frases, en un archivo pequeño, llegan antes que las demás
    (si ? J.tres.M.trae('letras' + (J.idioma === 'en' ? '-en' : '')).catch(() => {}) : Promise.resolve()).then(() => { clearTimeout(tarde); voces(); });
  });
  /* Si jugó en otro aparato con el mismo código, se trae lo nuevo. */
  J.conectaNube(() => { if (J.dondeEstoy === 'titulo') J.ir('titulo'); else if (J.dondeEstoy === 'mapa') J.ir('mapa', { recien: true }); J.pintaRayitos(); });
}
