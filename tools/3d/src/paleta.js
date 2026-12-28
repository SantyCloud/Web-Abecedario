import { M } from './motor.js';
/* Los papeles de color: cada color significa siempre lo mismo, en los dos ambientes. (La interfaz usa los mismos, en css/color.css.)
   UNA REGLA PARA LA LETRA: la que se aprende o se busca va siempre en «tinta» sobre un círculo, una panza o una hoja BLANCOS.
   tocar: el aro (y tocar2, su canto de abajo) de todo lo que se toca · marco: el tablero que solo se mira, tranquilo · bien: acierto y avance · casi: inténtalo
   otra vez · no: todavía no · sol: rayitos y premios · accion: jugar, seguir y el altavoz que repite (accion2, su canto; accionT, su dibujo): sol con tinta en Aventura y frambuesa con blanco en Rosita
   hecho: el verde de «bien» en el mapa, más hondo para que se vea sobre la selva. «tocar» es solo de lo que responde al dedo: el hueco donde cae la letra lleva marco2
   Contraste: tinta sobre blanco ≥ 16 : 1, sobre bien ≥ 9 : 1 y sobre sol ≥ 11 : 1 · blanco sobre tocar ≥ 7 : 1 en Aventura y ≥ 4,8 : 1 en Rosita (dibujos y letra gorda).
   Nada depende solo del color: lo que se acierta, además, salta y se llena; lo que falla se sacude; lo gastado se hunde y encoge. */
const COMUN = { blanco: '#ffffff', bien: '#38dd84', bien2: '#0b8a4a', bienClaro: '#c4fbdb', casi: '#ff9a33', casi2: '#c06300', casiClaro: '#ffe6c9', hecho: '#1db967', hecho2: '#0a7543', no: '#a9a5c0', no2: '#837ea0', noClaro: '#dedce9', noTinta: '#5b5780', sol: '#ffcb1f', sol2: '#d98a00' };
export const PAPELES = {
  aventura: { ...COMUN, tinta: '#1d1145', tocar: '#4330dc', tocar2: '#26188f', tocarClaro: '#e4e0ff', accion: '#ffcb1f', accion2: '#cc7f00', accionT: '#1d1145', marco: '#b6a4f7', marco2: '#8069d6',
    juguetes: ['#ff4d33', '#17a9ee', '#8a46ff', '#ff4b9b', '#ff9a14', '#2f74ff'], mueble: ['#ffb52e', '#ffd985', '#fffaf0', '#ff5a4a'] },
  rosita: { ...COMUN, tinta: '#3b0d42', tocar: '#dd1560', tocar2: '#8f0a40', tocarClaro: '#ffe0ec', accion: '#dd1560', accion2: '#8f0a40', accionT: '#ffffff', no: '#b5a6bd', no2: '#8f7f98', noClaro: '#e6dde9', noTinta: '#6b4c74', marco: '#b990f4', marco2: '#8d62d2',
    juguetes: ['#ff3f7c', '#ff9a3d', '#9457ff', '#ff62b4', '#ff7452', '#5f7dff'], mueble: ['#ff86b8', '#ffd3e4', '#fffafc', '#a583ff'] },
};
export const papel = k => PAPELES[M.tema === 'rosita' ? 'rosita' : 'aventura'][k];
