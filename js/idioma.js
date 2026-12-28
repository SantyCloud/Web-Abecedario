/* Idioma del juego. El español es el de siempre y vive en el código; el inglés se carga encima (js/datos-en.js) y cambia todos los datos de una vez.
   Cambiar de idioma recarga la página: nada cambia en caliente. Si el inglés no llega o falla, el juego queda entero en español, con el progreso español. */
globalThis.J = globalThis.J || {};
{
  /* J.hayIngles: ¿se enseña a todos el selector «Español | English» de la portada? Se pone en un solo sitio, el primer guion de index.html (así la pantalla de
     carga ya le deja sitio y nada salta). Con false, solo lo ve quien abre el juego con ?idioma o con ?en. */
  J.hayIngles = !!J.hayIngles;
  const CLAVE = 'rapi-idioma', q = location.search, pide = q.match(/[?&](?:idioma=)?(es|en)\b/); let id = null; // la dirección manda sobre lo elegido otro día; igual en index.html
  try { id = localStorage.getItem(CLAVE); } catch {}
  if (pide) id = pide[1];
  J.idioma = 'es';
  J.eligeIdioma = J.hayIngles || id === 'en' || !!pide || /[?&]idioma\b/.test(q); // quien ya está en inglés siempre puede volver
  J.quizaIngles = J.hayIngles && id === null && /^en\b/i.test(globalThis.navigator?.language || ''); // aparato en inglés y aún no ha elegido: sigue en español, pero «English» llama un poco la primera vez
  globalThis.document?.documentElement?.classList?.toggle('dos-idiomas', J.eligeIdioma);
  /* Un texto en el idioma del juego. La clave es el texto en español, con huecos {0}, {1}… para los datos: J.t('¡Hola, {0}!', nombre) */
  J.t = (s, ...v) => (J.textos?.[s] ?? s).replace(/\{(\d)\}/g, (_, n) => v[n]);
  /* letra → escultura: en inglés, muchos dinos y squishies cambian de letra (J.figuraDino y J.figuraSq). En español, la misma. */
  J.fig = id => J.figuraDino?.[id] || id;
  J.archivoSq = id => J.figuraSq?.[id] || id;
  J.ponIdioma = x => {
    let ok = true; try { localStorage.setItem(CLAVE, x); } catch { ok = false; }
    if (x === J.idioma && (!pide || pide[1] === x)) return; // guardar va antes: si el inglés no cargó, tocar «Español» tiene que borrar la elección
    const l = q.slice(1).split('&').filter(s => s && !/^(es|en|idioma(=.*)?)$/.test(s)); if (!J.hayIngles) l.push('idioma'); if (!ok) l.push(x); // sin almacenamiento, el idioma va en la dirección
    location.replace(location.pathname + (l.length ? '?' + l.join('&') : ''));
  };
  if (id === 'en') document.write(`<script src="js/datos-en.js${J.V}"><\/script>`); // se ejecuta aquí mismo: lo que viene detrás ya ve los datos ingleses
}
