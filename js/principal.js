/* Arranque. */
{
  J.iniciaBarra();
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => J.despierta(), { capture: true });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('dblclick', e => e.preventDefault());
  addEventListener('gesturestart', e => e.preventDefault());
  document.querySelector('#mayores').addEventListener('close', () => J.cierraMayores());
  J.arranca3d().then(() => J.ir('titulo'));
  /* La voz se va bajando mientras mira la portada; cada letra trae la suya. */
  setTimeout(() => J.preparaVoz('comun', J.siguiente() || 'a'), 300);
  /* Si jugó en otro aparato con el mismo código, se trae lo nuevo. */
  J.conectaNube(() => { if (J.dondeEstoy === 'titulo') J.ir('titulo'); else if (J.dondeEstoy === 'mapa') J.ir('mapa', { recien: true }); J.pintaRayitos(); });
}
