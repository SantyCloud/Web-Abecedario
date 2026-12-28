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

## Dinos (los 27 amigos): cómo se hace uno
Cada dino es un archivo corto, `escultura/dinos/<id>.py` (id = el de js/arte-dinos.js: a, b… nn…), que usa `escultura/dino_base.py` y produce `3d/dinos/<id>.bin`. `src/figuras/dinos.js` los pinta y anima a todos igual: **no hay que tocar JS**. Modelos: `a.py` (dos patas, alas, pico, gafas), `e.py` (cuatro patas, chapa), `i.py` (cuello largo, isla), `o.py` (dos patas con brazos, gafas).
**Idea clave: se esculpe con las MISMAS medidas del dibujo 2D** (caja 200×200, y hacia abajo, pies en y=188) más la z, que viene hacia quien mira (cuerpo en z≈0, fondo ≈ −25, delante ≈ +25). Abre `DINOS.<id>` en js/arte-dinos.js y copia tal cual colores, `tubo([...])`, trazados SVG, `estrella`, `el`, ojos, boca…; solo hay que pensar la profundidad.
1. **Receta** (15-40 líneas):
```python
D=Dino('o','#6cc93a',v='#f2ffc9',g='#55b832',acento='#4fae2b',iris='#ff8a1f')  # piel, claro (barriga y morro), piel abajo, 2.º color de la piel, iris
D.cola([[10,148,4],[28,166,12],[62,164,24]],-14)      # tubo [x,y,radio(,z)] de la punta al cuerpo; el último número es la z común
D.torso(100,37,92,185)                                 # tronco de pera: x, media anchura, arriba, abajo.   Redondo: D.mas(E(x,y,z,rx,ry,rz),k=12)
for x in(76,128): D.pie(x,14,1.1)                      # x, z, tamaño (color='#…' si no es del de la piel; uñas=None sin uñas)
D.brazo([[68,126,8,-4],[55,141,7,2],[62,154,6.5,8]],'I').brazo([[140,126,8,-6],[154,140,6.5,0],[148,153,6,6]],'D')  # hombro→mano; 4.º número = z extra
D.claro(el(110,150,35,34),0).letra(110,151,42)         # zona clara y letra (x,y,alto,color): la letra se dobla sola sobre la barriga
D.cabeza('rex',96,66,1.08,0,z=10,ojos=dict(x=-8,y=-7,r=15.5,x2=31,y2=-9),boca=(8,19,62,15,15),dientes=[.22,.75],nariz=(57,0,2.6,8),colorete=(-30,17))
D.motas('#4fae2b',[[60,130,5.5],[66,146,4]]).motas('#4fae2b',[[-30,-22,5]],en='cabeza')
D.guarda()
```
   Cuatro patas (ver e.py): `D.mas(tubo([...]))` para el lomo, `D.patas([cerca,cerca],[lejos,lejos],alto=36)`, `D.medalla(color,forma)` = chapa de la letra. `D.cabeza(tipo, x, y, k, rot, …)` lleva los números de `cab` del dibujo; tipos: rex, suave, raptor, pico, cera, ptero, espino, cupula, frente (o `formas=([E(...),…],12)` para una propia); `sonrisa=(x1,y1,x2,y2,h)` en vez de boca; `morro=False` sin morro claro (o un trazado propio); `pest=color` pestañas.
2. **Piezas**. Volúmenes `f(p)`: `E` (elipsoide, `gira`), `tubo`, `pincho(x,y,ancho,alto,giro,z,inclina)`, `aro(x,y,z,r,grueso,mira)`, `inflada(forma, z, grosor, borde)` = forma plana hinchada (estrellas, hojas, alas, crestas, capas; z puede ser función z(x,y) para curvarla), `junta(...,k=)`, `menos`, `corte`, `extrude`. Formas planas `g(x,y)`: `svg('M…Z')`, `trazo('M…', ancho)`, `el`, `estrella`, `flor`, `poli`, `une`, `quita`, `corta`, `espejo(q, eje)`, `pon2(g,x,y,k,rot)`.
   `D.pieza(color, volumen, hueso, g=color de abajo, brillo=True si es metal o cristal)` · `D.bola(color,x,y,z,rx,ry,rz)` baratas · `D.pega(color, forma)` pegatina sobre la piel (motas, rayas, estrellas, cejas) · `D.tinta(forma)` tiñe la piel con `acento` (mejor para rayas o zonas grandes). Con `en='cabeza'` las medidas son las de la cabeza y la pieza se mueve con ella.
   Articulaciones: `D.hueso(nombre,x,y,z)` y pasar ese nombre a la pieza. Se mueven solas: `cola`, `cola2`, `brazoI/D`, `alaI/D`, `capa` (telas), `planta`, `cosaI/D` (vaivén suave). `D.sig=(x,y)`: sitio del «?» de la silueta si no va en la cara.
