/* Listas de papel (Mis dinos, niveles, ABC, recreo, código): la hoja es HTML y por los bordes asoma el mundo.
   Aquí solo se elige el encuadre: el horizonte baja un poco para que por arriba se vean cielo y copas, no solo suelo. */
const lista = { sel: '.p-album .hoja, .p-abc .hoja, .p-recreo .hoja, .p-niveles .hoja, .p-entrar .hoja, .codigo', crea: (el, M) => ({ papel: true /* el mundo solo asoma: el motor lo pinta menos veces */, encuadre: () => (M.H > M.W ? { suelo: .3, alto: 9, ojo: 5.2 } : { suelo: .24, alto: 7.5, ojo: 4.6 }) }) };
export const guiones = [lista];
