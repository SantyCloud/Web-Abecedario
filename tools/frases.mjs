/* Guion de todas las locuciones. Escribe tools/frases.json: [{voz, pack, id, texto}].
   voz: 'mx' (Latinoamérica) o 'es' (España). Un pack por letra más el pack 'comun'. */
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({}); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(new URL('../js/datos.js', import.meta.url), 'utf8'), ctx);
const J = ctx.J, out = [];

const comun = {
  // Título, saludo y ayuda
  hola: '¡Hola! Soy Rapi, el raptor más rápido del valle. ¡Corre conmigo!',
  hola2: '¡Qué bueno verte otra vez! ¡A correr!',
  historia: '¡Oh, no! Borrón, la mancha de tinta, se ha tragado todas las letras. ¿Me ayudas a rescatarlas?',
  elige: 'Toca el huevo que brilla.',
  elige_jefe: '¡Es Borrón! Tócalo para quitarle las letras.',
  elige_fin: '¡Ya están todas! Toca el dino que quieras para jugar.',
  elige_puente: '¡El puente del abecedario está listo! Toca el trofeo que brilla.',
  elige_quien: 'Toca uno para saludarlo.', // al elegir personaje: es el final de «album»
  hay_compra: '¡Tienes muchos rayitos! Ya puedes comprar algo en mi taller.',
  bloqueada: '¡Todavía no! Primero rescata las letras de antes.',
  // Aciertos
  bien1: '¡Muy bien!', bien2: '¡Eso es!', bien3: '¡Genial!', bien4: '¡Fantástico!', bien5: '¡Bravo!',
  bien6: '¡Qué rápido!', bien7: '¡Lo lograste!', bien8: '¡Sí, señor!', bien9: '¡Increíble!', bien10: '¡Perfecto!',
  racha3: '¡Tres seguidas! ¡Turbo!', racha5: '¡Cinco seguidas! ¡Súper turbo!',
  // Errores: siempre amables
  casi1: '¡Casi! Prueba otra vez.', casi2: 'Esa no. ¡Tú puedes!', casi3: 'Mira bien y prueba otra vez.', casi4: '¡Uy! Vamos a intentarlo de nuevo.',
  mira: 'Mira, es esta.',
  // Instrucciones de los juegos
  i_traza: 'Pon el dedo sobre Rapi y sigue la pista.',
  i_traza2: 'Empieza en el punto que brilla.',
  i_carrera: '¡A correr! Toca arriba o abajo para mover a Rapi.',
  i_carrera2: '¡A correr! Toca arriba o abajo.', // con otro personaje: es la anterior, cortada antes de «Rapi»
  i_globos: '¡Explota los globos!',
  i_comilon: 'Este dino tiene mucha hambre. ¡Dale de comer!',
  i_parejas: 'Busca la letra grande y su hermana pequeña.',
  i_palabra: 'A esta palabra le falta una letra. ¿Cuál es?',
  i_arma: 'Toca las letras en orden para armar la palabra.',
  i_puente: 'Vamos a construir el puente del abecedario. ¿Qué letra sigue?',
  i_calienta: '¡Hora de calentar motores! Vamos a recordar letras.',
  i_escucha: 'Toca la letra para escucharla.',
  empieza: '¿Con qué letra empieza?', hermana: '¿Cuál es su hermana pequeña?',
  loop: '¡Agárrate, viene un rizo!', turbo: '¡Turbo!', meta: '¡Llegamos a la meta!',
  // Niveles y código
  niveles: 'Estos son los niveles. ¡Toca el que brilla!',
  codigo: '¡Este es tu código secreto! Son dos dibujos. ¡Apréndetelos!',
  pon_codigo: 'Toca los dos dibujos de tu código.',
  codigo_no: 'No encuentro ese código. ¡Prueba otra vez!',
  // Premios
  regalo: '¡Un regalo! Tócalo para abrirlo.',
  pegatina: '¡Una pegatina nueva para tu mundo!',
  rayitos: '¡Ganaste muchos rayitos!',
  huevo: '¡Mira, el huevo se mueve! Tócalo para ayudarlo a salir.',
  album: 'Estos son tus dinos. Toca uno para saludarlo.',
  taller: 'Este es mi taller. ¿Qué me pongo hoy?',
  faltan: 'Te faltan rayitos. ¡Juega un poco más!',
  estreno: '¡Me encanta! ¡Qué elegante!',
  mimundo: 'Este es tu mundo. Arrastra las pegatinas donde quieras.',
  recreo: '¡Hora del recreo! Elige un juego.',
  abc: 'Este es el abecedario. Toca una letra para escucharla.',
  // Jefes
  jefe: '¡Es Borrón! Toca la letra correcta para lanzársela.',
  jefe_1: '¡Ja, ja, ja! ¡Estas letras son mías!', jefe_2: '¡Ay, ay! ¡Qué cosquillas!', jefe_3: '¡Oh, no! ¡Me estoy encogiendo!',
  jefe_4: '¡Ñam, ñam! ¡Me voy a comer el abecedario!', jefe_5: '¡Achís! ¡Se me escapan las letras!',
  jefe_fin: '¡Le ganaste a Borrón! ¡Las letras son libres!',
  // Mundos
  mundo0: 'Selva Despierta. ¡Aquí viven las vocales!', mundo1: '¡Playa Burbuja! ¡Al agua, patos!',
  mundo2: '¡Volcán Caramelo! ¡Cuidado, que está calentito!', mundo3: '¡Montaña Helada! ¡Brrr, qué frío!',
  mundo4: '¡Luna Neón! ¡Tres, dos, uno, despegue!',
  final: '¡Rescataste todo el abecedario! ¡Eres un campeón de las letras!',
  final_borron: 'Perdón por tragarme las letras. ¿Me enseñas a leerlas?',
  // Descanso
  descanso: '¡Uf, cuánto hemos corrido! Rapi necesita descansar. ¡Tú también! ¿Jugamos luego?',
  descanso2: '¡Uf, cuánto hemos corrido! ¿Jugamos luego?', // con otro personaje: la misma sin «Rapi necesita descansar»
  adios: '¡Hasta pronto!',
};

