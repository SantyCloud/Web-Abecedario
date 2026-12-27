/* Genera js/dibujos.js con los dibujos (Fluent Emoji, Microsoft, licencia MIT).
   Uso: node tools/dibujos.mjs <ruta a @iconify-json/fluent-emoji-flat/icons.json> */
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({}); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(new URL('../js/datos.js', import.meta.url), 'utf8'), ctx);
const J = ctx.J, set = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const extra = 'high-voltage wrapped-gift trophy artist-palette pencil rocket star soccer-ball t-rex sauropod crown open-book balloon game-die package locomotive'.split(' ');
const ids = [...new Set([...Object.values(J.palabras).map(p => p[1]), ...J.pegatinas, ...extra])].sort();
const out = {}, faltan = [];
let n = 0;
for (const id of ids) {
  const ic = set.icons[id] || set.icons[set.aliases?.[id]?.parent];
  if (!ic) { faltan.push(id); continue; }
  const k = 'd' + (n++).toString(36); // ids internos únicos para que no choquen los degradados
  out[id] = ic.body.replace(/id="([^"]+)"/g, `id="${k}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${k}$1)`).replace(/href="#([^"]+)"/g, `href="#${k}$1"`);
}
if (faltan.length) { console.error('Faltan dibujos:', faltan.join(', ')); process.exit(1); }
fs.writeFileSync(new URL('../js/dibujos.js', import.meta.url),
  '/* Generado por tools/dibujos.mjs. Dibujos: Fluent Emoji, © Microsoft, licencia MIT. */\n' +
  'globalThis.J = globalThis.J || {};\nJ.dibujos = {\n' + Object.entries(out).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n') + '\n};\n' +
  'J.dibujo = id => `<svg class="dib" viewBox="0 0 32 32" aria-hidden="true">${J.dibujos[id] || ""}</svg>`;\n');
console.log(ids.length, 'dibujos');
