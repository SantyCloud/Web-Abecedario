/* Minijuegos. Cada uno recibe p (su pantalla) y {id} (la letra) y termina cuando su promesa se cumple.
   Reglas comunes: consignas por voz, nunca se pierde, los fallos enseñan («Esa es la pe»)
   y tras dos fallos se señala la respuesta. */
globalThis.J = globalThis.J || {};
{
  const G = J.juegos = {};
  const az = (a, b) => a + Math.random() * (b - a);
  /* En los cuatro juegos de buscar, el marcador enseña la letra. A ciegas (repaso de una letra que ya es fuerte) lleva los círculos vacíos: la oye y tiene que acordarse,
     y por eso ese acierto sí cuenta como saberla. data-id: para las pruebas. */
  const aCiegas = (id, repaso) => !!repaso && J.ficha(id).fuerza >= 60;
  /* Una explicación no hace esperar a quien ya se la sabe: con un toque en cualquier sitio (que contesta con chispas) se la salta. */
  const oToque = (p, ...r) => new Promise(ok => {
    const ab = new AbortController(), fin = () => { ab.abort(); ok(); }; p.alCerrar(() => ab.abort()); p.di(...r).then(fin);
    p.despues(600, () => { if (!ab.signal.aborted) p.el.addEventListener('pointerdown', e => { J.fx.toque(); J.chispas(e.clientX, e.clientY, { n: 10 }); fin(); }, { signal: ab.signal }); });
  });
  const marcador = (id, meta, ciego) => `<div class="marcador" data-id="${id}" ${J.f3('marcador', ciego ? '' : J.may(id))}>${`<i>${ciego ? '' : J.glifo(J.may(id))}</i>`.repeat(meta)}</div>`;

  /* ============ Conocer la letra: rescatarla de la tinta y descubrir sus palabras ============ */
  G.conoce = async (p, { id }) => {
    const l = J.L[id];
    p.el.innerHTML = `
      <div class="conoce">
        <div class="tinta"><div class="gota"></div>
          <button class="duo" aria-label="${l.may} ${l.min}">${J.glifo(l.may, { linea: true })}${J.glifo(l.min, { linea: true })}</button></div>
        <div class="cartas"></div>
      </div><div class="rapi-lado">${J.heroe('quieto')}</div>`;
    const duo = p.el.querySelector('.duo'), tinta = p.el.querySelector('.tinta'), gota = p.el.querySelector('.gota');
    J.preparaVoz(id, 'comun');
    J.repite(() => J.di(`${id}:esta`, `${id}:suena`));
    /* 1. Tres toques rompen la burbuja de tinta; cada toque dice el nombre. */
    J.di(`${id}:toca`);
    p.ayuda(() => { J.di(`${id}:toca`); J.señala(duo); }, 5000);
    await new Promise(ok => {
      let n = 0;
      p.al(duo, 'pointerdown', () => {
        if (n >= 3) return;
        n++; gota.dataset.n = n; J.fx.mancha(); J.anima(tinta, 'tiembla', 400);
        J.chispasEn(duo, { n: 14, colores: ['#3a1a5e', '#6b2fa0', '#2b1540'], forma: 'c', vel: 420 });
        if (n < 3) J.di(`${id}:nombre`); else ok();
      });
    });
    tinta.classList.add('libre'); J.fx.bien(); J.chispasEn(duo, { n: 40, vel: 520 });
    p.ayuda(null);
    p.el.querySelector('.rapi-lado').innerHTML = J.heroe('fiesta');
    await p.di(`${id}:esta`);
    J.anima(duo, 'late', 700);
    /* 2. Tres cartas sorpresa con palabras. Las sílabas suenan mientras, sin hacer esperar: si toca una carta, se callan. */
    J.di(`${id}:suena`);
    const cartas = p.el.querySelector('.cartas');
    cartas.innerHTML = l.palabras.slice(0, 3).map(w => `<button class="carta" data-w="${w}" aria-label="${J.t('Sorpresa')}"><span class="atras">${J.rayito()}</span><span class="cara">${J.imagen(w)}<b>${J.palabraHTML(w, id)}</b></span></button>`).join('');
    cartas.classList.add('entra'); J.fx.regalo();
    let faltan = 3, turno = 0, habla = null;
    p.ayuda(() => J.señala(cartas.querySelector('.carta:not(.vista)')), 4500);
    await new Promise(ok => J.toque(cartas, async e => {
      const c = e.target.closest('.carta'); if (!c) return;
      const nueva = !c.classList.contains('vista'), ultima = nueva && faltan === 1;
      if (nueva) { c.classList.add('vista'); J.fx.voltea(); faltan--; J.vuelaRayitos(c, 1); }
      J.anima(c, 'late', 600);
      if (c === habla) { J.chispasEn(c, { n: 9 }); J.fx.toque(); return; } // aún lo está diciendo: que acabe
      const yo = ++turno; habla = c;
      if (ultima) { p.ayuda(null); p.despues(2600, () => { if (yo === turno && J.hablando()) p.despues(1500, ok); else ok(); }); } // la última carta cierra el juego: con su voz entera o, si la corta tocando otra, a los 2,6 s (la palabra más larga dura 2,5; si aún la está diciendo, que acabe)
      const entera = await p.di(`${id}:de_${c.dataset.w}`);
      if (yo === turno) habla = null;
      if (ultima && entera) p.despues(250, ok);
    }, { signal: p.senal }));
  };

  /* ============ Trazar: la letra es una pista y Rapi la recorre bajo el dedo ============ */
  G.traza = async (p, { id, soloUna = false }) => {
    const l = J.L[id];
    J.preparaVoz(id, 'comun');
    J.repite(() => J.di(`${id}:traza`, 'comun:i_traza' + (J.E.puesto.personaje === 'rapi' ? '' : '2')));
    for (const [k, c] of (soloUna ? [l.may] : [l.may, l.min]).entries()) {
      const caja = J.caja(c), m = 24, vb = [-m, caja.y0 - m, caja.w + 2 * m, caja.y1 - caja.y0 + 2 * m], [, ...ts] = J.trazos[c];
      p.el.innerHTML = `<div class="traza ${k || id === 'nn' ? 'fina' : ''}"><svg viewBox="${vb.join(' ')}" fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${ts.map(t => `<path class="via-b" d="${J.trazo(t)}"/>`).join('')}${ts.map(t => `<path class="via" d="${J.trazo(t)}"/>`).join('')}
        ${ts.map(t => `<path class="raya" d="${J.trazo(t)}"/>`).join('')}${ts.map(t => `<path class="hecho" d="${J.trazo(t)}"/>`).join('')}
        <g class="gemas"></g><g class="flecha"><path d="M-3 -5 L3 0 L-3 5"/></g><circle class="salida" r="9"/></svg>
        <i class="corredor">${J.heroe('correr')}</i></div>`;
      const svg = p.el.querySelector('svg'), hechos = [...svg.querySelectorAll('.hecho')], corredor = p.el.querySelector('.corredor');
      const gemas = svg.querySelector('.gemas'), salida = svg.querySelector('.salida'), flecha = svg.querySelector('.flecha');
      hechos.forEach(h => { const L = h.getTotalLength(); h.style.strokeDasharray = `${L + 1} 9999`; h.style.strokeDashoffset = L + 1; h.style.opacity = 0; });
      const aPantalla = (x, y) => { const M = svg.getScreenCTM(), r = p.el.firstElementChild.getBoundingClientRect(); return [M.a * x + M.e - r.left, M.d * y + M.f - r.top, M.a]; };
      let antX = null;
      const ponRapi = (x, y) => { const [X, Y, e] = aPantalla(x, y); const t = Math.max(46, e * 34); if (antX !== null && Math.abs(x - antX) > 0.4) corredor.dataset.izq = x < antX ? 1 : 0; antX = x; corredor.style.cssText = `width:${t}px;transform:translate(${X - t / 2}px,${Y - t * 0.86}px)`; };
      if (!k) { J.di(`${id}:traza`, 'comun:i_traza' + (J.E.puesto.personaje === 'rapi' ? '' : '2')); } else J.di(`${id}:min`);
      let fallos = 0, aqui = null; // al girar el teléfono, Rapi vuelve a su sitio en el trazo
      p.al(window, 'resize', () => { if (aqui && corredor.isConnected) requestAnimationFrame(() => ponRapi(aqui.x, aqui.y)); });
      for (const [i, t] of ts.entries()) {
        const via = hechos[i], L = via.getTotalLength(), punto = t[0] === '.', pt = s => via.getPointAtLength(Math.min(L, Math.max(0, s)));
        const a = pt(0), b = pt(Math.min(L, 14));
        ponRapi(a.x, a.y); aqui = a;
        salida.setAttribute('cx', a.x); salida.setAttribute('cy', a.y);
        flecha.style.display = punto ? 'none' : '';
        if (!punto) { /* si sale hacia la izquierda, la flecha va más lejos: Rapi la taparía */
          const izq = b.x < a.x - 4, f = pt(izq ? 38 : 17), g0 = izq ? pt(32) : a, ang = Math.atan2(f.y - g0.y, f.x - g0.x) * 57.3; flecha.setAttribute('transform', `translate(${f.x} ${f.y}) rotate(${ang})`); }
        const nG = punto ? 0 : Math.max(2, Math.round(L / 26)), pos = Array.from({ length: nG }, (_, j) => L * (j + 1) / nG);
        gemas.innerHTML = pos.map(s => { const g = pt(s); return `<g class="gema" transform="translate(${g.x} ${g.y})"><path d="M1.500 -6 L-4 1 H-.5 L-1.500 6 L4 -1 H.5 Z"/></g>`; }).join('');
        const gs = [...gemas.children];
        let s = 0, activo = false, cogidas = 0;
        const guia = () => { /* una chispa recorre el trazo para mostrar la dirección */
          if (punto) { J.anima(salida, 'late', 600); return; }
          const c0 = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c0.setAttribute('r', 5); c0.setAttribute('class', 'guia'); svg.append(c0);
          let u = s; p.cuadro(dt => { u += dt * 95; const g = pt(u); c0.setAttribute('cx', g.x); c0.setAttribute('cy', g.y); if (u >= L || activo) { c0.remove(); return false; } });
        };
        p.despues(i || k ? 250 : 900, guia);
        p.ayuda(() => { J.di('comun:i_traza2'); guia(); }, 6000);
        await new Promise(ok => {
          const local = e => { const M = svg.getScreenCTM(); return [(e.clientX - M.e) / M.a, (e.clientY - M.f) / M.d]; };
          const avanza = e => {
            const [x, y] = local(e), tol = 25;
            if (punto) { if (Math.hypot(x - a.x, y - a.y) < 26) fin(); return; }
            let mejor = -1, dm = tol;
            for (let u = s; u <= Math.min(L, s + 30); u += 2) { const g = pt(u), d = Math.hypot(g.x - x, g.y - y); if (d <= dm) { dm = d; mejor = u; } }
            if (mejor > s) {
              s = mejor; const g = pt(s); via.style.opacity = 1; via.style.strokeDashoffset = L + 1 - s; ponRapi(g.x, g.y); aqui = g; salida.style.opacity = 0; flecha.style.display = 'none';
              while (cogidas < nG && pos[cogidas] <= s + 5) { gs[cogidas].classList.add('fuera'); J.fx.rayito(cogidas); J.chispasEn(gs[cogidas], { n: 5, vel: 160, colores: ['#ffd23f', '#fff'] }); cogidas++; }
              if (s >= L - 7) fin();
            }
          };
          const ab = new AbortController(), op = { signal: ab.signal };
          let acabado = false, dedo = -1;
          const fin = () => { if (acabado) return; acabado = true; ab.abort(); via.style.opacity = 1; via.style.strokeDashoffset = 0; salida.style.opacity = ''; J.fx.encaja(); ok(); };
          p.alCerrar(() => ab.abort());
          const pista = p.el.firstElementChild;
          pista.addEventListener('pointerdown', e => {
            e.preventDefault(); if (activo && dedo !== e.pointerId) return; dedo = e.pointerId; // el segundo dedo no estorba
            try { pista.setPointerCapture(e.pointerId); } catch {}
            const [x, y] = local(e), g = pt(s);
            activo = true;
            if (Math.hypot(x - g.x, y - g.y) > 34 && !punto) { fallos++; activo = false; if (fallos % 2 === 0) { J.di('comun:i_traza2'); } J.anima(corredor.firstElementChild, 'salta', 500); guia(); return; }
            avanza(e);
          }, op);
          pista.addEventListener('pointermove', e => { if (!activo || e.pointerId !== dedo) return; const js = e.getCoalescedEvents?.() || []; for (const x of js.length ? js : [e]) { avanza(x); if (acabado) break; } p.rearma(); }, op);
          for (const ev of ['pointerup', 'pointercancel']) pista.addEventListener(ev, e => { if (e.pointerId === dedo) activo = false; }, op);
        });
      }
      p.ayuda(null);
      gemas.innerHTML = ''; salida.style.display = flecha.style.display = 'none';
      corredor.innerHTML = J.heroe('fiesta');
      svg.classList.add('lista'); J.fx.bien(); J.chispasEn(svg, { n: 40, vel: 560 }); J.vuelaRayitos(svg, 3);
      J.anota(id, true, '', true);
      /* las sílabas, enteras y una sola vez: al acabar de escribirla el primer día. Mientras suenan (hasta 6 s), la letra va soltando chispas */
      let suena = true; const brilla = () => { if (!suena) return; const h = J.uno(hechos), q = h.getPointAtLength(Math.random() * h.getTotalLength()), M = svg.getScreenCTM(); J.chispas(M.a * q.x + M.e, M.d * q.y + M.f, { n: 5, vel: 150, colores: ['#ffd23f', '#fff', '#ff9ecb'] }); p.despues(330, brilla); }; p.despues(500, brilla);
      await p.di(!k && !soloUna ? `${id}:may` : J.ficha(id).paso < 1 ? `${id}:suena` : J.bien()); suena = false;
      await p.espera(350);
    }
  };

  /* ============ Carrera: Rapi patina a toda velocidad y atrapa la letra correcta ============
     Tres alturas (pista y dos raíles). Cada acierto dispara una acrobacia.
     letras: carrera larga, con una letra distinta en cada puerta. Si es floja, el marcador la enseña; si es fuerte, sale al atraparla. */
  G.carrera = async (p, { id, meta = 4, letras: larga, repaso }) => {
    if (larga?.length) { meta = larga.length; id = larga[0]; } else larga = null;
    const mundo = J.L[id].mundo, ciegas = Array.from({ length: meta }, (_, i) => aCiegas(larga ? larga[i] : id, larga || repaso)), avisa = larga || ciegas[0]; // avisa: hay que oír la letra en cada puerta
    p.el.classList.add('carrera');
    p.el.innerHTML = `<div class="paisaje"></div><div class="railes"><i><b></b></i><i><b></b></i></div><div class="cosas"></div>
      <div class="velocidad"></div><div class="corre"><div class="giro">
      <div data-pose="correr">${J.heroe('correr')}</div><div data-pose="salto">${J.heroe('salto')}</div><div data-pose="uy">${J.heroe('uy')}</div><div data-pose="fiesta">${J.heroe('fiesta')}</div><div data-pose="bola">${J.rapiBola()}</div></div></div>
      <div class="marcador${larga ? ' larga' : ''}" data-id="${id}">${ciegas.map((c, i) => `<i>${c ? '' : J.glifo(J.may(larga ? larga[i] : id))}</i>`).join('')}</div>`;
    const el = p.el, esc = J.pintarEscena(el.querySelector('.paisaje'), mundo, { suelo: true, mueve: true });
    const cosas = el.querySelector('.cosas'), corre = el.querySelector('.corre'), giro = el.querySelector('.giro'), railes = [...el.querySelectorAll('.railes i')], marcas = [...el.querySelectorAll('.marcador i')];
    let W, H, X, S, pisos, tam, lento, marcha, tope;
    const mide = () => {
      const r = el.getBoundingClientRect(); W = r.width; H = r.height;
      const suelo = H * (1 - J.pista);
      S = Math.min(H * 0.27, W * 0.34, 230); X = Math.max(S * 0.62, W * 0.2);
      const m = el.querySelector('.marcador'), techo = m.offsetTop < H / 2 ? m.offsetTop + m.offsetHeight : 0, cabe = suelo - techo - 13, gorda = Math.min(W * 0.2, 128); // la letra del carril de arriba pasa por debajo del marcador, sin taparse
      const sep = Math.min(H * 0.235, 210, Math.max(cabe / 2.68, (cabe - gorda) / 2)); pisos = [suelo, suelo - sep, suelo - 2 * sep]; tam = Math.min(sep * 0.68, gorda);
      railes.forEach((e, i) => { e.style.top = pisos[i + 1] + 'px'; });
      el.style.setProperty('--bola', tam + 'px'); corre.style.width = S + 'px';
      /* lento: en pantallas estrechas, más tiempo para elegir. tope: el ritmo que deja 2,2 s desde que sale la puerta hasta que llega a Rapi (0,14 de más: aún trae carrerilla de la acrobacia) */
      lento = Math.max(0.72, Math.min(1, W / 1500)); marcha = Math.min(W * 0.34, 430); tope = (W + tam - X - S * 0.18) / (marcha * lento * 2.34);
    };
    mide(); p.al(window, 'resize', () => gira());

    let piso = 0, y = pisos[0], vy = 0, x = X, ang = 0, vel = 1, ritmo = 1 + 0.08 * J.E.soltura, truco = null, px = 0, poseFija = 0, racha = 0, hechos = 0, espera = 0.6, puerta = null, fin = false, tEst = 0, errores = 0, dicha = false, movio = false, quietas = 0; // movio: ha tocado algo desde la puerta anterior; si no hay nadie jugando, lo que atrape Rapi solo ni suma ni resta
    const ritmoMax = ritmo + 0.25; // empieza según cómo le fue en las últimas carreras (soltura, de 0 a 6) y dentro de esta aún puede correr algo más
    let objs = [];
    const gira = () => { if (!el.clientWidth) return; const X0 = X, W0 = W; mide(); objs.forEach(o => { if (o.tipo === 'letra') o.y = pisos[o.piso] - 6; o.x = X + (o.x - X0) * W / W0; coloca(o); }); }; // al girar el teléfono, cada letra a su raíl y al mismo tiempo de Rapi
    const pose = n => { if (giro.dataset.pose !== n) giro.dataset.pose = n; };
    const fija = (n, s) => { pose(n); poseFija = s; };
    const ve = n => { n = Math.max(0, Math.min(2, n)); if (n === piso || truco || fin) return; piso = n; J.fx.salto(); };
    const pon = (html, x0, y0, tipo, extra = {}) => { const e = J.n(html, cosas); const o = { e, x: x0, y: y0, tipo, ...extra }; objs.push(o); coloca(o); return o; };
    const coloca = o => { o.e.style.transform = `translate(${o.x}px,${o.y}px) translate(-50%,-100%)`; };
    const rayos = (x0, piso0, n, arco = 0) => { for (let i = 0; i < n; i++) pon(`<i class="ray">${J.rayito()}</i>`, x0 + i * 46, pisos[piso0] - 14 - Math.sin(i / (n - 1 || 1) * Math.PI) * arco, 'ray', { n: i }); };
    const orden = () => J.di(quietas % 3 === 2 ? 'comun:i_carrera2' : '', `${id}:atrapa`); let novato = !J.E.sabeCorrer; let velP = '';

    const nuevaPuerta = facil => {
      const nT = hechos < 1 || facil ? 1 : 2, malas = J.trampas(id, nT, { evita: puerta?.malas || [] });
      const letras = J.baraja([[id, hechos < 2 || Math.random() < 0.5 ? 'M' : 'm'], ...malas.map(b => [b, Math.random() < 0.5 ? 'M' : 'm'])]);
      const sitios = J.baraja([0, 1, 2]).slice(0, letras.length);
      /* la correcta no debe caer siempre donde ya está Rapi */
      if (sitios[letras.findIndex(a => a[0] === id)] === piso && Math.random() < 0.7) sitios.reverse();
      const x0 = W + tam, cols = J.baraja(J.COLOR);
      puerta = { malas, x: x0, ayudada: facil, os: letras.map(([b, f], i) => pon(`<div class="ficha ${facil && b === id ? 'brilla' : ''}" ${J.f3('ficha', f === 'M' ? J.may(b) : J.min(b))} style="--c:${cols[i]}">${J.glifo(f === 'M' ? J.may(b) : J.min(b), { grosor: 18 })}</div>`, x0, pisos[sitios[i]] - 6, 'letra', { id: b, piso: sitios[i] })) };
      rayos(x0 + tam * 1.5, J.uno([0, 1, 2]), 4);
      if (larga) J.preparaVoz(...malas);
      if (quietas % 3 === 2) { const b = puerta.os.find(o => o.id === id); p.despues(700, () => { if (!b.visto) J.señala(b.e); }); } // dos puertas sin tocar nada: se le vuelve a decir cómo se juega, y la mano señala la buena
      if (!novato && !avisa && !J.hablando() && (hechos % 2 === 0 || facil)) orden(); novato = false;
    };

    /* ---- Acrobacias: cada una dura un par de segundos y suma rayitos ---- */
    const manchitas = n => { for (let i = 0; i < n; i++) pon(`<div class="manchita"><i><b></b></i></div>`, W + 60 + i * 95, pisos[0], 'mancha'); };
    const trucos = {
      bola: () => { manchitas(5); piso = 0; J.fx.turbo(); truco = { n: 'bola', t: 0, dur: 2.1 }; },
      trampolin: () => { piso = 0; pon(`<div class="trampolin"><i></i></div>`, X + W * 0.55, pisos[0], 'tramp'); truco = { n: 'trampolin', t: 0, dur: 9, sube: false }; },
      rizo: () => { piso = 0; const R = Math.min(H * 0.3, W * 0.3, (pisos[0] - 70) / 2); const o = pon(`<div class="rizo" style="width:${2 * R + 40}px;height:${2 * R + 40}px"><svg viewBox="0 0 100 100"><circle class="s" cx="50" cy="52.5" r="43"/><circle class="b" cx="50" cy="50" r="43"/><circle class="p" cx="50" cy="50" r="43"/><circle class="l" cx="50" cy="50" r="43"/></svg></div>`, W + R + 60, pisos[0] + 20, 'rizo', { R }); truco = { n: 'rizo', t: 0, dur: 9, o, fase: 0 }; },
      rampa: () => { piso = 0; pon(`<div class="rampa"></div>`, X + W * 0.6, pisos[0], 'rampa'); for (let i = 0; i < 7; i++) pon(`<i class="ray">${J.rayito()}</i>`, X + W * 0.6 + 150 + i * 62, pisos[0] - H * 0.16 - Math.sin(i / 6 * Math.PI) * H * 0.24, 'ray', { n: i }); truco = { n: 'rampa', t: 0, dur: 9, sube: false }; },
      acelera: () => { pon(`<div class="flechas"><i></i><i></i><i></i></div>`, X + W * 0.5, pisos[piso] + 4, 'acel'); rayos(X + W * 0.5 + 160, piso, 9); truco = { n: 'acelera', t: 0, dur: 2.2 }; },
    };
    const lista = J.baraja(['bola', 'trampolin', 'rampa', 'acelera']); lista.splice(1, 0, 'rizo'); lista.push('rizo', 'bola');

    const acierto = o => {
      const m = marcas[hechos]; if (larga && ciegas[hechos]) m.innerHTML = J.glifo(J.may(id)); m.classList.add('si');
      J.fx.bien(); J.chispas(X + S * 0.2, y - S * 0.5, { n: 26 }); J.vuelaRayitos([X + S * 0.2, y - S * 0.6], 5); if (movio) J.anota(id, true, '', !ciegas[hechos] || puerta.ayudada);
      hechos++; racha++; ritmo = Math.min(ritmoMax, ritmo + 0.04);
      if (hechos >= meta) { termina(); return; }
      const t = lista[(hechos - 1) % lista.length];
      J.di(`${id}:nombre`, racha === 5 ? 'comun:racha5' : t === 'rizo' ? 'comun:loop' : racha === 3 ? 'comun:racha3' : '');
      if (larga) { id = larga[hechos]; el.querySelector('.marcador').dataset.id = id; }
      p.despues(500, () => { if (!fin) trucos[t](); });
      espera = 0.5; truco = { n: 'previo', t: 0, dur: 0.6 };
    };
    const error = o => {
      racha = 0; errores++; ritmo = Math.max(0.75, Math.min(ritmo, tope) - 0.12); J.fx.mal(); fija('uy', 1); if (movio) J.anota(id, false, o.id);
      J.chispas(X + S * 0.2, y - S * 0.5, { n: 12, colores: ['#9a8fb0', '#cfc6df'], forma: 'c', vel: 200 });
      J.preparaVoz(o.id);
      J.di(`${o.id}:esa`, avisa ? '' : `${id}:atrapa`);
      espera = 1.6; puerta.facil = true;
    };
    let resolver;
    const termina = () => {
      fin = true; J.fx.fanfarria(); pose('fiesta'); poseFija = 99; J.confeti(110);
      objs.forEach(o => o.tipo === 'letra' && (o.fuera = true));
      J.E.soltura = Math.max(0, Math.min(6, J.E.soltura + (errores ? errores > 1 ? -1 : 0 : 1))); J.guarda();
      p.di('comun:meta').then(() => p.espera(300)).then(resolver);
    };

    const quita = o => { o.fuera = true; o.e.remove(); };
    p.cuadro(dt => {
      tEst += dt;
      const deseada = fin ? 0.35 : truco?.n === 'bola' || truco?.n === 'acelera' ? 2.3 : truco ? 1.5 : puerta && !puerta.hecha ? lento : 1;
      const enRizo = truco?.n === 'rizo' && truco.fase === 1;
      vel += ((enRizo ? 0 : deseada) - vel) * Math.min(1, dt * (enRizo ? 14 : 5));
      const paso = dt * vel * Math.min(ritmo, tope) * marcha;
      px += paso; esc.mover(px); const v2 = (0.42 / Math.max(0.6, vel)).toFixed(1) + 's'; if (v2 !== velP) { velP = v2; corre.style.setProperty('--vel', v2); }
      railes.forEach(e => { e.firstChild.style.transform = `translateX(${-px % 104}px)`; });
      el.classList.toggle('rapido', vel > 1.8);
      if (poseFija > 0) poseFija -= dt;

      if (truco) {
        truco.t += dt;
        if (truco.n === 'rizo') {
          const o = truco.o;
          if (!truco.fase && o.x <= X) { truco.fase = 1; truco.a = 0; J.fx.rizo(); pose('bola'); }
          if (truco.fase === 1) {
            truco.a += dt * 5.2; const a = truco.a, R = o.R; o.x = X;
            x = X + Math.sin(a) * R; y = pisos[0] - R + Math.cos(a) * R; ang -= dt * 900;
            if (Math.random() < 0.6) J.chispas(x, y - S * 0.2, { n: 2, vel: 90, colores: ['#ffd23f', '#fff'] });
            if (a >= Math.PI * 2) { truco.fase = 2; x = X; y = pisos[0]; ang = 0; vy = 0; J.vuelaRayitos([X, pisos[0] - R], 4); pose('correr'); truco.t = truco.dur - 0.7; }
          }
        }
        if (truco.sube) { vy += H * 1.75 * dt; y += vy * dt; ang += dt * (truco.n === 'rampa' ? 400 : 620); if (vy > 0 && y >= pisos[0]) { y = pisos[0]; vy = 0; ang = 0; truco.sube = false; truco.t = truco.dur; J.fx.encaja(); J.chispas(X, y, { n: 10, forma: 'c', colores: ['#fff', '#ffe9a8'], vel: 180 }); } }
        if (truco && truco.t >= truco.dur && !truco.sube) { truco = null; ang = 0; espera = 0.35; if (poseFija <= 0) pose('correr'); }
      }
      const volando = truco?.sube || enRizo;
      if (!volando) {
        const d = pisos[piso] - y; y += d * Math.min(1, dt * 11); x += (X - x) * Math.min(1, dt * 10);
        if (truco?.n === 'bola') { pose('bola'); ang += dt * 1100; }
        else if (poseFija <= 0) { ang = 0; pose(Math.abs(d) > 14 ? 'salto' : 'correr'); }
      } else if (truco.sube) pose(truco.n === 'rampa' ? 'salto' : 'bola');
      corre.style.transform = `translate(${x}px,${y}px) translate(-50%,-95%)`;
      giro.style.transform = ang ? `rotate(${ang}deg)` : '';

      for (const o of objs) {
        if (!(o.tipo === 'rizo' && enRizo)) o.x -= paso;
        coloca(o);
        const toca = Math.abs(o.x - x) < S * 0.3;
        if (o.tipo === 'ray' && Math.abs(o.x - x) < S * 0.42 && Math.abs(o.y - S * 0.1 - (y - S * 0.35)) < S * 0.6) { quita(o); J.gana(1); J.fx.rayito(o.n); J.chispas(o.x, o.y - 14, { n: 4, vel: 150, colores: ['#ffd23f', '#fff'] }); }
        else if (o.tipo === 'letra' && !o.visto && o.x - X < S * 0.18) {
          puerta.os.forEach(q => { q.visto = true; });
          const cogida = puerta.os.find(q => q.piso === piso);
          if (cogida) { cogida.id === id ? acierto(cogida) : error(cogida); quita(cogida); }
          else { puerta.facil = true; espera = 0.8; if (!avisa) orden(); }
          quietas = movio ? 0 : quietas + 1; movio = false;
          puerta.os.forEach(q => q !== cogida && q.e.classList.add('adios'));
          puerta.hecha = true;
        }
        else if (o.tipo === 'mancha' && toca) { quita(o); J.fx.pop(); J.chispas(o.x, o.y - 24, { n: 14, forma: 'c', colores: ['#3a1a5e', '#6b2fa0', '#ff5fa2'], vel: 380 }); J.gana(1); }
        else if (o.tipo === 'tramp' && toca && !o.ya && truco) { o.ya = true; J.anima(o.e, 'rebota', 400); J.fx.salto(); J.fx.turbo(); vy = -Math.sqrt(2 * H * 1.75 * Math.max(120, y - S * 0.95)); truco.sube = true; J.vuelaRayitos([X, y - H * 0.3], 3); }
        else if (o.tipo === 'rampa' && o.x < x + 10 && !o.ya && truco) { o.ya = true; J.fx.turbo(); vy = -Math.sqrt(2 * H * 1.75 * H * 0.36); truco.sube = true; }
        else if (o.tipo === 'acel' && toca && !o.ya) { o.ya = true; J.fx.turbo(); if (!J.hablando()) J.di('comun:turbo'); }
        if (o.x < -W * 0.7 - 200) quita(o);
      }
      objs = objs.filter(o => !o.fuera || (o.fuera && o.e.isConnected && o.tipo === 'letra' && (o.e.remove(), false)));

      if (!truco && !fin) {
        if (puerta?.hecha || !puerta) { espera -= dt;
          if (espera <= 0 && avisa && puerta && !dicha) { if (!J.hablando() || espera < -2.5) { dicha = true; espera = 0.7; orden(); } } // primero se oye cuál toca (cuando acabe lo que esté diciendo) y enseguida sale la puerta: así le queda tiempo para elegir
          else if (espera <= 0) { dicha = false; nuevaPuerta(puerta?.facil); } }
      }
    });

    const alTocar = e => {
      if (e.target.closest('button')) return; movio = true;
      if (truco && truco.n !== 'previo') { if ((truco.toques = (truco.toques || 0) + 1) <= 5) J.gana(1); J.fx.rayito(truco.toques); J.chispas(e.clientX, e.clientY, { n: 6, vel: 180 }); return; } // siempre contesta; rayitos, los cinco primeros
      const yy = e.clientY - el.getBoundingClientRect().top + tam * 0.3;
      ve(pisos.reduce((m, q, i) => (Math.abs(q - yy) < Math.abs(pisos[m] - yy) ? i : m), 0));
    };
    p.al(el, 'pointerdown', alTocar);
    p.al(el, 'pointermove', e => { if (e.buttons && !truco) alTocar(e); });
    p.al(document, 'keydown', e => { if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); movio = true; ve(piso + 1); } if (e.key === 'ArrowDown') { e.preventDefault(); movio = true; ve(piso - 1); } });
    J.repite(orden);
    J.preparaVoz(id, 'comun', ...(larga || J.mundos[mundo].letras));
    /* La primera vez no sale ninguna letra hasta que Rapi termina de explicarlo. */
    if (novato) espera = 1e9;
    p.di(novato ? 'comun:i_carrera' + (J.E.puesto.personaje === 'rapi' ? '' : '2') : '', `${id}:atrapa`).then(() => { if (novato) { espera = 0; J.E.sabeCorrer = true; J.guarda(); p.despues(700, () => { const b = puerta?.os.find(o => o.id === id); if (b && !b.visto) J.señala(b.e); }); } });
    await new Promise(ok => { resolver = ok; });
  };

  /* ============ Globos: explotar todas las formas de la letra ============ */
  G.globos = async (p, { id, meta = 5, repaso }) => {
    const ciego = aCiegas(id, repaso), mundo = J.L[id].mundo, tipo = ['globo', 'burbuja', 'globo', 'globo', 'planeta'][mundo];
    p.el.innerHTML = `<div class="cielo"></div>${marcador(id, meta, ciego)}`;
    const cielo = p.el.querySelector('.cielo'), marcas = [...p.el.querySelectorAll('.marcador i')];
    const orden = () => J.di(`${id}:explota`);
    J.repite(orden); J.preparaVoz(id, 'comun', ...J.mundos[mundo].letras);
    J.di(tipo === 'globo' ? 'comun:i_globos' : '', `${id}:explota`);
    let hechos = 0, fallos = 0, pista = false, t = 0, os = [], sinBuena = 0, pausa = false, T = 0, W = 0, H = 0, cols = 3, borde = 0;
    /* Suben por columnas anchas y cada columna va siempre a la misma velocidad: ningún globo alcanza a otro ni le tapa la letra. */
    const VEL = Array.from({ length: 40 }, () => az(0.085, 0.12)), contador = p.el.querySelector('.marcador');
    const mide = () => {
      if (!cielo.clientWidth || !cielo.clientHeight) return false;
      W = cielo.clientWidth; H = cielo.clientHeight; T = Math.min(W / 3.9, Math.max(84, Math.min(innerWidth * 0.23, innerHeight * 0.2, 150))); cols = Math.max(3, Math.floor(W / (T * 1.3)));
      borde = Math.max(0, contador.getBoundingClientRect().bottom - cielo.getBoundingClientRect().top); return true;
    };
    const columnas = () => Array.from({ length: cols }, (_, i) => i);
    const crea = (alto = H + T * 0.8, c = J.uno(columnas().filter(i => !os.some(o => o.c === i && o.y > H - T * 1.2)))) => {
      if (c === undefined) return; // no hay sitio: más tarde
      const buenas = os.filter(o => o.id === id && !o.va).length, buena = buenas < 1 || (buenas < 3 && Math.random() < 0.42), b = buena ? id : J.uno(J.trampas(id, 4));
      const f = Math.random() < 0.5 ? 'M' : 'm', color = J.uno(J.COLOR);
      const e = J.n(`<button class="flota ${tipo}" ${J.f3('globo', [f === 'M' ? J.may(b) : J.min(b), color, tipo].join('|'))} style="--c:${color};width:${T}px" aria-label="${f === 'M' ? J.may(b) : J.min(b)}">${J.glifo(f === 'M' ? J.may(b) : J.min(b), { grosor: 18 })}</button>`, cielo);
      os.push({ e, id: b, c, y: alto, dx: az(-0.04, 0.04), f: az(0, 6), T, va: 0 });
    };
    mide(); { const cs = J.baraja(columnas()); [0.75, 0.55, 0.9].forEach((q, i) => crea(H * q, cs[i])); }
    p.al(window, 'resize', () => { /* al girar el teléfono cambian las columnas: cada globo va a la más cercana donde quepa (primero los buenos) y el que no cabe se quita */
      const H0 = H, antes = cols; if (!mide()) return; const k = H / H0, puestos = [];
      for (const o of os.sort((a, b) => (b.id === id) - (a.id === id))) {
        o.y *= k; o.T = T; const x = (o.c + 0.5) / antes, c = columnas().sort((a, b) => Math.abs((a + 0.5) / cols - x) - Math.abs((b + 0.5) / cols - x)).find(c => !puestos.some(q => q.c === c && Math.abs(q.y - o.y) < T * 1.9));
        if (c === undefined || o.va) o.va = Math.max(o.va, 0.25); else { o.c = c; puestos.push(o); }
      }
    });
    let listo; const fin = new Promise(ok => { listo = ok; });
    const parar = p.cuadro(dt => {
      t += dt; sinBuena -= dt;
      if (sinBuena <= 0 && os.length < Math.min(9, 3 + innerWidth / 130)) { crea(); sinBuena = az(0.45, 0.9); }
      for (const o of os) {
        o.y -= H * VEL[o.c] * dt * (1 + hechos * 0.05); if (!o.va && o.y - o.T * 0.56 <= borde) o.va = 0.001; // llega al contador: se encoge y se va, sin pasarle por delante
        let w = o.T; if (o.va) { o.va += dt; w = o.T * Math.max(0, 1 - o.va / 0.25); if (o.va > 0.4) { o.e.remove(); o.fuera = true; continue; } } // un momento a cero antes de quitarlo: así en 3D no revienta
        if (w !== o.w) o.e.style.width = (o.w = w) + 'px';
        o.e.style.transform = `translate(${(o.c + 0.5) * W / cols + (o.dx + Math.sin(t * 1.3 + o.f) * 0.08) * o.T - w / 2}px,${o.y - w / 2}px)`;
      }
      os = os.filter(o => !o.fuera);
    });
    p.al(cielo, 'pointerdown', e => {
      const b = e.target.closest('.flota'), o = os.find(q => q.e === b); if (!o || hechos >= meta || ((pausa || o.va) && o.id !== id) || b.classList.contains('palido')) return; // la buena vale siempre, aunque acabe de fallar o ya se esté yendo
      if (o.id === id) {
        o.fuera = true; J.fx.pop(); J.chispasEn(b, { n: 22, vel: 420 }); b.remove(); J.anota(id, true, '', !ciego || fallos > 1 || pista); marcas[hechos].classList.add('si'); hechos++; J.vuelaRayitos([e.clientX, e.clientY], 2); fallos = 0; pista = false;
        if (hechos >= meta) { parar(); os.forEach(q => { J.chispasEn(q.e, { n: 6 }); q.e.remove(); }); J.fx.fanfarria(); p.di(J.bien()).then(listo); }
        else if (hechos % 2) J.di(`${id}:nombre`); else if (ciego) orden();
      } else {
        pausa = true; p.despues(700, () => { pausa = false; }); // da tiempo a oír qué letra era
        fallos++; J.fx.mal(); J.anima(b, 'no', 500); b.classList.add('palido'); J.anota(id, false, o.id);
        J.di(`${o.id}:esa`, `${id}:explota`);
        if (fallos >= 2) os.filter(q => q.id === id && !q.va).forEach(q => J.señala(q.e));
      }
    });
    p.ayuda(() => { orden(); pista = true; J.señala(os.find(o => o.id === id && !o.va && o.y > borde + T)?.e); }, 6500);
    await fin;
  };

  /* ============ Squishies: apachurrar los que llevan la letra ============
     Seis mochis en una estantería, cada uno con su letra en la panza. Son bichitos sin nombre, a propósito: una jirafa con una L
     enseñaría que «jirafa» va con L. La forma y el color salen al azar y no dan pistas. El primero que acierta se queda un rato, por el gusto de apretarlo. */
  const zona = el => { /* sitio libre por debajo del marcador, en píxeles */
    const s = getComputedStyle(el), r = el.getBoundingClientRect(), m = el.querySelector('.marcador').getBoundingClientRect(), x = parseFloat(s.paddingLeft), y = Math.max(parseFloat(s.paddingTop), m.bottom - r.top + 10);
    return { x, y, w: r.width - x - parseFloat(s.paddingRight), h: r.height - y - parseFloat(s.paddingBottom) };
  };
  const ROSAS = ['#ff5fa2', '#ff8fc4', '#ffc2dd', '#ff6b7f', '#fff'];
  const barajaLetras = (id, malas, buenas, n) => J.baraja([...Array(buenas).fill(id), ...Array.from({ length: n - buenas }, (_, i) => malas[i % malas.length])]);
  G.squishy = async (p, { id, meta = 5, repaso }) => {
    const ciego = aCiegas(id, repaso), N = 6, mundo = J.L[id].mundo, malas = J.trampas(id, 4), verbo = J.uno(['toca', 'atrapa']);
    p.el.innerHTML = `${marcador(id, meta, ciego)}
      <div class="repisas" ${J.f3('repisas', mundo)} data-n="${mundo}">${'<div class="celda"><button class="blando"></button></div>'.repeat(N)}</div>`;
    const mueble = p.el.querySelector('.repisas'), marcas = [...p.el.querySelectorAll('.marcador i')];
    const orden = () => J.di(`${id}:${verbo}`); J.repite(orden); J.preparaVoz(id, 'comun', ...malas); orden();
    const FORMAS = [1, 2, 3, 4, 5], TINTAS = Object.keys(J.mochis); if (J.tresd) FORMAS.forEach(x => J.tres.M.tipos.squishy?.trae?.('mochi' + x));
    let hechos = 0, fallos = 0, pista = false, pausa = false, fin = false, mimado = false, resolver;
    const os = [...mueble.querySelectorAll('.blando')].map((e, i) => ({ e, i, t: 0, k: 0 }));
    const buenos = () => os.filter(o => o.id === id && !o.hecho && !o.sale);
    /* el mueble asoma por los lados y, al estar más cerca, se ve algo mayor: por eso se deja aire */
    const mide = () => { const z = zona(p.el), W = z.w * 0.955 - 8, prueba = c => Math.min(W / (c + 0.3), z.h / (6 / c * 1.12 + 0.46)), c = [2, 3, 6].reduce((a, b) => (prueba(b) > prueba(a) + 1 ? b : a)), s = prueba(c), f = Math.min((z.h - s * 0.46) / (6 / c), s * (c === 6 ? 1.2 : 1.3));
      mueble.dataset.cols = c; mueble.style.cssText = `--c:${c};--s:${s.toFixed(1)}px;--f:${f.toFixed(1)}px;width:${Math.min(W - s * 0.3, c * s * 1.2).toFixed(1)}px;top:${(z.y + s * 0.2 + (z.h - f * 6 / c - s * 0.46) / 2).toFixed(1)}px`; };
    mide(); p.al(window, 'resize', mide);
    const pon = (o, letra) => {
      const c = Math.random() < 0.5 ? J.may(letra) : J.min(letra), otros = os.filter(q => q !== o && q.m), n = x => otros.filter(q => q.forma === x).length, pocas = Math.min(...FORMAS.map(n));
      const forma = J.uno(FORMAS.filter(x => n(x) === pocas)), color = J.uno(TINTAS.filter(x => !otros.some(q => q.color === x))); // que no se repitan
      Object.assign(o, { id: letra, m: {}, forma, color, hecho: false, sale: false, mimo: false, t: 0, k: 0 });
      o.e.className = 'blando'; o.e.dataset.l = c; o.e.setAttribute('aria-label', c); o.e.innerHTML = J.mochi(forma, color, c).replace(/^<svg /, '<svg data-capa="mesa" '); J.anima(o.e, 'llega', 700);
    };
    const quita = (o, letra) => { if (o.sale) return; o.sale = true; o.e.classList.remove('palido', 'contento'); o.e.classList.add('sale'); p.despues(330, () => pon(o, letra)); };
    const trampa = () => { const n = x => os.filter(o => o.id === x && !o.sale).length, m = Math.min(...malas.map(n)); return J.uno(malas.filter(x => n(x) === m)); };
    /* Se va el que ya acertó. Siempre quedan uno o dos buenos, y no siempre en el mismo sitio. */
    const relevo = o => {
      const faltan = Math.min(2, meta - hechos) - buenos().length, otro = J.uno(os.filter(q => q !== o && q.id !== id && !q.sale && !q.e.dataset.dedo && !q.e.classList.contains('palido')));
      if (faltan > 0 && otro && Math.random() < 0.75) { quita(o, trampa()); quita(otro, id); } else quita(o, faltan > 0 ? id : trampa());
    };
    const corazones = (o, n) => J.chispasEn(o.e, { n, forma: 'h', colores: ROSAS, vel: 300 });
    const aprieta = o => {
      if (o.sale || !o.id) return; // o aún no ha caído en su sitio
      if (o.hecho || fin) { o.t = 0; corazones(o, 5); J.fx.rayito(o.k++); return; }
      if (o.id === id) {
        const ayudado = fallos > 1 || pista; pista = false; o.hecho = true; o.mimo = !mimado; mimado = true; o.t = 0; hechos++; fallos = 0; marcas[hechos - 1].classList.add('si'); J.anota(id, true, '', !ciego || ayudado); os.forEach(q => { if (q !== o && q.mimo) q.mimo = false; });
        o.e.classList.add('contento'); o.e.querySelector('.manita')?.remove(); J.fx.bien(); corazones(o, 14); J.vuelaRayitos(o.e, 2);
        if (hechos >= meta) { acaba(); return; }
        J.di(`${id}:${ciego && hechos % 2 === 0 ? verbo : 'nombre'}`);
      } else if (!pausa && !o.e.classList.contains('palido')) {
        pausa = true; p.despues(700, () => { pausa = false; }); // da tiempo a oír qué letra era
        fallos++; J.fx.mal(); J.anota(id, false, o.id); J.anima(o.e, 'niega', 620); o.e.classList.add('palido'); const m = o.m; p.despues(2000, () => { if (o.m === m) o.e.classList.remove('palido'); });
        J.di(`${o.id}:esa`, `${id}:${verbo}`); if (fallos >= 2) buenos().forEach(q => J.señala(q.e));
      }
    };
    const acaba = async () => {
      fin = true; p.ayuda(null); await p.di(`${id}:nombre`); J.fx.fanfarria(); J.confeti(60);
      os.forEach((o, i) => { o.e.classList.remove('palido'); p.despues(i * 90, () => { o.e.classList.add('baila'); corazones(o, 5); }); });
      await p.di(J.bien()); await p.espera(900); resolver(); // un momento más para apretarlos todos
    };
    os.forEach(o => J.apachurra(p, o.e, { alApretar: () => aprieta(o) }));
    barajaLetras(id, malas, 2, N).forEach((x, i) => p.despues(i * 90, () => { pon(os[i], x); if (i > 2) J.fx.squish(0.3); }));
    p.cuadro(dt => { for (const o of os) if (o.hecho && !o.sale && !fin) {
      if (o.e.dataset.dedo) { o.t = 0; if ((o.r = (o.r || 0) + dt) > 0.3) { o.r = 0; corazones(o, 2); J.fx.rayito(o.k++); } } // mientras lo aprieta, siguen saliendo
      else if ((o.t += dt) > (o.mimo ? 2.4 : 0.5)) relevo(o);
    } });
    p.ayuda(() => { orden(); pista = true; J.señala(J.uno(buenos())?.e); }, 6500);
    await new Promise(ok => { resolver = ok; });
  };

  /* ============ Pop pop: hundir las burbujas que llevan la letra, y luego todas por gusto ============ */
  G.popit = async (p, { id, meta = 5, repaso }) => {
    const ciego = aCiegas(id, repaso), mundo = J.L[id].mundo, malas = J.trampas(id, 4), suelto = J.dondeEstoy === 'suelto', suya = J.moldes[mundo];
    const forma = J.uno(suelto ? J.moldes.filter(x => x !== G.popit.ultima) : J.E.tema === 'rosita' ? [suya, 'corazon', 'nube'] : [suya]); G.popit.ultima = forma; // en el recreo, cada vez una figura
    const letras = barajaLetras(id, malas, meta, 12).map(x => [x, Math.random() < 0.5 ? J.may(x) : J.min(x)]);
    p.el.innerHTML = `${marcador(id, meta, ciego)}
      <div class="popit" ${J.f3('popit')}>${letras.map(([x, c]) => `<button class="burb" data-id="${x}" data-l="${c}" aria-label="${c}">${J.glifo(c, { grosor: 18 })}</button>`).join('')}</div><div class="reloj" hidden><i></i></div>`;
    const caja = p.el.querySelector('.popit'), bs = [...caja.children], marcas = [...p.el.querySelectorAll('.marcador i')], reloj = p.el.querySelector('.reloj');
    const mide = () => {
      const z = zona(p.el), paso = m => Math.min(z.w / m.w, z.h / m.h, 190), m = [true, false].map(a => J.molde(forma, a)).sort((a, b) => paso(b) - paso(a))[0], s = paso(m);
      caja.dataset.par = `${forma}|${m.alto ? 'v' : 'h'}`; caja.style.cssText = `width:${m.w * s}px;height:${m.h * s}px;left:${z.x + (z.w - m.w * s) / 2}px;top:${z.y + (z.h - m.h * s) / 2}px;--p:${s}px`;
      bs.forEach((b, i) => { const [x, y] = m.hoyos[i]; b.style.cssText = `left:${x / m.w * 100}%;top:${y / m.h * 100}%;--c:${J.colorMolde(m, y)}`; });
      if (!J.tresd) { caja.querySelector('.molde')?.remove(); caja.insertAdjacentHTML('afterbegin', J.dibujaMolde(m)); }
    };
    mide(); p.al(window, 'resize', mide);
    const orden = () => J.di(`${id}:explota`); J.repite(orden); J.preparaVoz(id, 'comun', ...malas); orden();
    let hechos = 0, fallos = 0, pista = false, pausa = false, fase = 'busca', hundidas = 0, listo; const fin = new Promise(ok => { listo = ok; });
    const buenas = () => bs.filter(b => b.dataset.id === id && !b.classList.contains('hundida'));
    const hunde = (b, n) => { b.classList.add('hundida'); J.fx.popit(n); J.chispasEn(b, { n: 9, forma: 'c', colores: ['#fff', '#ffe27a', b.style.getPropertyValue('--c')], vel: 300 }); };
    const gusto = async () => { /* todas vuelven a salir y durante cuatro segundos (doce en el recreo) se explotan todas, también pasando el dedo */
      fase = 'espera'; p.ayuda(null); J.repite(null); await p.di(`${id}:nombre`);
      caja.classList.add('gusto'); bs.forEach((b, i) => p.despues(i * 55, () => { b.classList.remove('hundida', 'palida'); J.fx.infla(i); })); J.di(J.bien()); await p.espera(780);
      fase = 'gusto'; marcas[0].parentElement.classList.add('se-va'); reloj.hidden = false; const i = reloj.firstElementChild, dura = suelto ? 12 : 4; let t = dura, antes = 1.6, vueltas = 0; J.señala(bs[5]);
      await new Promise(ok => p.cuadro(dt => { /* el tiempo corre desde la primera */
        if (!hundidas && !vueltas && antes > 0) antes -= dt; else t -= dt; i.style.width = Math.max(0, t / dura) * 100 + '%'; if (t > 0 && hundidas < bs.length) return;
        if (suelto && t > 1.5) { vueltas++; hundidas = 0; J.chispasEn(caja, { n: 24, vel: 520 }); bs.forEach((b, k) => p.despues(120 + k * 25, () => { b.classList.remove('hundida'); if (k % 2) J.fx.infla(k); })); return; } // queda tiempo: otra vez todas fuera
        ok(); return false;
      }));
      fase = 'fin'; if (vueltas || hundidas === bs.length) { J.chispasEn(caja, { n: 40, vel: 620 }); J.vuelaRayitos(caja, 5); await p.espera(250); }
      reloj.hidden = true; caja.classList.add('fiesta'); bs.forEach((b, k) => p.despues(k * 40, () => b.classList.remove('hundida'))); J.fx.fanfarria(); J.confeti(80); await p.di(`${id}:nombre`); await p.espera(250); listo();
    };
    const toca = (b, desliza) => {
      if (!b || b.classList.contains('hundida')) return;
      if (fase === 'gusto') { hunde(b, hundidas++); return; }
      if (fase !== 'busca' || desliza || b.classList.contains('palida')) return;
      if (b.dataset.id === id) {
        hunde(b, hechos); J.fx.bien(); marcas[hechos].classList.add('si'); hechos++; J.anota(id, true, '', !ciego || fallos > 1 || pista); fallos = 0; pista = false; J.vuelaRayitos(b, 2); b.querySelector('.manita')?.remove();
        if (hechos >= meta) gusto(); else if (hechos % 2) J.di(`${id}:nombre`); else if (ciego) orden();
      } else if (!pausa) { // la buena cuenta siempre, aunque acabe de fallar
        pausa = true; p.despues(700, () => { pausa = false; });
        fallos++; J.fx.mal(); J.anota(id, false, b.dataset.id); J.anima(b, 'rebota', 620); b.classList.add('palida'); p.despues(2000, () => b.classList.remove('palida'));
        J.di(`${b.dataset.id}:esa`, `${id}:explota`); if (fallos >= 2) J.señala(J.uno(buenas()));
      }
    };
    /* la burbuja más cercana al dedo: están tan juntas que sus zonas se pisan, y tocar el borde de una no puede contar como la vecina */
    const cerca = e => {
      if (e.type === 'click') return e.target.closest('.burb'); // teclado
      const r = caja.getBoundingClientRect(), k = r.width / caja.offsetWidth, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; let m = null, d = bs[0].offsetWidth * 0.6;
      for (const b of bs) { const n = Math.hypot(b.offsetLeft - x, b.offsetTop - y); if (n < d) { d = n; m = b; } } return m;
    };
    J.toque(caja, e => { try { e.target.releasePointerCapture?.(e.pointerId); } catch {} toca(cerca(e)); }, { signal: p.senal });
    p.al(caja, 'pointermove', e => { if (fase === 'gusto' && e.buttons) toca(cerca(e), true); });
    p.ayuda(() => { orden(); pista = true; J.señala(J.uno(buenas())); }, 6500);
    await fin;
  };
  /* El pop pop dibujado, para jugar sin 3D y para la lista del recreo. */
  J.fotoPopit = () => { const d = J.dibujaMolde(J.molde('corazon', true), true); return J.tresd && J.tres.M.tipos.popit ? J.hueco('popit', 'corazon|v', [200, 200], { clase: 'molde' }) : d; };
  J.dibujaMolde = (m, conBurbujas) => {
    const n = m.colores.length, g = 'molde-' + m.nombre + (m.alto ? 'v' : 'h') + (conBurbujas ? 'b' : ''), C = v => (v * 100).toFixed(1), q = i => ((m.y0 + (m.y1 - m.y0) * (i + 0.5) / (n - 1)) / m.h * 100).toFixed(1);
    const bandas = m.colores.map((c, i) => `<stop offset="${i ? q(i - 1) : 0}%" stop-color="${c}"/><stop offset="${i < n - 1 ? q(i) : 100}%" stop-color="${c}"/>`).join('');
    return `<svg class="molde" viewBox="0 0 ${C(m.w)} ${C(m.h)}" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">${bandas}</linearGradient><radialGradient id="${g}-b" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".22" stop-color="#fff" stop-opacity=".3"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#2b1540" stop-opacity=".32"/></radialGradient></defs>
      <path d="${m.d}" fill="#2b1540" opacity=".22" transform="translate(0 13)"/><path d="${m.d}" fill="url(#${g})"/><path d="${m.d}" fill="#2b1540" opacity=".16"/><path d="${m.d}" fill="url(#${g})" transform="translate(${C(m.w * 0.013)} ${C(m.h * 0.008)}) scale(.974)"/><path d="${m.d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" transform="translate(${C(m.w * 0.028)} ${C(m.h * 0.026)}) scale(.944)"/>
      ${conBurbujas ? m.hoyos.map(([x, y], i) => `<g transform="translate(${C(x)} ${C(y)})"><circle r="46" fill="#2b1540" opacity=".2"/><circle r="42" fill="${J.colorMolde(m, y)}"/><circle r="42" fill="url(#${g}-b)" ${i % 5 === 2 ? 'transform="scale(-1)"' : ''}/></g>`).join('') : ''}
      ${m.mofletes.map(([x, y, r]) => `<ellipse cx="${C(x)}" cy="${C(y)}" rx="${C(r)}" ry="${C(r * 0.75)}" fill="#ff4f8b" opacity=".55"/>`).join('')}${m.ojos.map(([x, y, r]) => `<circle cx="${C(x)}" cy="${C(y)}" r="${C(r)}" fill="#2b1540"/><circle cx="${C(x - r * 0.3)}" cy="${C(y - r * 0.35)}" r="${C(r * 0.36)}" fill="#fff"/><circle cx="${C(x + r * 0.35)}" cy="${C(y + r * 0.35)}" r="${C(r * 0.17)}" fill="#fff"/>`).join('')}
      ${m.boca ? `<path d="M${C(m.boca[0] - m.boca[2] * 0.8)} ${C(m.boca[1])}q${C(m.boca[2] * 0.8)} ${C(m.boca[2])} ${C(m.boca[2] * 1.6)} 0" fill="none" stroke="#2b1540" stroke-width="7" stroke-linecap="round"/>` : ''}</svg>`;
  };

  /* ============ Dino comilón: ¿qué empieza con esta letra? ============ */
  const gloton = c => `<svg class="gloton" ${J.f3('gloton', c)} viewBox="0 0 300 260"><path d="M34 260C10 120 60 34 150 34s140 86 116 226z" fill="${c}"/><path d="M34 260C24 200 28 150 48 110c-6 60 4 110 30 150z" fill="#fff" opacity=".22"/><path d="M266 260c10-60 6-110-14-150 6 60-4 110-30 150z" fill="#2b1540" opacity=".16"/>
    <g fill="#ffd23f"><path d="M92 50 78 14l36 20z"/><path d="M150 36 134-4h32z" transform="translate(0 6)"/><path d="m208 50 14-36-36 20z"/></g>
    <g class="ojos"><ellipse cx="102" cy="88" rx="27" ry="30" fill="#fff"/><ellipse cx="198" cy="88" rx="27" ry="30" fill="#fff"/><circle cx="108" cy="94" r="15" fill="#2b1540"/><circle cx="192" cy="94" r="15" fill="#2b1540"/><circle cx="113" cy="87" r="5.5" fill="#fff"/><circle cx="197" cy="87" r="5.5" fill="#fff"/></g>
    <g class="boca"><path d="M62 146c40-18 136-18 176 0 10 60-30 100-88 100s-98-40-88-100z" fill="#5a123f"/><path d="M96 222c20-26 88-26 108 0-14 15-32 24-54 24s-40-9-54-24z" fill="#ff6f91"/><path d="m72 143 13 24 14-28zm34-6 13 24 13-26zm36-3 12 23 12-23zm34 1 13 26 13-24zm34 5 13 27 13-24z" fill="#fff"/></g></svg>`;
  const pintaMenu = (caja, id, ops, leer) => {
    caja.innerHTML = ops.map((w, i) => `<button class="plato" ${J.f3('plato', i)} data-w="${w}" aria-label="${J.palabras[w][0]}">${J.imagen(w)}<b class="${leer ? '' : 'oculta'}">${J.esc(J.palabras[w][0])}</b></button>`).join('');
  };
  /* Dibujos que también se llaman de otra forma, o que suenan a otra letra: no valen de trampa para ella. */
  const OTRO = J.otro || { yate: 'bl', taxi: 'c', boxeo: 'g', flor: 'g', diente: 'm', naranja: 'm', huevo: 'w', fuego: 'w', serpiente: 'vc', bota: 'z', jarron: 'fv', oveja: 'b', mono: 'c', tomate: 'j', cohete: 'n', helado: 'n' }; // borrego, chango, jitomate, nave, nieve
  const malasPalabras = (id, n, usadas = []) => {
    const l = J.L[id], nor = w => J.palabras[w][0].normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC').toLowerCase();
    const sirve = w => { const t = nor(w); return !OTRO[w]?.includes(id) && !t.includes(l.min) && !J.suenaIgual(id, t[0]) && !('aeiou'.includes(id) && J.muda && t[0] === J.muda) && !usadas.includes(w); };
    const vistas = J.conocidas(), a = [...J.trampas(id, 10, { sonido: true }), ...J.letras.slice(0, 15).map(x => x.id)];
    const lista = [...new Set(a)].sort((x, y) => vistas.includes(y) - vistas.includes(x)).flatMap(x => J.baraja(J.L[x].palabras).filter(sirve).slice(0, 1));
    return lista.slice(0, Math.max(n, 5)).sort(() => Math.random() - 0.5).slice(0, n);
  };
  G.comilon = async (p, { id, rondas = 3 }) => {
    const l = J.L[id], usadas = [];
    p.el.innerHTML = `<div class="comilon"><div class="pide">${J.glifo(l.may, { linea: true })}${J.glifo(l.min, { linea: true })}</div><div class="platos"></div><div class="dino-g">${gloton(J.GLOTON[l.mundo])}</div></div>`;
    const platos = p.el.querySelector('.platos'), dino = p.el.querySelector('.dino-g');
    const buenas = []; while (buenas.length < rondas) buenas.push(...J.baraja(l.palabras).slice(0, rondas - buenas.length));
    for (let r = 0; r < rondas; r++) {
      const buena = buenas[r], ops = J.baraja([buena, ...malasPalabras(id, 2, usadas.slice(-2))]);
      usadas.push(...ops.filter(o => o !== buena));
      pintaMenu(platos, id, ops, l.leer); J.fx.voltea();
      J.preparaVoz(id, ...ops.map(J.packDe));
      const bs = [...platos.children];
      let respondio = false, fallos = 0, dicha = r > 0, pausa = false, veces = 0;
      const presenta = async () => {
        const antes = dicha ? '' : 'comun:i_comilon'; dicha = true;
        if (!await p.di(antes, `${id}:cual`)) return;
        for (const b of bs) { if (respondio) return; J.anima(b, 'habla', 900); if (!await p.di(J.vozPalabra(b.dataset.w))) return; await p.espera(120); }
      };
      J.repite(presenta); presenta();
      const señala = () => { const x = bs.find(q => q.dataset.w === buena); J.señala(x); x.classList.add('brilla'); };
      p.ayuda(() => { presenta(); if (++veces > 1) señala(); }, 8000); // a la segunda vez, además, la mano
      await new Promise(ok => {
        const ab = new AbortController(); p.alCerrar(() => ab.abort());
        J.toque(platos, async e => {
          const b = e.target.closest('.plato'); if (!b || respondio || pausa || b.classList.contains('gastado')) return;
          if (b.dataset.w === buena) {
            respondio = true; ab.abort(); p.ayuda(null); J.anota(id, true, '', fallos > 1 || veces > 1);
            const pie = b.querySelector('b'); pie.innerHTML = J.palabraHTML(buena, id); pie.classList.remove('oculta'); J.fx.bien(); J.chispasEn(b, { n: 18 });
            const voz = p.di(`${id}:de_${buena}`); await p.espera(750);
            const [x0, y0] = J.centroDe(b), [x1, y1] = J.centroDe(dino);
            dino.classList.add('abre');
            await b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(x1 - x0) / 2}px,${(y1 - y0) / 2 - 90}px) scale(.8) rotate(-12deg)`, offset: 0.5 }, { transform: `translate(${x1 - x0}px,${y1 - y0 + 30}px) scale(.18) rotate(20deg)`, opacity: 0.9 }], { duration: 620, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
            dino.classList.remove('abre'); J.anima(dino, 'mastica', 900); J.fx.nam(); J.vuelaRayitos(dino, 3);
            await voz; await p.espera(500); ok();
          } else {
            pausa = true; p.despues(700, () => { pausa = false; });
            fallos++; J.fx.mal(); J.anota(id, false, J.packDe(b.dataset.w)); J.anima(b, 'no', 500); J.anima(dino, 'puaj', 700); b.classList.add('gastado');
            await p.di(J.vozPalabra(b.dataset.w), J.casi(), `${id}:cual`);
            if (fallos >= 2 && !respondio) señala();
          }
        }, { signal: ab.signal });
      });
    }
    J.fx.fanfarria(); J.confeti(60); await p.di(J.bien());
  };

  /* ============ Parejas: mayúscula con su minúscula ============ */
  G.parejas = async (p, { id }) => {
    const con = J.conocidas().filter(x => x !== id), n = con.length >= 2 ? 3 : 2;
    let otras = J.repaso(8, con).filter(x => !J.parecidas[id].includes(x)).slice(0, n - 1);
    if (otras.length < n - 1) otras = J.trampas(id, n - 1);
    const ids = [id, ...otras], cartas = J.baraja(ids.flatMap(x => [[x, 'M'], [x, 'm']]));
    p.el.innerHTML = `<div class="parejas" data-n="${cartas.length}">${cartas.map(([x, f]) => `<button class="carta-m" ${J.f3('naipe', (f === 'M' ? J.may(x) : J.min(x)) + '|' + f)} data-id="${x}" data-f="${f}" aria-label="${J.t('Carta')}"><span class="atras">${J.rayito()}</span><span class="cara">${J.glifo(f === 'M' ? J.may(x) : J.min(x), { linea: true })}</span></button>`).join('')}</div>`;
    const caja = p.el.firstElementChild, cs = [...caja.children];
    J.preparaVoz('comun', ...ids); J.repite(() => J.di('comun:i_parejas'));
    /* al principio se ven un momento: es un juego de letras, no un examen de memoria */
    cs.forEach(c => c.classList.add('vista'));
    await Promise.all([p.di('comun:i_parejas'), p.espera(2600)]);
    cs.forEach((c, i) => p.despues(i * 70, () => c.classList.remove('vista'))); J.fx.voltea();
    await p.espera(500);
    let una = null, bloqueo = false, hechas = 0, errores = 0;
    p.ayuda(() => { const a = una || cs.find(c => !c.classList.contains('hecha')); J.di(una ? `${una.dataset.id}:nombre` : 'comun:i_parejas'); J.señala(una ? cs.find(c => c !== a && c.dataset.id === a.dataset.id) : a); }, 7000);
    await new Promise(ok => J.toque(caja, async e => {
      const c = e.target.closest('.carta-m'); if (!c || bloqueo || c === una || c.classList.contains('hecha')) return;
      c.classList.add('vista'); J.fx.voltea();
      const x = c.dataset.id;
      if (!una) { una = c; J.di(`${x}:nombre`); return; }
      const a = una; una = null; bloqueo = true;
      if (a.dataset.id === x) {
        [a, c].forEach(q => { q.classList.add('hecha'); J.chispasEn(q, { n: 14 }); }); J.fx.bien(); J.vuelaRayitos(c, 2); J.anota(x, true); hechas++; errores = 0; bloqueo = false;
        if (hechas === ids.length) { p.ayuda(null); await p.di(`${x}:nombre`, J.bien()); ok(); } else J.di(`${x}:nombre`);
      } else {
        errores++; await p.di(`${x}:nombre`); await p.espera(450); J.fx.voltea();
        a.classList.remove('vista'); c.classList.remove('vista'); bloqueo = false;
        if (errores % 3 === 0) { cs.filter(q => !q.classList.contains('hecha')).forEach(q => { q.classList.add('vista'); p.despues(1300, () => { if (q !== una && !q.classList.contains('hecha')) q.classList.remove('vista'); }); }); }
      }
    }, { signal: p.senal }));
    J.fx.fanfarria();
  };

  /* ============ Palabra con hueco ============ */
  G.palabra = async (p, { id, rondas = 3 }) => {
    const l = J.L[id];
    p.el.innerHTML = `<div class="palabra"><div class="foto" ${J.f3('tablero')}></div><div class="letrero" ${J.f3('tablero', '#2fb8f0')}></div><div class="opciones"></div></div>`;
    const foto = p.el.querySelector('.foto'), letrero = p.el.querySelector('.letrero'), ops = p.el.querySelector('.opciones');
    const ws = J.baraja(l.palabras).slice(0, rondas);
    for (const [r, w] of ws.entries()) {
      const html = J.palabraHTML(w, id);
      foto.innerHTML = J.imagen(w); J.anima(foto, 'late', 600);
      letrero.style.setProperty('--n', J.palabras[w][0].length);
      letrero.innerHTML = html.replace(/<em>.*<\/em>/, `<em class="hueco" ${J.f3('casilla')}></em>`);
      const letras = J.baraja([id, ...J.trampas(id, 2, { sonido: true, evita: id === J.muda ? ['a', 'e', 'i', 'o', 'u'] : [] })]);
      ops.innerHTML = letras.map((x, i) => J.bola(x, 'm', '', J.COLOR[(i + r * 2) % 6])).join('');
      J.preparaVoz(id, ...letras);
      const pide = () => p.di(J.vozPalabra(w), r ? '' : 'comun:i_palabra', r ? '' : J.vozPalabra(w));
      J.repite(pide); pide(); let fallos = 0, veces = 0; const señala = () => J.señala(ops.querySelector(`[data-id="${id}"]`)); p.ayuda(() => { pide(); if (++veces > 1) señala(); }, 8000);
      await new Promise(ok => {
        const ab = new AbortController(); p.alCerrar(() => ab.abort());
        J.toque(ops, async e => {
          const b = e.target.closest('.bola'); if (!b) return;
          if (b.dataset.id === id) {
            ab.abort(); p.ayuda(null); J.anota(id, true, '', fallos > 1 || veces > 1); b.classList.add('acierta');
            const h = letrero.querySelector('.hueco'), [x0, y0] = J.centroDe(b), [x1, y1] = J.centroDe(h);
            await b.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.5)` }], { duration: 380, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
            b.style.visibility = 'hidden'; letrero.innerHTML = html; J.fx.encaja(); J.fx.bien(); J.chispasEn(letrero, { n: 24 }); J.vuelaRayitos(letrero, 3); J.anima(letrero, 'late', 700);
            await p.di(`${id}:de_${w}`); await p.espera(300); ok();
          } else {
            fallos++; J.fx.mal(); J.anima(b, 'no', 500); b.classList.add('gastado'); J.anota(id, false, b.dataset.id);
            J.di(`${b.dataset.id}:esa`, J.vozPalabra(w));
            if (fallos >= 2) señala();
          }
        }, { signal: ab.signal });
      });
    }
    J.fx.fanfarria(); J.confeti(60); await p.di(J.bien());
  };

  /* ============ Armar palabras enteras con letras ya rescatadas ============ */
  J.armables = (con = J.conocidas()) => (J.armar || Object.keys(J.palabras)).filter(w => { const t = J.palabras[w][0]; return t.length <= 5 && [...t].every(c => { const l = J.letras.find(x => x.min === c); return l && con.includes(l.id); }); });
  G.arma = async (p, { id, rondas = 2 }) => {
    const con = [...new Set([...J.conocidas(), id])], todas = J.armables(con), mias = J.baraja(todas.filter(w => J.palabras[w][0].includes(J.min(id))));
    /* se empieza por una palabra de 3 o 4 letras, si la hay; mejor, con la letra de hoy */
    const largo = w => J.palabras[w][0].length, otras = J.baraja(todas.filter(w => !mias.includes(w))), una = mias.find(w => largo(w) < 5) || otras.find(w => largo(w) < 5) || mias[0] || otras[0];
    if (!una) return G.palabra(p, { id });
    const ws = [una, ...[...mias, ...otras].filter(w => w !== una)].slice(0, rondas).sort((a, b) => largo(a) - largo(b));
    if (ws.length < rondas) ws.push(una); // con la ese solo sabe armar «oso»: la segunda vez, sin copiarla
    p.el.innerHTML = `<div class="palabra"><div class="foto" ${J.f3('tablero')}></div><div class="letrero arma" ${J.f3('tablero', '#2fb8f0')}></div><div class="opciones"></div></div>`;
    const foto = p.el.querySelector('.foto'), letrero = p.el.querySelector('.letrero'), ops = p.el.querySelector('.opciones');
    let fallosAntes = 9; // la primera palabra lleva las letras en gris, para copiarlas; la siguiente, solo si le ha costado
    for (const [r, w] of ws.entries()) {
      const modelo = fallosAntes > 1; fallosAntes = 0;
      const t = [...J.palabras[w][0]], idDe = c => J.letras.find(l => l.min === c).id;
      foto.innerHTML = J.imagen(w); J.anima(foto, 'late', 600);
      letrero.style.setProperty('--n', t.length);
      letrero.innerHTML = t.map(c => `<em class="hueco${modelo ? ' muestra' : ''}" ${J.f3('casilla', c)}>${modelo ? J.glifo(c, { linea: true }) : J.esc(c)}</em>`).join('');
      let mezcla; do mezcla = J.baraja(t.map((c, i) => i)); while (t.length > 1 && mezcla.every((x, i) => t[x] === t[i]) && new Set(t).size > 1);
      ops.innerHTML = mezcla.map((x, i) => J.bola(idDe(t[x]), 'm', '', J.COLOR[(i + r) % 6])).join('');
      J.preparaVoz(...t.map(idDe), J.packDe(w));
      const pide = () => p.di(J.vozPalabra(w), r ? '' : 'comun:i_arma');
      J.repite(pide); pide();
      let i = 0, fallos = 0;
      const siguiente = () => [...ops.children].find(b => !b.classList.contains('usada') && b.dataset.id === idDe(t[i]));
      p.ayuda(() => { pide(); J.señala(siguiente()); }, 7500);
      await new Promise(ok => {
        const ab = new AbortController(); p.alCerrar(() => ab.abort());
        J.toque(ops, async e => {
          const b = e.target.closest('.bola'); if (!b || b.classList.contains('usada')) return;
          const x = b.dataset.id;
          if (x === idDe(t[i])) {
            const h = letrero.children[i]; h.innerHTML = J.glifo(t[i++], { linea: true }); h.classList.remove('hueco', 'muestra'); h.classList.add('puesta'); b.classList.add('usada'); fallos = 0;
            J.fx.encaja(); J.fx.sube(i * 3); J.chispasEn(h, { n: 8 }); J.anota(x, true, '', true);
            if (i < t.length) { J.di(`${x}:nombre`); return; }
            ab.abort(); p.ayuda(null); await p.di(`${x}:nombre`); J.fx.bien(); J.anima(letrero, 'late', 700); J.chispasEn(letrero, { n: 30 }); J.vuelaRayitos(letrero, 4);
            await p.di(J.vozPalabra(w), r === ws.length - 1 ? J.bien() : ''); await p.espera(300); ok();
          } else { fallos++; fallosAntes++; J.fx.mal(); J.anima(b, 'no', 500); /* se ha saltado el orden: no es que no conozca la letra */ J.di(`${x}:esa`, J.vozPalabra(w)); if (fallos >= 2) J.señala(siguiente()); }
        }, { signal: ab.signal });
      });
    }
    J.fx.fanfarria(); J.confeti(60);
  };

  /* ============ Puente del abecedario: ¿qué letra sigue? ============ */
  G.puente = async (p, { desde = 0, hasta = J.alfabeto.length, llega = 2, alPasar }) => {
    const A = J.alfabeto;
    p.el.innerHTML = `<div class="puente"><div class="tablas"><div class="fila"></div></div><div class="opciones"></div></div>`;
    const fila = p.el.querySelector('.fila'), ops = p.el.querySelector('.opciones'), ini = Math.max(0, desde);
    fila.innerHTML = `<i class="orilla"></i>` + A.slice(ini, hasta).map((x, i) => `<div class="tabla" data-i="${ini + i}">${J.glifo(J.may(x), { grosor: 18 })}</div>`).join('') + `<i class="orilla"></i><i class="corredor">${J.heroe('correr')}</i>`;
    const tablas = [...fila.querySelectorAll('.tabla')], rapi = fila.querySelector('.corredor');
    let va = 0; const ponte = i => { va = i; const t = tablas[i]; rapi.style.left = t.offsetLeft + t.offsetWidth / 2 + 'px'; const w = fila.parentElement.clientWidth; fila.style.transform = `translateX(${Math.min(0, w * 0.42 - t.offsetLeft)}px)`; };
    const pistas = Math.max(2, llega); for (let i = 0; i < pistas; i++) tablas[i].classList.add('puesta');
    ponte(pistas - 1); p.al(window, 'resize', () => ponte(va)); // al girar el teléfono, el hueco sigue a la vista
    J.preparaVoz('comun', ...A.slice(ini, ini + 6));
    const recuerda = i => [Math.max(ini, i - 2), i - 1].filter((v, j, a) => a.indexOf(v) === j).map(j => `${A[j]}:nombre`);
    await oToque(p, 'comun:i_puente', ...recuerda(ini + pistas));
    for (let i = ini + pistas; i < hasta; i++) {
      const id = A[i]; J.preparaVoz(...A.slice(i, i + 4));
      if (!J.E.todo && !J.rescatada(id)) { /* aún no la conoce: se pone sola y dice su nombre */
        ops.innerHTML = ''; p.ayuda(null);
        tablas[i - ini].classList.add('puesta'); J.fx.encaja(); ponte(i - ini); await p.di(`${id}:nombre`); await p.espera(150); continue;
      }
      const malas = J.baraja(A.filter((x, j) => x !== id && Math.abs(j - i) <= 5 && j !== i - 1)).slice(0, 2);
      ops.innerHTML = J.baraja([id, ...malas]).map((x, k) => J.bola(x, 'M', '', J.COLOR[(k + i) % 6])).join('');
      tablas[i - ini].classList.add('espera');
      let fallos = 0, pista = false; J.repite(() => J.di(...recuerda(i))); p.ayuda(() => { pista = true; J.di(...recuerda(i)); J.señala(ops.querySelector(`[data-id="${id}"]`)); }, 7000);
      await new Promise(ok => {
        const ab = new AbortController(); p.alCerrar(() => ab.abort());
        J.toque(ops, async e => {
          const b = e.target.closest('.bola'); if (!b) return;
          if (b.dataset.id === id) {
            ab.abort(); b.classList.add('acierta'); const t = tablas[i - ini]; t.classList.remove('espera'); t.classList.add('puesta'); J.fx.encaja(); J.fx.sube(i - ini); J.chispasEn(t, { n: 12 }); J.anota(id, true, '', fallos > 1 || pista); J.gana(1); ponte(i - ini); alPasar?.(i + 1);
            await p.di(`${id}:nombre`); ok();
          } else { fallos++; J.fx.mal(); J.anima(b, 'no', 500); J.di(`${b.dataset.id}:esa`, ...recuerda(i)); if (fallos >= 2) J.señala(ops.querySelector(`[data-id="${id}"]`)); }
        }, { signal: ab.signal });
      });
    }
    p.ayuda(null); ops.innerHTML = ''; rapi.innerHTML = J.heroe('fiesta'); J.fx.fanfarria(); J.confeti(150); J.vuelaRayitos(rapi, 8); await p.di(J.bien());
  };

  /* ============ Preguntas sueltas: las usan el calentamiento y los jefes ============
     tipo: 'nombre' (oír y tocar) · 'dibujo' (¿con qué letra empieza?) · 'hermana' (mayúscula → minúscula) */
  J.pregunta = async (p, { id, tipo, globo, ops, orden, alFallar, n = 4 }) => {
    const l = J.L[id]; if (tipo === 'dibujo' && (l.modo === 'tiene' || id === J.muda)) tipo = 'nombre'; // la hache no se oye
    const malas = J.trampas(id, n - 1, { sonido: tipo !== 'hermana' }), forma = tipo === 'hermana' || malas.some(x => J.gemelas(id).includes(x)) || (tipo === 'nombre' && Math.random() < 0.5) ? 'm' : 'M'; // b y d se confunden en minúscula
    const w = J.uno(l.palabras);
    globo.className = 'pista-g ' + tipo; if (globo.dataset.f3) globo.dataset.par = tipo === 'nombre' ? 'voz' : tipo === 'hermana' ? l.may : '';
    globo.innerHTML = tipo === 'dibujo' ? J.imagen(w) : tipo === 'hermana' ? J.glifo(l.may, { grosor: 18 }) : `<span class="oye">${J.ic.voz}</span>`;
    ops.innerHTML = J.baraja([id, ...malas]).map((x, i) => J.bola(x, forma, '', J.COLOR[(i + 2) % 6])).join('');
    J.preparaVoz('comun', id, J.packDe(w), ...malas);
    const di = () => p.di(...(tipo === 'dibujo' ? [J.vozPalabra(w), 'comun:empieza'] : tipo === 'hermana' ? ['comun:hermana'] : [`${id}:${orden}`]));
    J.repite(di); di(); p.al(globo, 'click', di);
    let fallos = 0, pausa = false, pista = false; p.ayuda(() => { di(); pista = true; J.señala(ops.querySelector(`[data-id="${id}"]`)); }, 8500);
    return new Promise(ok => {
      const ab = new AbortController(); p.alCerrar(() => ab.abort());
      J.toque(ops, e => {
        const b = e.target.closest('.bola'); if (!b || pausa || b.classList.contains('gastado')) return;
        if (b.dataset.id === id) { ab.abort(); p.ayuda(null); b.classList.add('acierta'); if (!fallos) J.anota(id, true, '', pista); /* si se la ha dicho la mano, no es de memoria */ ok({ boton: b, fallos }); }
        else { pausa = true; p.despues(700, () => { pausa = false; }); fallos++; J.fx.mal(); J.anima(b, 'no', 500); b.classList.add('gastado'); J.anota(id, false, b.dataset.id); alFallar?.(); J.di(`${b.dataset.id}:esa`, tipo === 'nombre' ? `${id}:${orden}` : tipo === 'hermana' ? 'comun:hermana' : J.vozPalabra(w)); if (fallos >= 2) J.señala(ops.querySelector(`[data-id="${id}"]`)); }
      }, { signal: ab.signal });
    });
  };

  /* ============ Calentamiento diario: repaso espaciado ============ */
  G.calienta = async (p, { n = 4, ids, saluda } = {}) => { // ids: justo esas letras, en ese orden
    p.el.innerHTML = `<div class="calienta"><div class="motor" ${J.f3('carril')}><i></i><div class="rapi-m">${J.heroe('correr')}</div></div><button class="pista-g" ${J.f3('pregunta')}></button><div class="opciones"></div></div>`;
    const barra = p.el.querySelector('.motor i'), motor = p.el.querySelector('.motor'), globo = p.el.querySelector('.pista-g'), ops = p.el.querySelector('.opciones');
    if (!ids?.length) { ids = J.repaso(n); while (ids.length < Math.min(n, 5)) ids.push(J.uno(J.conocidas().filter(x => x !== ids.at(-1)))); }
    J.preparaVoz('comun', ...ids); await oToque(p, saluda ? 'comun:hola2' : '', 'comun:i_calienta');
    for (const [i, id] of ids.entries()) {
      const tipo = i % 3 === 2 ? 'dibujo' : i % 3 === 1 && J.conocidas().length > 3 ? 'hermana' : 'nombre';
      const { boton } = await J.pregunta(p, { id, tipo, globo, ops, orden: 'toca', n: 3 });
      J.fx.bien(); J.fx.sube(i * 2); J.chispasEn(boton, { n: 20 }); J.vuelaRayitos(boton, 2);
      barra.style.width = (i + 1) / ids.length * 100 + '%'; motor.style.setProperty('--vel', (0.7 - 0.5 * (i + 1) / ids.length).toFixed(2) + 's'); motor.style.setProperty('--px', (i + 1) / ids.length);
      await p.di(`${id}:nombre`);
    }
    J.fx.turbo(); motor.classList.add('sale'); await p.di('comun:turbo'); await p.espera(400);
  };

  /* ============ Jefe: Borrón y su barriga llena de letras ============ */
  G.jefe = async (p, { n }) => {
    const m = J.mundos[n], total = m.letras.length, vocales = n === 0; // cada letra del mundo, una vez
    p.el.innerHTML = `<div class="jefe"><div class="arena"><div class="rapi-j">${J.heroe('quieto')}</div><button class="pista-g" ${J.f3('pregunta')}></button><div class="borron-j">${J.borron({ vida: 1, cara: 'burlon', disfraz: m.disfraz })}</div><div class="vida"><i></i></div></div><div class="opciones"></div><div class="mancha-p"></div></div>`;
    const q = s => p.el.querySelector(s), malo = q('.borron-j'), rapi = q('.rapi-j'), vida = q('.vida i'), ops = q('.opciones'), globo = q('.pista-g'), manchon = q('.mancha-p');
    const cara = (c, v) => { malo.innerHTML = J.borron({ vida: v, cara: c, disfraz: m.disfraz }); };
    J.preparaVoz('comun', ...m.letras);
    J.fx.risa(); await oToque(p, n % 2 ? 'comun:jefe_4' : 'comun:jefe_1');
    await oToque(p, 'comun:jefe');
    const cola = [...new Set([...J.repaso(total, m.letras), ...J.baraja(m.letras)])].slice(0, total);
    for (const [i, id] of cola.entries()) {
      const tipo = i % 4 === 1 ? 'hermana' : i % 4 === 3 ? 'dibujo' : 'nombre';
      const v = 1 - i / total;
      const { boton } = await J.pregunta(p, { id, tipo, globo, ops, orden: 'lanza', n: vocales ? 3 : 4, alFallar: () => { cara('risa', v); J.fx.risa(); manchon.className = 'mancha-p'; void manchon.offsetWidth; manchon.classList.add('plaf'); p.despues(1300, () => cara('burlon', v)); } });
      J.calla(); J.fx.lanza(); rapi.innerHTML = J.heroe('salto');
      const [x0, y0] = J.centroDe(boton), [x1, y1] = J.centroDe(malo), [xr, yr] = J.centroDe(rapi);
      await boton.animate([{ transform: 'none' }, { transform: `translate(${xr - x0}px,${yr - y0}px) scale(.8) rotate(180deg)`, offset: 0.4 }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.6) rotate(900deg)` }], { duration: 620, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      boton.style.visibility = 'hidden';
      const v2 = 1 - (i + 1) / total; cara('golpe', v2); malo.firstElementChild.classList.add('borron-golpe'); J.fx.golpe();
      J.chispas(x1, y1, { n: 34, vel: 560, forma: 'c', colores: ['#3a1a5e', '#6b2fa0', '#ff5fa2', '#ffd23f'] }); J.vuelaRayitos(malo, 5); vida.style.width = v2 * 100 + '%';
      J.anima(p.el, 'sacude', 350);
      const frase = i === 1 ? 'comun:jefe_2' : i === 3 ? 'comun:jefe_3' : '';
      await (frase ? oToque(p, `${id}:nombre`, frase) : p.di(`${id}:nombre`)); rapi.innerHTML = J.heroe('quieto');
      if (i < total - 1) cara(v2 > 0.5 ? 'burlon' : 'triste', v2);
    }
    ops.innerHTML = ''; globo.style.visibility = 'hidden'; rapi.innerHTML = J.heroe('fiesta'); cara('triste', 0); J.fx.fanfarria(); J.confeti(160);
    await oToque(p, 'comun:jefe_fin'); await p.espera(300);
  };

  /* Rapi hecho bola, para giros y rizos. */
  J.rapiBola = () => {
    const C = { coral: ['#ff7350', '#e04a30', '#19c3b1'], lima: ['#9ddb3c', '#6fb021', '#7a4dff'], violeta: ['#9a72ff', '#6c43d8', '#ffd23f'], turquesa: ['#2fd0c0', '#129a90', '#ff6b4a'], dorado: ['#ffcf3a', '#e09a10', '#ff5fa2'], rosa: ['#ff78b8', '#dd4791', '#a56bff'],
      lulu: ['#ff9ccb', '#e56ba6', '#ff4f93'], capi: ['#d89b66', '#a5673a', '#7d4a26'], mimi: ['#cdaaff', '#9a70e0', '#ff8fd0'], draki: ['#3fa9ff', '#1c78d2', '#ffb52e'] }, { color, personaje } = J.E.puesto, c = C[color === undefined || color === 'coral' ? personaje : color] || C.coral;
    return `<svg viewBox="0 0 260 240"><g transform="translate(130 142)"><circle r="82" fill="${c[0]}"/><path d="M-82 0A82 82 0 0 0 82 0 92 60 0 0 1-82 0z" fill="${c[1]}"/>
      <path d="M-8-50C30-60 58-30 50 4S6 52-22 38-50-10-26-22 18-16 14 4-8 18-10 8" fill="none" stroke="#ffe8cf" stroke-width="15" stroke-linecap="round"/>
      <g fill="${c[2]}"><path d="M-30-76-54-104-2-82z"/><path d="M-68-46-104-58-80-14z"/><path d="M22-80 26-112 58-60z"/></g>
      <path d="M20 84 72 52l10 15-52 33z" fill="#7a4dff"/><g fill="#2b1540"><circle cx="76" cy="76" r="13"/><circle cx="46" cy="95" r="13"/></g><g fill="#fff"><circle cx="76" cy="76" r="5"/><circle cx="46" cy="95" r="5"/></g></g></svg>`;
  };
}
