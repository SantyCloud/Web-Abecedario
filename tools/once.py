#!/usr/bin/env python3
"""Graba las locuciones del juego con ElevenLabs (voz «Daniela - Warm, Emotional & Dynamic»).

Comparte con tools/voces.py los dos reconocedores que puntúan cada toma, el acabado y el empaquetado:
aquí solo cambia de dónde sale la voz. Dos estilos: «explica», más estable (letras, sonidos,
palabras, instrucciones), y «anima», más suelto (premios, aciertos, jefes).

  python tools/once.py graba --trabajo DIR --tope 12000          # pide tomas, las puntúa y repite las flojas
  python tools/once.py graba --trabajo DIR --solo '^mx/m/'       # solo algunas
  python tools/once.py empaqueta --trabajo DIR                   # escribe audio/mx/*.js
  python tools/voces.py verifica --trabajo DIR                   # Whisper transcribe lo empaquetado

Todo lo que devuelve la API se guarda en DIR/crudo: repetir el comando nunca paga dos veces la misma toma.
La clave va en ELEVENLABS_API_KEY (o la pone el proxy). No se guarda en ningún sitio.
"""
import argparse, base64, hashlib, json, os, re, sys, threading, time, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import voces as V

API = os.environ.get('ONCE_URL', 'https://api.elevenlabs.io')
VOZ = '2aDqA8lxxUgkAZpuP7vg'
MODELO = 'eleven_v4'
ESTILOS = {     # frenarla con «speed» por debajo de 1 suena robótico: mejor que respire con comas y puntos
    'explica': dict(stability=0.5, similarity_boost=0.8, use_speaker_boost=True, speed=1.0),
    'anima':   dict(stability=0.4, similarity_boost=0.8, use_speaker_boost=True, speed=1.06),
}
ANIMA_COMUN = re.compile(r'^(hola2?|bien\d+|racha\d|loop|turbo|meta|regalo|pegatina|rayitos|estreno|jefe.*|mundo\d|final|adios|elige_fin|elige_puente|hay_compra)$')
ANIMA_LETRA = {'explota', 'atrapa', 'lanza', 'rescate', 'dino'}
# «Toca la de» se diría átona, como la preposición: con tilde suena a nombre de letra.
TILDE = {'be': 'bé', 'ce': 'cé', 'de': 'dé', 'ge': 'gé', 'pe': 'pé', 'te': 'té', 'ka': 'ká', 'cu': 'cú', 'ye': 'yé'}

# Las que la voz no dice bien a la primera: escritas como suenan, o con cola («¦»: lo de después se corta).
A_MANO = {
    'w/p_wifi': ['¡Mira! ‖Güifi.', 'Este dibujo es… ‖Uifi.', 'Güifi, ‖güifi.'], 'w/de_wifi': ['Güifi tiene doble u.', 'Uifi tiene doble u.', 'Güifi, tiene «doble u».'],
    'w/de_sandwich': ['Sánduich tiene doble u.', 'Sánguich tiene doble u.', 'Sándwich, tiene doble u.'],
    'b/p_buho': ['¡Mira! ‖Búo.', '¡Mira! Un ‖búho¦, qué bonito.', 'El ‖búho¦, está en el árbol.', 'Búo, ‖búo.'],
    'j/dino': ['¡Nació Jójo! Jójo empieza con jota.', '¡Nació Jo Jo! Jo Jo empieza con jota.', '¡Nació Jo-jo! Jo-jo empieza con jota.', '¡Nació Jóxo! Jóxo empieza con jota.'],
    'h/de_helado': ['Hache, de helado.', 'Ache de elado.', 'La ‖hache de helado.'], 'comun/bien9': ['¡Increíble!', '¡Es ‖increíble!', '¡Increííble!'],
    'comun/casi1': ['¡Casi! ¡Prueba otra vez!', '¡Casi, casi! ‖¡Casi! Prueba otra vez.', '¡Caasi! Prueba otra vez.'],
    'w/suena': ['La doble u suena así: gua, güe, güi.', 'La doble u suena así: ua, ue, ui.', 'La doble u suena así: gua… güe… güi.'],
}

def estilo(x):
    if x['pack'] == 'comun': return 'anima' if ANIMA_COMUN.match(x['id']) else 'explica'
    return 'anima' if x['id'] in ANIMA_LETRA else 'explica'

