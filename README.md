# Rapi y las letras perdidas

Juego para aprender el abecedario en español, pensado para niños de 5 y 6 años. Rapi, un raptor en patines, corre por cinco mundos para rescatar las 27 letras que se ha tragado Borrón, una mancha de tinta. Todo se dice en voz alta: el niño no necesita saber leer.

El juego se ve en 3D. Se puede jugar con cinco personajes (Rapi, Lulú, Capi, Mimi y Draki) y con los mundos en sus colores de siempre o en rosa; se cambia en la portada, en «Personajes».

## Cómo se abre

Está pensado primero para el celular, en vertical y con el pulgar; también funciona en horizontal, en tableta y en computadora. No hay que instalar ni compilar nada: basta con servir esta carpeta. Con doble clic en `index.html` también se abre, pero dibujado: el 3D necesita que la carpeta esté servida.

Para publicarlo gratis con GitHub Pages: en el repositorio, **Settings → Pages → Deploy from a branch**, elige la rama y la carpeta `/ (root)` y guarda. En un par de minutos queda en `https://<usuario>.github.io/<repositorio>/`.

En el celular se puede añadir a la pantalla de inicio para jugar a pantalla completa, como una aplicación.

## Cómo enseña

| Prueba de cada letra | Qué practica | Premio |
|---|---|---|
| Conocerla y trazarla | Nombre, sonido, tres palabras y el trazo de la mayúscula y la minúscula | El squishy de la letra |
| Carrera | Reconocerla deprisa entre otras; cada acierto lanza una acrobacia | Rayitos |
| Squishies, globos, Pop pop, dino comilón o letra perdida | Distinguir la letra, sonido inicial y palabras | Pegatina |
| Otro juego distinto, parejas o armar palabras | Mayúscula con minúscula, palabras enteras | Nace un dino |

- **Orden:** primero las vocales y después las consonantes, de más a menos frecuentes. El orden está en `js/datos.js`.
- **Sin trampas:** las letras que se parecen (b y d, p y q, m y n) no aparecen juntas hasta que domina la letra. Las que suenan igual (b y v, s y z) nunca compiten en una pregunta de oído.
- **Los fallos enseñan:** nunca se pierde. El juego dice qué letra tocó, y al segundo fallo señala la correcta.
- **Repaso espaciado:** cada día empieza con un calentamiento corto con las letras que más le cuestan. Una letra fuerte tarda más días en volver.
- **Rondas cortas:** cuatro o cinco aciertos por juego y premio enseguida, para que no se canse.
- **Descanso:** a los 20 minutos Rapi propone parar. Se cambia en la zona de mayores.

La **zona de mayores** (engranaje, con una multiplicación de por medio) muestra qué letras domina, cuáles confunde y cuánto juega. Ahí se ponen su nombre, el descanso, la música y los gráficos (3D o dibujos, por si el aparato va justo).

El progreso se guarda en el navegador de cada aparato; no se envía a ningún sitio. En la zona de mayores, «Guardar una copia» da un enlace con todo el progreso (sin el nombre) para mandárselo por mensaje: se abre, o se pega, en otro aparato y se junta con lo que haya allí, sin borrar nada. Ahí mismo se deshace un borrado.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `js/datos.js` | Letras, palabras, mundos y premios |
| `js/trazos.js` | Forma y orden de los trazos de cada letra |
| `js/juegos.js` | Minijuegos |
| `js/pantallas.js` | Mapa, lecciones, premios, colecciones y zona de mayores |
| `js/guardado.js` | Progreso y repaso |
| `js/arte3d.js`, `js/3d.js`, `3d/` | El 3D: qué figura va en cada sitio, el programa ya montado y las esculturas |
| `js/aparato.js` | Copia del progreso y jugar sin internet |
| `js/sonido.js` | Música y efectos (sintetizados) y voz |
| `js/arte-*.js`, `css/arte.css` | Personajes, dinos y mundos dibujados, para los aparatos sin 3D |
| `js/dibujos.js` | Dibujos de las palabras |
| `js/idioma.js`, `js/datos-en.js` | Elección de idioma y todo lo que cambia en inglés |
| `js/viejos.js` | Lo que les falta a los navegadores viejos (desde Safari 13.4, Chrome 80 y Firefox 74); los demás ni lo descargan. Sin escribir `??=` ni `\|\|=` en `js/`, el resto lo arregla él |
| `img/cosas/` | Los mismos dibujos en 3D (se generan con `tools/cosas3d.py`) |
| `audio/` | Locuciones, un archivo por letra. `comun0.js` (las frases con las que empieza cada visita) y `nombres.js` (el nombre de cada letra) son trozos de los demás: los escribe `tools/parte-voces.mjs` |
| `tools/` | Lo que genera los dibujos y las voces |