3. **Esculpir**: `$S/t3/v/bin/python tools/3d/escultura/dino_base.py o m p` (unos 8-12 s cada uno con la máquina libre; `-v` dice los triángulos de cada pieza). Meta: 6-8 mil triángulos y < 160 KB; si se pasa, `tri=` en las piezas grandes.
4. **Ver de cerca** (rápido, sin paisaje): `bash $S/prueba/dino.sh TU_NOMBRE "o m p" [px=640]` → `$S/prueba/TU_NOMBRE/dinos.png`. **En el juego, vivos**: `bash $S/prueba/dinos.sh TU_NOMBRE "o m p" [true = siluetas]` → `juego.png`. Compara con `$S/refs/dinos*.png`.
5. **Foto fija** para álbum y listas (al terminar): `NODE_PATH=/opt/node-tools/node_modules JS3D=$S/prueba/TU_NOMBRE/3d.js node tools/3d/fotos.mjs o m p` → `3d/fotos/dino-<id>.webp`.
Consejos: lo que nace del cuerpo entra 3-5 dentro para que no flote; nada delante de la letra; los dinos solo se ven de frente (la parte de atrás no se guarda): no girarlos más de unos 15°. Los amarillos quedan mejor claros (`#ffd945` con g `#ffbe35`).

## Reglas
1. Solo tocas TUS archivos. En js/juegos.js y js/pantallas.js (los usan varios) solo cambios mínimos de marcado (`${J.f3(...)}`, una clase, un contenedor), con Edit, nunca de reglas, tiempos ni textos, y sin que la versión 2D (`DIBUJO=1`) cambie de aspecto. Si necesitas algo del motor, haz el cambio pequeño y compatible y dilo al final. No uses git. No instales nada.
2. Calidad: juguete de vinilo/caramelo, formas redondas y limpias, colores vivos, luz suave con contraluz, sombras de contacto, como la portada (`titulo`). Nada de cubos pelados ni materiales grises. Mira tus fotos con ojo crítico, compáralas con la referencia 2D (misma idea, colores y expresión reconocibles) y corrige hasta que se vea de juego comercial.
3. Que se lea: la letra que el niño debe reconocer siempre clara, grande, de frente, con contraste, y nunca tapada por el paisaje. Ninguna letra decorativa en los paisajes.
4. Móvil: en total por pantalla < 450 000 triángulos y < 160 dibujos. Una figura suelta 2-8 mil triángulos; cosas repetidas (rayos, fichas) < 1 000 y mejor instanciadas. Geometrías y materiales compartidos en el módulo. Sin luces nuevas, sin transparencias grandes, sin texturas grandes.
5. Nada de Sonic ni personajes, marcas o música ajenos: solo ideas propias.
6. Código en español como el resto, compacto, con un comentario útil al principio de cada módulo. Sin restos de pruebas.

# Personajes, ambiente rosita y squishies (contrato)
**Personajes** (`J.personajes` en js/datos.js; el elegido está en `J.E.puesto.personaje`, así que `J.heroe(pose)` ya lo lleva: `par` = `pose|casco|color|patines|estela|personaje`).
- Todos usan el MISMO esqueleto, poses, cascos y patines que Rapi (`creaRapi`, `viste`, `posa` de src/figuras/rapi.js). `src/figuras/heroes.js` exporta `traeHeroe(id, M)` → promesa (carga lo que haga falta) y `creaHeroe(id, M)` → el mismo objeto R que `creaRapi`, válido para `viste` y `posa`. El color «coral» es el color propio de cada personaje; los demás colores de la tienda tiñen su color principal.
- La historia y la voz son de Rapi (él cuenta el cuento); el niño juega con quien elija. En el resto de pantallas donde antes salía Rapi sale el elegido.
**Ambiente** (`J.temas`; elegido en `J.E.tema`): 'aventura' (los colores de siempre) o 'rosita' (rosas, lilas, melocotón y menta, pétalos y corazones, igual de luminoso y legible). Con rosita, `<html>` lleva la clase `rosita`, y `M.tema = 'rosita'`. Se elige en la pantalla de personajes. No se presenta como «de niñas» ni «de niños».
**Squishies** (`J.squishies`: letra → palabra; suyo si `J.tieneSquishy(id)`; si `J.nivel(id) === 3`, brilla): muñequitos blandos con cara kawaii que se apachurran con el dedo y vuelven despacito a su forma. `src/figuras/squishy.js` exporta `traeSquishy(id, M)`, `creaSquishy(id, M)` → `{ o, aprieta(x, y, fuerza 0..1), suelta(), cuadro(dt, t), hundido (0..1) }` (x, y en unidades del modelo; el modelo mide ~2 de alto, centro en 0,0,0, mira a +z) y la figura `'squishy'` (caja 200×200, par `id` o `id|sil`; lee `el.dataset.dedo = "x,y,fuerza"` de su elemento o del más cercano con ese dato, con x,y en −1..1 dentro de la caja).
- Voces que ya existen y se pueden usar (`J.di('a:toca')`…): por letra `nombre` «A.», `suena`, `atrapa` «¡Atrapa la a!», `explota` «¡Explota la a!», `toca` «Toca la a.», `esa` «Esa es la a.», `de_<palabra>` «A de abeja.», `p_<palabra>` «Abeja.»; comunes en tools/frases.json. NO se pueden grabar voces nuevas todavía: nada de textos hablados nuevos ni voz del aparato.
- Rondas cortas: el niño se aburre si hay que encontrar muchas letras (4-5 aciertos como mucho por juego) y con premio seguido.
