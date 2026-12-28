/* Progreso en internet con un código de dos dibujos (sol + tigre): el mismo código en otro
   aparato trae las letras, los premios y los rayitos. Sin cuentas ni contraseñas.
   No se envía el nombre del niño. Si no hay conexión, todo sigue guardándose en el aparato. */
globalThis.J = globalThis.J || {};
{
  /* Dirección de la base de datos (Firebase Realtime Database); reglas en tools/firebase-reglas.json.
     Vacía: los códigos no aparecen y el progreso vive solo en cada aparato. */
  J.NUBE = J.NUBE ?? '';
  J.hayNube = () => !!J.NUBE;

  /* Dibujos fáciles de nombrar y muy distintos entre sí. El orden de los dos da igual. */
  const PALABRAS = (J.palabrasCodigo || 'sol luna nube flor fuego estrella avion tren moto taxi cohete globo robot corona dado libro guitarra casa zapato bota regalo vela silla ' +
    'oso gato perro pato rana foca vaca tigre zorro conejo koala jirafa tortuga pulpo gallo oveja mono leon delfin ballena buho raton abeja elefante unicornio ' +
    'pizza tomate limon sandia manzana pina uvas queso helado huevo naranja zanahoria').split(' ');
  J.dibujosCodigo = () => PALABRAS.filter(w => J.palabras[w]).sort((a, b) => J.palabras[a][0].localeCompare(J.palabras[b][0], J.idioma));
  J.hazCodigo = (a, b) => [a, b].sort().join('-');

  /* n cuenta los guardados: la base solo acepta uno mayor que el que ya tiene, así dos
     aparatos a la vez no se pisan; el que llega tarde lee, junta los dos progresos y repite. */
  let n = null, pendiente = false, ocupado = false, reloj = 0, pausa = 6000, alCambiar;
  const LENGUA = J.idioma === 'en' ? 'en' : ''; // «pizza» y «robot» están en los dos idiomas: en inglés el código se guarda con «en» pegado delante (enpizza-robot) y no se cruzan
  const pide = (codigo, op = {}) => fetch(`${J.NUBE}/rapi/${LENGUA}${codigo}.json`, { cache: 'no-store', signal: op.keepalive ? undefined : AbortSignal.timeout?.(9000), ...op });
  const lee = async codigo => {
    const r = await pide(codigo); if (!r.ok) throw new Error('nube ' + r.status);
    const v = await r.json(); return v && { n: v.n, e: J.mezcla(JSON.parse(v.d)) };
  };
  const paquete = k => { const { nombre, codigo, ...e } = J.E; return JSON.stringify({ n: k, d: JSON.stringify(e) }); };
  const resumen = e => JSON.stringify([e.letras, e.jefes, e.rayitos, e.pegatinas, e.tiene]);
  const baja = async () => {
    const v = await lee(J.E.codigo); if (!v) { n = 0; return; }
    n = v.n; const antes = resumen(J.E); J.E = J.une(J.E, v.e);
    if (resumen(J.E) !== antes) { J.guarda(); alCambiar?.(); }
  };
  const programa = ms => { if (!reloj) reloj = setTimeout(() => sube(), ms); };
  const sube = async saliendo => {
    clearTimeout(reloj); reloj = 0;
    if (!J.NUBE || !J.E.codigo || !pendiente || ocupado) return;
    ocupado = true; pendiente = false;
    try {
      if (n === null) await baja();
      const r = await pide(J.E.codigo, { method: 'PUT', body: paquete(n + 1), keepalive: !!saliendo });
      if (r.ok) { n++; pausa = 6000; } else { /* otro aparato guardó antes: se juntan y se repite enseguida */
        pendiente = true; const de = n; if (r.status < 500) await baja(); pausa = n !== de ? 500 : Math.min(pausa * 2, 6e5);
      }
    } catch { pendiente = true; pausa = Math.min(pausa * 2, 6e5); }
    ocupado = false;
    if (pendiente) programa(pausa);
  };
  J.nubeAvisa = () => { pendiente = true; if (J.NUBE && J.E.codigo) programa(pausa); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) sube(true); else if (J.NUBE && J.E.codigo && !pendiente) baja().catch(() => {}); });
  addEventListener('online', () => { pausa = 6000; sube(); });

  J.conectaNube = async cambio => { alCambiar = cambio; if (J.NUBE && J.E.codigo) try { await baja(); J.nubeAvisa(); } catch {} };
  /* Propone un código que nadie usa. Lanza un error si no hay conexión. */
  J.codigoLibre = async () => { for (let i = 0; i < 10; i++) { const [a, b] = J.baraja(J.dibujosCodigo()); if (!await lee(J.hazCodigo(a, b))) return [a, b]; } throw new Error('sin códigos libres'); };
  /* Se lo queda. Devuelve false si alguien se adelantó. */
  J.estrenaCodigo = async codigo => { const r = await pide(codigo, { method: 'PUT', body: paquete(1) }); if (!r.ok) return false; n = 1; J.E.codigo = codigo; J.guarda(); return true; };
  /* Entra con un código de otro aparato. Devuelve false si no existe. */
  J.usaCodigo = async codigo => {
    const v = await lee(codigo); if (!v) return false;
    if (J.E.codigo && J.E.codigo !== codigo) { await sube(); const { nombre, voz, musica, descanso } = J.E; J.E = Object.assign(v.e, { voz, musica, descanso, nombre }); } // es otro jugador: no se mezclan
    else J.E = J.une(J.E, v.e);
    n = v.n; J.E.codigo = codigo; J.E.conocido = true; J.guarda(); return true;
  };
}
