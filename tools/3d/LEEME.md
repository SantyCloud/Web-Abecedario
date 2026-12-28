# El juego en 3D: cómo está hecho y cómo se trabaja

«Rapi y las letras perdidas»: juego para que un niño de 5-6 años aprenda las letras. Se juega sobre todo en iPhone (430×739 con Safari) y tablet.
La versión 2D dibujada ya existe y funciona. Ahora TODO se ve en 3D; **las reglas, tiempos, voces, textos y zonas de toque no cambian**.

## Idea
El juego sigue siendo HTML/CSS/JS (js/juegos.js, js/pantallas.js…): decide qué hay, dónde y cuándo. Detrás de toda la página hay UN lienzo WebGL (three.js 0.188).
- **Mundo**: el paisaje. Lo pone `J.pintarEscena(el, n)`; `esc.mover(px)` lo hace avanzar.
- **Figura** (espejo): cualquier elemento con `data-f3="tipo" data-par="…"`. El motor lee cada cuadro su sitio en pantalla (incluye animaciones y transformaciones CSS, giro, reflejo, opacidad) y dibuja la figura 3D justo ahí.
- **Guion**: controla una pantalla entera cuando aparece su elemento (carrera, mapa, trazo…), con encuadre y objetos propios.
El lienzo está DETRÁS del HTML: lo que deba verse en 3D tiene que ser transparente en HTML (se quita su fondo/borde/sombra con CSS bajo `.tres …`), y el texto/botón/toque sigue en HTML encima.

## Archivos (carpeta tools/3d/)
- `src/motor.js` motor M (leerlo: es corto) · `src/piezas.js` geometría con color por vértice (Pieza, hoja, copa, tinta, mat4, az…) · `src/modelos.js` `carga` de .bin y material `plastico({color, zonas, difusa, roughness, brillo, filo, fuerza, calor})`
- `src/mundos/base.js` siembra, suelo, viento (kit K) · `src/mundos/selva.js` el ejemplo de mundo terminado
- `src/figuras/*.js` figuras · `src/guiones/*.js` guiones · `src/principal.js` donde se apunta todo (cada módulo exporta `tipos` y/o `guiones`, y opcional `inicia(M)`)
- `escultura/sdf.py` escultura con campos de distancia → `.bin` (ver `rapi.py`, `abc.py`): `malla(f, lo, hi, paso, triángulos)`, `sombra()`, `Paquete().mete(nombre, v, N, t, ao, masc, hueso, peso, **extra)`. Python: `$S/t3/v/bin/python`.
- `../../3d/*.bin` esculturas que se descargan (M.trae('nombre') → M.geos.nombre). `abc.bin`: las 54 letras `l_A`, `l_a`… (1 unidad = 100 del trazo, centro en la mitad de la caja de mayúsculas, grosor .216).
- `../../js/arte3d.js` puente: `J.hueco(tipo, par, [ancho, alto], {clase, foto, nombre})`, `J.f3(tipo, par)` (atributos para una caja HTML), y las funciones de dibujo sustituidas.
- `../../css/tres*.css` estilo del 3D, siempre bajo `.tres`.

## Contrato de un mundo (`src/mundos/x.js`)
`export const ambiente = {sol:{color,fuerza,dir}, contra:{…}, relleno:[cielo,suelo,fuerza], niebla:[color,cerca,lejos], entorno:[abajo,medio,arriba,fuerza], exposicion, cielo:"GLSL que devuelve vec3 (u 0..1, p desde el sol, t)", cieloFunciones?, posSol:[x,y], rayos?:[color,fuerza], polvo?:{color,n,tam,cae,deriva,fuerza,solido}, contraluz?}`
`export function crea(K) { K.suelo({alto, color}); K.pon(geo, K.verde|K.duro|material, K.fila(n, c0, c1, () => ({e, ry, dy, col})), {sombra, menuda}); K.suelto(objeto, {s, c, dy, r}); K.lejos.add(…); return K.termina({cuadro(t, dt) {…}}); }`
Además, para el mapa: `export const tierra = { a, b, camino, borde }` (colores del suelo, del camino y de su borde) y `export function adornosMapa(K)` → 5-8 piezas propias del mundo `[{ geo, mat, e:[mín, máx], sombra, n }]` (árbol, arbusto, piedra, flor…) que el mapa sembrará en su terreno.
Camino recto: s a lo largo (= x en vista lateral), c a lo ancho (= z: negativo fondo, positivo hacia la cámara). **El camino va en |c| < 1.05 y su superficie está en y = 0**; se repite cada 48 en s (el suelo cada 24). Desde c = 1.2 a 4.8 cosas bajas (< 1), que no tapen; de -1.5 a -9 plantas/objetos medianos; -9 a -27 cosas grandes y siluetas. Vista normal: cámara de frente, ojo a 6 de alto, a ~17 del camino.

