/* Puente entre el juego y el 3D. Con el 3D encendido, las funciones que devolvían un dibujo devuelven un hueco del mismo
   tamaño (un <svg data-f3>) y el motor (js/3d.js, código en tools/3d) pone ahí la figura. Sin 3D no cambia nada. */
globalThis.J = globalThis.J || {};
{
  const A = {}; // las funciones originales, las dibujadas
  /* Hueco para una figura. foto: imagen fija para las listas (si no hay, el motor le hace una). dentro: dibujo de reserva. */
  J.hueco = (tipo, par, caja, { clase = '', foto = '', dentro = '', nombre = '' } = {}) => {
    const [w, h] = caja; return `<svg class="${clase}" viewBox="0 0 ${w} ${h}" data-f3="${tipo}" data-par="${J.esc(par)}" ${nombre ? `role="img" aria-label="${J.esc(nombre)}"` : 'aria-hidden="true"'} focusable="false" overflow="visible">${dentro || `<image ${foto ? `href="${foto}" data-fija onerror="J.sinHueco(this)"` : ''} width="${w}" height="${h}"/>`}</svg>`;
  };
  /* Atributos para que una caja de HTML tenga figura: <button ${J.f3('globo', 'B|#f00')}>. Sin 3D no estorban. */
  J.f3 = (tipo, par = '') => `data-f3="${tipo}" data-par="${J.esc(par)}"`;
  const puesto = (o = {}) => [o.casco || 'clasico', o.color || 'coral', o.patines || 'amarillo', o.estela || 'polvo', o.personaje || 'rapi'].join('|');
  /* Figuras: [nombre de la función, tipo en el motor, función que hace el hueco]. Si el motor aún no tiene ese tipo, se queda el dibujo. */
  const nuevas = {}, figura = (nombre, tipo, hace) => { nuevas[nombre] = (...a) => (J.tres.M.tipos[tipo] ? hace(...a) : A[nombre](...a)); };
  figura('rapi', 'rapi', (o = {}) => J.hueco('rapi', (o.pose || 'quieto') + '|' + puesto(o), [260, 240], { clase: 'rapi rapi-' + (o.pose || 'quieto') }));
  figura('rapiBola', 'rapi', () => J.hueco('rapi', 'bola|' + puesto(J.E.puesto), [260, 240]));
  figura('estela', 'estela', (id = 'polvo') => J.hueco('estela', id, [40, 40], { clase: 'particula' }));
  J.parPrenda = (tab, id) => { const p = J.E.puesto; return [tab, id, ...(tab === 'casco' ? [p.color, p.personaje] : tab === 'color' ? [p.casco, p.personaje] : [])].map(x => x || 'rapi').join('|'); };
  figura('prenda', 'prenda', (tab, id) => { const par = J.parPrenda(tab, id); return J.hueco('prenda', par, [240, 200], { clase: 'prenda prenda-' + tab, foto: J.tres.M.fotoYa('prenda', par) }); });
  figura('borron', 'borron', (o = {}) => { const v = Math.max(0, Math.min(1, o.vida ?? 1)); return J.hueco('borron', [o.cara || (v < .15 ? 'disculpa' : v < .7 ? 'preocupado' : 'burlon'), v.toFixed(2), o.disfraz || ''].join('|'), [300, 300], { clase: 'borron' }); });
  const fotoDino = (id, sil) => sil ? `3d/fotos/dino-${J.fig(id)}-sil.webp` : `3d/fotos/${J.fig(id) === id ? '' : 'en/'}dino-${id}.webp`; // la silueta no lleva letra; la foto, sí
  figura('dino', 'dino', (id, { silueta = false, animado = false, clase = '' } = {}) => J.hueco('dino', id + (silueta ? '|sil' : ''), [200, 200], { clase: `dino${animado ? ' dino-vivo' : ''}${silueta ? ' dino-sil' : ''} ${clase}`, foto: fotoDino(id, silueta), nombre: silueta ? J.t('Dino misterioso') : J.L[id].dino }));
  figura('squishy', 'squishy', (id, { silueta = false } = {}) => J.hueco('squishy', J.archivoSq(id) + (silueta ? '|sil' : J.nivel(id) === 3 ? '|brilla' : ''), [200, 200], { clase: 'squishy', nombre: silueta ? J.t('Squishy misterioso') : J.palabras[J.squishies[id]][0], dentro: silueta ? ' ' : A.squishy(id).replace(/^<svg[^>]*>|<\/svg>$/g, '') }));
  figura('mochi', 'squishy', (forma, color, letra) => J.hueco('squishy', `mochi${forma}|${color}|${letra}`, [200, 200], { clase: 'squishy', dentro: A.mochi(forma, color, letra).replace(/^<svg[^>]*>|<\/svg>$/g, '') }));
  figura('huevo', 'huevo', (id, fase = 0) => J.hueco('huevo', id + '|' + fase, [160, 190], { clase: `huevo huevo-f${fase}`, nombre: J.t('Huevo') }));
  figura('regalo', 'regalo', (fase = 0) => J.hueco('regalo', String(fase), [200, 200], { clase: 'regalo regalo-f' + fase, nombre: J.t('Regalo') }));
  figura('trofeo', 'trofeo', (n = 0) => J.hueco('trofeo', String(n), [160, 160], { clase: 'trofeo trofeo-' + n, nombre: J.t('Trofeo') }));
  figura('rayito', 'rayito', () => J.hueco('rayito', '', [40, 40], { clase: 'rayito', foto: J.tres.M.fotoRayito || '', dentro: J.tres.M.fotoRayito ? '' : A.rayito() })); // con foto propia: también vuela fuera de la escena
  /* letra sobre papel: caramelo dibujado; una letra con volumen se pide con data-f3 en su caja */
  nuevas.glifo = (c, o = {}) => A.glifo(c, o).replace(/<path class="gl-t" d="([^"]+)" stroke-width="([\d.]+)"\/>/, (p, d, g) => `<path class="gl-s" d="${d}" stroke-width="${g}"/>${p}<path class="gl-l" d="${d}" stroke-width="${g * .5}"/><path class="gl-b2" d="${d}" stroke-width="${g * .14}"/>`);
  nuevas.bola = (id, forma = 'M', clase = '', color = '') => { const h = A.bola(id, forma, clase, color); return J.tres.M.tipos.bola ? h.replace('<button ', `<button ${J.f3('bola', (forma === 'M' ? J.may(id) : J.min(id)) + '|' + (color || '#ff6b4a'))} `) : h; };
  nuevas.pintarEscena = (el, n, o) => J.tres.pintarEscena(el, o?.viva ? n + 5 : n, o); // viva: el mundo de fiesta, sin calmar (mundos/calma.js: del 5 al 9)
  /* palabras y pegatinas: la versión 3D del mismo dibujo (img/cosas, Fluent Emoji de Microsoft, MIT). Si una imagen no llega, sale el plano. */
  nuevas.dibujo = id => (J.dibujos[id] ? `<svg class="dib" viewBox="0 0 32 32" aria-hidden="true"><image href="img/cosas/${id}.webp" width="32" height="32" onerror="this.outerHTML=J.dibujos['${id}']"/></svg>` : A.dibujo(id));
  const traeCosas = l => { const k = l.pop(); if (!k) return; const i = new Image(); i.onload = i.onerror = () => traeCosas(l); i.src = `img/cosas/${k}.webp`; }; // de una en una, mientras mira la portada, para que ninguna aparezca tarde
  /* la barra está fuera de la escena y el motor no la mira: el huevo de los pasos se pide como foto */
  const fotosBarra = () => document.querySelectorAll('#centro svg[data-f3]').forEach(s => J.tres.foto(s.dataset.f3, s.dataset.par, 128).then(u => u && s.querySelector('image')?.setAttribute('href', u)));
  nuevas.barra = o => { A.barra(o); fotosBarra(); }; nuevas.centro = h => { A.centro(h); fotosBarra(); };
  /* iconos con grosor y brillo */
  const planos = { ...J.ic }, gordos = {}; for (const [k, t] of Object.entries(planos)) gordos[k] = k === 'mano' ? t : t.replace(/^(<svg[^>]*>)(.*)<\/svg>$/, (_, a, d) => `${a}<g transform="translate(0 1.5)" opacity=".32">${d}</g>${d}<g fill="url(#ic-luz)">${d.replace(/currentColor/g, 'url(#ic-luz)')}</g></svg>`);
  const ponIconos = si => {
    Object.assign(J.ic, si ? gordos : planos); for (const [b, k] of [['#b-casa', 'casa'], ['#b-voz', 'voz'], ['#b-musica', 'musica']]) document.querySelector(b).innerHTML = J.ic[k];
    if (si && !document.querySelector('#ic-luz')) document.body.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" style="position:absolute;width:0;height:0"><linearGradient id="ic-luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient></svg>');
  };
  /* las pantallas de papel (listas, código) enseñan alrededor el mundo por el que va */
  for (const k of ['album', 'niveles', 'abc', 'recreo', 'codigo', 'entrar']) { const hace = J.pantallas[k]; J.pantallas[k] = (p, a) => { const r = hace(p, a); if (J.tresd && p.vivo) { const f = document.createElement('div'); f.className = 'paisaje'; p.el.prepend(f); J.pintarEscena(f, J.L[J.siguiente()]?.mundo ?? 4); } return r; }; }
  J.nuevas3d = nuevas; // cada figura nueva se apunta aquí
  /* Si una escultura no llega (sin red), su hueco enseña el dibujo de siempre: nadie se queda sin Borrón ni sin regalo. */
  const dibuja = {
    rapi: ([pose, casco, color, patines, estela, personaje]) => (pose === 'bola' ? A.rapiBola() : A.rapi({ pose, casco, color, patines, estela, personaje })), estela: ([id]) => A.estela(id),
    borron: ([cara, vida, disfraz]) => A.borron({ cara, vida: +vida, disfraz }), huevo: ([id, fase]) => A.huevo(id, +fase), regalo: ([fase]) => A.regalo(+fase), trofeo: ([n]) => A.trofeo(+n),
    prenda: ([tab, id]) => (tab === 'estela' ? A.estela(id) : A.rapi({ pose: 'quieto', ...J.E.puesto, [tab]: id, dibujo: true })),
  };
  J.reserva = (el, par) => { const h = el.tagName === 'svg' && dibuja[el.dataset.f3]?.(par.split('|')); if (h) el.innerHTML = h.replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, ''); };
  J.sinHueco = im => { const s = im.closest('svg'), [id, sil] = s.dataset.par.split('|'); im.removeAttribute('href'); if (s.dataset.f3 === 'dino') s.innerHTML = A.dino(id, { silueta: !!sil }).replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, ''); else J.reserva(s, s.dataset.par); }; // la foto de una lista no llega
  J.pon3d = si => { if (si === J.tresd) return; J.tresd = si; for (const k in nuevas) if (si) { A[k] = A[k] || J[k]; J[k] = nuevas[k]; } else if (A[k]) J[k] = A[k]; document.documentElement.classList.toggle('tres', si); ponIconos(si); if (J.tres) J.tres.M.activa = si; };
  J.originales = A;
  /* 3D sí o no en este aparato: ?3d y ?2d mandan; luego lo que elijan los mayores; luego, si ya falló aquí o no tiene WebGL 2, dibujo. */
  const CLAVE = 'rapi-graficos', lee = () => { try { return localStorage.getItem(CLAVE) || ''; } catch { return ''; } };
  /* si un día fue lento (teléfono caliente, sin batería), «lento» lleva la fecha y a la semana se vuelve a probar en 3D; igual en index.html */
  const dibujado = v => v === 'dibujo' || v.startsWith('lento') && Date.now() - (+v.slice(6) || 0) < 6048e5;
  J.graficos = (v, recarga) => { if (v === undefined) return dibujado(lee()) ? 'dibujo' : '3d'; try { localStorage.setItem(CLAVE, v); } catch { /* sin memoria: vale para esta vez */ } if (recarga) location.replace(location.pathname + location.search.replace(/[?&][23]d\b/g, '').replace(/^&/, '?')); }; // sin ?2d ni ?3d, que mandarían sobre lo elegido
  const puede = () => { try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } };
  J.quiere3d = () => /[?&]3d\b/.test(location.search) || (!/[?&]2d\b/.test(location.search) && J.graficos() === '3d' && puede());
  /* Carga el motor antes de la portada. Si algo falla o tarda demasiado, el juego sale dibujado. */
  J.arranca3d = async () => {
    if (!J.quiere3d()) return false;
    const caja = document.querySelector('#escena'); caja.classList.add('cargando3d'); let tarde = false;
    try {
      const tope = new Promise((_, no) => setTimeout(() => no(Error('tarda demasiado')), 25000));
      const va = (async () => {
        if (!J.tres) await new Promise((si, no) => { const s = document.createElement('script'); s.src = 'js/3d.js' + J.V; s.onload = si; s.onerror = () => no(Error('no carga')); document.head.append(s); });
        if (tarde) return; await J.tres.arranca({ caja }); if (tarde) { J.tres.M.activa = false; J.tres.M.lienzo.remove(); } // llega cuando ya se juega dibujado: que no se encienda por detrás
      })();
      await Promise.race([va, tope]); const vuelve = () => { J.pon3d(false); if (J.dondeEstoy) J.ir(['titulo', 'mapa'].includes(J.dondeEstoy) ? J.dondeEstoy : 'mapa', { recien: true }); }; J.tres.M.alMorir = vuelve; J.tres.M.alAtascarse = () => { J.graficos('lento:' + Date.now()); const fin = setInterval(() => { if (!J.tresd) clearInterval(fin); else if (['titulo', 'mapa'].includes(J.dondeEstoy)) { clearInterval(fin); vuelve(); } }, 400); /* que acabe antes lo que está haciendo */ }; J.pon3d(true); if (!navigator.connection?.saveData) setTimeout(() => traeCosas([...new Set([...J.pegatinas, ...Object.values(J.palabras).map(p => p[1])])]), 6000); return true;
    } catch (e) { console.warn('Sin 3D:', e); tarde = true; J.pon3d(false); return false; } finally { caja.classList.remove('cargando3d'); }
  };
}