Para cambiar una palabra: edita `js/datos.js`, ejecuta `node tools/dibujos.mjs <icons.json>` y `node tools/frases.mjs`, y vuelve a grabar con `tools/once.py` (necesita una cuenta de ElevenLabs; solo pide las frases que falten).

Antes de publicar un cambio, en este orden:

1. `node tools/parte-voces.mjs`, si se han grabado voces.
2. `node tools/sella.mjs`. Pone en `index.html` el sello de la versión, para que nadie se quede con archivos viejos.
3. `node tools/sella.mjs --mira`. Falla si algo ha cambiado después de sellar.

## Jugar sin internet

Está encendido: `SIN_RED = true`, en `js/aparato.js`. `tools/sella.mjs` escribe `sw.js` (a partir de `tools/sw-molde.js`) con la huella de cada archivo.

- **`sw.js` se publica siempre, recién sellado, con lo demás.** Sin sellar, quien ya tiene el juego guardado no recibe los cambios. Y `sw.js` no se borra nunca, tampoco al deshacer un cambio: quien lo tenga seguiría con la versión de ese día hasta que el juego lo eche en falta dos veces, con diez minutos por medio, y quite lo guardado.
- **Cómo va:** al abrir el juego se guarda lo necesario para la portada y el mapa; el resto llega poco a poco mientras se mira la portada o el mapa, o de una vez con «Guardar todo para el viaje», en la zona de mayores (solo el idioma en el que se está jugando; unos 20 MB el primero y menos de 10 el otro). De cada versión nueva solo baja lo que cambió, más lo que se haya añadido si ese idioma ya estaba entero. Se prepara mientras se juega y entra al abrir el juego la vez siguiente, o en la portada antes de tocar nada; nunca en mitad de un juego.
- **Aparato casi lleno:** si una versión nueva no cabe junto a la guardada, la segunda vez que se abre con internet se suelta la guardada (nunca con un juego abierto) y se sigue con la de internet; se vuelve a guardar en el sitio que queda. El progreso no se toca.
- **El otro idioma, sin internet:** solo se puede pasar a él si están guardadas sus voces (las frases generales y las letras que el niño ya sabe). Si no, el selector lo dice y no cambia: el juego se quedaría mudo.
- **Antes de un viaje:** abrirlo con wifi desde el icono, «Guardar todo para el viaje» en cada idioma que se vaya a usar, y probarlo en modo avión. Mejor no publicar nada ese día.
- **Apagarlo:** `SIN_RED = false`, sellar y publicar. `sw.js` pasa a ser `tools/sw-apaga.js`, que borra lo guardado en cada aparato y se quita.
- **Si algo va mal en un aparato:** al tercer arranque seguido que no llega a la portada, y con internet, se quita solo. A mano, abriendo la dirección con `?limpia` al final. El progreso del niño no se toca.
- **Para probar:** `?sinsw` no lo usa; `?consw` lo usa también sin https.

## Créditos

- Personajes, mundos, música y efectos: originales de este proyecto.
- Dibujos de las palabras: Fluent Emoji, © Microsoft, licencia MIT. En la versión en inglés son propios los de iglú, vaso de leche, autobús, lagarto, aceituna y pastilla de jabón; los de elfo, princesa y hombre son los de Fluent, retocados.
- Tipografías: Andika (SIL) y Lilita One, licencia OFL.
- Voces: ver `audio/CREDITOS.md`.

## La versión en inglés

El mismo juego, para aprender el abecedario en inglés de Estados Unidos: 26 letras, otras palabras, otro orden, otros nombres de dinos y otros squishies. Tiene su propio progreso: cambiar de idioma no borra ni mezcla nada.

