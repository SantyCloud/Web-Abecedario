/* Apoyos para navegadores viejos: Safari 13.4 a 15.3 (iPad y iPhone sin actualizar), Chrome 80 a 104, Firefox 74 a 120. index.html solo pide este
   archivo si falta algo, y antes que ningún otro; en los navegadores al día ni se descarga. Los css y los demás js se escriben como siempre:
   aquí se añaden las funciones que faltan y se traducen los estilos a lo que ese navegador entiende.
   Este archivo solo puede usar lo que ya entendían Safari 13.4 y Chrome 80 (por debajo no arranca, y sale el aviso de index.html). */
{
  const raiz = document.documentElement, pon = (o, k, f) => { if (o && !(k in o)) Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); };

  /* ============ Funciones ============ */
  const at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; };
  for (const C of [Array, String, Object.getPrototypeOf(Int8Array)]) pon(C.prototype, 'at', at);
  pon(String.prototype, 'replaceAll', function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === 'function' ? b(a) : b); });
  pon(globalThis, 'WeakRef', class { constructor(o) { this.o = o; } deref() { return this.o; } });
  pon(globalThis, 'FinalizationRegistry', class { register() {} unregister() {} });
  pon(Element.prototype, 'getAnimations', () => []); pon(document, 'getAnimations', () => []);
  if (globalThis.Animation && !('finished' in Animation.prototype)) Object.defineProperty(Animation.prototype, 'finished', { configurable: true, get() {
    return this._fin || (this._fin = new Promise((ok, no) => { if (this.playState === 'finished') ok(this); else { this.addEventListener('finish', () => ok(this)); this.addEventListener('cancel', no); } }));
  } });

  /* { signal } al escuchar: sin esto, los toques y relojes de cada pantalla cerrada seguirían vivos */
  let conSenal = false; try { addEventListener('x', null, { get signal() { conSenal = true; } }); } catch { /* no la conoce */ }
  if (!conSenal) {
    const pone = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (ev, fn, op) {
      const s = op && typeof op === 'object' && op.signal, q = this || globalThis; if (s) { if (s.aborted) return; pone.call(s, 'abort', () => q.removeEventListener(ev, fn, op)); }
      return pone.call(q, ev, fn, op);
    };
  }

  /* Safari hasta el 14.4: conectar dos nodos de sonido no devuelve nada, y las cadenas a.connect(b).connect(c) fallaban (ni voz ni efectos) */
  if (!globalThis.AudioContext && globalThis.AudioNode) { const une = AudioNode.prototype.connect; AudioNode.prototype.connect = function (...a) { return une.apply(this, a) || a[0]; }; }

  /* deslizar a un sitio con opciones: sin animación, pero al sitio bueno */
  if (!('scrollBehavior' in raiz.style)) {
    const va = Element.prototype.scrollIntoView, a = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (x, y) { if (x && typeof x === 'object') { if (x.left !== undefined) this.scrollLeft = x.left; if (x.top !== undefined) this.scrollTop = x.top; } else if (a) a.call(this, x, y); };
    Element.prototype.scrollIntoView = function (o) {
      if (!o || typeof o !== 'object') return va.call(this, o);
      let c = this.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflow + getComputedStyle(c).overflowX + getComputedStyle(c).overflowY)) c = c.parentElement; if (!c) return;
      const r = this.getBoundingClientRect(), q = c.getBoundingClientRect();
      const mueve = (como, a0, a1, b0, b1) => (como === 'center' ? (a0 + a1 - b0 - b1) / 2 : a0 < b0 ? a0 - b0 : a1 > b1 ? a1 - b1 : 0);
      c.scrollTop += mueve(o.block, r.top, r.bottom, q.top, q.bottom); c.scrollLeft += mueve(o.inline, r.left, r.right, q.left, q.right);
    };
  }

  /* <dialog>: la zona de mayores */
  const sinDialogo = !globalThis.HTMLDialogElement;
  if (sinDialogo) {
    const P = HTMLElement.prototype, es = e => e.localName === 'dialog', cierra = function () { if (!es(this) || !this.hasAttribute('open')) return; this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
    Object.defineProperty(P, 'open', { configurable: true, get() { return es(this) ? this.hasAttribute('open') : undefined; }, set(v) { this.toggleAttribute('open', !!v); } });
    P.showModal = P.show = function () { this.setAttribute('open', ''); const b = this.querySelector('[autofocus],button,input'); if (b) b.focus({ preventScroll: true }); }; P.close = cierra;
    addEventListener('keydown', e => { const d = e.key === 'Escape' && document.querySelector('dialog[open]'); if (d) d.close(); });
  }

  /* ============ Estilos ============
     Se vuelve a leer cada hoja (ya está bajada) y se escribe de otra forma lo que falta. */
  const sop = (p, v) => CSS.supports(p, v), conoce = s => { try { document.createDocumentFragment().querySelector(s); return true; } catch { return false; } };
  const sin = { inset: !sop('inset', '0'), logicas: !sop('padding-inline', '1px'), sueltas: !sop('translate', '1px'), forma: !sop('aspect-ratio', '1'), es: !conoce(':is(a)'), donde: !conoce(':where(a)'), foco: !conoce(':focus-visible'), tiene: !conoce(':has(a)'), hueco: false };
  { const d = document.createElement('div'); d.style.cssText = 'position:absolute;display:flex;flex-direction:column;row-gap:1px'; d.innerHTML = '<i></i><i></i>'; raiz.append(d); sin.hueco = d.scrollHeight !== 1 && d.offsetHeight !== 1; d.remove(); }

  /* corta por un signo sin entrar en paréntesis, corchetes ni comillas */
  const corta = (t, signo) => {
    const r = []; let p = 0, q = '', de = 0;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') p++; else if (c === ')' || c === ']') p--;
      else if (!p && (signo === ' ' ? /\s/.test(c) : c === signo)) { r.push(t.slice(de, i)); de = i + 1; }
    }
    r.push(t.slice(de)); return r.map(x => x.trim()).filter(Boolean);
  };
  const cierre = (t, i) => { let p = 0; for (; i < t.length; i++) { if (t[i] === '(') p++; else if (t[i] === ')' && !--p) return i; } return t.length; };

  /* :has(…) → un atributo que se pone y se quita al cambiar la página. :is y :where → una regla por cada caso */
  const tienen = [], formas = new Set(), huecos = new Set();
  const selector = s => {
    for (let i; sin.tiene && (i = s.indexOf(':has(')) >= 0;) {
      const f = cierre(s, i + 4), de = s.slice(0, i).replace(/:not\($/, ''), q = s.slice(i + 5, f); let k = tienen.findIndex(x => x.de === de && x.q === q); if (k < 0) k = tienen.push({ de, q }) - 1;
      s = `${s.slice(0, i)}[data-tiene${k}]${s.slice(f + 1)}`;
    }
    const m = /:(is|where)\(/.exec(s); if (!m || !(m[1] === 'is' ? sin.es : sin.donde)) return [s];
    const a = m.index + m[0].length - 1, f = cierre(s, a), otras = [];
    for (const x of corta(s.slice(a + 1, f), ',')) otras.push(...selector(s.slice(0, m.index) + x + s.slice(f + 1)));
    return otras;
  };
  /* «:where(.tres) .cosa» no suma peso: aquí es «.cosa», y solo mientras el juego está en 3D */
  const DONDE = /^:where\((\.[\w-]+)\)\s+/;
  const selectores = t => {
    const r = [];
    for (let s of corta(t, ',')) { const m = sin.donde && DONDE.exec(s); if (m) { if (!raiz.matches(m[1])) continue; s = s.slice(m[0].length); } if (sin.foco && s.includes(':focus-visible')) continue; r.push(...selector(s)); }
    return r;
  };

  /* translate, rotate y scale sueltos → un solo transform hecho de cuatro piezas, que no se heredan */
  const NADA = { tt: 'translate(0)', tr: 'rotate(0deg)', ts: 'scale(1)', tm: 'translate(0)' }, PIEZA = { translate: 'tt', rotate: 'tr', scale: 'ts', transform: 'tm' };
  const JUNTAS = ['tt', 'tr', 'ts', 'tm'].map(k => `var(--${k},${NADA[k]})`);
  const pieza = (p, v) => (v === 'none' ? NADA[PIEZA[p]] : p === 'transform' ? v : `${p}(${corta(v, ' ').join(',')})`);
  let comun = '';
  if (sin.sueltas) {
    for (const p of ['translate', 'rotate', 'scale']) Object.defineProperty(CSSStyleDeclaration.prototype, p, { configurable: true, get() { return this.getPropertyValue('--' + PIEZA[p]); }, set(v) { if (v) { this.setProperty('--' + PIEZA[p], pieza(p, v)); this.transform = JUNTAS.join(' '); } else this.removeProperty('--' + PIEZA[p]); } }); // e.style.translate = …
    if (CSS.registerProperty) for (const k in NADA) try { CSS.registerProperty({ name: '--' + k, syntax: '*', inherits: false }); } catch { /* ya estaba */ }
    else comun += `*,::before,::after{${Object.keys(NADA).map(k => `--${k}:${NADA[k]}`).join(';')}}`;
  }
  if (sinDialogo) comun += 'dialog{display:none;position:fixed;left:0;right:0;top:0;bottom:0;margin:auto;height:-webkit-fit-content;height:-moz-fit-content;height:fit-content;z-index:90;box-shadow:0 0 0 200vmax #2b1540b8}dialog[open]{display:block}';

  const LADOS = ['top', 'right', 'bottom', 'left'], cuatro = v => { const [a, b = a, c = a, d = b] = corta(v, ' '); return [a, b, c, d]; };
  const reglas = (cuerpo, fotograma) => {
    const ds = corta(cuerpo, ';').map(d => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; }), r = [], mias = {}, hay = k => ds.some(d => d[0] === k);
    for (let [p, v] of ds) {
      const fin = /\s*!important$/.exec(v), ya = fin ? '!important' : ''; const lista = (ks, vs) => ks.forEach((k, i) => r.push(`${k}:${vs[i]}${fin ? '!important' : ''}`)); if (fin) v = v.slice(0, fin.index);
      const par = () => { const [a, b = a] = corta(v, ' '); return [a, b]; };
      if (sin.inset && p === 'inset') lista(LADOS, cuatro(v)); else if (sin.inset && p === 'inset-block') lista(['top', 'bottom'], par()); else if (sin.inset && p === 'inset-block-start') lista(['top'], [v]);
      else if (sin.logicas && /^(padding|margin)-(inline|block)$/.test(p)) { const [q, e] = p.split('-'); lista(e === 'inline' ? [q + '-left', q + '-right'] : [q + '-top', q + '-bottom'], par()); }
      else if (sin.sueltas && PIEZA[p]) mias[PIEZA[p]] = [pieza(p, v), ya];
      else if (sin.sueltas && p === 'transition') { const vistas = new Set(); r.push(`transition:${corta(v, ',').map(x => x.replace(/^(translate|scale|rotate)\b/, 'transform')).filter(x => { const n = x.split(/\s/)[0]; return !vistas.has(n) && vistas.add(n); }).join(',')}${ya}`); }
      else if (sin.forma && p === 'aspect-ratio') {
        const [a, b = 1] = v.split('/').map(Number), n = a / b, ancho = ds.filter(d => d[0] === 'width').map(d => d[1]).pop(), alto = ds.filter(d => d[0] === 'height').map(d => d[1]).pop(), porAlto = alto && alto !== 'auto' && !ancho;
        r.push(`counter-reset:${porAlto ? 'forma-a' : 'forma'} ${Math.round(n * 1000)}`); // en un contador viaja la proporción hasta repasa()
        if (porAlto) { if (!/%/.test(alto)) r.push(`width:calc((${alto})*${n})`); } else if (ancho && !/%|auto|fit|content/.test(ancho)) r.push(`height:calc((${ancho})/${n})`);
      } else r.push(`${p}:${v}${ya}`);
    }
    if (sin.forma && !fotograma && hay('width') && ds.some(d => d[0] === 'height' && d[1] === 'auto')) r.push('counter-increment:por-ancho');
    if (Object.keys(mias).length) {
      if (fotograma) r.push(`transform:${['tt', 'tr', 'ts', 'tm'].map((k, i) => (mias[k] ? mias[k][0] : JUNTAS[i])).join(' ')}`);
      else { const ya = Object.values(mias)[0][1]; for (const k in mias) r.push(`--${k}:${mias[k][0]}${mias[k][1]}`); r.push(`transform:${JUNTAS.join(' ')}${ya}`); }
    }
    return r.join(';');
  };
  const traduce = (t, dentro) => {
    let sal = '', i = 0;
    while (i < t.length) {
      let j = i, p = 0, q = ''; for (; j < t.length; j++) { const c = t[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') p++; else if (c === ')') p--; else if (!p && (c === '{' || c === ';')) break; }
      const cabeza = t.slice(i, j).trim(); if (t[j] !== '{') { if (cabeza) sal += cabeza + ';'; i = j + 1; continue; }
      let k = j + 1, n = 1; q = ''; for (; k < t.length && n; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') n++; else if (c === '}') n--; }
      const cuerpo = t.slice(j + 1, k - 1); i = k;
      if (/^@(media|supports)/.test(cabeza)) sal += `${cabeza}{${traduce(cuerpo)}}`; else if (/^@(-webkit-)?keyframes/.test(cabeza)) sal += `${cabeza}{${traduce(cuerpo, true)}}`;
      else if (cabeza[0] === '@') sal += `${cabeza}{${cuerpo}}`; else if (dentro) sal += `${cabeza}{${reglas(cuerpo, true)}}`;
      else {
        const ss = selectores(cabeza); if (!ss.length) continue; const ds = reglas(cuerpo); sal += `${ss.join(',')}{${ds}}`;
        if (/counter-reset:forma/.test(ds)) ss.forEach(s => { if (!s.includes('::')) formas.add(s); }); if (sin.hueco && /(^|;)\s*(row-|column-)?gap:/.test(ds)) ss.forEach(s => { if (!s.includes('::')) huecos.add(s); });
      }
    }
    return sal;
  };

  const hojas = [];
  const escribe = h => { h.e.textContent = (h.primera ? comun : '') + traduce(h.t); };
  if (Object.values(sin).some(Boolean) || sinDialogo) for (const l of document.querySelectorAll('link[rel=stylesheet]')) try {
    const x = new XMLHttpRequest(); x.open('GET', l.href, false); x.send(); if (x.status >= 400 || !x.responseText) continue;
    const h = { t: x.responseText.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((['"]?)\.\.\//g, 'url($1'), e: document.createElement('style'), primera: !hojas.length }; hojas.push(h); escribe(h); l.after(h.e); l.media = 'not all';
  } catch (e) { console.warn('Hoja sin traducir:', l.href, e); }

  /* ============ Lo que hay que medir ============
     Proporciones (aspect-ratio), huecos entre piezas (gap) y :has, cada vez que la página cambia. */
  const lista = s => [...s].join(',');
  if (hojas.length && (sin.tiene || sin.forma || sin.hueco || sin.donde)) {
    const vistos = new WeakSet(), F = lista(formas), H = lista(huecos), num = v => parseFloat(v) || 0;
    const encaja = e => { /* pone el lado que falta */
      const s = getComputedStyle(e), m = /^(forma(-a)?) (\d+)/.exec(s.counterReset || ''); if (!m) { if (e._lado) { e.style[e._lado] = ''; e._lado = ''; } return false; }
      const lado = m[2] && !/por-ancho/.test(s.counterIncrement) ? 'width' : 'height', n = m[3] / 1000; if (e._lado && e._lado !== lado) e.style[e._lado] = ''; e._lado = lado;
      const v = lado === 'height' ? num(s.width) / n : num(s.height) * n; if (!v || Math.abs(v - num(s[lado])) < .6) return false; e.style[lado] = v.toFixed(2) + 'px'; return true;
    };
    const ojo = globalThis.ResizeObserver && new ResizeObserver(es => { for (const x of es) encaja(x.target); });
    const separa = c => {
      const s = getComputedStyle(c), hs = [...c.children]; hs.forEach(h => { if (h._sep) { h.style.marginLeft = h.style.marginTop = ''; h._sep = 0; } }); if (!/flex/.test(s.display)) return;
      const col = /column/.test(s.flexDirection), W = c.clientWidth, px = v => (/%$/.test(v) ? num(v) * W / 100 : num(v)), gx = px(s.columnGap), gy = px(s.rowGap), v = hs.filter(h => { const q = getComputedStyle(h); return q.display !== 'none' && !/absolute|fixed/.test(q.position); }), y0 = v[0] ? v[0].offsetTop + v[0].offsetHeight : 0;
      const pone = v.map((h, i) => { const q = getComputedStyle(h), baja = !col && s.flexWrap !== 'nowrap' && h.offsetTop >= y0; return !i ? null : col ? ['marginTop', num(q.marginTop) + gy] : [baja ? 'marginTop' : 'marginLeft', (baja ? num(q.marginTop) + gy : num(q.marginLeft) > 40 ? 0 : num(q.marginLeft) + gx)]; }); // un margen grande es de los que empujan (auto): ese hueco sobra
      v.forEach((h, i) => { if (pone[i] && pone[i][1]) { h.style[pone[i][0]] = pone[i][1] + 'px'; h._sep = 1; } });
    };
    const repasa = () => {
      if (sin.tiene) tienen.forEach(({ de, q }, k) => { for (const e of document.querySelectorAll(de)) { const si = !!e.querySelector(':scope ' + q); if (si !== e.hasAttribute('data-tiene' + k)) e.toggleAttribute('data-tiene' + k, si); } });
      if (H) document.querySelectorAll(H).forEach(separa);
      let nuevos = false; if (F) for (const e of document.querySelectorAll(F)) { const c = encaja(e); if (!vistos.has(e)) { vistos.add(e); if (ojo) ojo.observe(e); nuevos = nuevos || c; } }
      return nuevos;
    };
    let tres = raiz.classList.contains('tres'); const manda = () => dispatchEvent(new Event('resize')); // los juegos vuelven a medir lo suyo
    new MutationObserver(ms => {
      if (sin.donde && tres !== raiz.classList.contains('tres')) { tres = !tres; hojas.forEach(h => { if (/:where\(\.tres\)/.test(h.t)) escribe(h); }); }
      if (ms.some(m => m.type === 'childList' ? m.target.nodeType === 1 && m.target !== document.head : true) && repasa()) manda();
    }).observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    addEventListener('resize', () => repasa()); addEventListener('load', repasa); if (document.fonts && document.fonts.ready) document.fonts.ready.then(repasa);
  }
}