for (const voz of ['mx', 'es']) {
  const add = (pack, id, texto) => out.push({ voz, pack, id, texto });
  for (const [id, t] of Object.entries(comun)) add('comun', id, t);
  for (const l of J.letras) {
    const n = l.id === 'w' && voz === 'mx' ? 'doble u' : l.nombre, N = n[0].toUpperCase() + n.slice(1);
    const vocal = 'aeiou'.includes(l.id), tiene = l.modo === 'tiene';
    const p0 = J.palabras[l.palabras[0]][0], p1 = J.palabras[l.palabras[1]][0];
    add(l.id, 'nombre', N + '.');
    add(l.id, 'esta', `¡Esta es la ${n}!`);
    add(l.id, 'suena',
      vocal ? `La ${n} suena así: ${l.silabas}.`
      : l.id === 'h' ? 'La hache es muda. ¡No suena nada! Mira: helado, huevo.'
      : l.id === 'x' ? 'La equis suena así: taxi, boxeo.'
      : l.id === 'q' ? 'La cu siempre va con la u: que, qui.'
      : `La ${n} suena así: ${l.silabas}.`);
    add(l.id, 'may', `Esta es la ${n} grande.`);
    add(l.id, 'min', `Y esta es la ${n} pequeña.`);
    add(l.id, 'traza', `Vamos a escribir la ${n}.`);
    add(l.id, 'atrapa', `¡Atrapa la ${n}!`);
    add(l.id, 'explota', `¡Explota la ${n}!`);
    add(l.id, 'toca', `Toca la ${n}.`);
    add(l.id, 'lanza', `¡Lanza la ${n}!`);
    add(l.id, 'cual', tiene ? `¿Cuál tiene ${n}?` : `¿Cuál empieza con ${n}?`);
    add(l.id, 'esa', `Esa es la ${n}.`);
    add(l.id, 'rescate', `¡Rescataste la ${n}!`);
    add(l.id, 'dino', l.id === 'x' ? `¡Nació ${l.dino}! ${l.dino} tiene ${n}.` : `¡Nació ${l.dino}! ${l.dino} empieza con ${n}.`);
    l.palabras.forEach(p => {
      const w = J.palabras[p][0];
      add(l.id, 'p_' + p, w[0].toUpperCase() + w.slice(1) + '.');
      add(l.id, 'de_' + p, tiene ? `${w[0].toUpperCase() + w.slice(1)} tiene ${n}.` : `${N} de ${w}.`);
    });
  }
}
fs.writeFileSync(new URL('./frases.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, 'frases');