- **Elegirla:** en la portada, arriba a la derecha, con el selector «Español | English». Para pasar al otro idioma hay que mantener el dedo en su botón, y así un niño no lo cambia sin querer. Lo elegido se recuerda en ese aparato; en iPad y iPhone, el icono de la pantalla de inicio guarda lo suyo aparte y allí se elige otra vez.
- **De entrada sale en español,** también con el aparato en inglés: en ese caso «English» llama un poco la primera vez, sin cambiar solo.
- **Probarla sin elegirla:** añade `?en` (o `?es`) a la dirección. Vale para esa vez.
- **Quitar el selector:** en `index.html`, al principio del guion que empieza con `globalThis.J`, cambia `hayIngles: true` por `hayIngles: false`, y ejecuta `node tools/sella.mjs`. Quien ya eligió inglés lo sigue viendo, para poder volver.
- **Cambiar algo:** edita los archivos de `tools/en/` (`letras`, `dinos`, `squishies`, `textos` y `dibujos-en`) y ejecuta `node tools/datos-en.mjs`, que escribe `js/datos-en.js`. No lo escribe si falta una traducción, un dibujo o una escultura. `js/datos-en.js` no se edita a mano.
- **Textos nuevos:** en el código se escriben `J.t('texto en español')`, y su traducción, en `tools/en/textos.json`.
- **Voces:** `tools/frases-en.json` y `tools/voces-en.py` escriben `audio/en/`. Si falta una voz, el juego sigue sin ella.

Si `js/datos-en.js` no llega o está roto, el juego se abre en español.

### Las voces en inglés

**Cómo se regeneran.** Las 665 frases están en `tools/frases-en.json` y las graba `tools/voces-en.py` en el propio ordenador, sin cuenta y, una vez bajados los modelos, sin conexión; al principio de ese archivo está lo que hay que instalar. Para repetir una: `python tools/voces-en.py graba --modelos DIR --trabajo TOMAS --solo '^b/nombre$' --otra-vez` y, cuando convenza, `python tools/voces-en.py empaqueta --trabajo TOMAS`, `node tools/parte-voces.mjs` y `node tools/sella.mjs`. Lo que no tenga tomas en `TOMAS` se queda como estaba, así que no hace falta grabarlo todo; de hecho, no conviene: varias decenas están escogidas a mano y no saldrían iguales. De cada frase se hacen varias tomas y un programa elige; para quedarse con otra, se oyen los `.wav` de `TOMAS/tomas/en/<letra>/` y se cambia el número de `elegida` en el `.json` de esa frase. Los fonemas van a mano: los nombres de las letras en `NOMBRES`, las palabras que el diccionario dice mal en `DICC` (ahí está «Rapi», que es *RAH-pee*) y los sonidos sueltos («buh», «sss») en `SONIDO`.

**Con qué licencia.** La voz es sintética: [Kokoro v1.0](https://github.com/hexgrad/kokoro), con licencia Apache 2.0, que permite usarla y publicarla, también en algo de pago. Mezcla dos de sus voces: «af_heart» y «af_sarah», casi siempre al 60 y 40 %. Los programas que revisan las tomas (Whisper y Allosaurus) solo hacen falta para grabar: en el juego no hay nada suyo. Los créditos están en `audio/CREDITOS.md`.

## Seguir en otro aparato

El progreso se guarda siempre en el aparato. Para llevarlo a otro basta con la copia de la zona de mayores. Además, para que dos aparatos vayan a la par, el juego puede dar un código de dos dibujos (por ejemplo, zorro + naranja). Está apagado hasta que haya una base de datos:

1. Crear un proyecto en Firebase y, dentro, una Realtime Database en modo bloqueado.
2. Pegar `tools/firebase-reglas.json` en la pestaña Reglas y publicarlas.
3. Poner la dirección de la base (`https://….firebaseio.com`) en `J.NUBE`, al principio de `js/nube.js`.

No se envía el nombre del niño. Quien conozca un código puede ver y cambiar ese progreso.

## El 3D

Un solo lienzo de [Three.js](https://threejs.org) (licencia MIT) va por detrás de la página y dibuja cada figura donde el juego dice; las reglas no cambian. Hay ocho niveles de calidad (0, el mejor; 7, el más ligero): el juego mide el aparato en la portada, elige uno y, si después va justo, baja él solo; si no puede con el 3D, sigue con los dibujos. Mientras se mira la portada o el mapa prepara la siguiente letra, para que nada se pare al abrirse.

Para probar, al final de la dirección: `?2d` y `?3d` comparan; `?fps` enseña en una esquina cómo va (cuadros por segundo, nivel, tirones; no se envía a ningún sitio); `?calidad=0` a `?calidad=7` fija un nivel. Se juntan con `&`: `?3d&fps&calidad=4`.

- El código está en `tools/3d/src/` y las esculturas en `tools/3d/escultura/` (Python). La guía para cambiar o añadir algo es `tools/3d/LEEME.md`.
- Para volver a montar `js/3d.js`: `npm i three@0.188 esbuild` en `tools/3d` y `ESTRICTO=1 node tools/3d/monta.mjs`.
