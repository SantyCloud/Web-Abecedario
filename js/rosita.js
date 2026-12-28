/* «Rosita» en dibujo: los paisajes, adornos y cielos de arte-mundos.js con otros colores (los usa ?2d, y las tarjetas de «Niveles» y «Mi mundo»).
   Cada color se cambia una sola vez por familias: los verdes de lejos florecen en rosa y los del suelo quedan menta; el azul pasa a lila
   y la madera y la arena, a rosa y melocotón. El 3D tiene los suyos en tools/3d/src/mundos/rosita.js. */
{
  const CIELOS = ['#cbb2ff 0%,#eec6fa 26%,#ffd3e6 46%,#ffe6e0 64%,#ffd9c8 82%', '#b9a2ff 0%,#dcbcff 26%,#ffd0ea 46%,#fff0f0 58%,#a9ecdc 60%,#8fe0d4 100%', '#a78bf5 0%,#dba0f0 22%,#ff9fcb 42%,#ffbfc4 60%,#ffdcc4 78%', '#8f7be6 0%,#b79af2 26%,#e2b4f0 48%,#ffcbe0 66%,#fff0f4 82%', '#4a1a78 0%,#7a2f9c 28%,#a944b0 52%,#e06ab8 70%,#ff9cc4 88%'];
  const VELOS = ['#fff3f6', '#fff6f8', '#ffeef0', '#fff4fa', '#5a2080'];
  // [tono hasta, tono nuevo al principio y al final, por cuánto la viveza, cuánta luz más, viveza de regalo]
  const FAMILIAS = [[45, 338, 372, .92, .10], [72, 374, 392, .85, .08], [170, 330, 346, .6, .10, .4], [200, 268, 288, .85, .08], [262, 262, 290, .9, .06], [330, 288, 332, .95, .05], [361, 326, 340, .95, .04]], MENTA = [170, 152, 164, .66, .30], AGUA = [200, 158, 176, .7, .12];
  const hsl = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; return [(M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
  const hex = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
  const vistos = new Map(), cambia = (c, suelo) => {
    const k = c + (suelo ? 1 : 0); if (vistos.has(k)) return vistos.get(k); let q = c.slice(1); if (q.length < 6) q = [...q].map(x => x + x).join('');
    let [h, s, l] = hsl(...[0, 2, 4].map(i => parseInt(q.slice(i, i + 2), 16) / 255)), i = FAMILIAS.findIndex(f => h < f[0]), f = FAMILIAS[i], de = i ? FAMILIAS[i - 1][0] : 0; if (suelo && i === 2) f = MENTA; if (suelo && i === 3) f = AGUA;
    const r = s < .06 ? c : hex((f[1] + (h - de) / (f[0] - de) * (f[2] - f[1])) % 360, Math.min(1, s * f[3] + (f[5] || 0)), l + (1 - l) * f[4] + l * (1 - l) * f[4]); vistos.set(k, r); return r;
  };
  const tinta = (s, suelo) => s.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi, c => cambia(c.toLowerCase(), suelo)), hay = () => document.documentElement.classList.contains('rosita');
  const suyas = J.escena, sueltos = J.adornos; let rosas = null;
  const otra = (c, suelo) => { let s = ''; return { alto: c.alto, base: c.base, vel: c.vel, get svg() { return s || (s = tinta(c.svg, suelo)); } }; };
  const viste = () => suyas.map((e, n) => ({ ...e, cielo: `linear-gradient(180deg,${CIELOS[n]})`, velo: VELOS[n], capas: e.capas.map((c, i) => otra(c, i > 2 && n !== 3)), suelo: otra(e.suelo, true) }));
  Object.defineProperty(J, 'escena', { get: () => hay() ? rosas || (rosas = viste()) : suyas });
  J.adornos = n => hay() ? sueltos(n).map(s => tinta(s, n === 0)) : sueltos(n);
}