def guiones(x):
    """Formas de pedir la misma frase, de más a menos natural. «‖»: lo de antes se corta."""
    t, id, pack = x['texto'], x['id'], x['pack']
    if f'{pack}/{id}' in A_MANO: return A_MANO[f'{pack}/{id}']
    if pack == 'comun': return [t.replace('¡Brrr, ', '¡Brrr! ¡')]
    n = V.nombre_letra(x['voz'], pack).lower(); con = TILDE.get(n, n)
    def cambia(s, por):
        s = re.sub(rf'^{re.escape(n)}\b(?= de )', por[0].upper() + por[1:], s, flags=re.I)
        return re.sub(rf'(\b(?:la|con|tiene) ){re.escape(n)}\b(?=[ .!?])', lambda m: m[1] + por, s, flags=re.I)
    if id == 'nombre':
        c = con[0].upper() + con[1:]
        return [f'Esta es la letra… ‖{c}.', f'¡Mira! ‖{c}.', f'{c}, ‖{con}.', f'Esta es la ‖{con}¦, la de {palabra(x)}.', f'La ‖{con}¦ de {palabra(x)}.']
    if id.startswith('p_'): return [f'¡Mira! ‖{t}', f'Este dibujo es… ‖{t}', t]
    if id == 'suena' and pack in 'aeiou':
        l = pack
        return [f'La {l} suena así: {l * 4}.', f'La {l}, suena así… {l * 6}.', f'La «{l}» suena así… {l * 3}.', f'La letra {l} ‖suena así: {l * 4}.']
    r = [cambia(t, con), cambia(t, f'«{con}»')]
    if id == 'suena' and pack not in 'hqx': r = [r[0], re.sub(r'(?<=así: ).*', lambda m: m[0].replace(', ', '… '), r[0])]
    elif n[0] in 'aeiouh': r.append(re.sub(r'la … ', 'la… ', cambia(t, f'… {con}')))
    if re.search(rf'{re.escape(n)}[.!]$', t): r += [f'{r[0][:-1]}¦, la de {palabra(x)}{t[-1]}', f'{r[0][:-1]}¦ de {palabra(x)}{t[-1]}']
    return list(dict.fromkeys(r))

def palabra(x):
    return next(y['texto'].rstrip('.').lower() for y in V.lista(None, [x['voz']]) if y['pack'] == x['pack'] and y['id'].startswith('p_'))

class Gasto:
    def __init__(self, tope): self.tope, self.va, self.l = tope, 0, threading.Lock()
    def suma(self, n):
        with self.l: self.va += n
    def cabe(self, n=0): return self.va + n <= self.tope

def pide(texto, ajustes, modelo, semilla, gasto):
    cuerpo = dict(text=texto, model_id=modelo, voice_settings=ajustes, seed=semilla)
    if modelo != 'eleven_multilingual_v2': cuerpo['language_code'] = 'es'
    r = urllib.request.Request(f'{API}/v1/text-to-speech/{VOZ}/with-timestamps?output_format=mp3_44100_128', json.dumps(cuerpo).encode(), {'content-type': 'application/json'})
    if os.environ.get('ELEVENLABS_API_KEY'): r.add_header('xi-api-key', os.environ['ELEVENLABS_API_KEY'])
    for n in range(7):
        try:
            with urllib.request.urlopen(r, timeout=60) as q:
                d = json.load(q); c = int(q.headers.get('character-cost') or 0); gasto.suma(c)
                return dict(audio=d['audio_base64'], letras=d.get('alignment'), coste=c)
        except urllib.error.HTTPError as e:
            t = e.read()[:300].decode('utf8', 'replace')
            if e.code in (409, 429) or e.code >= 500:   # 409: la voz se está añadiendo a la cuenta
                time.sleep(0.4 * (n + 1)); continue
            raise RuntimeError(f'{e.code}: {t}')
        except (urllib.error.URLError, TimeoutError): time.sleep(2 * (n + 1))
    raise RuntimeError('la API no responde')

def crudo(o, x, k, gasto):
    """Toma k de una frase: de disco si ya se pagó; si no, de la API."""
    g = guiones(x); guion = g[k % len(g)]; aj = dict(ESTILOS[estilo(x)])
    if k >= len(g): aj['stability'] = min(0.75, aj['stability'] + 0.15)
    texto = guion.replace('‖', '').replace('¦', '')
    h = hashlib.md5(json.dumps([VOZ, o.modelo, guion, aj, k], ensure_ascii=False).encode()).hexdigest()
    f = Path(o.trabajo) / 'crudo' / x['pack'] / f"{x['id']}.{h[:12]}.json"
    if not f.exists():
        if not gasto.cabe(len(texto)): return None
        d = pide(texto, aj, o.modelo, int(h[:7], 16), gasto)
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(dict(guion=guion, ajustes=aj, modelo=o.modelo, toma=k, **d), ensure_ascii=False))
    return str(f)

