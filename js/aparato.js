/* El aparato: guardar y traer una copia del progreso, deshacer un borrado y jugar sin internet. Son dos secciones de la zona de mayores: pantallas.js las pinta con
   J.aparato.panel() y las conecta con J.aparato.lista(d). Sus textos van aquí mismo, en los dos idiomas. */
globalThis.J = globalThis.J || {};
{
  /* INTERRUPTOR de «sin internet». Con true, el juego se guarda en el aparato (tools/sella.mjs escribe sw.js). Con false no se registra nada y se publica como siempre.
     Para quitarlo: false, sellar y publicar; sella.mjs cambia sw.js por el que lo apaga. sw.js no se borra nunca: quien lo tenga se quedaría con la versión de ese día. */
  const SIN_RED = true;

  const en = J.idioma === 'en', t = (es, ing, ...v) => (en ? ing : es).replace(/\{(\d)\}/g, (_, n) => v[n]), zz = ms => new Promise(ok => setTimeout(ok, ms));
  const CLAVE = J.clave || 'rapi-letras-v1', ANTES = CLAVE + '-antes', FECHA = CLAVE + '-copia', q = location.search;
  const lee = k => { try { return localStorage.getItem(k); } catch { return null; } }, pon = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };

  /* ============ Copia del progreso ============
     El código es RAPI1.<idioma>.<progreso comprimido>, o RAPI0 si el navegador no sabe comprimir. No lleva el nombre del niño ni su código de la nube. */
  const codifica = async () => {
    const { nombre, codigo, ...e } = J.E, u = new TextEncoder().encode(JSON.stringify(e)); let z = u, n = 0, s = '';
    try { z = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); n = 1; } catch {}
    for (const b of z) s += String.fromCharCode(b);
    return `RAPI${n}.${J.idioma}.${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
  };
  /* Descomprime (deflate sin cabecera). Safari no lo trae hasta el 16.4 y la copia puede venir de un aparato más nuevo. Si el código está cortado o roto, falla. */
  const infla = u => {
    const out = []; let bit = 0, fin = 0;
    const saca = n => { let v = 0; for (let i = 0; i < n; i++, bit++) { if (bit >= u.length * 8) throw Error('cortado'); v |= (u[bit >> 3] >> (bit & 7) & 1) << i; } return v; };
    const arbol = l => { const c = Array(16).fill(0), o = [0, 0], s = []; l.forEach(x => c[x]++); c[0] = 0; for (let i = 1; i < 15; i++) o[i + 1] = o[i] + c[i]; l.forEach((x, i) => { if (x) s[o[x]++] = i; }); return { c, s }; };
    const lee1 = ({ c, s }) => { for (let l = 1, cod = 0, ini = 0, i = 0; l < 16; l++) { cod |= saca(1); if (cod - c[l] < ini) return s[i + cod - ini]; i += c[l]; ini = (ini + c[l]) << 1; cod <<= 1; } throw Error('roto'); };
    const largo = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], masL = i => (i < 8 || i === 28 ? 0 : (i >> 2) - 1), masD = i => (i < 4 ? 0 : (i >> 1) - 1);
    const lejos = i => (i < 4 ? i + 1 : ((2 + (i & 1)) << masD(i)) + 1);
    while (!fin) {
      fin = saca(1); const tipo = saca(2); let A, B;
      if (tipo === 3) throw Error('roto');
      if (!tipo) { bit = (bit + 7) & ~7; const n = saca(16); saca(16); for (let i = 0; i < n; i++) out.push(saca(8)); continue; }
      if (tipo === 1) { A = arbol([...Array(288)].map((_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); B = arbol(Array(30).fill(5)); } else {
        const nl = saca(5) + 257, nd = saca(5) + 1, nc = saca(4) + 4, c = Array(19).fill(0), l = []; for (let i = 0; i < nc; i++) c[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = saca(3);
        const C = arbol(c); while (l.length < nl + nd) { const s = lee1(C); if (s < 16) l.push(s); else { const x = s === 16 ? l[l.length - 1] : 0, n = s === 16 ? 3 + saca(2) : s === 17 ? 3 + saca(3) : 11 + saca(7); for (let i = 0; i < n; i++) l.push(x); } }
        A = arbol(l.slice(0, nl)); B = arbol(l.slice(nl, nl + nd));
      }
      for (let s; (s = lee1(A)) !== 256;) {
        if (s < 256) { out.push(s); continue; } if (s > 285 || out.length > 2e6) throw Error('roto');
        const n = largo[s - 257] + saca(masL(s - 257)), d = lee1(B), de = out.length - lejos(d) - saca(masD(d)); if (!(de >= 0)) throw Error('roto'); for (let i = 0; i < n; i++) out.push(out[de + i]);
      }
    }
    return new Uint8Array(out);
  };
  /* Lo que trae un texto pegado (el enlace, el código suelto o el mensaje entero): { idioma, e }, o null si no hay nada que valga. Un código puede venir partido en renglones. */
  const LIMPIO = /^[\w:. -]*$/, numeros = f => ['paso', 'fuerza', 'ok', 'mal', 'vence'].every(k => Number.isFinite(f?.[k])) && Array.isArray(f.dias) && !!f.conf && typeof f.conf === 'object';
  const abre = texto => {
    for (const x of [texto, texto.replace(/\s+/g, '')]) try {
      const [, n, idioma, d] = /RAPI([01])\.(es|en)\.([\w-]+)/.exec(x), b = atob(d.slice(0, d.length - (d.length % 4 === 1)).replace(/-/g, '+').replace(/_/g, '/')), u = Uint8Array.from(b, c => c.charCodeAt(0));
      const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(+n ? infla(u) : u), (k, v) => { if (!LIMPIO.test(k) || (typeof v === 'string' && !LIMPIO.test(v))) throw Error('raro'); return v; });
      if (o?.v !== 1 || !o.letras || typeof o.letras !== 'object' || !Number.isFinite(o.rayitos)) continue;
      if (idioma === J.idioma) for (const id in o.letras) if (!J.L[id] || !numeros(o.letras[id])) delete o.letras[id];
      return { idioma, e: J.mezcla(o) };
    } catch {}
    return null;
  };
  /* Lo de aquí y lo de la copia, sin perder nada de ninguno: gana la letra que va más lejos, el mayor número de rayitos y el Mi mundo con más cosas. */
  const junta = c => {
    const r = J.une({ ...J.E, t: 0 }, { ...c, t: c.t || 1 }); for (const k of ['rayitos', 'puente', 'soltura', 'calentadas']) if (k in r) r[k] = Math.max(J.E[k] || 0, c[k] || 0);
    if (J.E.mundo.length > c.mundo.length) { r.mundo = J.E.mundo; r.fondoMundo = J.E.fondoMundo; } if (J.E.debe) r.debe = J.E.debe; return r;
  };
  const progreso = e => Object.keys(e.letras).length || e.rayitos;

  /* Borrar guarda antes lo que había, para poder deshacerlo. Borrar dos veces seguidas no pisa lo bueno con lo vacío. */
  const borra = J.borraTodo; J.borraTodo = () => { if (progreso(J.E)) pon(ANTES, JSON.stringify(J.E)); borra(); };

  /* Abierto con #copia=…: se quita de la dirección y, cuando sale la portada (o en el mapa, si ya estaba abierto), se abre la zona de mayores con ella puesta. */
  let traida = '', espera = false;
  const recoge = async () => {
    const m = /#copia=(.+)/.exec(location.hash); if (!m) return; traida = m[1]; try { history.replaceState(history.state, '', location.pathname + q); } catch {}
    if (espera) return; espera = true; /* abierto dos veces: se pregunta una */ const d = document.querySelector('#mayores'); while (d.open || !['titulo', 'mapa'].includes(J.dondeEstoy)) await zz(300); espera = false; J.mayores();
  };
  addEventListener('hashchange', recoge); recoge();

  /* ============ Las dos secciones del panel ============ */
  const b = (clase, texto, op = '') => `<button class="ap-b ${clase}" ${op}>${texto}</button>`, uno = (n, x, y) => `${n} ${n === 1 ? x : y}`;
  const fecha = () => { const f = +lee(FECHA); return f ? t('Última copia: {0}', 'Last copy: {0}', new Date(f).toLocaleDateString(en ? 'en-US' : 'es', { day: 'numeric', month: 'long', year: 'numeric' })) : t('Última copia: nunca', 'Last copy: never'); };
  const ESTILO = `<style>.aparato .ap-fila { display: flex; flex-wrap: wrap; gap: 12px; margin: 14px 0 10px; } .ap-b { min-height: 48px; padding: 8px 18px; border-radius: 14px; font-weight: 700; color: var(--tinta); background: var(--pieza, #2b154018); box-shadow: inset 0 0 0 2px #2b154026, 0 3px 0 #2b154033; }
    .ap-b:active { transform: translateY(2px); } .ap-b:disabled { opacity: .5; } .ap-b.ap-si { background: #1f8f5f; color: #fff; } .aparato textarea { display: block; width: 100%; height: 92px; margin: 10px 0; padding: 10px 12px; border-radius: 12px; border: 2px solid #2b154059; background: #fff; color: inherit; font: 16px/1.35 var(--texto); word-break: break-all; resize: none; -webkit-touch-callout: default; }
    .aparato [hidden] { display: none; } .aparato .ap-dice { min-height: 1.4em; font-weight: 700; } .aparato .ap-dice:empty { display: none; } .ap-version { margin: 14px 4px 0; opacity: .75; }</style>`;
  J.aparato = {
    panel: () => `${ESTILO}<section class="aparato ap-copia"><h3>${t('Guardar una copia', 'Save a copy')}</h3><p>${t('El progreso vive solo en este aparato. Mándate una copia por mensaje de vez en cuando, y siempre antes de cambiar de tableta o de poner el icono.', 'Progress lives only on this device. Send yourself a copy now and then, and always before you switch tablets or add the Home Screen icon.')}${J.eligeIdioma ? ' ' + t('Español e inglés van por separado: haz una copia en cada idioma.', 'Spanish and English are kept separately, so save a copy in each language.') : ''}</p>
        <div class="ap-fila">${b('ap-guarda', t('Guardar copia', 'Save a copy'), 'disabled')}${b('ap-trae', t('Traer copia', 'Bring in a copy'))}${lee(ANTES) ? b('ap-deshaz', t('Deshacer el borrado', 'Undo erase')) : ''}</div>
        <textarea class="ap-caja" hidden spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${t('Pega aquí el enlace o el código', 'Paste the link or code here')}" aria-label="${t('Pega aquí el enlace o el código', 'Paste the link or code here')}"></textarea>
        <p class="ap-dice" role="status"></p>${b('ap-si', t('Sí, juntar', 'Yes, add it'), 'hidden')}<p class="nota ap-fecha">${fecha()}</p></section>
      ${red ? `<section class="aparato ap-red"><h3>${t('Jugar sin internet', 'Play offline')}</h3><p class="ap-estado" role="status"></p>${b('ap-viaje', t('Guardar todo para el viaje', 'Save everything for the trip'), 'hidden')}${J.eligeIdioma ? `<p>${t('Se guarda el juego en español: unos 20 MB, mejor con wifi. Para llevar también el inglés, cambia de idioma en la portada y guárdalo desde aquí (ocupa menos).', 'This saves the English game: about 20 MB, so Wi-Fi is best. To take the Spanish game too, switch languages on the title screen, then come back here and save again (it takes less).')}</p>` : ''}<p class="nota">${t('En iPad y iPhone, hazlo desde el icono, con internet.', 'On iPad and iPhone, do this from the Home Screen icon while you’re online.')}</p></section>` : ''}
      ${J.V ? `<p class="nota ap-version">${t('Versión {0}', 'Version {0}', J.V.slice(3))}</p>` : ''}`,
    lista: d => {
      const $ = s => d.querySelector(s), caja = $('.ap-caja'), dice = x => { $('.ap-dice').textContent = x; }; let enlace = '', trae = null;
      /* El enlace se prepara al abrir el panel (y otra vez si cambia un ajuste): Safari solo deja compartir en el mismo toque. En inglés lleva ?en, para que se abra en su idioma. */
      const prepara = () => codifica().then(c => { enlace = location.href.replace(/[?#].*/, '') + (en ? '?en' : J.eligeIdioma ? '?es' : '') + '#copia=' + c; $('.ap-guarda').disabled = false; }).catch(e => console.warn('sin copia', e));
      prepara(); $('.panel').addEventListener('change', prepara);
      const enseña = e => { trae = e; dice(e ? t('Trae {0} y {1}. Se junta con lo que hay aquí: no se borra nada.', 'It has {0} and {1}. It will be added to what’s here; nothing gets erased.', uno(Object.values(e.letras).filter(f => f.paso >= 4).length, t('letra', 'letter'), t('letras', 'letters')), uno(e.rayitos, t('rayito', 'zap'), t('rayitos', 'zaps'))) : ''); $('.ap-si').hidden = !e; };
      const mira = () => {
        const x = caja.value.trim(), c = x && abre(x); enseña(null); if (!x) return;
        if (!c) dice(t('Ese código no está completo. Cópialo otra vez entero.', 'That code isn’t complete. Copy the whole thing again.'));
        else if (c.idioma !== J.idioma) dice(t('Esta copia es del juego en {0}. Cambia de idioma en la portada y tráela otra vez.', 'This copy is from the {0} game. Switch languages on the title screen and bring it in again.', c.idioma === 'en' ? 'inglés' : 'Spanish')); else enseña(c.e);
      };
      const abreCaja = (valor, fija) => { caja.hidden = false; caja.readOnly = fija; caja.value = valor; enseña(null); };
      const guardada = x => { pon(FECHA, Date.now()); $('.ap-fecha').textContent = fecha(); dice(x); };
      $('.ap-guarda').onclick = async () => {
        const titulo = t('Rapi y las letras perdidas', 'Rapi and the Lost Letters'); caja.hidden = true; enseña(null);
        if (navigator.share) try { await navigator.share({ title: titulo, url: enlace }); return guardada(''); } catch (e) { if (['AbortError', 'InvalidStateError'].includes(e.name)) return; } // la cerró sin elegir a quién, o tocó dos veces y ya está abierta
        try { await navigator.clipboard.writeText(enlace); guardada(t('Copiado', 'Copied')); } catch { abreCaja(enlace, true); caja.focus(); caja.select(); }
      };
      $('.ap-trae').onclick = () => { abreCaja('', false); caja.focus(); };
      caja.oninput = () => { if (!caja.readOnly) mira(); };
      const deshaz = $('.ap-deshaz'); if (deshaz) deshaz.onclick = () => { caja.hidden = true; try { enseña(J.mezcla(JSON.parse(lee(ANTES)))); trae = { ...trae, deshace: true }; } catch { pon(ANTES, null); deshaz.remove(); } };
      $('.ap-si').onclick = () => {
        const x = trae; if (!x) return; trae = null; $('.ap-si').disabled = true;
        try { // si juntar falla, no se ha tocado nada
          const { deshace, ...e } = x, g = J.mezcla(JSON.parse(lee(CLAVE))); if (g.t > J.E.t) J.E = g; // otra pestaña guardó después que esta
          J.E = junta(e); J.guarda(); pon(CLAVE, JSON.stringify(J.E)); // se escribe ya: J.guarda lo dejaría si otra pestaña hubiera guardado
          if (/[?&](es|en)\b/.test(q)) pon('rapi-idioma', J.idioma); /* vino en el idioma del enlace: que la próxima vez se abra igual */ if (deshace) pon(ANTES, null); location.reload();
        } catch (f) { console.warn(f); enseña(null); $('.ap-si').disabled = false; dice(t('Ese código no está completo. Cópialo otra vez entero.', 'That code isn’t complete. Copy the whole thing again.')); }
      };
      if (traida) { abreCaja(traida, false); traida = ''; mira(); setTimeout(() => $('.ap-copia').scrollIntoView({ block: 'start' })); }
      if (red) red.lista(d);
    },
  };

  /* ============ Jugar sin internet ============
     sw.js guarda los archivos y los sirve; aquí se decide cuándo. Se registra cuando la portada ya está y la voz ha llegado, para no frenar la primera visita; el resto se pide de uno en
     uno mientras mira la portada o el mapa; y una versión nueva solo entra cuando nadie está jugando. Solo en https (o con ?consw, para probar), fuera de un marco y sin ?sinsw. */
  const puede = () => { try { return SIN_RED && top === self && (location.protocol === 'https:' || /[?&]consw\b/.test(q)) && !/[?&]sinsw\b/.test(q) && navigator.serviceWorker && globalThis.caches && globalThis.MessageChannel; } catch { return false; } }; // con el guardado prohibido, preguntar puede dar error
  const red = puede() ? (() => {
    const S = navigator.serviceWorker, habia = !!S.controller, BASE = new URL('.', location.href).href; let reg = null, tocado = false, nueva = false, deprisa = false, estado = '', pct = 0, sec = null, visto = Date.now();
    const pide = (w, m, ms = 9e4) => new Promise((ok, no) => { const c = new MessageChannel(), r = setTimeout(() => no(Error('sw.js no contesta')), ms); c.port1.onmessage = e => { clearTimeout(r); ok(e.data); }; w.postMessage(m, [c.port2]); });
    const llega = w => new Promise(ok => { const f = () => { if (!['installing', 'parsed'].includes(w.state)) ok(); }; w.addEventListener('statechange', f); f(); });

    /* Lo que este niño necesita además de lo de todos: las voces de su idioma y su personaje. sw.js lo lee al instalarse. */
    const suyo = () => [...['comun0', 'comun', 'nombres'].map(k => `audio/${J.E.voz}/${k}.js`), `3d/letras${en ? '-en' : ''}.bin`, ...(J.E.puesto.personaje === 'rapi' ? [] : [`3d/heroe-${J.E.puesto.personaje}.bin`]), ...(document.querySelector('script[src*="viejos.js"]') ? ['js/viejos.js'] : [])]; // el navegador viejo, sin eso, no arranca
    const AJENO = RegExp(`^(audio/(?!${J.E.voz}/)|3d/${en ? 'letras\\.bin$' : '(letras-en\\.|(dinos|squishies)/en-|fotos/(en/|(dino|squishy)-en-))'})`); // lo del otro idioma no se baja
    /* Si de este idioma no falta nada, se apunta: así la versión siguiente no estará lista hasta tener también lo que se le añada. */
    const falta = async w => {
      const r = await pide(w, 'falta', 3e4); if (!r) throw Error('sin sitio'); const l = r.falta.filter(x => !AJENO.test(x));
      if (!l.length) await caches.open('rapi-suyo').then(c => c.put(`${BASE}@/todo-${J.idioma}`, new Response(JSON.stringify([AJENO.source])))).catch(() => {}); return { n: r.total.filter(x => !AJENO.test(x)).length, l };
    };
    const orden = l => { // primero lo suyo, las tres letras que vienen y la voz de las que ya sabe
      const i = J.letras.findIndex(x => x.id === J.siguiente()), ya = [...suyo(), ...(i < 0 ? [] : J.letras.slice(i, i + 3)).flatMap(({ id }) => [`audio/${J.E.voz}/${id}.js`, `3d/dinos/${J.fig(id)}.bin`, `3d/squishies/${J.archivoSq(id)}.bin`]), ...Object.keys(J.E.letras).map(id => `audio/${J.E.voz}/${id}.js`)];
      const n = r => (ya.includes(r) ? ya.indexOf(r) : /^3d\/\w+\.bin$/.test(r) ? 100 : r.startsWith('audio/') ? 101 : 102); return l.sort((a, b) => n(a) - n(b));
    };
    const registra = async () => {
      await (await caches.open('rapi-suyo')).put(BASE + '@/suyo', new Response(JSON.stringify(suyo()))); const r = await S.register('sw.js', { updateViaCache: 'none' }); if (r !== reg) vigila(r); // cada vez: si la primera no llegó a guardarse, reg ya no vale
    };
    const libre = () => !document.hidden && ['titulo', 'mapa'].includes(J.dondeEstoy);
    const resto = async () => {
      let mal = 0; for (const r of orden((await falta(reg.active)).l)) {
        while (!libre() || navigator.connection?.saveData || navigator.onLine === false) await zz(2000);
        if (deprisa || reg.waiting) return; if (!await pide(reg.active, { baja: r }) && ++mal > 2) return; await zz(150); // si no llega, ya se pedirá otro día; y si espera una versión nueva, lo de esta ya no sirve
      }
    };
    /* «Guardar todo para el viaje»: sin esperar a nada, de cuatro en cuatro. Si hay una versión más nueva, se guarda esa. Si pasan 40 segundos sin que llegue nada (un wifi que no
       contesta), se dice y se devuelve el botón. */
    const todo = async () => {
      if (deprisa) return; deprisa = true; estado = ''; pct = 0; pinta(); let parado = 0, quedan = -1, vigia = 0;
      const sube = (n, l) => { if (l !== quedan) { quedan = l; parado = 0; } pct = Math.max(pct, Math.floor(100 * (1 - l / n))); pinta(); }, cuenta = async w => { const { n, l } = await falta(w); sube(n, l.length); return { n, l }; };
      const guarda = async () => {
        navigator.storage?.persist?.().catch(() => {}); if (!reg?.installing) { await registra(); if (!reg.installing) await reg.update().catch(() => {}); } // si ya se está instalando, pedirlo otra vez esperaría a que acabe, sin poder contar
        if (reg.installing) { const w = reg.installing, reloj = setInterval(() => cuenta(w).catch(() => {}), 900); await llega(w); clearInterval(reloj); }
        const w = reg.waiting || reg.active; let { n, l } = await cuenta(w);
        for (let v = 0; v < 2 && l.length; v++) { let faltan = l.length; const c = orden(l); await Promise.all([0, 1, 2, 3].map(async () => { while (c.length) if (await pide(w, { baja: c.shift() })) sube(n, --faltan); })); l = (await cuenta(w)).l; }
        return l.length ? 'mal' : 'listo';
      };
      try { estado = await Promise.race([guarda(), new Promise((_, no) => { vigia = setInterval(() => { if (++parado > 40) no(Error('no llega nada')); }, 1000); })]); } catch (e) { console.warn('sin guardar', e); estado = 'mal'; }
      clearInterval(vigia); deprisa = false; pinta();
    };
    const pinta = () => {
      if (!sec?.isConnected) return; sec.querySelector('.ap-viaje').hidden = deprisa || estado === 'listo';
      sec.querySelector('.ap-estado').textContent = deprisa ? t('Guardando… {0} %', 'Saving… {0}%', pct) : estado === 'listo' ? t('Listo para jugar sin internet en español', 'Ready to play offline in English') : estado === 'mal' ? t('No se pudo guardar todo. Prueba con buena conexión.', 'Couldn’t save everything. Try again on a good connection.') : '';
    };

    /* Versión nueva: sw.js la prepara entera y espera. Entra mientras carga o en la portada, si aún no se ha tocado nada, o con la pantalla oculta en la portada o en el mapa; si no, la
       próxima vez. Si ya ha entrado (nueva) y la página sigue siendo la de antes, no hay que alargarlo: basta con estar en la portada, o en el mapa sin haber tocado desde que volvió. */
    const quieto = () => {
      if (traida || deprisa || document.querySelector('#mayores').open) return false; const d = J.dondeEstoy, oculta = document.hidden;
      return !d || (d === 'titulo' && (oculta || nueva || !tocado)) || (d === 'mapa' && (oculta || (nueva && !tocado)));
    };
    let yendo = false, ido = 0; addEventListener('pagehide', () => { yendo = true; }); addEventListener('pageshow', () => { yendo = false; }); // al recargar o cambiar de idioma, la página que se va no hace entrar la versión nueva: pillaría a la que viene a medio cargar
    const pasa = () => { if (!habia || yendo || !quieto()) return; if (nueva) { if (Date.now() - ido < 6e4) return; ido = Date.now(); /* con la red lenta, pedirlo otra vez cortaría la recarga en marcha */ pon('rapi-arranques', null); /* no cuenta como arranque fallido: index.html */ location.reload(); } else reg?.waiting?.postMessage('pasa'); };
    /* Si alguien publicara sin sw.js (al deshacer un cambio, por ejemplo), este aparato se quedaría con la versión de ese día para siempre. Si el juego está en internet y sw.js no,
       dos veces con diez minutos por medio, se quita lo guardado. Sin internet no se toca. */
    const deRed = r => fetch(`${r}?sinsw&${Date.now()}`, { cache: 'no-store' }), esJuego = async x => x.ok && (await x.text()).includes('js/principal.js');
    const SOLO = 'rapi-sin-sw', huerfano = async () => {
      const [w, x] = await Promise.all(['sw.js', 'index.html'].map(deRed)), vez = +lee(SOLO);
      if (w.status !== 404 || !await esJuego(x)) return pon(SOLO, null);
      if (!vez) return pon(SOLO, Date.now()); if (Date.now() - vez < 6e5) return;
      pon(SOLO, null); await suelta();
    };
    const suelta = async () => { // queda el juego de internet, cuando nadie esté jugando o la próxima vez
      await reg.unregister(); for (const k of ['rapi-archivos', 'rapi-suyo']) { const c = await caches.open(k); await Promise.all((await c.keys()).map(q => c.delete(q))); await caches.delete(k); } nueva = true; pasa(); // de uno en uno: borrar solo la caja no deja el sitio libre hasta más tarde
    };
    /* Si la versión nueva no cabe junto a la guardada, este aparato se quedaría con la vieja sin que nadie lo supiera. A la segunda vez que se abre y pasa, se suelta la guardada: sigue el
       juego de internet, y lo nuevo se guarda después en el sitio que deja. Hay internet: acaba de bajar la nueva. */
    let lleno = false; const noCabe = async () => { if (!habia || lleno || deprisa || !reg) return; lleno = true; if (!lee('rapi-lleno')) return pon('rapi-lleno', 1);
      while (deprisa || document.querySelector('#mayores').open || (J.dondeEstoy !== 'titulo' && !quieto())) await zz(1000); pon('rapi-lleno', null); await suelta(); // nunca con un juego abierto
    };
    const vigila = r => { if (!r) return; reg = r; const mira = () => { const w = r.installing; if (w) llega(w).then(pasa); }; r.addEventListener('updatefound', mira); mira(); };
    for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { tocado = true; }, { capture: true });
    S.addEventListener('controllerchange', () => { nueva = true; pasa(); });
    S.addEventListener('message', e => { if (e.data === 'vive' && J.dondeEstoy) e.ports[0].postMessage(true); /* lo pregunta tools/sw-apaga.js */ if (e.data === 'lleno') noCabe().catch(() => {}); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tocado = false; pasa(); if (!document.hidden && reg && Date.now() - visto > 216e5) { visto = Date.now(); reg.update().catch(() => {}); } }); // en el icono puede pasar días sin cerrarse
    /* El otro idioma, sin internet y sin guardar, se quedaría mudo, y el niño fallaría preguntas que no oye: entonces no se cambia, y se dice debajo del selector (js/pantallas.js). */
    const hayVoz = async x => {
      const k = x === 'en' ? 'en' : 'mx', suyas = Object.keys(JSON.parse(lee('rapi-letras-v1' + (x === 'en' ? '-en' : '')) || '{}').letras || {}), hay = (await Promise.race([caches.open('rapi-archivos').then(c => c.keys()), zz(2500)]) || []).map(r => r.url.split('/audio/')[1]);
      const letras = hay.filter(u => RegExp(`^${k}/\\w\\w?\\.js$`).test(u)).length; // y tres más, que son las que vienen
      return (['comun', ...suyas].every(id => hay.includes(`${k}/${id}.js`)) && letras >= Math.min(suyas.length + 3, 26)) || Promise.race([deRed('index.html').then(esJuego, () => false), zz(6000)]);
    };
    const cambia = J.ponIdioma; J.ponIdioma = async x => {
      if (x === J.idioma || !J.audio[J.E.voz + '/comun']) return cambia(x); // del que ya está mudo siempre se puede salir
      const va = await hayVoz(x).catch(() => true); if (J.dondeEstoy !== 'titulo') return; if (va) return cambia(x); // si mientras tanto se ha puesto a jugar, no se le saca
      const a = document.querySelector('.idiomas .manten'); if (!a) return; for (const o of a.parentNode.querySelectorAll('button')) { o.classList.remove('va'); o.setAttribute('aria-pressed', o.dataset.idioma === J.idioma); }
      const dice = a.textContent = t('Para el inglés hace falta internet', 'You need internet to switch to Spanish'); a.lang = J.idioma; await zz(5000); if (a.textContent === dice) a.textContent = '';
    };
    /* Safari puede sacar de su memoria la página de antes aunque ya mande un sw.js más nuevo, y entonces mezclaría las dos versiones: se nota y se trata como nueva, una vez por versión. */
    const compara = async () => { const v = await pide(S.controller, 'quien', 3e4), k = 'rapi-otra'; if (!v || v === J.V.slice(3) || sessionStorage.getItem(k) === v) return; sessionStorage.setItem(k, v); nueva = true; pasa(); };
    (async () => {
      if (habia) { vigila(await S.getRegistration()); pasa(); setInterval(pasa, 5000); compara().catch(() => {}); } // antes que nada: si la versión guardada está rota, así entra la que la arregla
      while (!J.dondeEstoy) await zz(300); for (let i = 0; i < 100 && !J.audio[J.E.voz + '/comun']; i++) await zz(300); await zz(6000); // que el motor mida antes el aparato con la portada, sin nada más en marcha
      while (!habia && !libre() && !deprisa) await zz(1000); // la primera vez es lo que más baja: mejor cuando no esté abriendo una letra
      await registra().catch(e => { if (!reg) throw e; }); if (habia) reg.update().then(() => pon(SOLO, null), () => huerfano().catch(() => {})); // el navegador también lo mira, pero cuando le parece
      if (reg.installing) await llega(reg.installing); for (let i = 0; i < 100 && !reg.active; i++) await zz(300); if (!reg.active) return; /* no se pudo: otro día */ await zz(3000); await resto();
    })().catch(e => console.warn('sin guardar', e));
    return { lista: d => { sec = d.querySelector('.ap-red'); sec.querySelector('.ap-viaje').onclick = todo; pinta(); const w = reg?.waiting || reg?.active; if (w && !deprisa) falta(w).then(({ l }) => { if (!deprisa) { estado = l.length ? '' : 'listo'; pinta(); } }).catch(() => {}); } };
  })() : null;
}
