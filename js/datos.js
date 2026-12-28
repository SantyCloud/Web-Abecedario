/* Contenido pedagógico: letras, palabras, mundos, premios.
   Para cambiar una palabra: edita aquí, y vuelve a generar dibujos y voces (ver README). */
globalThis.J = globalThis.J || {};
/* Sello de la versión publicada (?v=…, lo pone tools/sella.mjs en index.html): así el navegador nunca mezcla archivos viejos y nuevos. */
J.V = (globalThis.document?.currentScript?.src?.match(/\?v=\w+$/) || [''])[0];
/* js/idioma.js, que va detrás, pone lo suyo en su sitio. Esto es para quien aún tenga guardada la portada de antes, que no lo pide: arranca igual, en español. */
Object.assign(J, { idioma: 'es', t: (s, ...v) => s.replace(/\{(\d)\}/g, (_, n) => v[n]), fig: id => id, archivoSq: id => id });
{
  /* Cada palabra: id: [texto, dibujo de Fluent Emoji] */
  J.palabras = {
    avion: ['avión', 'airplane'], arbol: ['árbol', 'deciduous-tree'], abeja: ['abeja', 'honeybee'],
    elefante: ['elefante', 'elephant'], estrella: ['estrella', 'star'], escalera: ['escalera', 'ladder'],
    isla: ['isla', 'desert-island'], iman: ['imán', 'magnet'], iglesia: ['iglesia', 'church'],
    oso: ['oso', 'bear'], ojo: ['ojo', 'eye'], oveja: ['oveja', 'ewe'],
    uvas: ['uvas', 'grapes'], unicornio: ['unicornio', 'unicorn'], uno: ['uno', 'keycap-1'],
    mono: ['mono', 'monkey-face'], manzana: ['manzana', 'red-apple'], moto: ['moto', 'motorcycle'],
    mano: ['mano', 'raised-hand'],
    pato: ['pato', 'duck'], pizza: ['pizza', 'pizza'], pulpo: ['pulpo', 'octopus'], perro: ['perro', 'dog-face'],
    sol: ['sol', 'sun'], sandia: ['sandía', 'watermelon'], silla: ['silla', 'chair'], serpiente: ['serpiente', 'snake'],
    luna: ['luna', 'crescent-moon'], leon: ['león', 'lion'], libro: ['libro', 'open-book'], limon: ['limón', 'lemon'],
    tigre: ['tigre', 'tiger-face'], tortuga: ['tortuga', 'turtle'], tomate: ['tomate', 'tomato'], tren: ['tren', 'locomotive'],
    dado: ['dado', 'game-die'], delfin: ['delfín', 'dolphin'], diente: ['diente', 'tooth'], dinosaurio: ['dinosaurio', 't-rex'],
    nube: ['nube', 'cloud'], naranja: ['naranja', 'tangerine'], nariz: ['nariz', 'nose'], nido: ['nido', 'nest-with-eggs'],
    flor: ['flor', 'sunflower'], fuego: ['fuego', 'fire'], foca: ['foca', 'seal'], fantasma: ['fantasma', 'ghost'],
    rana: ['rana', 'frog'], robot: ['robot', 'robot'], regalo: ['regalo', 'wrapped-gift'], raton: ['ratón', 'mouse-face'],
    casa: ['casa', 'house'], conejo: ['conejo', 'rabbit-face'], cohete: ['cohete', 'rocket'], corona: ['corona', 'crown'],
    ballena: ['ballena', 'spouting-whale'], bota: ['bota', 'womans-boot'], bici: ['bici', 'bicycle'], buho: ['búho', 'owl'],
    gato: ['gato', 'cat-face'], gallo: ['gallo', 'rooster'], globo: ['globo', 'balloon'], guitarra: ['guitarra', 'guitar'],
    helado: ['helado', 'soft-ice-cream'], huevo: ['huevo', 'egg'], hormiga: ['hormiga', 'ant'], helicoptero: ['helicóptero', 'helicopter'],
    jirafa: ['jirafa', 'giraffe'], jabon: ['jabón', 'soap'], jarron: ['jarrón', 'amphora'],
    nino: ['niño', 'boy'], pina: ['piña', 'pineapple'], montana: ['montaña', 'snow-capped-mountain'], arana: ['araña', 'spider'],
    vaca: ['vaca', 'cow-face'], volcan: ['volcán', 'volcano'], violin: ['violín', 'violin'], vela: ['vela', 'candle'],
    queso: ['queso', 'cheese-wedge'], mosquito: ['mosquito', 'mosquito'], paquete: ['paquete', 'package'],
    koala: ['koala', 'koala'], kiwi: ['kiwi', 'kiwi-fruit'], karate: ['karate', 'martial-arts-uniform'],
    taxi: ['taxi', 'taxi'], saxofon: ['saxofón', 'saxophone'], boxeo: ['boxeo', 'boxing-glove'],
    yoyo: ['yoyó', 'yo-yo'], yate: ['yate', 'motor-boat'], yoga: ['yoga', 'person-in-lotus-position'],
    zapato: ['zapato', 'mans-shoe'], zorro: ['zorro', 'fox'], zanahoria: ['zanahoria', 'carrot'],
    wifi: ['wifi', 'wireless'], sandwich: ['sándwich', 'sandwich'],
  };

  /* Orden de enseñanza: vocales primero y después consonantes, de las más frecuentes
     y fáciles de alargar a las menos frecuentes. Las letras que se confunden
     (b/d, p/q, m/n, b/v) quedan separadas.
     nombre: cómo se llama · silabas: cómo suena · modo 'tiene': la letra va dentro de la palabra. */
  const L = (id, may, min, nombre, dino, silabas, palabras, extra = {}) =>
    ({ id, may, min, nombre, dino, silabas, palabras: palabras.split(' '), ...extra });
  J.letras = [
    L('a', 'A', 'a', 'a', 'Aki', 'aaa', 'avion arbol abeja'),
    L('e', 'E', 'e', 'e', 'Eko', 'eee', 'elefante estrella escalera'),
    L('i', 'I', 'i', 'i', 'Isi', 'iii', 'isla iman iglesia'),
    L('o', 'O', 'o', 'o', 'Oto', 'ooo', 'oso ojo oveja'),
    L('u', 'U', 'u', 'u', 'Uli', 'uuu', 'uvas unicornio uno'),

    L('m', 'M', 'm', 'eme', 'Memo', 'ma, me, mi, mo, mu', 'mono manzana moto mano'),
    L('p', 'P', 'p', 'pe', 'Pipo', 'pa, pe, pi, po, pu', 'pato pizza pulpo perro'),
    L('s', 'S', 's', 'ese', 'Susi', 'sa, se, si, so, su', 'sol sandia silla serpiente'),
    L('l', 'L', 'l', 'ele', 'Lalo', 'la, le, li, lo, lu', 'luna leon libro limon'),
    L('t', 'T', 't', 'te', 'Tito', 'ta, te, ti, to, tu', 'tigre tortuga tomate tren'),

    L('d', 'D', 'd', 'de', 'Dodo', 'da, de, di, do, du', 'dado delfin diente dinosaurio'),
    L('n', 'N', 'n', 'ene', 'Nina', 'na, ne, ni, no, nu', 'nube naranja nariz nido'),
    L('f', 'F', 'f', 'efe', 'Fifi', 'fa, fe, fi, fo, fu', 'flor fuego foca fantasma'),
    L('r', 'R', 'r', 'erre', 'Rorro', 'ra, re, ri, ro, ru', 'rana robot regalo raton'),
    L('c', 'C', 'c', 'ce', 'Coco', 'ca, co, cu', 'casa conejo cohete corona'),

    L('b', 'B', 'b', 'be', 'Bubu', 'ba, be, bi, bo, bu', 'ballena bota bici buho'),
    L('g', 'G', 'g', 'ge', 'Gogo', 'ga, go, gu', 'gato gallo globo guitarra'),
    L('h', 'H', 'h', 'hache', 'Hugo', 'muda', 'helado huevo hormiga helicoptero', { leer: true }),
    L('j', 'J', 'j', 'jota', 'Jojo', 'ja, je, ji, jo, ju', 'jirafa jabon jarron'),
    L('nn', 'Ñ', 'ñ', 'eñe', 'Ñico', 'ña, ñe, ñi, ño, ñu', 'nino pina montana arana', { modo: 'tiene', leer: true }),
    L('v', 'V', 'v', 'uve', 'Vivi', 'va, ve, vi, vo, vu', 'vaca volcan violin vela', { leer: true }),

    L('q', 'Q', 'q', 'cu', 'Quique', 'que, qui', 'queso mosquito paquete', { modo: 'tiene', leer: true }),
    L('z', 'Z', 'z', 'zeta', 'Zuzu', 'za, zo, zu', 'zapato zorro zanahoria', { leer: true }),
    L('y', 'Y', 'y', 'ye', 'Yoyo', 'ya, ye, yi, yo, yu', 'yoyo yate yoga', { leer: true }),
    L('k', 'K', 'k', 'ka', 'Kiko', 'ka, ke, ki, ko, ku', 'koala kiwi karate', { leer: true }),
    L('x', 'X', 'x', 'equis', 'Maxi', 'taxi', 'taxi saxofon boxeo', { modo: 'tiene', leer: true }),
    L('w', 'W', 'w', 'uve doble', 'Wili', 'wa, we, wi', 'wifi kiwi sandwich', { modo: 'tiene', leer: true }),
  ];
  J.L = Object.fromEntries(J.letras.map(l => [l.id, l]));
  J.muda = 'h'; // no se oye: no se pregunta por su sonido
  J.vuelan = 'ABCÑMZ'; // las que vuelan en la portada
  J.alfabeto = 'a b c d e f g h i j k l m n nn o p q r s t u v w x y z'.split(' ');

  /* Letras que se parecen (a la vista o al oído). Solo se usan juntas cuando
     el niño ya domina la letra; antes serían una trampa. */
  J.parecidas = {
    a: 'o e d g q', e: 'a c f', i: 'l j', o: 'a q c', u: 'n v', m: 'n w nn', p: 'q b d r', s: 'z c', l: 'i t', t: 'f l',
    d: 'b p q a g', n: 'm u nn h', f: 't e', r: 'n p', c: 'o e s z k g', b: 'd p v q r', g: 'q j c a d', h: 'n b', j: 'i g',
    nn: 'n m', v: 'u b w y', q: 'p g k o d b a', z: 's c n', y: 'v j', k: 'x q c', x: 'k y', w: 'v m',
  };
  for (const k in J.parecidas) J.parecidas[k] = J.parecidas[k].split(' ');

  J.mundos = [
    { id: 'selva', nombre: 'Selva Despierta', letras: 'a e i o u', disfraz: 'hojas' },
    { id: 'playa', nombre: 'Playa Burbuja', letras: 'm p s l t', disfraz: 'flotador' },
    { id: 'volcan', nombre: 'Volcán Caramelo', letras: 'd n f r c', disfraz: 'cocinero' },
    { id: 'nieve', nombre: 'Montaña Helada', letras: 'b g h j nn v', disfraz: 'bufanda' },
    { id: 'espacio', nombre: 'Luna Neón', letras: 'q z y k x w', disfraz: 'astronauta' },
  ];
  J.mundos.forEach((m, n) => { m.n = n; m.letras = m.letras.split(' '); m.letras.forEach(id => { J.L[id].mundo = n; }); });

  /* Con quién se juega. Todos corren igual; el progreso es el mismo. */
  J.personajes = [
    { id: 'rapi', nombre: 'Rapi', que: 'raptor', color: '#ff7447' }, { id: 'lulu', nombre: 'Lulú', que: 'ajolote', color: '#ff8fc0' },
    { id: 'capi', nombre: 'Capi', que: 'capibara', color: '#c98a55' }, { id: 'mimi', nombre: 'Mimi', que: 'gatita unicornio', color: '#c9a2ff' },
    { id: 'draki', nombre: 'Draki', que: 'dragoncito', color: '#38a8ff' },
  ];
  J.P = Object.fromEntries(J.personajes.map(x => [x.id, x]));
  /* Colores de los mundos: los de siempre o en rosa. */
  J.temas = [{ id: 'aventura', nombre: 'Aventura' }, { id: 'rosita', nombre: 'Rosita' }];
  /* Un squishy por letra: se gana al aprenderla y su palabra empieza por ella (o la lleva dentro). Las palabras ya tienen voz. */
  J.squishies = { a: 'abeja', e: 'elefante', i: 'iman', o: 'oso', u: 'unicornio', m: 'mono', p: 'pulpo', s: 'sandia', l: 'luna', t: 'tortuga', d: 'delfin', n: 'nube', f: 'foca', r: 'rana', c: 'conejo',
    b: 'ballena', g: 'gato', h: 'helado', j: 'jirafa', nn: 'pina', v: 'vaca', q: 'queso', z: 'zorro', y: 'yoyo', k: 'koala', x: 'taxi', w: 'sandwich' };
  /* Los mochis llevan la letra en la panza en el juego de los squishies: bichitos sin nombre, para no enseñar «jirafa con L». Hay cinco formas y estas tintas:
     piel, tripa y adorno (arriba y abajo). La piel es viva; la tripa, blanca, y la letra, la misma tinta oscura en todos: se lee igual de bien en cualquiera (16 : 1). */
  J.mochis = Object.fromEntries(Object.entries({
    rosa: '#ff9cc6 #f8679f #ffffff #fff3f8 #ff7fb2 #e34a8a', melocoton: '#ffb986 #ff8f4e #ffffff #fff6ee #ff9a63 #ec6a2c', limon: '#ffe269 #ffc226 #ffffff #fffbea #ffc53d #ee9a14',
    menta: '#86e6bd #41c994 #ffffff #effdf6 #4fcf9f #1f9f76', cielo: '#8dccff #4b9ff8 #ffffff #f0f8ff #5aa9f7 #2a78d8', lila: '#bfa3ff #9470f2 #ffffff #f6f1ff #a37df5 #7446dc', coral: '#ff9c94 #f4625f #ffffff #fff3f2 #ff7470 #d9414a',
  }).map(([k, t]) => { const [piel, piel2, tripa, tripa2, adorno, adorno2] = t.split(' '); return [k, { piel, piel2, tripa, tripa2, adorno, adorno2, letra: '#24103f' }]; }));

  /* Taller: cosas que se compran con rayitos o se ganan a los jefes. */
  J.tienda = {
    casco: [
      { id: 'clasico', nombre: 'Clásico', precio: 0 }, { id: 'aviador', nombre: 'Aviador', precio: 60 },
      { id: 'lazo', nombre: 'Lazo', precio: 80 }, { id: 'flores', nombre: 'Flores', precio: 160 }, { id: 'unicornio', nombre: 'Unicornio', precio: 360 },
      { id: 'pirata', nombre: 'Pirata', precio: 120 }, { id: 'vikingo', nombre: 'Vikingo', precio: 200 },
      { id: 'mago', nombre: 'Mago', precio: 300 }, { id: 'rey', nombre: 'Corona', precio: 450 },
      { id: 'astronauta', nombre: 'Astronauta', precio: 600 },
    ],
    color: [
      { id: 'coral', nombre: 'Coral', precio: 0 }, { id: 'lima', nombre: 'Lima', precio: 40 }, { id: 'rosa', nombre: 'Rosa', precio: 60 },
      { id: 'violeta', nombre: 'Violeta', precio: 120 }, { id: 'turquesa', nombre: 'Turquesa', precio: 220 },
      { id: 'dorado', nombre: 'Dorado', precio: 500 },
    ],
    patines: [
      { id: 'amarillo', nombre: 'Rápidos', precio: 0 }, { id: 'fuego', nombre: 'De fuego', precio: 100 }, { id: 'corazones', nombre: 'Corazones', precio: 150 },
      { id: 'hielo', nombre: 'De hielo', precio: 200 }, { id: 'neon', nombre: 'De neón', precio: 350 },
      { id: 'cohete', nombre: 'Cohete', precio: 480 },
    ],
    estela: [
      { id: 'polvo', nombre: 'Polvo', precio: 0 }, { id: 'estrellas', nombre: 'Estrellas', precio: 40 }, { id: 'corazones', nombre: 'Corazones', precio: 90 },
      { id: 'burbujas', nombre: 'Burbujas', precio: 130 }, { id: 'arcoiris', nombre: 'Arcoíris', precio: 260 },
      { id: 'fuego', nombre: 'Fuego', precio: 400 },
    ],
  };

  /* Pegatinas que salen de los regalos y se pegan en «Mi mundo». */
  J.pegatinas = ('sauropod t-rex rocket flying-saucer star rainbow trophy guitar drum soccer-ball basketball volcano ' +
    'castle ferris-wheel roller-coaster racing-car motorcycle helicopter sailboat ship palm-tree cactus mushroom ' +
    'sunflower butterfly octopus shark whale penguin panda lion unicorn dragon alien robot ghost jack-o-lantern ' +
    'ice-cream doughnut birthday-cake pizza watermelon crown gem-stone balloon kite').split(' ');
}