def audio(f, sr=V.SR):
    """Toma guardada → audio a sr, sin la frase portadora ni silencios."""
    import numpy as np
    d = json.loads(Path(f).read_text()); a = V.descodifica(base64.b64decode(d['audio']), sr).copy(); g = d['guion']; todo = len(a)
    if '‖' in g:
        i = len(g[:g.index('‖')].replace('¦', '')); L = d['letras']; t = L['character_start_times_seconds'][i]
        while i > 0 and not L['characters'][i - 1].isalnum(): i -= 1
        ini, fin = int(sr * (L['character_end_times_seconds'][i - 1] - 0.06)), int(sr * (t + 0.04)); ini = max(0, ini)
        w = int(0.02 * sr); e = np.convolve(a ** 2, np.ones(w) / w, 'same')[ini:max(fin, ini + w)]
        calla = np.flatnonzero(e <= e.min() * 4 + 1e-9)          # el último sitio callado antes de la palabra
        a = a[ini + int(calla[-1]):]
    if '¦' in g:                                                 # lo de después de la palabra también sobra
        j = len(g[:g.index('¦')].replace('‖', '')); L = d['letras']; quita = todo - len(a)
        fin = L['character_end_times_seconds'][j - 1]; w = int(0.012 * sr); e = np.convolve(a ** 2, np.ones(w) / w, 'same')
        k = max(j, next((n for n in range(j, len(L['characters'])) if L['characters'][n].isalnum()), j)); p = int(sr * (fin - 0.05)) - quita
        q = max(p + w, int(sr * L['character_start_times_seconds'][k]) - quita); a = a[:p + int(np.argmin(e[p:q]))]
    a = V.recorta(a, sr)
    return None if a is None else (a / max(1e-6, np.abs(a).max())).astype(np.float32), d

def ritmo(x, a):
    """Lo que se resta si una explicación va deprisa (o eterna): se habla a un niño de 5 años."""
    if estilo(x) != 'explica' or V.corto(x['id']): return 0.0
    dur = len(a) / V.SR; silabas = len(re.findall('[aeiouáéíóú]+', x['texto'].lower())); r = 0.0
    if x['id'] == 'suena' and x['pack'] in 'aeiou':         # la vocal del final, bien larga
        db, _ = V.envolvente(a, V.SR, 10); fin = 0
        for d in db[::-1]:
            if d < db.max() - 30 and fin > 8: break
            fin += d >= db.max() - 30
        return -min(0.6, max(0, 0.55 - fin * 0.01) * 1.5)
    if x['id'] == 'suena' and x['pack'] not in 'hqx':       # «ma, me, mi…»: una a una
        n = x['texto'].count(',') + 1; resto = dur - 0.24 * (silabas - n)
        return -min(0.6, max(0, 0.52 - resto / n) * 2 + max(0, resto / n - 1.15))
    return -min(0.5, 0.25 * max(0, silabas / dur - 5)) - min(0.3, 0.2 * max(0, 2.2 - silabas / dur))

def juzga(args):
    x, f = args
    r = audio(f); a, d = r if r else (None, None)
    if a is None or len(a) < 0.2 * V.SR: return x, f, None
    n, m = V.nota(V._obrero['j'], a, V.recetas(x['voz'], x['pack'], x['id'], x['texto'])[0], x)
    g, mm = V.gracia(a, x['texto'])
    p = ritmo(x, a)
    return x, f, dict(nota=round(n + p, 3), ritmo=round(p, 2), gracia=round(g, 3), **m, **mm, guion=d['guion'], coste=d['coste'])

def clave(x): return f"{x['voz']}/{x['pack']}/{x['id']}"

