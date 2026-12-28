/* Arranque. */
{
  J.iniciaBarra();
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => J.despierta(), { capture: true });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('dblclick', e => e.preventDefault());
  addEventListener('gesturestart', e => e.preventDefault());
  /* En iPhone, tocar dos veces seguidas y dejar el dedo puede sacar la lupa de texto encima del juego. Donde se aprieta y se arrastra, no. */
  addEventListener('touchstart', e => { if (e.cancelable && e.target.closest?.('.blando, .popit, .mimo, .traza, .cielo, .carrera') && !e.target.closest('.btn')) e.preventDefault(); }, { passive: false });
  document.querySelector('#mayores').addEventListener('close', () => J.cierraMayores());
  /* La voz se va bajando mientras mira la portada; cada letra trae la suya. Detrás de lo que hace falta para verla, para no frenarla
     (salvo que tarde demasiado: entonces, a la vez). */
  const voces = () => J.preparaVoz('comun', J.siguiente() || 'a'), tarde = setTimeout(voces, 12000);
  J.arranca3d().then(si => { J.ir('titulo'); (si ? J.tres.M.trae('letras').catch(() => {}) : Promise.resolve()).then(() => { clearTimeout(tarde); voces(); }); });
  /* Si jugó en otro aparato con el mismo código, se trae lo nuevo. */
  J.conectaNube(() => { if (J.dondeEstoy === 'titulo') J.ir('titulo'); else if (J.dondeEstoy === 'mapa') J.ir('mapa', { recien: true }); J.pintaRayitos(); });
}
