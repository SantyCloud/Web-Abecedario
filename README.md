# Rapi y las letras perdidas

Juego para aprender el abecedario en español, pensado para niños de 5 y 6 años. Rapi, un raptor en patines, corre por cinco mundos para rescatar las 27 letras que se ha tragado Borrón, una mancha de tinta. Todo se dice en voz alta: el niño no necesita saber leer.

## Cómo se abre

Está pensado primero para el celular, en vertical y con el pulgar; también funciona en horizontal, en tableta y en computadora. No hay que instalar ni compilar nada: basta con servir esta carpeta o abrir `index.html` con doble clic.

Para publicarlo gratis con GitHub Pages: en el repositorio, **Settings → Pages → Deploy from a branch**, elige la rama y la carpeta `/ (root)` y guarda. En un par de minutos queda en `https://<usuario>.github.io/<repositorio>/`.

En el celular se puede añadir a la pantalla de inicio para jugar a pantalla completa, como una aplicación.

## Cómo enseña

| Prueba de cada letra | Qué practica | Premio |
|---|---|---|
| Conocerla y trazarla | Nombre, sonido, tres palabras y el trazo de la mayúscula y la minúscula | Pegatina |
| Carrera | Reconocerla deprisa entre otras; cada acierto lanza una acrobacia | Rayitos |
| Globos, dino comilón o letra perdida | Sonido inicial y palabras | Pegatina |
| Otro juego distinto, parejas o armar palabras | Mayúscula con minúscula, palabras enteras | Nace un dino |

- **Orden:** primero las vocales y después las consonantes, de más a menos frecuentes. El orden está en `js/datos.js`.
- **Sin trampas:** las letras que se parecen (b y d, p y q, m y n) no aparecen juntas hasta que domina la letra. Las que suenan igual (b y v, s y z) nunca compiten en una pregunta de oído.
- **Los fallos enseñan:** nunca se pierde. El juego dice qué letra tocó, y al segundo fallo señala la correcta.
- **Repaso espaciado:** cada día empieza con un calentamiento corto con las letras que más le cuestan. Una letra fuerte tarda más días en volver.
- **Descanso:** a los 20 minutos Rapi propone parar. Se cambia en la zona de mayores.

La **zona de mayores** (engranaje, con una multiplicación de por medio) muestra qué letras domina, cuáles confunde y cuánto juega. Ahí se ponen su nombre, el descanso y la música.

El progreso se guarda en el navegador de cada aparato; no se envía a ningún sitio.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `js/datos.js` | Letras, palabras, mundos y premios |
| `js/trazos.js` | Forma y orden de los trazos de cada letra |
| `js/juegos.js` | Minijuegos |
| `js/pantallas.js` | Mapa, lecciones, premios, colecciones y zona de mayores |
| `js/guardado.js` | Progreso y repaso |
| `js/sonido.js` | Música y efectos (sintetizados) y voz |
| `js/arte-*.js`, `css/arte.css` | Personajes, dinos y mundos |
| `js/dibujos.js` | Dibujos de las palabras |
| `img/cosas/` | Los mismos dibujos en 3D (se generan con `tools/cosas3d.py`) |
| `audio/` | Locuciones, un archivo por letra |
| `tools/` | Lo que genera los dibujos y las voces |

Para cambiar una palabra: edita `js/datos.js`, ejecuta `node tools/dibujos.mjs <icons.json>` y `node tools/frases.mjs`, y vuelve a grabar con `tools/once.py` (necesita una cuenta de ElevenLabs; solo pide las frases que falten).

## Créditos

- Personajes, mundos, música y efectos: originales de este proyecto.
- Dibujos de las palabras: Fluent Emoji, © Microsoft, licencia MIT.
- Tipografías: Andika (SIL) y Lilita One, licencia OFL.
- Voces: ver `audio/CREDITOS.md`.

## Seguir en otro aparato

El progreso se guarda siempre en el aparato. Para llevarlo a otro, el juego puede dar un código de dos dibujos (por ejemplo, zorro + naranja). Está apagado hasta que haya una base de datos:

1. Crear un proyecto en Firebase y, dentro, una Realtime Database en modo bloqueado.
2. Pegar `tools/firebase-reglas.json` en la pestaña Reglas y publicarlas.
3. Poner la dirección de la base (`https://….firebaseio.com`) en `J.NUBE`, al principio de `js/nube.js`.

No se envía el nombre del niño. Quien conozca un código puede ver y cambiar ese progreso.

## Portada en 3D (en prueba)

Se ve añadiendo `?3d` a la dirección; sin eso, el juego abre la portada dibujada de siempre. Abajo hay un botón para alternar entre las dos. Si el aparato no puede con el 3D, se queda la dibujada.

- `js/3d.js` es el paquete ya preparado (incluye [Three.js](https://threejs.org), licencia MIT). `3d/rapi.bin` y `3d/letras.bin` son las esculturas.
- El código está en `tools/3d/`: `rapi.py` y `letras.py` esculpen las figuras (necesitan numpy, scipy, scikit-image, fast-simplification, fonttools y pillow, y guardan en `out/`); `modelos.js`, `rapi.js`, `selva.js` y `portada.js` montan la escena.
- Para volver a prepararlo: `npm i three esbuild` y `npx esbuild portada.js --bundle --minify --outfile=../../js/3d.js`.
