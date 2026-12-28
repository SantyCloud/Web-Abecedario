/* Sonido: efectos y música sintetizados (originales) y locuciones grabadas.
   Todo pasa por tres volúmenes: música, efectos y voz. La voz baja la música mientras habla. */
globalThis.J = globalThis.J || {};
J.audio = J.audio || {};
{
  let ac, vMus, vDuck, vFx, vVoz, ruido;
  const NIVELES = [0, 0.09, 0.2]; // silencio, bajita, normal
  const ahora = () => ac.currentTime;

  /* Los navegadores solo dejan sonar después del primer toque. */
  J.despierta = () => {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ac = new AC();
      const sal = ac.createDynamicsCompressor(); sal.connect(ac.destination);
      const g = v => { const n = ac.createGain(); n.gain.value = v; return n; };
      vMus = g(NIVELES[J.E?.musica ?? 2]); vDuck = g(1); vFx = g(0.42); vVoz = g(1.15);
      vMus.connect(vDuck).connect(sal); vFx.connect(sal); vVoz.connect(sal);
      ruido = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  };
  J.nivelMusica = n => { if (ac) vMus.gain.setTargetAtTime(NIVELES[n], ahora(), 0.08); };
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {});
  });

  /* ---------- Efectos ---------- */
  const tono = (f0, f1, dur, { tipo = 'triangle', vol = 0.5, en = 0, dest = vFx } = {}) => {
    const t = ahora() + en, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.03);
  };
  const soplo = (f0, f1, dur, { vol = 0.4, en = 0, q = 1.2, tipo = 'bandpass', dest = vFx } = {}) => {
    const t = ahora() + en, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido; s.loop = true; b.type = tipo; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(dest); s.start(t); s.stop(t + dur + 0.03);
  };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const arpegio = (notas, paso, o = {}) => notas.forEach((m, i) => tono(hz(m), hz(m), o.dur || 0.22, { ...o, en: (o.en || 0) + i * paso }));
  const PENTA = [0, 2, 4, 7, 9];
  const fx = {
    toque: () => tono(520, 760, 0.09, { vol: 0.35 }),
    salto: () => { tono(260, 720, 0.2, { tipo: 'square', vol: 0.16 }); soplo(600, 2400, 0.18, { vol: 0.12 }); },
    rayito: (n = 0) => { const m = 76 + PENTA[n % 5] + 12 * Math.min(1, Math.floor(n / 5)); tono(hz(m), hz(m), 0.1, { vol: 0.28 }); tono(hz(m + 7), hz(m + 7), 0.16, { vol: 0.2, en: 0.05 }); },
    bien: () => arpegio([72, 76, 79, 84], 0.06, { tipo: 'triangle', vol: 0.42 }),
    mal: () => { tono(300, 210, 0.16, { tipo: 'sine', vol: 0.4 }); tono(240, 160, 0.24, { tipo: 'sine', vol: 0.4, en: 0.13 }); },
    pop: () => { tono(900, 180, 0.09, { tipo: 'sine', vol: 0.6 }); soplo(3000, 900, 0.07, { vol: 0.3 }); },
    turbo: () => { tono(110, 660, 0.7, { tipo: 'sawtooth', vol: 0.16 }); soplo(400, 5200, 0.8, { vol: 0.35 }); },
    rizo: () => { tono(330, 990, 0.65, { tipo: 'triangle', vol: 0.3 }); tono(990, 440, 0.6, { tipo: 'triangle', vol: 0.3, en: 0.65 }); soplo(500, 3000, 1.2, { vol: 0.22 }); },
    regalo: () => arpegio([67, 71, 74, 79, 83, 86], 0.07, { vol: 0.36 }),
    fanfarria: () => { arpegio([67, 67, 67, 72], 0.13, { tipo: 'square', vol: 0.15, dur: 0.2 }); [76, 79, 84].forEach(m => tono(hz(m), hz(m), 0.9, { tipo: 'triangle', vol: 0.3, en: 0.55 })); },
    huevo: () => { soplo(1800, 700, 0.08, { vol: 0.5, q: 3 }); tono(420, 300, 0.07, { tipo: 'square', vol: 0.12 }); },
    lanza: () => { soplo(500, 3500, 0.3, { vol: 0.35 }); tono(300, 900, 0.28, { tipo: 'triangle', vol: 0.3 }); },
    golpe: () => { tono(190, 60, 0.28, { tipo: 'square', vol: 0.3 }); soplo(900, 200, 0.22, { vol: 0.5 }); },
    risa: () => [0, 0.13, 0.26, 0.39].forEach((en, i) => tono(250 - i * 14, 180 - i * 12, 0.11, { tipo: 'sawtooth', vol: 0.13, en })),
    mancha: () => { tono(170, 90, 0.2, { tipo: 'sine', vol: 0.6 }); soplo(700, 180, 0.25, { vol: 0.35, tipo: 'lowpass' }); },
    nam: () => { [0, 0.14, 0.28].forEach(en => { tono(240, 120, 0.09, { tipo: 'square', vol: 0.18, en }); soplo(1200, 500, 0.07, { vol: 0.3, en }); }); },
    voltea: () => soplo(900, 2600, 0.12, { vol: 0.25 }),
    compra: () => arpegio([79, 84, 88], 0.08, { vol: 0.35 }),
    encaja: () => { tono(330, 330, 0.07, { tipo: 'square', vol: 0.16 }); tono(660, 660, 0.16, { vol: 0.4, en: 0.06 }); },
    sube: (n = 0) => tono(hz(60 + n), hz(60 + n), 0.09, { vol: 0.2 }),
    /* squishies: f = fuerza 0..1. Cada apretón suena un poco distinto para que no canse. */
    squish: (f = 0.6) => { // «chuish»: aire que sale de la espuma por un hueco que se cierra, un cuerpo blandito que baja y una burbujita al final
      const r = 0.88 + Math.random() * 0.26, d = 0.15 + 0.09 * f; soplo(1500 * r, 430 * r, d, { vol: 0.42 + 0.4 * f, q: 5 }); soplo(520 * r, 1150 * r, 0.09, { vol: 0.2 + 0.2 * f, q: 7, en: d * 0.62 });
      tono(420 * r, (190 - 50 * f) * r, d + 0.03, { tipo: 'sine', vol: 0.34 + 0.16 * f }); tono(360 * r, 720 * r, 0.05, { tipo: 'sine', vol: 0.1 + 0.08 * f, en: d * 0.8 }); },
    /* pop pop: «plop» al hundir una burbuja (n la hace más aguda) y «pic» cuando vuelve a salir */
    popit: (n = 0) => { const r = 2 ** (PENTA[n % 5] / 12 + Math.floor(n / 5)); soplo(3200, 900, 0.03, { vol: 0.42, q: 0.8 }); tono(760 * r, 230 * r, 0.07, { tipo: 'sine', vol: 0.62 }); tono(392 * r, 408 * r, 0.13, { vol: 0.26, en: 0.02 }); tono(250 * r, 620 * r, 0.05, { tipo: 'sine', vol: 0.24, en: 0.06 }); },
    infla: (n = 0) => { const r = 2 ** (n / 12); tono(190 * r, 430 * r, 0.07, { tipo: 'sine', vol: 0.32 }); soplo(900, 2400, 0.03, { vol: 0.12 }); },
    despega: (f = 0.6) => { // se despega con un «plup» hacia arriba y tiembla como gelatina
      const r = 0.9 + Math.random() * 0.22; soplo(420 * r, 1900 * r, 0.1, { vol: 0.2 + 0.16 * f, q: 4 }); tono(210 * r, (520 + 160 * f) * r, 0.12, { tipo: 'sine', vol: 0.42 }); [0, 1, 2].forEach(i => tono((560 - 30 * i) * r, (640 - 40 * i) * r, 0.06, { tipo: 'sine', vol: (0.17 - 0.05 * i) * (0.4 + f), en: 0.12 + i * 0.075 })); },
  };
  const VIBRA = { bien: 18, mal: [28, 40, 28], golpe: 45, turbo: 30, encaja: 12, huevo: 15, pop: 12, squish: 10, popit: 12, fanfarria: [30, 50, 60] };
  J.fx = new Proxy(fx, { get: (o, k) => (...a) => { if (VIBRA[k]) J.vibra?.(VIBRA[k]); if (ac && ac.state === 'running') try { o[k](...a); } catch {} } });

  /* ---------- Música: temas propios, por grados de la escala ----------
     mel y bajo: semicorcheas; «.» silencio, «-» se mantiene, número o letra a-e = grado (a=10). */
  const MAY = [0, 2, 4, 5, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10], DOR = [0, 2, 3, 5, 7, 9, 10], LID = [0, 2, 4, 6, 7, 9, 11];
  const temas = {
    selva: { bpm: 126, base: 62, esc: MIX, ac: [0, 3, 6, 4], mel: ['4.4.7.4.2.4.0...', '5.5.7.9.7.5.4...', '6.8.a.8.6.5.4.2.', '4.5.4.2.1.2.4...', '7.7.9.7.4.7.b...', 'a.9.7.5.7.9.7...', '8.6.8.a.8.6.5.6.', '7...4...2.4.7...'], onda: 'square', bat: 'x.h.s.hxx.h.s.h.' },
    playa: { bpm: 116, base: 65, esc: MAY, ac: [0, 5, 3, 4], mel: ['2..4..7.6..4..2.', '5..7..9.7..5..4.', '3..5..7.8..7..5.', '4..6..8.b..9..8.', '9..7..4.7..9..b.', 'c..a..9.7..5..7.', 'a..8..7.5..7..8.', '7..6..8.7.......'], onda: 'triangle', bat: 'x..hs..hx.xhs..h' },
    volcan: { bpm: 132, base: 57, esc: DOR, ac: [0, 6, 5, 6], mel: ['7.7..7.9.7.5.4..', '6.6..6.8.6.4.3..', '5.5..5.7.9.7.5..', '6.8.a.8.6.8.a.b.', 'b.b..9.7.9.b.e..', 'a.a..8.6.8.a.d..', '9.9..7.5.7.9.c..', 'a.8.6.8.7.......'], onda: 'sawtooth', bat: 'x.hxs.h.x.hxs.hh' },
    nieve: { bpm: 112, base: 67, esc: LID, ac: [0, 4, 5, 3], mel: ['7...9.b.9...7...', '8...b.8.6...4...', '9...c.9.7...5...', '7.5.3.5.7.8.7...', 'b...9.7.b...e...', 'b.a.8.6.8...b...', 'c.b.9.7.9...c...', 'a.8.7.5.7.......'], onda: 'triangle', bat: 'x...h.h.s...h.h.' },
    espacio: { bpm: 128, base: 60, esc: MIX, ac: [0, 6, 3, 0], mel: ['0.4.7.b.7.4.7.b.', '6.8.a.d.a.8.a.d.', '3.5.7.a.7.5.7.a.', '7.b.9.7.4.5.4.2.', 'b...b.9.7.9.b...', 'd...a.8.6.8.a...', 'c...a.7.5.7.a...', 'b.9.7.4.7.......'], onda: 'square', bat: 'x.h.x.h.x.h.x.hs' },
    jefe: { bpm: 140, base: 55, esc: DOR, ac: [0, 0, 5, 6], mel: ['7.6.7...2.4.7...', '7.6.7...9.7.4...', '9.8.9...5.7.9...', 'a.8.6.8.a.b.a...', 'e.b.9.b.e...b...', 'b.9.7.9.b...7...', 'c.9.7.9.c...9...', 'd.b.a.8.a.b.d...'], onda: 'sawtooth', bat: 'xxh.s.hxx.hxs.hh' },
  };
  let tema, paso = 0, sig = 0, reloj;
  const grado = (t, g, oct = 0) => t.base + 12 * (oct + Math.floor(g / 7)) + t.esc[((g % 7) + 7) % 7];
  const toca = (m, dur, en, tipo, vol, corte) => {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = tipo; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = corte;
    g.gain.setValueAtTime(0.0001, en); g.gain.exponentialRampToValueAtTime(vol, en + 0.01);
    g.gain.setTargetAtTime(vol * 0.55, en + 0.02, 0.06); g.gain.setTargetAtTime(0.0001, en + dur, 0.03);
    o.connect(f).connect(g).connect(vMus); o.start(en); o.stop(en + dur + 0.2);
  };
  const golpeBat = (c, en) => {
    const g = ac.createGain(); g.connect(vMus);
    if (c === 'x') {
      const o = ac.createOscillator(); o.frequency.setValueAtTime(150, en); o.frequency.exponentialRampToValueAtTime(45, en + 0.12);
      g.gain.setValueAtTime(0.9, en); g.gain.exponentialRampToValueAtTime(0.001, en + 0.16); o.connect(g); o.start(en); o.stop(en + 0.18);
    } else {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), d = c === 's' ? 0.13 : 0.04; s.buffer = ruido;
      f.type = 'highpass'; f.frequency.value = c === 's' ? 1500 : 7000;
      g.gain.setValueAtTime(c === 's' ? 0.4 : 0.16, en); g.gain.exponentialRampToValueAtTime(0.001, en + d);
      s.connect(f).connect(g); s.start(en); s.stop(en + d + 0.02);
    }
  };
  const late = () => {
    if (!ac || ac.state !== 'running' || !tema) return;
    const dt = 15 / tema.bpm;
    if (sig < ahora()) sig = ahora() + 0.06;
    while (sig < ahora() + 0.3) {
      const c = Math.floor(paso / 16) % 8, i = paso % 16, raiz = tema.ac[c % 4];
      const fila = tema.mel[c], ch = fila[i];
      if (ch !== '.') {
        let n = 1; while (i + n < 16 && fila[i + n] === '.' && n < 4) n++;
        toca(grado(tema, parseInt(ch, 16), 0), dt * n * 0.8, sig, tema.onda, 0.3, 2600);
      }
      if (i % 4 === 0 || i === 6 || i === 14) toca(grado(tema, raiz, -2) + (i % 8 === 6 ? 12 : 0), dt * 1.6, sig, 'triangle', 0.6, 900);
      if (i % 2 === 1) toca(grado(tema, raiz + [0, 2, 4, 2][(i >> 1) % 4], 0), dt * 0.7, sig, 'triangle', 0.1, 3000);
      if (tema.bat[i] !== '.') golpeBat(tema.bat[i], sig);
      paso++; sig += dt;
    }
  };
  J.musica = nombre => {
    if (tema === temas[nombre]) return;
    tema = temas[nombre]; paso = 0; sig = 0;
    reloj = reloj || setInterval(late, 90);
  };

  /* ---------- Voz ----------
     J.di('m:atrapa', 'comun:bien1') dice las locuciones en orden y promete el final.
     Una llamada nueva calla a la anterior. */
  const packs = {}, bufs = new Map();
  const bajaPack = (voz, pack) => packs[voz + '/' + pack] || (packs[voz + '/' + pack] = new Promise(ok => {
    const s = document.createElement('script');
    s.src = `audio/${voz}/${pack}.js${J.V}`; s.onload = () => ok(true);
    s.onerror = () => { delete packs[voz + '/' + pack]; ok(false); };
    document.head.append(s);
  }));
  J.preparaVoz = (...ps) => Promise.all(ps.map(p => bajaPack(J.E.voz, p)));
  /* Las frases con las que empieza cada visita, la primera y las demás, están también en comun0.js, mucho más pequeño que comun.js (los dos los escribe tools/parte-voces.mjs):
     si comun aún no ha llegado, suenan desde ahí. Si no está o falla, como siempre. */
  const PRIMERAS = 'hola historia elige_quien elige estreno regalo mundo0 i_traza hola2 i_calienta'.split(' '); let hay0 = true;
  const clip = async ref => {
    const [pack, id] = ref.split(':'), clave = J.E.voz + '/' + pack;
    const k = clave + ':' + id;
    if (bufs.has(k)) return bufs.get(k);
    if (hay0 && pack === 'comun' && !J.audio[clave] && PRIMERAS.includes(id)) hay0 = await bajaPack(J.E.voz, 'comun0');
    let b64 = pack === 'comun' && !J.audio[clave] && J.audio[J.E.voz + '/comun0']?.[id];
    if (!b64) { await bajaPack(J.E.voz, pack); b64 = J.audio[clave]?.[id]; }
    if (!b64 && J.idioma === 'es' && J.E.voz !== 'mx') { await bajaPack('mx', pack); b64 = J.audio['mx/' + pack]?.[id]; } // si falta en un acento, en el otro; en inglés, en silencio: nunca habla en español
    if (!b64) return null;
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    const b = await new Promise((ok, no) => { const r = ac.decodeAudioData(u.buffer, ok, no); r?.catch?.(no); });
    if (bufs.size > 160) bufs.delete(bufs.keys().next().value);
    bufs.set(k, b);
    return b;
  };
  let turno = 0, sonando = null;
  J.hablando = () => !!sonando;
  J.calla = () => {
    turno++;
    if (sonando) { try { sonando.onended = null; sonando.stop(); } catch {} sonando = null; }
    if (ac) vDuck.gain.setTargetAtTime(1, ahora(), 0.25);
    try { speechSynthesis.cancel(); } catch {}
  };
  J.di = async (...refs) => {
    J.calla();
    const yo = turno;
    refs = refs.filter(Boolean);
    if (!ac) { await new Promise(r => setTimeout(r, 500)); return yo === turno; }
    const listos = refs.map(r => clip(r).catch(() => null)), limite = new Promise(r => setTimeout(r, 8000)); // con mala red, el juego no se para a esperar la voz
    vDuck.gain.setTargetAtTime(0.3, ahora(), 0.05);
    for (const l of listos) {
      const b = await Promise.race([l, limite]);
      while (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', ok, { once: true })); // oculta, no habla
      if (yo !== turno) return false;
      if (!b) { await new Promise(r => setTimeout(r, 350)); continue; }
      await new Promise(fin => {
        const s = ac.createBufferSource(); s.buffer = b; s.connect(vVoz);
        /* si el navegador pausa el audio, no dejamos el juego esperando para siempre */
        const tope = setTimeout(() => { s.onended = null; try { s.stop(); } catch {} fin(); }, b.duration * 1000 + 1500);
        s.onended = () => { clearTimeout(tope); fin(); };
        sonando = s; s.start();
      });
      if (yo !== turno) return false;
      sonando = null;
      await new Promise(r => setTimeout(r, 90));
      if (yo !== turno) return false;
    }
    vDuck.gain.setTargetAtTime(1, ahora(), 0.25);
    return true;
  };
  /* El nombre del niño no está grabado: lo dice la voz del aparato, si tiene una en el idioma del juego. */
  J.diNombre = texto => new Promise(ok => {
    try {
      const v = speechSynthesis.getVoices().filter(x => (J.idioma === 'en' ? /^en/i : /^es/i).test(x.lang));
      if (!v.length || !J.E.nombre) return ok(false);
      const pref = J.idioma === 'en' ? /en[-_]US/i : J.E.voz === 'es' ? /es[-_]ES/i : /es[-_](MX|US|419)/i;
      const u = new SpeechSynthesisUtterance(texto);
      u.voice = v.find(x => pref.test(x.lang)) || v[0]; u.lang = u.voice.lang; u.pitch = 1.15;
      const fin = () => ok(true); u.onend = fin; u.onerror = fin; setTimeout(fin, 3500);
      speechSynthesis.speak(u);
    } catch { ok(false); }
  });
  try { speechSynthesis.getVoices(); } catch {}
}
