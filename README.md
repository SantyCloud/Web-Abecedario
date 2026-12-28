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

El progreso se guarda en el navegador de cada aparato; no se envía a ningún sitio.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `js/datos.js` | Letras, palabras, mundos y premios |
| `js/trazos.js` | Forma y orden de los trazos de cada letra |
| `js/juegos.js` | Minijuegos |
| `js/pantallas.js` | Mapa, lecciones, premios, colecciones y zona de mayores |
| `js/guardado.js` | Progreso y repaso |
| `js/arte3d.js`, `js/3d.js`, `3d/` | El 3D: qué figura va en cada sitio, el programa ya montado y las esculturas |
| `js/sonido.js` | Música y efectos (sintetizados) y voz |
| `js/arte-*.js`, `css/arte.css` | Personajes, dinos y mundos dibujados, para los aparatos sin 3D |
| `js/dibujos.js` | Dibujos de las palabras |
| `js/viejos.js` | Lo que les falta a los navegadores viejos (desde Safari 13.4, Chrome 80 y Firefox 74); los demás ni lo descargan. Sin escribir `??=` ni `\|\|=` en `js/`, el resto lo arregla él |
| `img/cosas/` | Los mismos dibujos en 3D (se generan con `tools/cosas3d.py`) |
| `audio/` | Locuciones, un archivo por letra |
| `tools/` | Lo que genera los dibujos y las voces |

Para cambiar una palabra: edita `js/datos.js`, ejecuta `node tools/dibujos.mjs <icons.json>` y `node tools/frases.mjs`, y vuelve a grabar con `tools/once.py` (necesita una cuenta de ElevenLabs; solo pide las frases que falten).

Antes de publicar un cambio: `node tools/sella.mjs`. Pone en `index.html` el sello de la versión, para que nadie se quede con archivos viejos.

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

## El 3D

Un solo lienzo de [Three.js](https://threejs.org) (licencia MIT) va por detrás de la página y dibuja cada figura donde el juego dice; las reglas no cambian. Hay ocho niveles de calidad (0, el mejor; 7, el más ligero): el juego mide el aparato en la portada, elige uno y, si después va justo, baja él solo; si no puede con el 3D, sigue con los dibujos. Mientras se mira la portada o el mapa prepara la siguiente letra, para que nada se pare al abrirse.

Para probar, al final de la dirección: `?2d` y `?3d` comparan; `?fps` enseña en una esquina cómo va (cuadros por segundo, nivel, tirones; no se envía a ningún sitio); `?calidad=0` a `?calidad=7` fija un nivel. Se juntan con `&`: `?3d&fps&calidad=4`.

- El código está en `tools/3d/src/` y las esculturas en `tools/3d/escultura/` (Python). La guía para cambiar o añadir algo es `tools/3d/LEEME.md`.
- Para volver a montar `js/3d.js`: `npm i three@0.188 esbuild` en `tools/3d` y `ESTRICTO=1 node tools/3d/monta.mjs`.