## Contrato de una figura
`tipos = { nombre: { capa:'mundo'|'mesa', caja:[ancho,alto] del viewBox, ancla:[x,y] del viewBox donde cae el (0,0,0) del modelo, unidad: cuántas unidades de viewBox mide 1 del modelo, z?, clave?(par) (qué parte de par obliga a otra figura; el resto se cambia con cambia), trae?(par) → promesa, crea(par, M) → { o: Object3D, cambia?(par, alEmpezar), cuadro?(dt, t, info, el), suelta?() } } }`
Sobre un elemento HTML (no svg) el origen es el centro de la caja y 1 unidad = su ancho; `info.prop` = alto/ancho. `info`: op, izq (reflejado), w,h px por unidad, px,py, t (segundos desde que apareció), foto (es para una foto fija).
- `capa:'mundo'`: en el plano del camino (z = 0), con sombra y niebla. `capa:'mesa'` (o `data-capa="mesa"`): pegado a la cámara, siempre delante del paisaje, sin sombra proyectada. `data-z="0.2"` acerca un poco.
- Dentro de papeles (`.hoja, .estante, .cajon, .tablero, .arrastra, #barra, dialog, .menu, .fondos, .codigo, .panel`) no hay 3D vivo: el motor pone una foto de la figura en su `<image>`.
- El modelo mira a +z y se gira en `crea`/`cuadro` para verse a 3/4.

## Contrato de un guion
`{ sel: '.clase', crea(el, M) → { encuadre?: {suelo, alto, ojo, fov, mesa, sombra}, mundo?: n, mide?(), cuadro?(dt, t), cierra?() } }`. Con `data-suyo` en un contenedor, el motor no hace espejos de lo que hay dentro: lo dibuja el guion. `M.punto(px, py, D, vector)` pasa de píxel a mundo a distancia D de la cámara y devuelve unidades por píxel. En el encuadre normal el plano z = 0 es: x = (px − W/2)·M.k, y = (H·(1−suelo) − py)·M.k. Reparte y reutiliza: nada de crear geometrías/materiales en cada cuadro; suelta lo que no se comparte.

## Probar
`bash $S/prueba/va.sh TU_NOMBRE TAMAÑO CASO [segundos] ["js extra"]` con `S=/tmp/claude-0/s/553256228666/scratchpad`. Monta tu copia y deja `$S/prueba/TU_NOMBRE/CASO-TAMAÑO.png`; mírala con Read. Tamaños: ipS (el principal), ipH (móvil tumbado), se, pad, padH, t7… Casos en `$S/prueba/casos.cjs` (conoce1, carrera, mapa, globos, jefe, regalo, nace, taller…) o código libre: `"X(1,q=>{q.el.innerHTML='…'})"` (X(mundo, q => …)). `VARIAS="0.5,1"` saca más fotos después (‑1.png, -2.png); `DIBUJO=1 node foto.cjs` saca la versión 2D para comparar; `LETRAS=26`, `PAR='{"casco":"cohete"}'`, `FINO=1` (calidad alta), `ESC=2`. Fotos de referencia 2D en `$S/refs/` (dinos*.png, huevos.png, cosas.png, borron.png, rapi-*.png, mundo0-4.png, pantallas/ipS-*.png y padH-*.png). Para juntar fotos: `python3 $S/yo/junta.py salida.png columnas a.png b.png…`.
Se renderiza sin tarjeta gráfica (4 s por foto, 3 turnos para todos): agrupa comprobaciones y no saques fotos de más.

## Reglas
1. Solo tocas TUS archivos. En js/juegos.js y js/pantallas.js (los usan varios) solo cambios mínimos de marcado (`${J.f3(...)}`, una clase, un contenedor), con Edit, nunca de reglas, tiempos ni textos, y sin que la versión 2D (`DIBUJO=1`) cambie de aspecto. Si necesitas algo del motor, haz el cambio pequeño y compatible y dilo al final. No uses git. No instales nada.
2. Calidad: juguete de vinilo/caramelo, formas redondas y limpias, colores vivos, luz suave con contraluz, sombras de contacto, como la portada (`titulo`). Nada de cubos pelados ni materiales grises. Mira tus fotos con ojo crítico, compáralas con la referencia 2D (misma idea, colores y expresión reconocibles) y corrige hasta que se vea de juego comercial.
3. Que se lea: la letra que el niño debe reconocer siempre clara, grande, de frente, con contraste, y nunca tapada por el paisaje. Ninguna letra decorativa en los paisajes.
4. Móvil: en total por pantalla < 450 000 triángulos y < 160 dibujos. Una figura suelta 2-8 mil triángulos; cosas repetidas (rayos, fichas) < 1 000 y mejor instanciadas. Geometrías y materiales compartidos en el módulo. Sin luces nuevas, sin transparencias grandes, sin texturas grandes.
5. Nada de Sonic ni personajes, marcas o música ajenos: solo ideas propias.
6. Código en español como el resto, compacto, con un comentario útil al principio de cada módulo. Sin restos de pruebas.
