/* Puente entre el juego y el 3D. Con el 3D encendido, las funciones que devolvían un dibujo devuelven un hueco del mismo
   tamaño (un <svg data-f3>) y el motor (js/3d.js, código en tools/3d) pone ahí la figura. Sin 3D no cambia nada. */
globalThis.J = globalThis.J || {};
{
  const A = {}; // las funciones originales, las dibujadas
  /* Hueco para una figura. foto: imagen fija para las listas (si no hay, el motor le hace una). dentro: dibujo de reserva. */
  J.hueco = (tipo, par, caja, { clase = '', foto = '', dentro = '', nombre = '' } = {}) => {
    const [w, h] = caja; return `<svg class="${clase}" viewBox="0 0 ${w} ${h}" data-f3="${tipo}" data-par="${J.esc(par)}" ${nombre ? `role="img" aria-label="${J.esc(nombre)}"` : 'aria-hidden="true"'} focusable="false" overflow="visible">${dentro || `<image ${foto ? `href="${foto}" data-fija` : ''} width="${w}" height="${h}"/>`}</svg>`;
  };
  /* Atributos para que una caja de HTML tenga figura: <button ${J.f3('globo', 'B|#f00')}>. Sin 3D no estorban. */
  J.f3 = (tipo, par = '') => `data-f3="${tipo}" data-par="${J.esc(par)}"`;
  const puesto = (o = {}) => [o.casco || 'clasico', o.color || 'coral', o.patines || 'amarillo', o.estela || 'polvo'].join('|');
  /* Figuras: [nombre de la función, tipo en el motor, función que hace el hueco]. Si el motor aún no tiene ese tipo, se queda el dibujo. */
  const nuevas = {}, figura = (nombre, tipo, hace) => { nuevas[nombre] = (...a) => (J.tres.M.tipos[tipo] ? hace(...a) : A[nombre](...a)); };
  figura('rapi', 'rapi', (o = {}) => J.hueco('rapi', (o.pose || 'quieto') + '|' + puesto(o), [260, 240], { clase: 'rapi rapi-' + (o.pose || 'quieto') }));
  figura('rapiBola', 'rapi', () => J.hueco('rapi', 'bola|' + puesto(J.E.puesto), [260, 240]));
  figura('borron', 'borron', (o = {}) => { const v = Math.max(0, Math.min(1, o.vida ?? 1)); return J.hueco('borron', [o.cara || (v < .15 ? 'disculpa' : v < .7 ? 'preocupado' : 'burlon'), v.toFixed(2), o.disfraz || ''].join('|'), [300, 300], { clase: 'borron' }); });
  figura('dino', 'dino', (id, { silueta = false, animado = false, clase = '' } = {}) => J.hueco('dino', id + (silueta ? '|sil' : ''), [200, 200], { clase: `dino${animado ? ' dino-vivo' : ''}${silueta ? ' dino-sil' : ''} ${clase}`, foto: `3d/fotos/dino-${id}.webp`, nombre: silueta ? 'Dino misterioso' : J.L[id].dino }));
  figura('huevo', 'huevo', (id, fase = 0) => J.hueco('huevo', id + '|' + fase, [160, 190], { clase: `huevo huevo-f${fase}`, nombre: 'Huevo' }));
  figura('regalo', 'regalo', (fase = 0) => J.hueco('regalo', String(fase), [200, 200], { clase: 'regalo regalo-f' + fase, nombre: 'Regalo' }));
  figura('trofeo', 'trofeo', (n = 0) => J.hueco('trofeo', String(n), [160, 160], { clase: 'trofeo trofeo-' + n, nombre: 'Trofeo' }));
  figura('rayito', 'rayito', () => J.hueco('rayito', '', [40, 40], { clase: 'rayito' }));
  /* letra sobre papel: caramelo dibujado; una letra con volumen se pide con data-f3 en su caja */
  nuevas.glifo = (c, o = {}) => A.glifo(c, o).replace(/<path class="gl-t" d="([^"]+)" stroke-width="([\d.]+)"\/>/, (p, d, g) => `<path class="gl-s" d="${d}" stroke-width="${g}"/>${p}<path class="gl-l" d="${d}" stroke-width="${g * .5}"/><path class="gl-b2" d="${d}" stroke-width="${g * .14}"/>`);
  nuevas.bola = (id, forma = 'M', clase = '', color = '') => { const h = A.bola(id, forma, clase, color); return J.tres.M.tipos.bola ? h.replace('<button ', `<button ${J.f3('bola', (forma === 'M' ? J.may(id) : J.min(id)) + '|' + (color || '#ff6b4a'))} `) : h; };
  nuevas.pintarEscena = (el, n, o) => J.tres.pintarEscena(el, n, o);
  J.nuevas3d = nuevas; // cada figura nueva se apunta aquí
  J.pon3d = si => { if (si === J.tresd) return; J.tresd = si; for (const k in nuevas) if (si) { A[k] ||= J[k]; J[k] = nuevas[k]; } else if (A[k]) J[k] = A[k]; document.documentElement.classList.toggle('tres', si); if (J.tres) J.tres.M.activa = si; };
  J.originales = A;
  J.quiere3d = () => /[?&]3d\b/.test(location.search);
  /* Carga el motor antes de la portada. Si algo falla o tarda demasiado, el juego sale dibujado. */
  J.arranca3d = async () => {
    if (!J.quiere3d()) return false;
    try {
      const tope = new Promise((_, no) => setTimeout(() => no(Error('tarda demasiado')), 25000));
      const va = (async () => {
        if (!J.tres) await new Promise((si, no) => { const s = document.createElement('script'); s.src = 'js/3d.js'; s.onload = si; s.onerror = () => no(Error('no carga')); document.head.append(s); });
        await J.tres.arranca({ caja: document.querySelector('#escena') });
      })();
      await Promise.race([va, tope]); const vuelve = () => { J.pon3d(false); if (J.dondeEstoy) J.ir(['titulo', 'mapa'].includes(J.dondeEstoy) ? J.dondeEstoy : 'mapa', { recien: true }); }; J.tres.M.alMorir = vuelve; J.pon3d(true); return true;
    } catch (e) { console.warn('Sin 3D:', e); J.pon3d(false); return false; }
  };
}
