/* Genera js/datos-en.js, la capa inglesa: letras, palabras, mundos, textos, dinos, squishies y dibujos que faltan en el español.   node tools/datos-en.mjs
   Sale de tools/en/: letras.json (letras, palabras, orden y confusiones), dinos.json, squishies.json, textos.json (cada texto español del código y su inglés) y
   dibujos-en.json (tools/dibujos.mjs). Aquí no hay contenido: para cambiar una palabra o un texto se toca su json y se vuelve a ejecutar.
   Antes de escribir comprueba que no falte nada (textos que pide el código, dibujos, esculturas, fotos) y que el juego arranca con el resultado; si algo
   falla, lo dice y no escribe. Después: node tools/sella.mjs. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8'), js = f => JSON.parse(lee(`tools/en/${f}.json`)), hay = f => fs.existsSync(path.join(R, f));
const T = js('letras'), N = js('dinos'), Q = js('squishies'), X = js('textos').textos, D = js('dibujos-en'), A = T.armar.palabras, mal = [];
const juego = () => { const c = vm.createContext({ console: { ...console, warn: (...a) => mal.push(a.join(' ')) }, document: { documentElement: {}, querySelector: () => ({ setAttribute() {} }) } }); c.globalThis = c; for (const f of ['datos', 'dibujos']) vm.runInContext(lee(`js/${f}.js`), c); return c; }, ES = juego().J;

/* ---------- textos ---------- */
const una = es => { const l = [...new Set(X.filter(t => t.es === es).map(t => t.en))]; if (l.length !== 1) mal.push(`textos.json: ${l.length ? 'dos traducciones de' : 'falta'} «${es}»`); return l[0]; };
const textos = Object.fromEntries(X.filter(t => !t.via || t.clase === 'dato').map(t => [t.es, t.en])); X.forEach(t => una(t.es));
const mira = d => fs.readdirSync(path.join(R, d), { recursive: true }).map(f => `${d}/${f}`).filter(f => f.endsWith('.js') && !/^js\/(3d|dibujos|datos-en|idioma)\.js$/.test(f));
const pide = new Set([...mira('js'), ...mira('tools/3d/src')].flatMap(f => [...lee(f).matchAll(/J\.t\('((?:[^'\\]|\\.)*)'/g)].map(m => vm.runInNewContext(`'${m[1]}'`))));
const datos = new Set([...ES.mundos, ...ES.temas, ...Object.values(ES.tienda).flat()].map(x => x.nombre).concat(ES.personajes.map(x => x.que))), hue = s => [...new Set(s.match(/\{\d\}/g))].sort().join();
for (const k of [...pide, ...datos]) if (!textos[k]) mal.push(`textos.json: falta «${k}»`);
for (const k in textos) { if (!pide.has(k) && !datos.has(k)) mal.push(`textos.json: ya nadie pide «${k}»`); if (hue(k) !== hue(textos[k])) mal.push(`huecos distintos en «${k}»`); }
const HTML = { titulo: una('Rapi y las letras perdidas'), '#b-casa': una('Volver'), '#rayitos': una('Rayitos'), '#b-voz': una('Repetir la instrucción'), '#b-musica': una('Música') };
const fijos = lee('index.html') + lee('css/estilo.css'); for (const t of X) if (/^index\.html/.test(t.archivo) && !/^(<html|meta|manif)/.test(t.donde) && !Object.values(HTML).includes(t.en) && !fijos.includes(t.en)) mal.push(`index.html no dice «${t.en}»`);

/* ---------- letras, palabras, dinos y squishies ---------- */
const palabras = Object.fromEntries([...T.letras.flatMap(l => l.palabras).map(p => [p.id, [p.texto, p.dibujo]]), ...A.filter(p => p.voz_nueva).map(p => [p.id, [p.texto, p.dibujo, p.pack]])]); // con pack: solo para armar, dice de qué letra es su voz
const dino = Object.fromEntries(N.dinos.map(d => [d.letra, d.nombre])), letras = T.letras.map(l => ({ id: l.id, may: l.may, min: l.min, nombre: l.nombre, dino: dino[l.id], palabras: l.palabras.map(p => p.id), ...(l.leer ? { leer: true } : {}), ...(l.modo === 'empieza' ? {} : { modo: l.modo }) }));
const MUNDOS = T.mundos.map(m => m.letras), dibujos = Object.fromEntries([...new Set(Object.values(palabras).map(p => p[1]))].filter(d => !ES.dibujos[d]).map(d => [d, D[d]]));
const tablas = {
  alfabeto: T.alfabeto.split(' '), parecidas: Object.fromEntries(Object.entries(T.letras_parecidas.parecidas).map(([k, v]) => [k, v.split(' ')])), igual: T.suenan_igual.grupos,
  otro: Object.fromEntries(T.letras.flatMap(l => l.palabras.map(p => [p.id, p.tambien_dicen])).filter(x => x[1])), armar: A.map(p => p.id), figuraDino: N.figuraDino, huevoDino: N.huevoDino,
  squishies: Object.fromEntries(Q.squishies.map(s => [s.letra, s.palabra])), figuraSq: Q.figuraSq, sinFotoSq: Q.squishies.filter(s => !hay(`3d/fotos/squishy-${s.escultura}.webp`)).map(s => s.letra), palabrasCodigo: js('textos').dibujos_del_codigo_secreto.join(' '),
};
const vuelan = una('ABCÑMZ'), falta = (que, l) => l.length && mal.push(`${que}: ${[...new Set(l)].join(' ')}`), usa = Object.values(palabras).map(p => p[1]), figura = x => N.figuraDino[x] || x;
falta('sin dibujo plano (tools/en/dibujos-en.json)', usa.filter(d => !ES.dibujos[d] && !D[d])); falta('sin dibujo en 3D (img/cosas)', usa.filter(d => !hay(`img/cosas/${d}.webp`)));
falta('sin escultura de dino', letras.filter(l => !hay(`3d/dinos/${figura(l.id)}.bin`) || !hay(`3d/fotos/dino-${figura(l.id)}-sil.webp`)).map(l => l.id)); falta('sin squishy', Q.squishies.filter(s => !hay(`3d/squishies/${s.escultura}.bin`)).map(s => s.letra));
falta('letras repartidas en dos órdenes', MUNDOS.join(' ') === letras.map(l => l.id).join(' ') ? [] : ['mundos y letras']); falta('sin dino con nombre', letras.filter(l => !l.dino?.toLowerCase().includes(l.id)).map(l => l.id)); if (!hay('3d/letras-en.bin')) mal.push('falta 3d/letras-en.bin (IDIOMA=en escultura/letras.py)');
const sinFoto = letras.filter(l => !hay(`3d/fotos/${figura(l.id) === l.id ? '' : 'en/'}dino-${l.id}.webp`)).map(l => l.id);

/* ---------- el archivo ---------- */
const o = x => '{\n' + Object.entries(x).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n') + '\n  }';
const sale = `/* Generado por tools/datos-en.mjs desde tools/en/*.json: no se toca a mano. Dibujos: Fluent Emoji, © Microsoft, licencia MIT, y propios.
   La capa inglesa: js/idioma.js la pide solo si se eligió inglés. Calcula todo en constantes y lo pone de una sola vez al final: si algo falla o falta un
   dibujo, no se ha tocado nada y el juego queda entero en español, con el progreso español. */
{
  const palabras = ${o(palabras)};
  const letras = [\n${letras.map(l => '    ' + JSON.stringify(l) + ',').join('\n')}\n  ];
  const MUNDOS = ${JSON.stringify(MUNDOS)}; // en el orden de «letras», que es el de aprender
  const textos = ${o(textos)};
${Object.entries(tablas).map(([k, v]) => `  const ${k} = ${JSON.stringify(v)};${k === 'sinFotoSq' ? ' // letras cuyo squishy aún no tiene foto' : ''}`).join('\n')}
  const dibujos = ${o(dibujos)};
  const HTML = ${JSON.stringify(HTML)};
  const ponHTML = () => { document.documentElement.lang = 'en'; document.title = HTML.titulo; for (const k in HTML) if (k[0] === '#') document.querySelector(k).setAttribute('aria-label', HTML[k]); };

  const t = s => textos[s] ?? s, conNombre = l => l.map(x => ({ ...x, nombre: t(x.nombre) }));
  const L = Object.fromEntries(letras.map(l => [l.id, l])), dibujosTodos = { ...J.dibujos, ...dibujos };
  const mundos = J.mundos.map((m, n) => ({ ...m, nombre: t(m.nombre), letras: MUNDOS[n].split(' ') })); // conserva id, n y disfraz
  mundos.forEach(m => m.letras.forEach(id => { L[id].mundo = m.n; }));
  const personajes = J.personajes.map(x => ({ ...x, que: t(x.que) })), tienda = Object.fromEntries(Object.entries(J.tienda).map(([k, v]) => [k, conNombre(v)]));
  const falta = Object.values(palabras).map(p => p[1]).filter(d => !dibujosTodos[d]);
  if (falta.length) console.warn('Inglés incompleto, sigue en español:', falta);
  else {
    /* de una sola vez: si algo de arriba falla, no se ha tocado nada del español */
    Object.assign(J, { palabras, letras, L, mundos, textos, tienda, personajes, ${Object.keys(tablas).join(', ')},
      P: Object.fromEntries(personajes.map(x => [x.id, x])), temas: conNombre(J.temas), dibujos: dibujosTodos, muda: '', vuelan: ${JSON.stringify(vuelan)}, clave: 'rapi-letras-v1-en', idioma: 'en' });
    try { ponHTML(); } catch (e) { console.warn(e); } // después, y si falla no importa
  }
}
`;
if (!mal.length) { const c = juego(); vm.runInContext(sale, c); const J = c.J; if (J.idioma !== 'en' || J.letras.length !== 26 || J.mundos.some(m => !m.disfraz) || c.document.title !== HTML.titulo) mal.push('el juego no arranca con el archivo generado'); }
if (mal.length) { console.log('NO SE ESCRIBE js/datos-en.js:\n - ' + mal.join('\n - ')); process.exit(1); }
fs.writeFileSync(path.join(R, 'js/datos-en.js'), sale);
console.log(`js/datos-en.js ${Math.round(sale.length / 1024)} KB · ${letras.length} letras · ${Object.keys(palabras).length} palabras · ${Object.keys(dibujos).length} dibujos · ${Object.keys(textos).length} textos · squishies sin foto: ${tablas.sinFotoSq.join(' ') || 'ninguno'} · dinos sin foto: ${sinFoto.join(' ') || 'ninguno'}`);
