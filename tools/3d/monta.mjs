/* Junta el código 3D en js/3d.js.  node tools/3d/monta.mjs [salida.js]
   Si otro archivo tiene a medias un cambio que no compila, se usa su última versión buena, y si aún no existe va vacío (así se puede
   trabajar a la vez). Para publicar: ESTRICTO=1, que falla si falta algo. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), mod = process.env.MODULOS || aqui + '/node_modules', esbuild = createRequire(mod + '/x.js')('esbuild');
const sal = path.resolve(process.argv[2] || aqui + '/../../js/3d.js'), buenas = path.join(process.env.TMPDIR || '/tmp', 'rapi3d-buenas'), avisos = [];
const plan = { name: 'buenas', setup(b) {
  b.onResolve({ filter: /^\.\.?\// }, a => { if (a.resolveDir.includes('node_modules')) return; const f = path.resolve(a.resolveDir, a.path); if (fs.existsSync(f)) return; avisos.push(`FALTA ${path.relative(aqui, f)} (lo pide ${path.basename(a.importer)}): va vacío`); if (process.env.ESTRICTO) return; return { path: f, namespace: 'falta' }; });
  b.onLoad({ filter: /.*/, namespace: 'falta' }, () => ({ contents: 'module.exports = {}', loader: 'js' }));
  b.onLoad({ filter: /src\/.*\.js$/ }, async a => {
  if (a.path.includes('node_modules')) return; const t = fs.readFileSync(a.path, 'utf8'), g = path.join(buenas, path.relative(aqui, a.path));
  try { await esbuild.transform(t, { loader: 'js', logLevel: 'silent' }); fs.mkdirSync(path.dirname(g), { recursive: true }); fs.writeFileSync(g, t); return { contents: t, loader: 'js' }; }
  catch (e) { const f = e.errors?.[0]; avisos.push(`NO COMPILA ${path.relative(aqui, a.path)}:${f?.location?.line} ${f?.text}${fs.existsSync(g) ? ' (uso la última buena)' : ''}`); if (!fs.existsSync(g)) throw e; return { contents: fs.readFileSync(g, 'utf8'), loader: 'js' }; }
}); } };
try { fs.mkdirSync(path.dirname(sal), { recursive: true }); await esbuild.build({ entryPoints: [aqui + '/src/principal.js'], bundle: true, minify: true, target: 'es2020', outfile: sal, logLevel: 'silent', nodePaths: [mod], plugins: [plan] }); avisos.forEach(a => console.log(a)); console.log('3d.js', Math.round(fs.statSync(sal).size / 1024) + ' KB'); }
catch (e) { avisos.forEach(a => console.log(a)); for (const x of e.errors || [e]) console.log('ERROR', x.location ? path.basename(x.location.file) + ':' + x.location.line : '', x.text || x.message); process.exit(1); }
