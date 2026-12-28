/* Pantallas: título, mapa, lección, premios, colecciones, taller, recreo y panel de mayores. */
globalThis.J = globalThis.J || {};
{
  const P = J.pantallas;
  const mundoActual = () => { const s = J.siguiente(); return s ? J.L[s].mundo : 4; };
  const boton = (clase, icono, texto, extra = '') => `<button class="btn ${clase}" ${extra}>${icono}<span>${texto}</span></button>`;

  const conCodigo = () => (J.hayNube() && !J.E.codigo ? 'codigo' : 'mapa'); // la primera vez se le da su código

  /* ============ Título ============ */
  P.titulo = p => {
    J.barra({ ver: false });
    const n = mundoActual(), quien = J.E.nombre ? `<p class="quien">El juego de ${J.esc(J.E.nombre)}</p>` : '';
    p.el.innerHTML = `<div class="paisaje"></div><div class="velocidad"></div>
      <div class="logo"><h1><b>RAPI</b><span>y las letras perdidas</span></h1>${quien}</div>
      <div class="vuelan">${'ABCÑMZ'.split('').map((c, i) => `<i style="--i:${i};--c:${J.COLOR[i]}">${J.glifo(c, { grosor: 18 })}</i>`).join('')}</div>
      <div class="corre-t">${J.heroe('correr')}</div>
      <button class="play" aria-label="Jugar">${J.ic.jugar}</button>
      <button class="mayores-b" aria-label="Zona de mayores">${J.ic.ajustes}<span>Mayores</span></button>${J.hayNube() && !J.E.codigo ? `<button class="codigo-b">Ya tengo código</button>` : ''}`;
    if (J.hayNube() && !J.E.codigo) p.al('.codigo-b', 'click', () => { J.fx.toque(); J.ir('entrar'); });
    const esc = J.pintarEscena(p.el.querySelector('.paisaje'), n, { suelo: true, mueve: true }); let x = 0;
    p.el.style.setProperty('--suelo', J.pista * 100 + '%');
    p.cuadro(dt => { x += dt * Math.min(innerWidth * 0.34, 400); esc.mover(x); });
    p.al('.play', 'click', async () => {
      navigator.storage?.persist?.().catch(() => {}); // que el navegador no borre el progreso para hacer sitio
      J.despierta(); J.inmersion(); J.fx.turbo(); J.musica(J.mundos[n].id); J.chispasEn(p.el.querySelector('.play'), { n: 40, vel: 600 });
      J.nuevaVisita = true; J.ir(J.E.conocido ? conCodigo() : 'historia');
    });
    p.al('.mayores-b', 'click', () => J.mayores());
  };
  /* ============ Historia (solo la primera vez) ============ */
  P.historia = async p => {
    J.barra({ rayitos: false });
    p.el.innerHTML = `<div class="paisaje"></div><div class="vineta"><div class="v-rapi">${J.heroe('quieto')}</div><div class="v-borron">${J.borron({ vida: 1, cara: 'burlon' })}</div>
      <div class="v-letras">${J.baraja(J.alfabeto).slice(0, 12).map((x, i) => `<i data-l="${J.may(x)}" style="--i:${i};--c:${J.COLOR[i % 6]}">${J.glifo(J.may(x), { grosor: 18 })}</i>`).join('')}</div></div>
      <button class="btn grande si" hidden>${J.ic.seguir}<span>¡Vamos!</span></button>`;
    J.pintarEscena(p.el.querySelector('.paisaje'), 0, { suelo: true });
    const b = p.el.querySelector('.btn'), v = p.el.querySelector('.vineta');
    p.al(b, 'click', () => { J.fx.turbo(); J.E.conocido = true; J.guarda(); J.ir(conCodigo()); });
    p.despues(1500, () => { b.hidden = false; });
    if (J.E.nombre) await J.diNombre(`¡Hola, ${J.E.nombre}!`);
    await p.di('comun:hola'); v.classList.add('traga'); J.fx.risa(); p.despues(700, () => J.fx.nam());
    await p.di('comun:historia'); J.repite(() => J.di('comun:historia')); J.señala(b); p.ayuda(() => J.señala(b), 4000);
  };

  /* ¿Qué toca ahora? Lo usan el mapa y la pantalla de niveles. */
  const toca = () => {
    const sig = J.siguiente(), jefeListo = J.mundos.find((m, n) => !J.E.jefes[n] && m.letras.every(J.rescatada));
    const finPend = !!J.E.jefes[4] && !J.E.final; // falta cruzar el puente de la A a la Z
    return { sig, jefeListo, finPend, que: finPend ? 'comun:elige_puente' : jefeListo ? 'comun:elige_jefe' : sig ? 'comun:elige' : 'comun:elige_fin' };
  };
  const entra = (b, finPend) => (b.dataset.jefe ? finPend && b.dataset.jefe === '4' ? J.ir('final') : J.ir('jefe', { n: +b.dataset.jefe }) : J.ir('leccion', { id: b.dataset.id }));

  /* ============ Mapa ============ */
  P.mapa = async (p, { recien } = {}) => {
    const { sig, jefeListo, finPend, que } = toca(), alto = J.vertical();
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
        ${m.letras.map((id, i) => { const ya = J.rescatada(id), va = J.abierta(id), es = id === sig && va; return `<button class="nodo ${ya ? 'ya' : va ? 'va' : 'no'} ${es ? 'es' : ''}" data-id="${id}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" aria-label="Letra ${J.may(id)}${ya ? ', rescatada' : va ? '' : ', cerrada'}">
          <span class="fig">${ya ? J.dino(id) : J.huevo(id, Math.min(2, J.E.letras[id]?.paso || 0))}</span><span class="placa">${J.glifo(J.may(id), { grosor: 18 })}</span>${es ? `<span class="aqui">${J.heroe('quieto')}</span>` : ''}</button>`; }).join('')}
        <button class="nodo jefe-n ${finPend && n === 4 ? 'ya es' : J.E.jefes[n] ? 'ya' : J.jefeAbierto(n) ? 'va es' : 'no'}" data-jefe="${n}" style="left:${pts[N - 1][0]}%;top:${pts[N - 1][1]}%" aria-label="Jefe Borrón"><span class="fig">${J.E.jefes[n] ? J.trofeo(n) : J.borron({ vida: 0.8, cara: 'burlon', disfraz: m.disfraz })}</span></button></section>`;
    }).join('')}</div>
    <button class="mayores-b" aria-label="Zona de mayores">${J.ic.ajustes}</button><button class="niveles-b" aria-label="Niveles">${J.ic.niveles}</button><nav class="menu">${[['album', 'sauropod', 'Mis dinos'], ['squishies', '', 'Squishies'], ['mundo', 'artist-palette', 'Mi mundo'], ['taller', 'crown', 'Taller'], ['recreo', 'soccer-ball', 'Recreo'], ['abc', 'open-book', 'ABC']].map(([k, d, t]) => `<button data-ir="${k}">${d ? J.dibujo(d) : J.fotoSquishy(J.squishyNuevo || 'c')}<span>${t}</span></button>`).join('')}</nav>`;
    p.al('.mayores-b', 'click', () => J.mayores()); p.al('.niveles-b', 'click', () => { J.fx.toque(); J.ir('niveles'); });
    const tira = p.el.querySelector('.tira');
    p.el.querySelectorAll('.zona').forEach((z, n) => {
      J.pintarEscena(z.querySelector('.paisaje'), n, { suelo: false, brillo: 0.15 });
      J.baraja(J.adornos(n)).slice(0, 5).forEach((a, i) => J.n(`<i class="adorno" style="${alto ? `left:${(i + n) % 2 ? 6 : 68}%;top:${19 + i * 72 / J.mundos[n].letras.length}%` : `left:${6 + i * 20}%;bottom:${3 + (i % 2) * 5}%`}">${a}</i>`, z));
    });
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
    bTaller.classList.toggle('nuevo', compra); p.el.querySelector('[data-ir=squishies]').classList.toggle('nuevo', !!J.squishyNuevo); // acaba de ganar uno: que vaya a verlo
    p.ayuda(() => { centra(true); J.di(que); J.señala(guia); }, 9000);

    /* Primera visita del día con letras aprendidas: repaso corto con premio. */
    if (J.conocidas().length >= 3 && J.E.calentado !== J.hoy()) { await p.espera(500); J.ir('calentamiento'); return; }
    if (recien === undefined && J.nuevaVisita) {
      J.nuevaVisita = false;
      if (J.E.nombre && J.conocidas().length) await J.diNombre(`¡Hola, ${J.E.nombre}!`);
      if (!await p.di(J.conocidas().length ? 'comun:hola2' : `comun:mundo${nz}`)) return;
    }
    if (recien === 'mundo' && nz) await p.di(`comun:mundo${nz}`);
    if (compra && !J.E.vioTaller && J.conocidas().length) { J.E.vioTaller = true; J.guarda(); J.señala(bTaller); if (!await p.di('comun:hay_compra')) return; }
    J.di(que);
  };

  /* ============ Niveles: las 27 letras de un vistazo, en el orden en que se aprenden ============ */
  P.niveles = p => {
    const { sig, jefeListo, finPend } = toca(); let k = 0;
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:niveles') });
    const estrellas = id => `<span class="estrellas">${[1, 2, 3].map(i => `<i class="${J.nivel(id) >= i ? 'si' : ''}">${J.dibujo('star')}</i>`).join('')}</span>`;
    p.el.innerHTML = `<div class="hoja"><h2>Niveles <small>${J.conocidas().length} de 27</small></h2>${J.mundos.map((m, n) => `<section style="background:${J.escena[n].cielo}"><h3>${m.nombre}</h3><div class="rejilla">${m.letras.map(id => {
      const ya = J.rescatada(id), va = J.abierta(id), es = id === sig && va, paso = J.E.letras[id]?.paso || 0; k++;
      return `<button class="nivel ${ya ? 'ya' : va ? 'va' : 'no'} ${es ? 'es' : ''}" data-id="${id}" aria-label="Nivel ${k}, letra ${J.may(id)}${ya ? ', ganado' : va ? '' : ', cerrado'}"><u>${k}</u><span class="letra-n">${J.glifo(J.may(id), { grosor: 18 })}${J.glifo(J.min(id), { grosor: 18 })}</span>${ya ? estrellas(id) : va ? `<span class="puntos">${[0, 1, 2, 3].map(i => `<i class="${i < paso ? 'si' : ''}"></i>`).join('')}</span>` : `<span class="llave">${J.ic.candado}</span>`}</button>`;
    }).join('')}<button class="nivel jefe-v ${finPend && n === 4 ? 'ya es' : J.E.jefes[n] ? 'ya' : J.jefeAbierto(n) ? 'va es' : 'no'}" data-jefe="${n}" aria-label="Jefe Borrón">${J.E.jefes[n] ? J.trofeo(n) : J.borron({ vida: 0.8, cara: 'burlon', disfraz: m.disfraz })}</button></div></section>`).join('')}</div>`;
    const es = p.el.querySelector('.es'); es?.scrollIntoView({ block: 'center' });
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
    p.el.innerHTML = `<div class="rayos"></div><div class="codigo"><h2>Tu código secreto</h2><div class="dos"></div><button class="otro" hidden>Quiero otro</button></div>`;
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
      otro.hidden = false; const b = J.n(boton('grande si', J.ic.si, '¡Listo!'), p.el); p.ayuda(() => J.señala(b), 9000);
      p.al(b, 'click', async () => { b.disabled = true; try { if (await J.estrenaCodigo(J.hazCodigo(...par))) { J.fx.bien(); trasCodigo(); return; } await saca(); b.disabled = false; } catch { trasCodigo(); } });
    });
  };
  P.entrar = p => {
    J.barra({ salir: () => J.ir('titulo'), rayitos: false, repite: () => J.di('comun:pon_codigo') });
    p.el.innerHTML = `<div class="hoja entrar"><div class="dos"><div class="carta-c vacia"></div><i>+</i><div class="carta-c vacia"></div></div><p class="aviso" role="status">Toca los dos dibujos de tu código.</p><div class="rejilla">${J.dibujosCodigo().map(w => `<button data-w="${w}">${J.imagen(w)}<b>${J.palabras[w][0]}</b></button>`).join('')}</div></div>`;
    const dos = p.el.querySelector('.dos'), aviso = p.el.querySelector('.aviso'); let par = [], ocupado = false;
    const pinta = () => { dos.innerHTML = [0, 1].map(i => par[i] ? cartaCodigo(par[i]) : '<div class="carta-c vacia"></div>').join('<i>+</i>'); };
    p.al(dos, 'click', e => { const c = e.target.closest('[data-w]'); if (c && !ocupado) { par = par.filter(w => w !== c.dataset.w); J.fx.toque(); pinta(); } });
    p.al('.rejilla', 'click', async e => {
      const b = e.target.closest('button'); if (!b || ocupado || par.includes(b.dataset.w)) return;
      par.push(b.dataset.w); J.fx.encaja(); pinta(); J.di(J.vozPalabra(b.dataset.w)); if (par.length < 2) return;
      ocupado = true; aviso.textContent = 'Buscando…';
      try {
        if (await J.usaCodigo(J.hazCodigo(...par))) { J.fx.fanfarria(); J.confeti(120); J.pintaRayitos(); await p.di(J.bien()); J.nuevaVisita = true; J.ir('mapa'); return; }
        aviso.textContent = 'No encuentro ese código. Prueba otra vez.'; J.di('comun:codigo_no');
      } catch { aviso.textContent = 'Hace falta internet para buscar el código.'; }
      J.fx.mal(); J.anima(dos, 'no-n', 500); ocupado = false; par = []; p.despues(900, pinta);
    });
    J.di('comun:pon_codigo');
  };

  /* ============ Lección: cuatro pruebas por letra, un premio tras cada una ============ */
  const DOS = ['globos', 'comilon', 'palabra'];
  J.planDe = id => {
    const i = J.letras.findIndex(l => l.id === id), dos = DOS[i % 3];
    const pal = J.armables([...J.conocidas(), id]).some(w => J.palabras[w][0].includes(J.min(id)));
    const tres = i >= 7 && i % 2 && pal ? 'arma' : ['comilon', 'parejas', 'globos'][i % 3];
    return ['aprende', 'carrera', tres === 'arma' && dos === 'globos' ? 'comilon' : dos, tres];
  };
  const pasosHTML = (n, id) => `<div class="pasos">${['pencil', 'rocket', 'star'].map((d, i) => `<i class="${i < n ? 'si' : i === n ? 'va' : ''}">${J.dibujo(d)}</i>`).join('')}<i class="${n > 3 ? 'si' : n === 3 ? 'va' : ''}">${J.huevo(id, Math.min(2, n))}</i></div>`;
  P.leccion = async (p, { id }) => {
    const f = J.ficha(id), repetida = f.paso >= 4, n = J.L[id].mundo, plan = J.planDe(id);
    J.musica(J.mundos[n].id);
    const fondo = J.n('<div class="paisaje"></div>', p.el); J.pintarEscena(fondo, n, { suelo: false, brillo: 0.2 });
    J.preparaVoz(id, 'comun');
    if (J.E.debe) { /* salió antes de abrir el último regalo: lo tiene esperando */
      J.barra({ salir: () => J.ir('mapa', { recien: true }) }); const q = p.hijo(); await J.premio(q, J.E.debe); q.cerrar();
    }
    for (let k = repetida ? 0 : f.paso; k < 4; k++) {
      J.barra({ salir: () => J.ir('mapa', { recien: true }), centro: pasosHTML(k, id), repite: () => {} });
      if (plan[k] === 'aprende') {
        let q = p.hijo(); await J.juegos.conoce(q, { id }); q.cerrar();
        q = p.hijo(); await J.juegos.traza(q, { id }); q.cerrar();
      } else { const q = p.hijo(); await J.juegos[plan[k]](q, { id }); q.cerrar(); }
      const regala = k === 1 ? 'rayitos' : k || repetida ? 'pegatina' : 'squishy:' + id; // la primera prueba de una letra nueva trae su squishy
      if (!repetida) { J.ficha(id).paso = k + 1; if (k < 3) J.E.debe = regala; J.guarda(); }
      J.centro(pasosHTML(k + 1, id)); J.repite(null);
      if (k < 3) { const q = p.hijo(); await J.premio(q, regala); q.cerrar(); }
      else { const q = p.hijo(); await J.nacimiento(q, id, repetida); q.cerrar(); }
    }
    const fin = J.mundos[n].letras.every(J.rescatada) && !J.E.jefes[n];
    J.descansa(() => J.ir('mapa', { recien: fin ? 'jefe' : true }));
  };

  /* ---- Regalo: se abre tocando ---- */
  J.premio = async (p, tipo) => {
    p.el.classList.add('premio');
    p.el.innerHTML = `<div class="rayos"></div><button class="caja" aria-label="Regalo">${J.regalo(0)}</button><div class="dentro"></div><div class="rapi-lado">${J.heroe('fiesta')}</div>`;
    const caja = p.el.querySelector('.caja'), dentro = p.el.querySelector('.dentro');
    J.fx.regalo(); J.di('comun:regalo'); p.ayuda(() => { J.di('comun:regalo'); J.señala(caja); }, 4500);
    let n = 0;
    await new Promise(ok => p.al(caja, 'pointerdown', () => {
      if (n >= 3) return; n++; J.fx.huevo(); J.anima(caja, 'tiembla', 350); J.chispasEn(caja, { n: 12 });
      if (n === 2) caja.innerHTML = J.regalo(1);
      if (n === 3) ok();
    }));
    J.E.debe = ''; p.ayuda(null); caja.innerHTML = J.regalo(2); caja.classList.add('abierta'); J.fx.fanfarria(); J.confeti(110);
    const sq = tipo.startsWith('squishy:') ? tipo.slice(8) : '';
    if (J.squishies[sq]) { /* sale botando de la caja, cae en su sitio y ya se puede apachurrar */
      caja.classList.add('se-va'); dentro.classList.add('con-squishy'); J.squishyNuevo = sq;
      dentro.innerHTML = `<button class="mimo bota" aria-label="Squishy: ${J.palabras[J.squishies[sq]][0]}">${J.squishy(sq)}</button>`; J.apachurra(p, dentro.firstElementChild);
      [620, 1010, 1260].forEach((ms, i) => p.despues(ms, () => J.fx.squish(0.8 - i * 0.25))); J.vuelaRayitos(caja, 3); await p.di(`${sq}:de_${J.squishies[sq]}`);
    } else if (tipo === 'pegatina') {
      const x = J.nuevaPegatina(); dentro.innerHTML = `<div class="pega sale" ${J.f3('pega', x)}>${J.dibujo(x)}</div>`;
      J.vuelaRayitos(caja, 3); await p.di('comun:pegatina');
    } else {
      const c = tipo === 'enorme' ? 40 : 15; dentro.innerHTML = `<div class="monton sale">${J.rayito()}<b>+${c}</b></div>`;
      J.vuelaRayitos(caja, 10); J.gana(c - 10); await p.di('comun:rayitos');
    }
    await siguiente(p);
  };
  const siguiente = (p, texto = 'Seguir') => new Promise(ok => {
    const b = J.n(boton('grande si', J.ic.seguir, texto), p.el); J.repite(null);
    p.despues(350, () => J.toque(b, () => { J.fx.toque(); J.calla(); ok(); }, { signal: p.senal })); p.ayuda(() => J.señala(b), 5000);
  });

  /* ---- Nace el dino de la letra ---- */
  J.nacimiento = async (p, id, repetida) => {
    const l = J.L[id];
    p.el.classList.add('premio', 'nace');
    p.el.innerHTML = `<div class="rayos"></div><div class="nido"><div class="bebe"></div><button class="huevo-g" aria-label="Huevo">${J.huevo(id, 0)}</button></div><h2 class="nombre-d"></h2>`;
    const h = p.el.querySelector('.huevo-g'), bebe = p.el.querySelector('.bebe');
    J.fx.regalo(); J.di(`${id}:rescate`, 'comun:huevo'); p.ayuda(() => { J.di('comun:huevo'); J.señala(h); }, 5000);
    const tiembla = () => { h.firstElementChild?.classList.add('huevo-tiembla'); }; tiembla();
    let n = 0;
    await new Promise(ok => p.al(h, 'pointerdown', () => { if (n >= 3) return; n++; J.fx.huevo(); J.anima(h, 'tiembla', 300); h.innerHTML = J.huevo(id, n); tiembla(); J.chispasEn(h, { n: 14, colores: ['#fff', '#ffe9a8', '#ffd23f'] }); if (n === 3) ok(); }));
    p.ayuda(null); h.classList.add('roto'); bebe.innerHTML = J.dino(id, { animado: true }); bebe.classList.add('sale'); bebe.firstElementChild.classList.add('dino-salta');
    p.el.querySelector('.nombre-d').innerHTML = l.dino.replace(new RegExp(l.min, 'i'), '<em>$&</em>');
    J.fx.fanfarria(); J.confeti(170); J.vuelaRayitos(bebe, repetida ? 4 : 10);
    await p.di(`${id}:dino`, J.bien());
    p.al(bebe, 'click', () => { J.fx.salto(); J.anima(bebe, 'brinca', 500); J.di(`${id}:nombre`); });
    await siguiente(p);
  };

  /* ============ Calentamiento diario ============ */
  P.calentamiento = async p => {
    J.barra({ salir: () => { J.E.calentado = J.hoy(); J.ir('mapa', { recien: true }); } }); J.musica(J.mundos[mundoActual()].id);
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), mundoActual(), { suelo: false, brillo: 0.2 });
    let q = p.hijo(); await J.juegos.calienta(q); q.cerrar();
    J.E.calentado = J.hoy(); J.guarda();
    q = p.hijo(); await J.premio(q, 'pegatina'); q.cerrar(); J.ir('mapa', { recien: true });
  };

  /* ============ Jefe ============ */
  P.jefe = async (p, { n }) => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }) }); J.musica('jefe');
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), n, { suelo: false, brillo: 0 });
    let q = p.hijo(); await J.juegos.jefe(q, { n }); q.cerrar();
    const primera = !J.E.jefes[n]; J.E.jefes[n] = true; J.guarda(); J.musica(J.mundos[n].id);
    q = p.hijo('etapa premio trofeo'); /* trofeo y una pieza nueva para Rapi */
    let regalo = null, pegas = [];
    if (primera) { const libres = Object.entries(J.tienda).flatMap(([t, a]) => a.filter(x => !J.E.tiene[t].includes(x.id)).map(x => [t, x])).sort((a, b) => b[1].precio - a[1].precio); if (libres[0]) { regalo = libres[0]; J.E.tiene[regalo[0]].push(regalo[1].id); J.E.puesto[regalo[0]] = regalo[1].id; J.gana(40); } else { J.gana(40); pegas = [0, 1, 2].map(() => J.nuevaPegatina()); } }
    q.el.innerHTML = `<div class="rayos"></div><div class="podio"><div class="copa sale">${J.trofeo(n)}</div><div class="rapi-p">${J.heroe('fiesta')}</div></div>${pegas.length ? `<div class="trio">${pegas.map(x => `<div class="pega" ${J.f3('pega', x)}>${J.dibujo(x)}</div>`).join('')}</div>` : ''}${regalo ? `<h2 class="nombre-d">${J.esc(regalo[1].nombre)}</h2>` : ''}`;
    J.fx.fanfarria(); J.confeti(200); await q.di(J.bien(), regalo ? 'comun:estreno' : pegas.length ? 'comun:pegatina' : 'comun:bien7'); await siguiente(q); q.cerrar();
    if (n === 4 && !J.E.final) J.ir('final'); else J.descansa(() => J.ir('mapa', { recien: 'mundo' }));
  };

  /* ============ Gran final: el puente de la A a la Z ============ */
  P.final = async p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }) });
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), 4, { suelo: false, brillo: 0.1 });
    let q = p.hijo(); await J.juegos.puente(q, { desde: 0, hasta: 27, llega: Math.min(25, J.E.puente), alPasar: i => { J.E.puente = i; J.guarda(); } }); q.cerrar();
    J.E.final = true; J.E.puente = 0; J.guarda();
    q = p.hijo('etapa premio fin');
    q.el.innerHTML = `<div class="rayos"></div><div class="coro" data-suyo>${J.alfabeto.map((x, i) => `<i style="--i:${i}">${J.dino(x)}</i>`).join('')}</div><div class="podio"><div class="rapi-p">${J.heroe('fiesta')}</div><div class="v-borron">${J.borron({ vida: 0, cara: 'feliz' })}</div></div>`;
    J.confeti(260); J.fx.fanfarria(); await q.di('comun:final'); await q.di('comun:final_borron'); J.confeti(200); await siguiente(q); J.ir('mapa', { recien: true });
  };

  /* ============ Squishies ============ */
  /* La foto de su figura, también en dibujo. Si no llega, el dibujo de su palabra. */
  const FOTO = id => `3d/fotos/squishy-${id}.webp`;
  J.fotoSquishy = (id, { silueta = false } = {}) => silueta ? `<span class="squishy sil"><i style="-webkit-mask-image:url(${FOTO(id)});mask-image:url(${FOTO(id)})"></i><b>?</b></span>`
    : `<svg class="squishy" viewBox="0 0 200 200" aria-hidden="true"><image href="${FOTO(id)}" width="200" height="200" data-fija onerror="J.sinFoto(this,'${id}')"/></svg>`;
  J.sinFoto = (im, id) => { im.onerror = null; im.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 38 38">${J.dibujos[J.palabras[J.squishies[id]][1]]}</svg>`)); };
  J.squishy = J.fotoSquishy;
  /* Apachurrar con uno o varios dedos. En la caja queda dataset.dedo = «x,y,fuerza» (−1..1, y hacia abajo) y dataset.dedos con todos, para la figura 3D;
     aquí la caja entera se estira, se tuerce y tiembla como gelatina, y dibujada además se aplasta. La fuerza crece mientras se aprieta y al arrastrar. */
  J.apachurra = (p, caja, { alApretar, alSoltar } = {}) => {
    const D = new Map(), s = [1, 0, 0, 1, 0, 0], v = [0, 0, 0, 0, 0, 0], cede = x => x / (1 + Math.abs(x)), blando = J.tresd ? [0.05, 0.07] : [0.17, 0.25]; let pesa = 0, anda = false, sono = 0, veces = 0;
    const lugar = e => { const r = caja.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; };
    const paso = dt => {
      const l = [...D.values()], m = [1, 0, 0, 1, 0, 0]; let f = 0;
      for (const d of l) { d.t += dt; d.f = Math.min(1, 0.45 + 0.4 * (1 - Math.exp(-d.t * 2.4)) + 0.3 * Math.hypot(d.x - d.x0, d.y - d.y0)); f = Math.max(f, d.f); m[4] += (d.x - d.x0) / l.length; m[5] += (d.y - d.y0) / l.length; }
      if (l.length) {
        const q = l.at(-1), dice = d => `${Math.max(-1, Math.min(1, d.x)).toFixed(2)},${Math.max(-1, Math.min(1, d.y)).toFixed(2)},${d.f.toFixed(2)}`; caja.dataset.dedo = dice(q); caja.dataset.dedos = l.map(dice).join(';');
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
    const solo = () => { if (D.size) return; baja('solo', 0.1, -0.1); p.despues(600, () => sube('solo')); }; p.al(caja, 'click', e => { if (e.detail === 0) solo(); }); // teclado y demostración
    return { solo, get dedos() { return D.size; } };
  };

  /* Mis squishies: la vitrina con los 27 y, delante, uno grande para apretar. */
  P.squishies = p => {
    const mios = J.alfabeto.filter(J.tieneSquishy), ult = [J.squishyNuevo, J.squishySel, ...J.letras.map(l => l.id).reverse()].find(x => x && J.tieneSquishy(x)); let id = '', turno = 0, hablo = 0; J.squishyNuevo = '';
    const di = () => { if (id) { hablo = performance.now(); J.di(`${id}:de_${J.squishies[id]}`); } };
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: ult && di });
    p.el.innerHTML = `<div class="mimos"><div class="escaparate"><div class="letras-s"></div><button class="mimo"></button><button class="palabra-s"></button></div>
      <div class="vitrina" data-suyo><h2>Mis squishies <small>${mios.length} de 27</small></h2><div class="baldas">${J.alfabeto.map((x, i) => { const ya = J.tieneSquishy(x); return `<button class="sq ${ya ? 'ya' : 'no'} ${ya && J.nivel(x) === 3 ? 'brilla' : ''}" data-id="${x}" style="--c:${J.COLOR[i % 6]};--i:${i % 7}" aria-label="${J.may(x)}: ${ya ? J.palabras[J.squishies[x]][0] : 'squishy por descubrir'}">${J.fotoSquishy(x, { silueta: !ya })}<b class="etiq">${J.glifo(J.may(x), { grosor: 18 })}</b></button>`; }).join('')}</div></div></div>`;
    const caja = p.el.querySelector('.mimo'), baldas = p.el.querySelector('.baldas'), pal = p.el.querySelector('.palabra-s'), let2 = p.el.querySelector('.letras-s');
    const mano = J.apachurra(p, caja, { alApretar: n => { if (n % 7 === 0 && performance.now() - hablo > 9000 && !J.hablando()) di(); }, alSoltar: () => { if (!J.tresd) J.chispasEn(caja, { n: 5, forma: 'c', colores: ['#ff9ecb', '#ffd1e6', '#c9b2ff', '#fff'], vel: 260 }); } });
    const elige = async (x, habla = true) => {
      const yo = ++turno; p.el.querySelectorAll('.sq').forEach(b => b.classList.toggle('sel', b.dataset.id === x)); id = J.squishySel = x;
      const trae = J.tresd && J.tres.M.tipos.squishy?.trae?.(x); if (trae && !trae.hecho) await Promise.race([trae, new Promise(ok => setTimeout(ok, 900))]).catch(() => {}); if (!p.vivo || yo !== turno) return;
      const w = J.squishies[x]; caja.innerHTML = J.squishy(x); caja.setAttribute('aria-label', 'Apachurrar: ' + J.palabras[w][0]); caja.classList.toggle('brilla', J.nivel(x) === 3); pal.innerHTML = J.palabraHTML(w, x); let2.dataset.l = J.may(x) + J.min(x); let2.innerHTML = J.glifo(J.may(x), { linea: true }) + J.glifo(J.min(x), { linea: true });
      J.anima(caja, 'llega', 900); p.despues(430, () => J.fx.squish(0.5)); if (habla) di();
    };
    p.al(baldas, 'click', e => { const b = e.target.closest('.sq'); if (!b) return; const x = b.dataset.id; if (b.classList.contains('no')) { J.fx.toque(); J.anima(b, 'no-n', 400); J.di(`${x}:nombre`); return; } J.fx.salto(); J.anima(b, 'brinca', 500); elige(x); });
    p.al(pal, 'click', () => { J.fx.toque(); J.anima(pal, 'late', 400); if (id) J.di(J.vozPalabra(J.squishies[id])); });
    if (ult) { elige(ult); const b = p.el.querySelector('.sq.sel'); baldas.scrollTop = b.offsetTop - baldas.clientHeight / 2 + b.offsetHeight / 2; } else { caja.innerHTML = J.squishy('a', { silueta: true }); caja.classList.add('vacia'); pal.hidden = true; J.di('a:nombre'); }
    p.ayuda(() => { if (ult) mano.solo(); J.señala(caja); }, 9000);
  };

  /* ============ Mis dinos ============ */
  P.album = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:album') });
    const c = J.conocidas();
    p.el.innerHTML = `<div class="hoja"><h2>Mis dinos <small>${c.length} de 27</small></h2><div class="rejilla dinos">${J.alfabeto.map(id => { const ya = c.includes(id); return `<button class="${ya ? 'ya' : ''}" data-id="${id}" aria-label="${ya ? J.L[id].dino : 'Dino por descubrir'}">${J.dino(id, ya ? {} : { silueta: true })}<b>${ya ? J.L[id].dino.replace(new RegExp(J.min(id), 'i'), '<em>$&</em>') : J.may(id)}</b></button>`; }).join('')}</div></div>`;
    J.di('comun:album');
    p.al('.rejilla', 'click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; if (b.classList.contains('ya')) { J.fx.salto(); J.anima(b, 'brinca', 500); J.chispasEn(b, { n: 10 }); J.di(`${id}:nombre`, `${id}:de_${J.uno(J.L[id].palabras)}`); } else { J.fx.toque(); J.anima(b, 'no-n', 400); J.di(`${id}:nombre`); } });
  };

  /* ============ ABC: escuchar cualquier letra ============ */
  P.abc = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:abc') });
    p.el.innerHTML = `<div class="hoja"><div class="visor"><div class="grande-l"></div><div class="fotos"></div></div><div class="rejilla letras">${J.alfabeto.map((id, i) => `<button class="${J.rescatada(id) ? 'ya' : ''}" data-id="${id}" style="--c:${J.COLOR[i % 6]}" aria-label="${J.may(id)}">${J.glifo(J.may(id), { grosor: 18 })}</button>`).join('')}</div></div>`;
    const ver = async (id, habla = true) => {
      const l = J.L[id];
      p.el.querySelectorAll('.letras button').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
      p.el.querySelector('.grande-l').innerHTML = J.glifo(l.may, { linea: true }) + J.glifo(l.min, { linea: true });
      p.el.querySelector('.fotos').innerHTML = l.palabras.slice(0, 3).map(w => `<button data-w="${w}">${J.imagen(w)}<b>${J.palabraHTML(w, id)}</b></button>`).join('');
      J.repite(() => J.di(`${id}:nombre`, `${id}:suena`)); if (habla) J.di(`${id}:nombre`, `${id}:suena`);
      p.el.querySelector('.fotos').onclick = e => { const b = e.target.closest('button'); if (b) { J.anima(b, 'late', 500); J.di(`${id}:de_${b.dataset.w}`); } };
    };
    ver('a', false); J.di('comun:abc');
    p.al('.letras', 'click', e => { const b = e.target.closest('button'); if (b) { J.fx.toque(); J.anima(b, 'late', 400); ver(b.dataset.id); } });
  };

  /* ============ Taller ============ */
  P.taller = p => {
    J.barra({ salir: () => J.ir('mapa', { recien: true }), repite: () => J.di('comun:taller') });
    const TABS = [['casco', 'Cascos'], ['color', 'Colores'], ['patines', 'Patines'], ['estela', 'Estelas']]; let tab = 'casco';
    p.el.innerHTML = `<div class="taller"><div class="modelo"><div class="rapi-t" data-suyo></div><div class="estela-t"></div></div><div class="estante"><div class="tabs">${TABS.map(([k, t]) => `<button data-t="${k}">${t}</button>`).join('')}</div><div class="rejilla cosas-t"></div></div></div>`;
    const modelo = p.el.querySelector('.rapi-t'), est = p.el.querySelector('.cosas-t');
    const pinta = pose => {
      modelo.innerHTML = J.heroe(pose || 'quieto'); p.el.querySelector('.estela-t').innerHTML = J.estela(J.E.puesto.estela).repeat(3);
      p.el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('sel', b.dataset.t === tab));
      est.innerHTML = J.tienda[tab].map(x => { const tiene = J.E.tiene[tab].includes(x.id), puesto = J.E.puesto[tab] === x.id; return `<button data-x="${x.id}" class="${puesto ? 'sel' : ''} ${tiene ? 'ya' : J.E.rayitos >= x.precio ? 'puede' : 'caro'}" aria-label="${x.nombre}">${tab === 'estela' ? J.estela(x.id) : J.heroe('quieto', { [tab]: x.id })}<b>${x.nombre}</b><span class="precio">${puesto ? J.ic.si : tiene ? 'Ponérmelo' : J.rayito() + x.precio}</span></button>`; }).join('');
    };
    pinta(); J.di('comun:taller');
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
    const fondo = () => { paisaje.innerHTML = ''; J.pintarEscena(paisaje, J.E.fondoMundo, { suelo: true }); }; fondo();
    const esS = k => k.startsWith('squishy:'), figura = k => k.startsWith('dino:') ? J.dino(k.slice(5)) : esS(k) ? J.squishy(k.slice(8)) : J.dibujo(k);
    const pintaCajon = () => {
      const usadas = {}; J.E.mundo.forEach(o => { usadas[o.k] = (usadas[o.k] || 0) + 1; });
      const todo = [...J.alfabeto.filter(J.tieneSquishy).map(id => ['squishy:' + id, 1]), ...Object.entries(J.E.pegatinas), ...J.conocidas().map(id => ['dino:' + id, 1])].filter(([k, c]) => c > (usadas[k] || 0));
      cajon.innerHTML = todo.map(([k, c]) => `<div class="pega" data-k="${k}">${figura(k)}${c - (usadas[k] || 0) > 1 ? `<b>${c - (usadas[k] || 0)}</b>` : ''}</div>`).join('') || (J.E.mundo.length ? '' : '<p>Gana pegatinas jugando y pégalas aquí.</p>');
    };
    const pintaTab = () => { tab.innerHTML = J.E.mundo.map((o, i) => `<div class="pegada${esS(o.k) ? ' blanda' : ''}" ${o.k.includes(':') ? '' : J.f3('pega', o.k)} data-i="${i}" style="left:${o.x * 100}%;top:${o.y * 100}%">${figura(o.k)}</div>`).join(''); };
    pintaCajon(); pintaTab(); J.di('comun:mimundo');
    p.al('.fondos', 'click', e => { const b = e.target.closest('button'); if (b) { J.E.fondoMundo = +b.dataset.n; J.guarda(); J.fx.toque(); fondo(); } });
    let a = null; /* arrastre en curso */
    p.al(p.el, 'pointerdown', e => {
      const d = e.target.closest('.cajon .pega, .pegada'); if (!d || a) return;
      a = { d, k: d.dataset.k, i: d.dataset.i, x0: e.clientX, y0: e.clientY, fuera: d.classList.contains('pegada'), id: e.pointerId };
      if (a.fuera) { a.k = J.E.mundo[a.i].k; e.preventDefault(); levanta(e); }
    });
    const levanta = e => { a.f = J.n(`<div class="arrastra">${figura(a.k)}</div>`, document.body); a.d.style.opacity = 0.25; mueve(e); J.fx.toque(); };
    const mueve = e => { a.f.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`; };
    p.al(document, 'pointermove', e => {
      if (!a || e.pointerId !== a.id) return;
      if (!a.f) { /* hacia arriba, aunque sea en diagonal, saca la pegatina; de lado desliza el cajón */
        if (a.y0 - e.clientY > 14) levanta(e); else if (a.des || Math.abs(e.clientX - a.x0) > 10) { a.des = true; cajon.scrollLeft -= e.clientX - (a.xu ?? a.x0); }
        a.xu = e.clientX; return;
      }
      mueve(e);
    });
    const suelta = e => {
      if (!a || e.pointerId !== a.id) return; const b = a; a = null;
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
    const JUEGOS = [['carrera', 'Carrera', 'rocket', 1], ['globos', 'Globos', 'balloon', 1], ['traza', 'Escribir', 'pencil', 1], ['comilon', 'Dino comilón', 't-rex', 2], ['parejas', 'Parejas', 'game-die', 3], ['palabra', 'Letra perdida', 'open-book', 4], ['arma', 'Armar palabras', 'package', 7], ['puente', 'Puente ABC', 'locomotive', 10]];
    p.el.innerHTML = `<div class="hoja"><h2>Recreo</h2><div class="rejilla juegos">${JUEGOS.map(([k, t, d, min]) => { const va = n >= min || J.E.todo; return `<button data-j="${k}" class="${va ? 'ya' : 'no'}">${J.dibujo(d)}<b>${t}</b>${va ? '' : `<span class="falta">${J.ic.candado}${min} ${min === 1 ? 'letra' : 'letras'}</span>`}</button>`; }).join('')}</div></div>`;
    J.di('comun:recreo');
    p.al('.rejilla', 'click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('no')) { J.fx.mal(); J.anima(b, 'no-n', 400); J.di('comun:bloqueada'); return; } J.fx.turbo(); J.ir('suelto', { juego: b.dataset.j }); });
  };
  P.suelto = async (p, { juego }) => {
    const ids = J.conocidas(), id = J.repaso(1, ids.length ? ids : ['a'])[0], n = J.L[id].mundo;
    J.barra({ salir: () => J.ir('recreo'), repite: () => {} }); J.musica(J.mundos[n].id);
    J.pintarEscena(J.n('<div class="paisaje"></div>', p.el), n, { suelo: false, brillo: 0.2 });
    const sabe = ([a, b]) => J.alfabeto.slice(a, b).filter(x => ids.includes(x)).length, trozos = J.baraja([[0, 9], [9, 18], [18, 27]]).sort((a, b) => sabe(b) - sabe(a)), trozo = J.uno([trozos[0], ...trozos.slice(1).filter(x => sabe(x) >= 5)]);
    let q = p.hijo(); await J.juegos[juego](q, juego === 'puente' ? { desde: trozo[0], hasta: trozo[1] } : { id }); q.cerrar();
    q = p.hijo(); await J.premio(q, Math.random() < 0.5 ? 'pegatina' : 'rayitos'); q.cerrar();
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
    J.n(`<div class="siesta"><div>${J.heroe('dormir')}</div><div class="dos">${boton('grande si', J.ic.si, 'Descansar')}${boton('mas', J.ic.seguir, 'Una más')}</div></div>`, p.el);
    const [a, b] = p.el.querySelectorAll('.btn');
    p.al(a, 'click', async () => { J.fx.bien(); await p.di('comun:adios'); J.ir('titulo'); }); p.al(b, 'click', () => { J.fx.toque(); seguir(); });
    J.di('comun:descanso' + (J.E.puesto.personaje === 'rapi' ? '' : '2'));
  };

  /* ============ Zona de mayores ============ */
  J.mayores = () => {
    const d = document.querySelector('#mayores'); J.calla();
    const a = 6 + Math.floor(Math.random() * 4), b = 5 + Math.floor(Math.random() * 5), bien = a * b;
    const ops = J.baraja([bien, bien + a, bien - b, bien + 10 - (bien % 3)].filter((x, i, s) => s.indexOf(x) === i));
    d.innerHTML = `<div class="puerta"><h2>Zona de mayores</h2><p>¿Cuánto es ${a} × ${b}?</p><div class="cuentas">${ops.map(x => `<button data-v="${x}">${x}</button>`).join('')}</div><button class="cierra">Volver al juego</button></div>`;
    d.showModal();
    d.onclick = e => { const v = e.target.dataset?.v; if (v) { if (+v === bien) panel(d); else d.close(); } if (e.target.closest('.cierra')) d.close(); };
  };
  const panel = d => {
    const min = s => Math.round(s / 60), hoy = J.E.tiempo[J.hoy()] || 0, dias = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return [x, J.E.tiempo[J.hoy(x)] || 0]; });
    const max = Math.max(600, ...dias.map(x => x[1])), c = J.conocidas(), NIV = ['Sin empezar', 'Empezando', 'La reconoce', 'La domina'];
    const dudas = J.letras.flatMap(l => Object.entries(J.E.letras[l.id]?.conf || {}).map(([o, n]) => [n, l.id, o])).filter(x => x[0] >= 2).sort((x, y) => y[0] - x[0]).slice(0, 4);
    d.innerHTML = `<div class="panel"><header><h2>Zona de mayores</h2><button class="cierra">Volver al juego</button></header>
      <section><h3>Cómo va</h3><p>Ha rescatado <b>${c.length} de 27</b> letras y domina <b>${J.letras.filter(l => J.nivel(l.id) === 3).length}</b>. Hoy ha jugado <b>${min(hoy)} min</b>.</p>
        <div class="niveles">${J.alfabeto.map(id => `<span data-n="${J.nivel(id)}" title="${J.may(id)}: ${NIV[J.nivel(id)]}">${J.may(id)}</span>`).join('')}</div>
        <p class="leyenda">${NIV.map((t, i) => `<span data-n="${i}"></span>${t}`).join(' ')}</p>
        <p>${dudas.length ? 'Letras que confunde: ' + dudas.map(([, x, o]) => `<b>${J.may(x)}</b> con <b>${J.may(o)}</b>`).join(', ') + '. Búsquenlas juntos en un cuento o en un cartel.' : 'Todavía no hay letras que confunda a menudo.'}</p>
        <div class="dias">${dias.map(([x, s]) => `<div><i style="height:${Math.round(s / max * 100)}%"></i><b>${min(s)}</b><span>${x.toLocaleDateString('es', { weekday: 'short' })}</span></div>`).join('')}</div><p class="nota">Minutos de juego en los últimos siete días.</p></section>
      <section><h3>Ajustes</h3>
        <label>Nombre del niño <input id="aj-nombre" maxlength="20" autocomplete="off" value="${J.esc(J.E.nombre)}" placeholder="Aparece en la portada"></label>
        
        <label>Música <select id="aj-musica"><option value="2">Normal</option><option value="1">Bajita</option><option value="0">Apagada</option></select></label>
        <label>Proponer un descanso <select id="aj-descanso"><option value="10">A los 10 minutos</option><option value="15">A los 15 minutos</option><option value="20">A los 20 minutos</option><option value="30">A los 30 minutos</option><option value="0">Nunca</option></select></label>
        <label>Gráficos <select id="aj-graficos"><option value="3d">En 3D</option><option value="dibujo">Dibujados (si va lento)</option></select></label>
        <label class="fila-c"><input type="checkbox" id="aj-todo"> Abrir todas las letras y mundos</label></section>
      <section><h3>Cómo enseña</h3><p>Cada letra tiene cuatro pruebas de uno o dos minutos: conocerla y escribirla, atraparla en la carrera y dos juegos de sonido, parejas o palabras. Empieza por las vocales, sigue con las consonantes más frecuentes y no junta letras parecidas hasta que las domina. Cada día, antes de seguir, repasa las que más le cuestan.</p>
        <p>Diez o quince minutos al día enseñan más que una hora seguida. Si juegan juntos, pídele que busque en casa cosas que empiecen con la letra del día.</p></section>
      <section><h3>En el celular</h3><p>Para jugar a pantalla completa, como una aplicación: en iPhone abre el juego en Safari y toca Compartir y «Añadir a pantalla de inicio»; en Android, el menú de Chrome y «Añadir a pantalla de inicio».</p>
        ${J.E.codigo ? '' : '<p>El progreso se guarda en este aparato y en ese icono: que entre siempre por el mismo sitio.</p>'}</section>
      ${J.hayNube() ? `<section><h3>Su código secreto</h3>${J.E.codigo ? `<div class="dos">${J.E.codigo.split('-').map(cartaCodigo).join('<i>+</i>')}</div><p>Para seguir en otro celular o tableta: abre allí el juego, toca «Ya tengo código» en la portada y elige estos dos dibujos. El nombre del niño no se envía. Quien sepa el código puede ver y cambiar su progreso.</p>` : '<p>Todavía no tiene código. Se le da al tocar Jugar, con internet.</p>'}<button class="otro-codigo">Entrar con otro código</button></section>` : ''}
      <section><h3>Empezar de cero</h3><p>Borra letras, dinos, pegatinas y rayitos de este juego.</p><button class="borra">Borrar el progreso</button></section></div>`;
    const $ = s => d.querySelector(s);
    $('#aj-musica').value = J.E.musica; $('#aj-descanso').value = J.E.descanso; $('#aj-todo').checked = J.E.todo; $('#aj-graficos').value = J.graficos();
    $('#aj-nombre').oninput = e => { J.E.nombre = e.target.value.trim(); J.guarda(); };
    $('#aj-musica').onchange = e => J.ponMusica(+e.target.value);
    $('#aj-descanso').onchange = e => { J.E.descanso = +e.target.value; J.guarda(); };
    $('#aj-graficos').onchange = e => J.graficos(e.target.value, true);
    $('#aj-todo').onchange = e => { J.E.todo = e.target.checked; J.guarda(); };
    const oc = $('.otro-codigo'); if (oc) oc.onclick = () => { destino = 'entrar'; d.close(); };
    let seguro = false; $('.borra').onclick = e => { if (!seguro) { seguro = true; e.target.textContent = 'Toca otra vez para borrarlo todo'; return; } J.borraTodo(); d.close(); };
    d.scrollTop = 0;
  };
  let destino = '';
  J.cierraMayores = () => destino ? (J.ir(destino), destino = '') : J.ir(['mapa', 'titulo'].includes(J.dondeEstoy) ? J.dondeEstoy : 'mapa', J.dondeEstoy === 'mapa' ? { recien: true } : undefined);
}
