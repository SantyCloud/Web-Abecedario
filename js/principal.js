/* Arranque. */
{
  J.iniciaBarra();
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => J.despierta(), { capture: true });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('dblclick', e => e.preventDefault());
  addEventListener('gesturestart', e => e.preventDefault());
  document.querySelector('#mayores').addEventListener('close', () => J.cierraMayores());
  J.ir('titulo');
  /* Si en la cuenta hay un progreso más nuevo, se carga antes de empezar a jugar. */
  J.conectaCuenta(() => { if (J.dondeEstoy === 'titulo') J.ir('titulo'); else if (J.dondeEstoy === 'mapa') J.ir('mapa', { recien: true }); J.pintaRayitos(); });
}
