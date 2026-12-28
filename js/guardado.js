/* Progreso del niño: se guarda en este navegador (y en internet, si hay
   código: nube.js). También decide qué letras toca repasar. */
globalThis.J = globalThis.J || {};
{
  const ES = 'rapi-letras-v1', CLAVE = J.clave || ES, VOZ = J.idioma === 'en' ? 'en' : 'mx'; // cada idioma guarda lo suyo: J.clave la pone js/datos-en.js
  const nuevo = () => ({
    v: 1, t: 0, codigo: '', nombre: '', voz: VOZ, musica: 2, descanso: 20, todo: false, conocido: false,
    letras: {}, rayitos: 0,
    tiene: { casco: ['clasico'], color: ['coral'], patines: ['amarillo'], estela: ['polvo'] },
    puesto: { casco: 'clasico', color: 'coral', patines: 'amarillo', estela: 'polvo', personaje: 'rapi' }, tema: 'aventura', eligio: false,
    pegatinas: {}, mundo: [], fondoMundo: 0, jefes: [], final: false, tiempo: {}, calentado: '',
    sabeCorrer: false, vioTaller: false, vioSquishies: false, debe: '', puente: 0, soltura: 0, calentadas: 0,
  });
  const mezcla = d => {
    const n = nuevo();
    if (!d || d.v !== 1) return n;
    for (const k in n) if (d[k] !== undefined && typeof d[k] === typeof n[k]) n[k] = d[k];
    n.puesto = { ...nuevo().puesto, ...n.puesto };
    return n;
  };
  let local = null;
  try { local = JSON.parse(localStorage.getItem(CLAVE)); } catch {}
  J.E = mezcla(local); J.E.voz = VOZ; // de momento hay un solo acento por idioma
  /* La primera vez en inglés se copia del juego en español, que solo se lee, lo que ya eligió: así no se le vuelve a preguntar. */
  if (CLAVE !== ES && !local) try {
    const { nombre, musica, descanso, tema, eligio, puesto: { personaje } } = mezcla(JSON.parse(localStorage.getItem(ES))); Object.assign(J.E, { nombre, musica, descanso, tema, eligio }); J.E.puesto.personaje = personaje;
  } catch {}

  /* Puede haber dos pestañas abiertas: la vieja nunca pisa lo que guardó la nueva. */
  let espera, sucio = false, miT = J.E.t;
  const guardadoT = () => { try { return JSON.parse(localStorage.getItem(CLAVE))?.t || 0; } catch { return 0; } };
  const alDia = () => { if (guardadoT() <= miT) return true; sucio = false; clearTimeout(espera); return false; };
  const escribe = saliendo => {
    clearTimeout(espera);
    if (sucio) {
      if (!alDia()) { if (saliendo !== true) location.reload(); return; }
      try { localStorage.setItem(CLAVE, JSON.stringify(J.E)); miT = J.E.t; } catch {}
      sucio = false;
    }
  };
  J.guarda = () => { J.E.t = Date.now(); sucio = true; clearTimeout(espera); espera = setTimeout(escribe, 400); J.nubeAvisa?.(); };
  addEventListener('pagehide', () => escribe(true));
  /* Los teléfonos cierran las páginas ocultas sin avisar: se guarda al salir y se mira al volver. */
  document.addEventListener('visibilitychange', () => { if (document.hidden) escribe(true); else if (!alDia()) location.reload(); });
  J.borraTodo = () => { const { nombre, voz, musica, descanso } = J.E; J.E = Object.assign(nuevo(), { nombre, voz, musica, descanso }); J.guarda(); };

  /* Junta dos progresos del mismo niño, sin perder nada de ninguno. a: este aparato; b: el otro. */
  J.mezcla = mezcla;
  J.une = (a, b) => {
    const r = { ...(b.t > a.t ? b : a) }, max = (x, y) => { const m = { ...x }; for (const k in y) m[k] = Math.max(m[k] || 0, y[k]); return m; };
    for (const k of ['nombre', 'voz', 'musica', 'descanso', 'todo', 'codigo']) r[k] = a[k];
    r.letras = { ...b.letras };
    for (const id in a.letras) { const x = a.letras[id], y = b.letras[id]; if (!y || x.paso > y.paso || (x.paso === y.paso && x.ok >= y.ok)) r.letras[id] = x; }
    r.jefes = [0, 1, 2, 3, 4].map(i => !!(a.jefes[i] || b.jefes[i]));
    for (const k of ['final', 'conocido', 'sabeCorrer', 'vioTaller', 'vioSquishies', 'eligio']) r[k] = a[k] || b[k];
    r.tiene = Object.fromEntries(Object.keys(a.tiene).map(k => [k, [...new Set([...a.tiene[k], ...(b.tiene[k] || [])])]]));
    r.pegatinas = max(a.pegatinas, b.pegatinas); r.tiempo = max(a.tiempo, b.tiempo);
    r.calentado = a.calentado > b.calentado ? a.calentado : b.calentado;
    r.calentadas = Math.max(a.calentadas || 0, b.calentadas || 0);
    return r;
  };

  /* ---------- Aprendizaje ----------
     fuerza 0-100 por letra: sube al acertar a la primera, baja al fallar. Cuanto más
     fuerte, más días tarda en volver al repaso. */
  const DIA = 864e5;
  J.hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  J.ficha = id => J.E.letras[id] || (J.E.letras[id] = { paso: 0, fuerza: 0, ok: 0, mal: 0, vence: 0, dias: [], conf: {} });
  /* copia: ha acertado con la letra delante, o porque se la ha señalado la mano. Reconocer el dibujo ayuda, pero no es saberla: la fuerza llega a 50 como mucho y sigue pendiente
     (no cuenta el día ni aplaza el repaso) hasta que la acierte de memoria. */
  J.anota = (id, bien, otra, copia) => {
    const f = J.ficha(id), h = J.hoy();
    if (bien && copia) { f.ok++; f.fuerza = Math.max(f.fuerza, Math.min(50, f.fuerza + 12 * (1 - f.fuerza / 130))); }
    else if (bien) {
      f.ok++;
      const vuelve = f.dias.length > 0 && f.dias.at(-1) !== h;
      if (f.dias.at(-1) !== h) f.dias = [...f.dias, h].slice(-12);
      /* En un solo día no se aprende una letra: cada día distinto sube el tope, y acordarse
         de un día para otro vale más que acertar muchas veces seguidas. */
      const tope = [0, 50, 70, 90][f.dias.length] || 100;
      f.fuerza = Math.max(f.fuerza, Math.min(tope, f.fuerza + (vuelve ? 20 : 12 * (1 - f.fuerza / 130))));
      f.vence = new Date().setHours(0, 0, 0, 0) + (f.fuerza < 40 ? 0 : f.fuerza < 60 ? 1 : f.fuerza < 80 ? 3 : 7) * DIA;
    } else {
      f.mal++; f.fuerza = Math.max(0, f.fuerza - 18); f.vence = 0;
      if (otra && otra !== id) f.conf[otra] = (f.conf[otra] || 0) + 1;
    }
    J.guarda();
  };
  J.nivel = id => { const f = J.E.letras[id]; return !f || !f.paso ? 0 : f.fuerza >= 80 && f.dias.length >= 2 ? 3 : f.fuerza >= 45 ? 2 : 1; };
  J.rescatada = id => (J.E.letras[id]?.paso || 0) >= 4;
  /* El squishy de una letra es suyo desde que la aprende; si la domina, brilla. */
  J.tieneSquishy = id => (J.E.letras[id]?.paso || 0) >= 1;
  J.conocidas = () => J.letras.filter(l => J.rescatada(l.id)).map(l => l.id);
  J.siguiente = () => J.letras.find(l => !J.rescatada(l.id))?.id;
  J.abierta = id => {
    if (J.E.todo || J.rescatada(id)) return true;
    const l = J.L[id], i = J.letras.indexOf(l);
    if (l.mundo > 0 && !J.E.jefes[l.mundo - 1]) return false;
    return i === 0 || J.rescatada(J.letras[i - 1].id);
  };
  J.jefeAbierto = n => J.E.todo || J.mundos[n].letras.every(J.rescatada);

  J.baraja = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  J.uno = a => a[Math.floor(Math.random() * a.length)];
  /* Letras para repasar: primero las vencidas y más débiles. */
  J.repaso = (n, de = J.conocidas()) => {
    const t = Date.now(), peso = id => { const f = J.ficha(id); return (f.vence <= t ? 0 : 200) + f.fuerza + Math.random() * 25; };
    return de.map(id => [peso(id), id]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  };
  /* Suenan igual: nunca compiten cuando se pregunta por el sonido. */
  const IGUAL = (J.igual || ['b v w', 'u w', 'c k q', 's z c', 'g j', 'i y']).map(s => s.split(' '));
  J.suenaIgual = (a, b) => IGUAL.some(g => g.includes(a) && g.includes(b));
  /* Las que se confunden al darles la vuelta o por una patita. Aquí, las que ya ha rescatado; delante, la que más veces haya confundido con ella. */
  const GEMELAS = { b: 'd p q', d: 'b q p', p: 'q b d', q: 'p d b', m: 'n', n: 'm u', u: 'n' };
  J.gemelas = id => { const conf = J.E.letras[id]?.conf || {}; return (GEMELAS[id] || '').split(' ').filter(x => J.L[x] && J.rescatada(x)).sort((a, b) => (conf[b] || 0) - (conf[a] || 0)); };
  /* Letras «trampa»: primero conocidas; las parecidas solo cuando la letra ya es fuerte. Entonces, 6 de cada 10 veces la primera es su gemela, y solo una: es lo que hay que practicar. */
  J.trampas = (id, n, { sonido = false, evita = [] } = {}) => {
    const fuerte = J.ficha(id).fuerza >= 60, no = x => x === id || evita.includes(x) || (sonido && J.suenaIgual(id, x));
    const facil = x => fuerte || !J.parecidas[id].includes(x);
    const con = J.baraja(J.conocidas()).filter(x => !no(x)), m = J.baraja(J.mundos[J.L[id].mundo].letras).filter(x => !no(x));
    const resto = J.baraja(J.letras.slice(0, 15).map(l => l.id)).filter(x => !no(x));
    const gem = J.gemelas(id).filter(x => !no(x)), una = fuerte && n >= 2 && Math.random() < 0.6 ? gem.slice(0, 1) : [], sola = x => !una.length || !gem.includes(x);
    const orden = [...una, ...[...con.filter(facil), ...m.filter(facil), ...resto.filter(facil), ...con, ...resto].filter(sola)];
    return [...new Set(orden)].slice(0, n);
  };

  J.gana = n => { J.E.rayitos += n; J.guarda(); J.pintaRayitos?.(); };
  J.nuevaPegatina = () => {
    const f = J.pegatinas.filter(p => !J.E.pegatinas[p]), p = J.uno(f.length ? f : J.pegatinas);
    J.E.pegatinas[p] = (J.E.pegatinas[p] || 0) + 1; J.guarda();
    return p;
  };
}
