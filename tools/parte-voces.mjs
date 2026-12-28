/* Dos archivos pequeños por voz, con trozos de lo ya grabado (no graba nada): comun0.js, las frases con las que empieza cada visita, para que Rapi hable enseguida aunque
   la red sea mala (comun.js pesa 2 MB), y nombres.js, el nombre de cada letra, para decir el abecedario seguido sin bajar las 27 voces.
   node tools/parte-voces.mjs   (después de grabar y antes de sellar; hace todas las voces que haya en audio/) */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'audio');
const PRIMERAS = 'hola historia elige_quien elige estreno regalo mundo0 i_traza hola2 i_calienta'.split(' '); // igual en js/sonido.js
const lee = f => { const c = vm.createContext({}); vm.runInContext(fs.readFileSync(f, 'utf8'), c); return Object.values(c.J.audio)[0]; };
const escribe = (voz, pack, clips) => {
  const n = Object.keys(clips).length, f = path.join(A, voz, pack + '.js'); if (!n) return console.log(`${voz}/${pack}: no hay nada que poner`);
  const s = `globalThis.J=globalThis.J||{};J.audio=J.audio||{};\n/* Generado con tools/parte-voces.mjs. Voz y licencia: audio/CREDITOS.md */\nJ.audio["${voz}/${pack}"]={\n${Object.entries(clips).map(([k, b]) => `"${k}":"${b}"`).join(',\n')}\n};\n`;
  fs.writeFileSync(f, s); console.log(`${voz}/${pack}: ${n} frases, ${Math.round(s.length / 1e3)} KB`);
};
for (const voz of fs.readdirSync(A, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name)) {
  const packs = fs.readdirSync(path.join(A, voz)).filter(f => f.endsWith('.js') && !/^(comun0|nombres)\.js$/.test(f)).map(f => f.slice(0, -3)), nombres = {}; let comun = {};
  for (const k of packs) { const d = lee(path.join(A, voz, k + '.js')); if (k === 'comun') comun = d; else if (d.nombre) nombres[k] = d.nombre; }
  escribe(voz, 'comun0', Object.fromEntries(PRIMERAS.filter(k => comun[k]).map(k => [k, comun[k]]))); escribe(voz, 'nombres', nombres);
}