def graba(o):
    import multiprocessing as mp, soundfile as sf
    from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
    T = [x for x in V.lista(o.solo, ['mx'])]; gasto = Gasto(o.tope); t0 = time.time()
    nf = Path(o.trabajo) / 'notas.json'; N = json.loads(nf.read_text()) if nf.exists() else {}
    red, cierre, cuenta = threading.Semaphore(o.red), threading.Lock(), [0]
    es = lambda x, f: f.startswith(str(Path(o.trabajo) / 'crudo' / x['pack'] / (x['id'] + '.')))
    with ProcessPoolExecutor(o.procesos, mp.get_context('spawn'), V._prepara, (None,)) as ex:
        def mira(x, f):
            if f not in N:
                m = ex.submit(juzga, (x, f)).result()[2]
                with cierre: N[f] = m
            return N[f]
        def una(x):            # pide, escucha y repite sin esperar a las demás frases
            fija = Path(o.trabajo) / 'crudo' / x['pack'] / (x['id'] + '.fija.json')
            if fija.exists(): mira(x, str(fija))
            else:
                def toma(k):
                    try:
                        with red: f = crudo(o, x, k, gasto)
                    except RuntimeError as e: print('ERROR', clave(x), e, flush=True); return False
                    m = f and mira(x, f); return bool(m and m['nota'] > -0.15)
                buenas = sum(juntas.map(toma, range(o.minimo)))     # las primeras, a la vez
                for k in range(o.minimo, o.tomas):
                    if buenas >= o.minimo: break
                    buenas += toma(k)
            with cierre:
                cuenta[0] += 1
                if cuenta[0] % 50 == 0 or cuenta[0] == len(T):
                    nf.write_text(json.dumps(N, ensure_ascii=False)); print(f'{cuenta[0]}/{len(T)} frases, {gasto.va} créditos, {time.time() - t0:.0f}s', flush=True)
        with ThreadPoolExecutor(40) as juntas, ThreadPoolExecutor(16) as hilos: list(hilos.map(una, T))
    for x in T:            # se queda la mejor: clara primero y, entre las claras, la más viva
        S = [(f, m) for f, m in N.items() if m and es(x, f)]
        if not S: print('SIN TOMA', clave(x)); continue
        mejor = max(m['nota'] for _, m in S)
        S.sort(key=lambda s: -(9 * s[0].endswith('.fija.json') + s[1]['nota'] + (s[1]['gracia'] if s[1]['nota'] > mejor - 0.2 else -1)))   # «.fija»: elegida a mano
        d = Path(o.trabajo) / 'tomas' / x['voz'] / x['pack']; d.mkdir(parents=True, exist_ok=True)
        sf.write(d / f"{x['id']}.0.wav", audio(S[0][0])[0], V.SR, subtype='FLOAT')
        (d / f"{x['id']}.json").write_text(json.dumps(dict(texto=x['texto'], elegida=0, probadas=len(S), crudo=str(Path(S[0][0]).relative_to(o.trabajo)), tomas=[S[0][1]]), ensure_ascii=False))
        m = S[0][1]
        if o.ver or m['nota'] < -0.4: print(clave(x), m['nota'], f"({len(S)})", f"{m['dur']}s", f"[{m['oido_fon']}]", f"[{m['oido_let'].strip()}]", m['guion'], flush=True)
    print(f'{len(T)} frases · {gasto.va} créditos · {time.time() - t0:.0f}s')

def empaqueta(o):
    """Como el de voces.py, pero desde la toma original: a 32 kHz y 56 kb/s, para no perder el soplido de la efe y la ese."""
    from concurrent.futures import ThreadPoolExecutor
    V.SR = 32000; grupos = {}
    for x in V.lista(None, ['mx']): grupos.setdefault(x['pack'], []).append(x['id'])
    def uno(pack, id):
        f = Path(o.trabajo) / 'tomas' / 'mx' / pack / f'{id}.json'
        a = V.acaba(audio(Path(o.trabajo) / json.loads(f.read_text())['crudo'], V.SR)[0])
        b = V.subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(V.SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k',
                              '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=a.tobytes(), capture_output=True, check=True).stdout
        return id, base64.b64encode(b).decode()
    total = 0
    with ThreadPoolExecutor(o.procesos) as ex:
        for pack, ids in grupos.items():
            datos = dict(ex.map(lambda i: uno(pack, i), ids)); f = V.AUDIO / 'mx' / f'{pack}.js'
            f.write_text('globalThis.J=globalThis.J||{};J.audio=J.audio||{};\n/* Generado con tools/once.py. Voz y licencia: audio/CREDITOS.md */\n'
                         f'J.audio["mx/{pack}"]={{\n' + ',\n'.join(f'"{i}":"{b}"' for i, b in datos.items()) + '\n};\n')
            total += f.stat().st_size
    print(sum(map(len, grupos.values())), 'clips,', total // 1024, 'KB')

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('que', choices=['graba', 'empaqueta'])
    p.add_argument('--trabajo', required=True); p.add_argument('--solo'); p.add_argument('--modelo', default=MODELO)
    p.add_argument('--tope', type=int, default=2000, help='créditos que se pueden gastar como mucho')
    p.add_argument('--tomas', type=int, default=4); p.add_argument('--minimo', type=int, default=2, help='tomas claras que se buscan de cada frase')
    p.add_argument('--procesos', type=int, default=4); p.add_argument('--red', type=int, default=3, help='peticiones a la vez (el plan Starter admite 3)'); p.add_argument('--ver', action='store_true')
    o = p.parse_args(); globals()[o.que](o)
