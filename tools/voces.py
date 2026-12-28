#!/usr/bin/env python3
"""Graba todas las locuciones del juego con Piper (voz neuronal, sin conexión).

Lee tools/frases.json y escribe audio/<voz>/<pack>.js, un script clásico por
paquete con los MP3 en base64:   J.audio["mx/m"] = { "nombre": "...", ... };

Cómo trabaja, para cada locución:
  1. Pasa el texto a fonemas con espeak y corrige lo que espeak lee mal
     («iii» lo lee «tres», «con ye» lo lee a la inglesa...).
  2. Sintetiza varias tomas: distinta semilla, distinto ritmo, y para los clips
     muy cortos («A.», «Eme.») una frase portadora de la que se recorta el trozo.
  3. Dos reconocedores de voz puntúan cada toma y se queda la mejor.
  4. Recorta silencios, iguala el volumen y comprime a MP3.
Al final, Whisper transcribe los MP3 definitivos y `comprueba` revisa que no falte nada.

Instalar (Python 3.10 o más, y ffmpeg en el sistema):
  pip install piper-tts onnx torch transformers faster-whisper soundfile pyloudnorm praat-parselmouth scipy
  Modelos de voz en --modelos, desde https://huggingface.co/rhasspy/piper-voices (.onnx y .onnx.json):
  es_MX-claude-high y es_ES-sharvard-medium
Usar:
  python tools/voces.py todo --modelos DIR --trabajo DIR
  python tools/voces.py graba --solo '^es/nn/'      # solo algunas: expresión sobre voz/pack/id
  python tools/voces.py comprueba                   # revisa lo que hay en audio/, sin modelos
"""
import argparse, base64, hashlib, json, os, re, subprocess, sys, unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FRASES = RAIZ / 'tools' / 'frases.json'
AUDIO = RAIZ / 'audio'
SR = 22050
LUFS, PICO_DB = -16.0, -1.5

# tono: se sintetiza más lento y se remuestrea más rápido; sube la voz sin efectos raros.
VOCES = {
    'mx': dict(modelo='es_MX-claude-high', hablante=None, espeak='es-419', tono=1.07),
    'es': dict(modelo='es_ES-sharvard-medium', hablante=1, espeak='es', tono=1.05),
}

# ───────────────────────── 1. Del texto a los fonemas ─────────────────────────
# Marcas propias dentro de la cadena de fonemas (no se pronuncian):
#   ‹ … ›  este trozo va más despacio (el nombre de la letra, las sílabas)
#   « … »  vocal alargada («aaaa»)
#   ‖      cortar aquí: lo anterior es frase portadora y se tira
#   ·      pausa mínima (una coma corta)

# Correcciones generales sobre lo que devuelve espeak. (patrón, cambio)
ARREGLOS = [
    ('pɾuˈeβa', 'pɾwˈeβa'), ('luˈeɣo', 'lwˈeɣo'),   # prueba, luego: diptongo, no hiato
    ('pː', 'p'),                                     # raptor, helicóptero
    ('dʒˈe', 'ʝˈe'),                                 # «con ye» leído a la inglesa
    ('bˌeˌereˌereˈɛre', 'bɾˈrː'),                    # ¡Brrr!: espeak lo deletrea
    ('jj', 'ʝ'),                                     # ll latinoamericana
    ('ʲ', ''),                                       # enlace fantasma tras una i
]

_espeak = None
def espeak(voz, texto):
    """Lista de frases; cada una, su cadena de fonemas con la puntuación final."""
    global _espeak
    if _espeak is None:
        from piper_tts.phonemize_espeak import EspeakPhonemizer
        _espeak = EspeakPhonemizer()
    frases = []
    for f in _espeak.phonemize(VOCES[voz]['espeak'], texto):
        f = ''.join(f)
        for viejo, nuevo in ARREGLOS:
            f = f.replace(viejo, nuevo)
        frases.append(f)
    return frases

def patron_nombre(nombre):
    """Expresión que encuentra el nombre de la letra dentro de una frase, con o sin
    acento y con b/β, d/ð, g/ɣ según lo que tenga delante."""
    p = ''
    for c in nombre:
        if c == 'ˈ': p += 'ˈ?'
        else: p += {'b': '[bβ]', 'β': '[bβ]', 'd': '[dð]', 'ð': '[dð]', 'ɡ': '[ɡɣ]', ' ': ' '}.get(c, c)
    return p

def marca_nombre(frase, nombre):
    """Encierra el nombre de la letra en ‹ › y le pone siempre su acento: espeak lo
    deja átono en «la te suena», y se perdería."""
    pat = patron_nombre(nombre)
    def pon(m):
        t = m.group(0).replace('ˈ', '')
        for i, c in enumerate(nombre):          # mismo sitio que en el nombre suelto
            if c == 'ˈ': t = t[:i] + 'ˈ' + t[i:]
        return '‹' + t + '›'
    frase = re.sub(r'(?<=la )' + pat + r'(?=[ .,:!?]|$)', pon, frase)
    frase = re.sub(r'(?:(?<=ko[nmŋ] )|(?<=tjˈene ))' + pat + r'(?=[.?!])', pon, frase)
    return re.sub(r'^' + pat + r'(?= ðe )', pon, frase)

def tipo(id):
    """Clase de locución, para los informes: nombre, toca, suena, p, de, comun..."""
    return 'p' if id.startswith('p_') else 'de' if id.startswith('de_') else id

def recetas(voz, pack, id, texto, ronda=0):
    """Tomas que se van a probar en esta ronda: lista de dicts {frases, largo, lento, pausa...}.
    Cada ronda cambia la semilla, así que siempre se puede pedir otra."""
    fr = espeak(voz, texto)
    r = []
    def pon(frases, largo=1.1, lento=1.0, pausa=1.0, tomas=1, **k):
        for n in range(tomas):
            r.append(dict(frases=[frases] if isinstance(frases, str) else frases, largo=largo, lento=lento,
                          pausa=pausa, toma=n + ronda, **k))
    if pack != 'comun':
        nombre = espeak(voz, nombre_letra(voz, pack) + '.')[0].rstrip('.')
    if id == 'nombre' or id.startswith('p_'):
        # Piper falla con textos de una sílaba: se dicen dentro de una frase y se recortan.
        f = fr[0].rstrip('.')
        largos = (1.25, 1.4) if id == 'nombre' else (1.25, 1.15)
        # en este orden: las primeras son las que más veces ganan
        ante = ['la lˈetɾa: ‖', 'ˈesta ˈes: ‖', 'mˈiɾa: ‖']
        ante += [f'ˈesta ˈes la {f}: ‖', f'{f}, {f}, ‖'] if id == 'nombre' else ['ˈeste ˈes ˈun dibˈuxo: ‖', f'{f}, {f}, ‖', '']
        for l in largos:
            for n, p in enumerate(ante):
                pon(p + f + '.', l, pausa=2.0)
                if n == 0: pon('mˈiɾa, ‖' + f + '!', l, pausa=2.0)
    elif id == 'suena' and pack in 'aeiou':
        intro = marca_nombre(espeak(voz, f'La {pack} suena así:')[0], nombre).strip()
        for i2 in variantes_pausa(intro, nombre):
            for vv in (f'«ˈ{pack}»', f'«ˈ{pack}ː»'):
                pon([i2, f'la lˈetɾa: ‖{vv}.'], 1.15, 1.3, 2.0, entre=0.30)
                pon(f'{i2} {vv}.', 1.15, 1.3, 1.5)
    elif id == 'suena':
        f = [marca_nombre(x, nombre) for x in fr]
        if pack == 'q': f = [re.sub(r': (.*)\.$', r': ‹\1›.', f[0]).replace('kon la ˈu', 'kon la ‹ˈu›')]
        elif pack not in 'hx': f = [re.sub(r': (.*)\.$', r': ‹\1›.', f[0])]
        for f2 in variantes_pausa(f, nombre):
            for l in (1.12, 1.18): pon(f2, l, 1.25, 1.8, tomas=2)
    elif pack == 'comun':
        for l in (1.06, 1.12): pon(fr, l, tomas=3)
    else:
        f = [marca_nombre(x, nombre) for x in fr]
        v = variantes_pausa(f, nombre)
        for f2 in v:
            for l in (1.08, 1.15): pon(f2, l, 1.3, tomas=4 // len(v))
    for n, x in enumerate(r):   # semilla fija por clip y toma: volver a grabar da lo mismo
        h = hashlib.md5(f'{voz}|{texto}|{ronda}|{n}'.encode()).digest()
        x['semilla'] = int.from_bytes(h[:4], 'little')
        x['ruido'], x['ruido_w'] = [(0.5, 0.35), (0.6, 0.5), (0.4, 0.2), (0.667, 0.6)][(n + ronda) % 4]
    return r

def variantes_pausa(f, nombre):
    """«la a» se funde en una sola vocal y «la i» suena «lai». Si el nombre empieza
    por vocal se prueba también con una pausa mínima: «la… i»."""
    una = isinstance(f, str)
    fs = [f] if una else f
    v = [f]
    if nombre.lstrip('ˈ')[0] in 'aeiou':
        con = [x.replace('la ‹', 'la· ‹', 1) for x in fs]
        if con != fs: v.append(con[0] if una else con)
    return v

_nombres = {}
def nombre_letra(voz, pack):
    if not _nombres:
        for x in json.loads(FRASES.read_text()):
            if x['id'] == 'nombre': _nombres[x['voz'], x['pack']] = x['texto'].rstrip('.')
    return _nombres[voz, pack]


# ───────────────────────── 2. Síntesis ─────────────────────────
class Voz:
    """Modelo de Piper retocado al cargar para poder decidir cuánto dura cada fonema
    y para que el azar entre desde fuera (mismo resultado con la misma semilla)."""
    CANALES, MAX_CUADROS = 192, 2600

    def __init__(self, nombre, carpeta):
        import numpy as np, onnx, onnxruntime as ort
        from onnx import helper, TensorProto as T
        self.np, self.v = np, VOCES[nombre]
        base = Path(carpeta) / (self.v['modelo'] + '.onnx')
        self.conf = json.loads(Path(str(base) + '.json').read_text())
        self.ids = self.conf['phoneme_id_map']
        self.grupos = {''.join(g) for g in self.conf.get('vowel_clusters', [])}
        m = onnx.load(str(base)); g = m.graph
        ceil = next(n for n in g.node if n.op_type == 'Ceil')
        azar = [n for n in g.node if n.op_type == 'RandomNormalLike']
        nuevos = []
        for n in g.node:
            if n is ceil:
                nuevos.append(helper.make_node('Mul', [n.input[0], 'dur_mult'], ['dur_retocada'], name='retoque_dur'))
                n.input[0] = 'dur_retocada'
            if n is azar[0]:
                nuevos.append(helper.make_node('Identity', ['azar_ritmo'], [n.output[0]], name='azar_ritmo_id')); continue
            if n is azar[1]:
                nuevos += [helper.make_node('Shape', [n.input[0]], ['z_forma'], name='z_forma'),
                           helper.make_node('Gather', ['z_forma', 'z_dos'], ['z_largo'], name='z_largo', axis=0),
                           helper.make_node('Slice', ['azar_voz', 'z_cero', 'z_largo', 'z_dos'], [n.output[0]], name='z_corte')]
                continue
            nuevos.append(n)
        del g.node[:]; g.node.extend(nuevos)
        g.initializer.extend([helper.make_tensor('z_dos', T.INT64, [1], [2]), helper.make_tensor('z_cero', T.INT64, [1], [0])])
        g.input.extend([helper.make_tensor_value_info('dur_mult', T.FLOAT, [1, 1, None]),
                        helper.make_tensor_value_info('azar_ritmo', T.FLOAT, [1, 2, None]),
                        helper.make_tensor_value_info('azar_voz', T.FLOAT, [1, self.CANALES, None])])
        g.output.append(helper.make_tensor_value_info(ceil.output[0], T.FLOAT, None))
        self.s = ort.InferenceSession(m.SerializeToString(), providers=['CPUExecutionProvider'])

    def fichas(self, frase, lento, pausa, vocal):
        """Cadena con marcas → [(fonema, multiplicador de duración)], índice del corte."""
        out, mult, corte, i = [], 1.0, None, 0
        while i < len(frase):
            c = frase[i]
            if frase[i:i + 2] in self.grupos: c = frase[i:i + 2]
            i += len(c)
            if c in '‹»›': mult = lento if c == '‹' else 1.0
            elif c == '«': mult = 0          # 0 = vocal que hay que llevar a `vocal` segundos
            elif c == '‖': corte = len(out)
            elif c == '·': out.append((',', 0.6))
            elif c in self.ids: out.append((c, pausa if c in ',:;' else mult))
            else: raise ValueError(f'fonema sin id: {c!r} en {frase!r}')
        return out, corte

    def frase(self, cadena, largo, lento, pausa, semilla, ruido, ruido_w, vocal=1.25, **_):
        """→ (audio, [(fonema, inicio, fin)] en muestras, índice de corte)."""
        np = self.np
        tono = self.v['tono']
        toks, corte = self.fichas(cadena, lento, pausa, vocal)
        ids, mult, dueno = [*self.ids['^'], *self.ids['_']], [1, 1], [-1, -1]
        for k, (c, x) in enumerate(toks):
            for id in (*self.ids[c], *self.ids['_']): ids.append(id); mult.append(x); dueno.append(k)
        ids += self.ids['$']; mult.append(1); dueno.append(len(toks))
        rng = np.random.default_rng(semilla)
        ritmo = rng.standard_normal((1, 2, len(ids)), np.float32)
        zeta = rng.standard_normal((1, self.CANALES, self.MAX_CUADROS), np.float32)
        def corre(mm):
            ent = {'input': np.array([ids], np.int64), 'input_lengths': np.array([len(ids)], np.int64),
                   'scales': np.array([ruido, largo * tono, ruido_w], np.float32),
                   'dur_mult': np.array([[mm]], np.float32), 'azar_ritmo': ritmo, 'azar_voz': zeta}
            if self.v['hablante'] is not None: ent['sid'] = np.array([self.v['hablante']], np.int64)
            a, d = self.s.run(None, ent)
            return a.squeeze(), d.squeeze()
        largas = [i for i, x in enumerate(mult) if x == 0]
        if largas:   # primera pasada para saber cuánto duraría; segunda, estirada
            _, d = corre([x or 1.0 for x in mult])
            falta = vocal * tono * SR / 256 / max(1, d[largas].sum())
            mult = [x or max(1.0, falta) for x in mult]
        a, d = corre(mult)
        fin = np.cumsum(d) * 256
        ini = fin - d * 256
        tramos = []
        for k, (c, _) in enumerate(toks):
            q = [i for i, w in enumerate(dueno) if w == k]
            tramos.append((c, int(ini[q[0]]), int(fin[q[-1]])))
        return a, tramos, corte

    def toma(self, r):
        """Receta → audio limpio a SR, ya cortado, recortado y con el tono subido."""
        np = self.np
        from scipy.signal import resample_poly
        trozos = []
        for n, f in enumerate(r['frases']):
            a, tramos, corte = self.frase(f, **{**r, 'semilla': r['semilla'] + n})
            if corte is not None: a = a[punto_de_corte(a, tramos, corte):]
            a = recorta(a, SR)
            if a is None: return None
            if n: trozos.append(np.zeros(int(SR * r.get('entre', 0.20) * self.v['tono'])))
            trozos.append(a / max(1e-6, np.abs(a).max()))
        a = np.concatenate(trozos)
        if self.v['tono'] != 1: a = resample_poly(a, 100, round(100 * self.v['tono']))
        return a.astype(np.float32)

def punto_de_corte(a, tramos, corte):
    """El instante más callado de la pausa que separa la portadora del trozo bueno."""
    import numpy as np
    j = corte - 1
    while j > 0 and tramos[j][0] in ' ,:;': j -= 1
    ini, fin = tramos[j][2] - 256, tramos[corte][1] + 256
    v = 110
    e = [float(np.square(a[i:i + v]).mean()) for i in range(ini, max(ini + 1, fin - v), v)]
    m = min(e)      # si hay muchos cuadros igual de callados, el último: más cerca del sonido
    k = max(i for i, x in enumerate(e) if x <= m * 2 + 1e-9)
    return ini + k * v

def envolvente(a, sr, ms=5):
    import numpy as np
    v = max(1, int(sr * ms / 1000)); n = len(a) // v
    return 10 * np.log10(np.square(a[:n * v].reshape(n, v)).mean(1) + 1e-12), v

def recorta(a, sr, antes=0.020, despues=0.080, umbral=-46, umbral_fin=-36):
    """Quita el silencio de los extremos y suaviza los bordes. Al final es más estricto:
    la voz suele acabar en un soplido que parece una «s»."""
    import numpy as np
    db, v = envolvente(a, sr)
    if len(db) < 8: return None
    vivo = db > db.max() + umbral
    vivo = vivo & (np.convolve(vivo, np.ones(3), 'same') >= 2)   # un chasquido suelto no cuenta
    q = np.flatnonzero(vivo)
    if len(q) == 0: return None
    ultimo = max(k for k in q if db[k] > db.max() + umbral_fin)
    i, j = q[0] * v - int(antes * sr), (ultimo + 1) * v + int(despues * sr)
    b = np.concatenate([np.zeros(max(0, -i)), a[max(0, i):min(len(a), j)], np.zeros(max(0, j - len(a)))]).astype(np.float32)
    fi, fo = int(0.008 * sr), int(0.070 * sr)
    b[:fi] *= np.linspace(0, 1, fi); b[-fo:] *= np.cos(np.linspace(0, np.pi / 2, fo))
    return b

# ───────────────────────── 3. Jueces ─────────────────────────
# Qué símbolos del reconocedor de fonemas cuentan como cada sonido del español.
OIDOS = {
    'a': 'a aː ɐ ɑ ɑː æ ä a. a.ː ʌ', 'e': 'e eː ɛ ɛː e̞ e:', 'i': 'i iː ɪ i. i.ː iːː ɨ i: ɪː', 'o': 'o oː ɔ ɔː o̞ ɒ o:', 'u': 'u uː ʊ u. u.ː u: ʊː ɯ',
    'j': 'j i ɪ ʝ iː', 'w': 'w u ʊ uː ʋ', 'b': 'b v β ʋ bʲ bː bʰ vʲ', 'd': 'd ð d[ ɖ dʲ dː d^ dʰ', 'ɡ': 'ɡ ɣ ɡʲ ɡː ɡʰ', 'k': 'k kʰ kː kʲ c q kh', 'p': 'p pʰ pː pʲ ph', 't': 't tʰ tː t̪ t[ th ʈ tʲ t^ t̪ː',
    'f': 'f fʲ pf', 's': 's ʂ s̪ sʲ s̪ː s^ z s.', 'θ': 'θ', 'x': 'x h χ ħ ç X xʲ ʕ', 'm': 'm mʲ', 'n': 'n ŋ nʲ n̩ ɴ ɳ N', 'ŋ': 'n ŋ m ɴ N', 'ɲ': 'ɲ nʲ nʲʲ', 'l': 'l ɭ lː ɫ ɭʲ l̩ ɬ',
    'ʎ': 'ʎ ʝ j ʒ dʒ ɟ ɟː dʑ ɭʲ', 'ʝ': 'ʝ j dʒ ʒ ʎ ɟ ɟː dʑ dʲ ʑ', 'r': 'r ʁ rʲ ɹ r. r̩ ɾ', 'ɾ': 'ɾ r ɹ ʁ ɽ', 'tʃ': 'tʃ tʃʲ tʃː tɕ ʃ tS tʃʰ tɕʲ', 'ʃ': 'ʃ tʃ ʂ ɕ',
    'ai': 'aɪ ai aɨ', 'ei': 'eɪ ei', 'oi': 'ɔɪ oɪ', 'au': 'aʊ au', 'ou': 'oʊ əʊ ou', 'ts': 'ts tsː',
}
for _a, _b in (('ð', 'd'), ('β', 'b'), ('ɣ', 'ɡ'), ('ɪ', 'j'), ('ʊ', 'w'), ('ɛ', 'e')): OIDOS[_a] = OIDOS[_b]
DIPTONGOS = {('a', 'i'): 'ai', ('a', 'j'): 'ai', ('a', 'ɪ'): 'ai', ('e', 'i'): 'ei', ('e', 'ɪ'): 'ei', ('o', 'i'): 'oi', ('o', 'ɪ'): 'oi', ('a', 'u'): 'au', ('a', 'ʊ'): 'au', ('o', 'u'): 'ou'}

def sonidos(frases):
    """Cadena de fonemas con marcas → lista de sonidos que se tienen que oír."""
    s = ' '.join(f.split('‖')[-1] for f in frases)
    s = re.sub(r'[^a-zʝʎɲŋθðβɣɾɪʊɛʃɡ]', '', s)
    return re.findall('tʃ|ts|.', s)

class Jueces:
    """Dos reconocedores CTC (uno de fonemas, uno de letras en español). No adivinan
    palabras por contexto, así que notan una vocal mal dicha. Nota 0 = clavado;
    cada -1 es, más o menos, un sonido de cada veinte que no se oye como debe."""
    def __init__(self):
        import torch
        from transformers import Wav2Vec2ForCTC
        from huggingface_hub import hf_hub_download
        self.t = torch
        self.m, self.voc = {}, {}
        for k, repo in (('fon', 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'), ('let', 'jonatasgrosman/wav2vec2-large-xlsr-53-spanish')):
            m = Wav2Vec2ForCTC.from_pretrained(repo).eval()
            self.m[k] = torch.ao.quantization.quantize_dynamic(m, {torch.nn.Linear}, dtype=torch.qint8) if RAPIDO else m
            self.voc[k] = json.loads(Path(hf_hub_download(repo, 'vocab.json')).read_text())
        self.inv = {k: {i: s for s, i in v.items()} for k, v in self.voc.items()}

    def probs(self, k, a16):
        import numpy as np
        a = np.concatenate([np.zeros(5000), a16, np.zeros(5000)]).astype(np.float32)
        a = (a - a.mean()) / (a.std() + 1e-7)
        with self.t.no_grad():
            return self.m[k](self.t.from_numpy(a.astype(np.float32))[None]).logits[0].softmax(-1).numpy()

    def oye(self, k, P):
        o, q = [], None
        for x in P.argmax(1):
            if x != q and x not in (0, 1, 2): o.append(self.inv[k][int(x)])
            q = x
        return (' ' if k == 'fon' else '').join(o).replace('|', ' ')

    def fonemas(self, a16, espera):
        P = self.probs('fon', a16); voc = self.voc['fon']
        col = {c: P[:, [voc[s] for s in v.split() if s in voc]].sum(1) for c, v in OIDOS.items()}
        import numpy as np
        nulo = P[:, voc['<pad>']]
        mejor = np.log(np.maximum.reduce([nulo, P.max(1), *col.values()]) + 1e-9).sum()
        vs = {tuple(espera)}
        junta, i = [], 0
        while i < len(espera):
            d = DIPTONGOS.get(tuple(espera[i:i + 2]))
            junta.append(d or espera[i]); i += 2 if d else 1
        vs.add(tuple(junta))
        for v in list(vs): vs.add(tuple(c for n, c in enumerate(v) if n == 0 or c != v[n - 1]))
        for v in list(vs): vs.add(tuple(x for c in v for x in (['t', 's'] if c == 'ts' else [c])))
        s = max(ctc(np.stack([col[c] for c in v], 1), v, nulo) for v in vs)
        return min(0.0, (s - mejor) / max(3, len(espera))), self.oye('fon', P)

    def letras(self, a16, texto, nombre=None, letra=None):
        """`nombre` y `letra` («eme», «m»): el reconocedor a veces escribe «la m»."""
        import numpy as np
        P = self.probs('let', a16); voc = self.voc['let']
        textos = [normaliza(texto, acentos=True)]
        if nombre: textos.append(re.sub(rf'\b{nombre}\b', letra, textos[0]))
        return max(self._letras(P, voc, t) for t in textos), self.oye('let', P)

    def _letras(self, P, voc, texto):
        import numpy as np
        nulo = P[:, 0] + P[:, voc['|']]
        t = [c for c in texto if c in voc and c not in "|'-"]
        mejor = np.log(np.maximum(nulo, P[:, 5:].max(1)) + 1e-9).sum()
        # el oído no distingue b/v, ni h muda, ni y/ll, ni acentos: se suman
        igual = {'b': 'bv', 'v': 'bv', 'á': 'aá', 'é': 'eé', 'í': 'ií', 'ó': 'oó', 'ú': 'uú', 'a': 'aá', 'e': 'eé', 'i': 'iíy', 'o': 'oó', 'u': 'uúw', 'y': 'yil', 'l': 'ly', 'k': 'kcq', 'c': 'ckqsz', 'z': 'zsc', 's': 'szc', 'g': 'gj', 'j': 'jg', 'w': 'wu', 'x': 'xsc', 'q': 'qkc'}
        t = [c for c in t if c != 'h'] or t
        v = tuple(t)
        s = -1e9
        for w in {v, tuple(c for n, c in enumerate(v) if n == 0 or c != v[n - 1]), tuple(''.join(v).replace('qu', 'k')), tuple(''.join(v).replace('x', 'cs'))}:
            s = max(s, ctc(np.stack([P[:, [voc[x] for x in igual.get(c, c)]].sum(1) for c in w], 1), w, nulo))
        return min(0.0, (s - mejor) / max(3, len(t)))

def ctc(E, clave, nulo):
    """log P(secuencia) con el algoritmo hacia delante de CTC. E: [cuadros, sonidos]."""
    import numpy as np
    T, S = E.shape
    ap = np.zeros(2 * S + 1); ap[0] = 1; lp = 0.0
    salta = np.array([n > 0 and clave[n] != clave[n - 1] for n in range(S)])
    for t in range(T):
        n = np.zeros_like(ap)
        n[0::2] = ap[0::2]; n[2::2] += ap[1::2]
        n[1::2] = ap[1::2] + ap[0:-1:2]
        n[3::2] += np.where(salta[1:], ap[1:-2:2], 0)
        n[0::2] *= nulo[t]; n[1::2] *= E[t]
        z = n.sum() + 1e-300; lp += np.log(z); ap = n / z
    return lp + np.log(ap[-1] + ap[-2] + 1e-300)

def normaliza(s, acentos=False):
    s = s.lower().replace('ñ', '\x01')
    if not acentos: s = ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
    s = s.replace('\x01', 'ñ')
    return ' '.join(re.sub(r'[^a-z0-9ñáéíóúü ]', ' ', s).split())

RAPIDO = os.environ.get('VOCES_RAPIDO', '1') == '1'


# ───────────────────────── 4. Elegir la mejor toma ─────────────────────────
LETRA = {'nn': 'ñ'}
def corto(id): return id == 'nombre' or id.startswith('p_')

def gracia(a, texto):
    """Desempate entre tomas igual de claras: voz limpia y con melodía, no plana.
    En las preguntas de sí o no, que el tono suba al final."""
    import numpy as np, parselmouth
    s = parselmouth.Sound(a.astype(np.float64), SR)
    f = s.to_pitch(0.01, 100, 550).selected_array['frequency']
    v = f[f > 0]
    if len(v) < 5: return -0.5, dict(tono=0, melodia=0, hnr=0, subida=0)
    h = s.to_harmonicity().values; h = h[h > 0]
    st = 12 * np.log2(v / np.median(v))
    m = dict(tono=round(float(np.median(v))), melodia=round(float(st.std()), 2), hnr=round(float(h.mean()) if len(h) else 0, 1),
             subida=round(float(np.median(st[-6:]) - np.median(st[-28:-14])) if len(st) > 30 else 0, 1))
    g = 0.05 * min(m['melodia'], 4) + 0.012 * m['hnr']
    if re.search(r'¿(Me|Jugamos)[^?]*\?$', texto): g += 0.06 * max(-4, min(6, m['subida']))
    return g, m

def nota(j, a, r, x):
    """Todo lo que se mide de una toma."""
    from scipy.signal import resample_poly
    a16 = resample_poly(a, 320, 441)
    nom = nombre_letra(x['voz'], x['pack']).lower() if x['pack'] != 'comun' else None
    esp = sonidos(r['frases'])
    if x['id'] == 'suena' and x['pack'] in 'aeiou': texto = f"la {x['pack']} suena así {x['pack']}"
    elif x['id'] == 'mundo3': texto = x['texto'].replace('¡Brrr, ', '¡Br, ')
    else: texto = x['texto']
    f, of = j.fonemas(a16, esp)
    # el segundo juez solo decide las dudosas: si cada sonido salió clavado, o ya suena mal, sobra
    l, ol = (0.0, '=') if f > -0.05 else (-2.0, '') if f < -0.6 else j.letras(a16, texto, nom, LETRA.get(x['pack'], x['pack']))
    dur = len(a) / SR
    n = max(f, -4) + max(l, -4)
    if corto(x['id']):
        db, _ = envolvente(a, SR, 10)
        calla = max([len(t) for t in re.findall('1+', ''.join('1' if d < db.max() - 42 else '0' for d in db[4:-9]))] or [0])
        if calla > 14: n -= 1                                  # hueco en medio de la palabra
        if not 0.30 <= dur <= (1.45 if len(esp) > 5 else 1.0): n -= 1
    return n, dict(fon=round(f, 2), let=round(l, 2), oido_fon=of, oido_let=ol, dur=round(dur, 2))

def graba_una(x, voz, j, carpeta, extra=0):
    """Prueba tomas hasta tener dos muy claras (se queda la más viva de las dos) y guarda
    las 5 mejores. Con --rondas insiste más en las difíciles."""
    import soundfile as sf
    d = Path(carpeta) / 'tomas' / x['voz'] / x['pack']; d.mkdir(parents=True, exist_ok=True)
    rondas = 2 + extra
    todas = []
    for ronda in range(rondas):
        for r in recetas(x['voz'], x['pack'], x['id'], x['texto'], ronda):
            a = voz.toma(r)
            if a is None: continue
            n, m = nota(j, a, r, x)
            todas.append((n, m, r, a))
            if sum(t[0] > -0.12 for t in todas) >= 2: break
        if sum(t[0] > -0.25 for t in todas) >= 2: break
    mejor = max(t[0] for t in todas)
    buenas = []
    for n, m, r, a in sorted(todas, key=lambda t: -t[0])[:12]:
        g, mm = gracia(a, x['texto'])
        buenas.append((n + (g if n > mejor - 0.25 else g - 1), {**m, **mm, 'nota': round(n, 2), 'frases': r['frases'], 'largo': r['largo']}, a))
    buenas.sort(key=lambda t: -t[0])
    for k, (_, m, a) in enumerate(buenas[:5]): sf.write(d / f"{x['id']}.{k}.wav", a, SR, subtype='FLOAT')
    ficha = dict(texto=x['texto'], probadas=len(todas), elegida=0, tomas=[m for _, m, _ in buenas[:5]])
    (d / f"{x['id']}.json").write_text(json.dumps(ficha, ensure_ascii=False, indent=1))
    return x, ficha

_obrero = {}
def _prepara(modelos):
    import warnings; warnings.filterwarnings('ignore')
    import torch; torch.set_num_threads(1)
    from transformers.utils import logging; logging.set_verbosity_error(); logging.disable_progress_bar()
    _obrero.update(j=Jueces(), v={}, modelos=modelos)

def _trabaja(args):
    x, carpeta, extra = args
    if x['voz'] not in _obrero['v']: _obrero['v'][x['voz']] = Voz(x['voz'], _obrero['modelos'])
    return graba_una(x, _obrero['v'][x['voz']], _obrero['j'], carpeta, extra)

def lista(solo=None, voces=None):
    t = json.loads(FRASES.read_text())
    return [x for x in t if (not voces or x['voz'] in voces) and (not solo or re.search(solo, f"{x['voz']}/{x['pack']}/{x['id']}"))]

def hecha(o, x):
    """Ya grabada y con el mismo texto."""
    f = Path(o.trabajo) / 'tomas' / x['voz'] / x['pack'] / f"{x['id']}.json"
    return f.exists() and json.loads(f.read_text())['texto'] == x['texto']

def graba(o):
    from concurrent.futures import ProcessPoolExecutor, as_completed
    import multiprocessing as mp, time
    t = [x for x in lista(o.solo, o.voz) if o.otra_vez or not hecha(o, x)]
    t0 = time.time()
    with ProcessPoolExecutor(o.procesos, mp.get_context('spawn'), _prepara, (o.modelos,)) as ex:
        for n, f in enumerate(as_completed([ex.submit(_trabaja, (x, o.trabajo, o.rondas)) for x in t]), 1):
            x, fi = f.result(); m = fi['tomas'][0]
            print(f"{n}/{len(t)} {time.time() - t0:.0f}s {x['voz']}/{x['pack']}/{x['id']} {m['nota']} ({fi['probadas']}) {m['dur']}s [{m['oido_fon']}] [{m['oido_let'].strip()}] {x['texto']}", flush=True)


# ───────────────────────── 5. Volumen, MP3 y paquetes ─────────────────────────
def sonoridad(a):
    """LUFS integrados. Los clips cortos se repiten: la norma necesita al menos 0,4 s."""
    import numpy as np, pyloudnorm
    n = max(1, int(np.ceil(3 * SR / len(a))))
    return pyloudnorm.Meter(SR).integrated_loudness(np.tile(a, n).astype(np.float64))

def pico(a):
    import numpy as np
    from scipy.signal import resample_poly
    return 20 * np.log10(np.abs(resample_poly(a, 4, 1)).max() + 1e-9)

def limita(a, techo_db):
    """Limitador suave: baja solo alrededor de los picos, con 5 ms de anticipación."""
    import numpy as np
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    from scipy.signal import resample_poly
    techo = 10 ** (techo_db / 20)
    p = np.abs(resample_poly(a, 4, 1)); p = p[:len(p) // 4 * 4].reshape(-1, 4).max(1)[:len(a)]
    g = np.minimum(1, techo / np.maximum(p, 1e-9))
    v = int(0.006 * SR) | 1
    return a * uniform_filter1d(minimum_filter1d(g, v * 2 + 1), v)

def acaba(a):
    """Quita el retumbe, da una pizca de brillo y deja el volumen en LUFS sin pasar de PICO_DB."""
    import numpy as np
    from scipy.signal import butter, sosfiltfilt
    a = sosfiltfilt(butter(2, 75, 'highpass', fs=SR, output='sos'), np.concatenate([np.zeros(2000), a, np.zeros(2000)]))[2000:-2000]
    for _ in range(4):
        a = a * 10 ** ((LUFS - sonoridad(a)) / 20)
        a = limita(a, PICO_DB - 0.7)       # margen para lo que añade el MP3
    return a.astype(np.float32)

def mp3(a):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k',
                           '-ar', str(SR), '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=a.tobytes(), capture_output=True, check=True).stdout

def descodifica(b, sr=SR):
    import numpy as np
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'],
                                        input=b, capture_output=True, check=True).stdout, np.float32)

def empaqueta(o):
    import soundfile as sf
    from concurrent.futures import ThreadPoolExecutor
    grupos = {}
    for x in lista():       # una letra a medias no se empaqueta; en «comun» vale lo que haya
        grupos.setdefault((x['voz'], x['pack']), []).append(x['id'] if hecha(o, x) else None)
    grupos = {k: [i for i in v if i] for k, v in grupos.items() if any(v) and (None not in v or k[1] == 'comun')}
    def uno(vp, id):
        d = Path(o.trabajo) / 'tomas' / vp[0] / vp[1]
        k = json.loads((d / f'{id}.json').read_text())['elegida']
        return id, base64.b64encode(mp3(acaba(sf.read(d / f'{id}.{k}.wav', dtype='float32')[0]))).decode()
    with ThreadPoolExecutor(o.procesos) as ex:
        for vp, ids in grupos.items():
            clave = '/'.join(vp)
            datos = dict(ex.map(lambda i: uno(vp, i), ids))
            f = AUDIO / vp[0] / (vp[1] + '.js'); f.parent.mkdir(parents=True, exist_ok=True)
            cuerpo = ',\n'.join(f'"{i}":"{b}"' for i, b in datos.items())
            f.write_text('globalThis.J=globalThis.J||{};J.audio=J.audio||{};\n/* Generado con tools/voces.py. Voz y licencia: audio/CREDITOS.md */\n'
                         f'J.audio["{clave}"]={{\n{cuerpo}\n}};\n')
            print(clave, len(ids), 'clips', f.stat().st_size // 1024, 'KB', flush=True)

def lee_paquetes():
    """Lo que hay de verdad en audio/: {(voz, pack, id): bytes}."""
    todo = {}
    for f in sorted(AUDIO.glob('*/*.js')):
        if f.stem in ('comun0', 'nombres'): continue  # trozos de los demás: tools/parte-voces.mjs
        m = re.search(r'J\.audio\["([^"]+)"\]=(\{.*\});', f.read_text(), re.S)
        if not m: raise SystemExit(f'{f} no tiene la forma esperada')
        voz, pack = m[1].split('/')
        if (voz, pack) != (f.parent.name, f.stem): raise SystemExit(f'{f}: la clave {m[1]} no coincide con el archivo')
        for id, b in json.loads(m[2]).items(): todo[voz, pack, id] = base64.b64decode(b, validate=True)
    return todo

def comprueba(o):
    """Que estén todos los ids de frases.json en cada acento que haya en audio/, y que cada clip suene."""
    from concurrent.futures import ThreadPoolExecutor
    hay = lee_paquetes(); quiero = {(x['voz'], x['pack'], x['id']) for x in lista(None, o.voz or {k[0] for k in hay})}
    falta, sobra = quiero - set(hay), set(hay) - quiero
    print(f'{len(quiero)} locuciones pedidas, {len(hay)} en audio/. Faltan {len(falta)}, sobran {len(sobra)}', *sorted(falta)[:20])
    def mide(k):
        a = descodifica(hay[k]); return k, len(a) / SR, sonoridad(a), pico(a)
    with ThreadPoolExecutor(o.procesos) as ex: M = list(ex.map(mide, sorted(hay)))
    malos = [m for m in M if m[1] < 0.25 or abs(m[2] - LUFS) > 1.5 or m[3] > -1.0]
    for z in VOCES:
        Z = [m for m in M if m[0][0] == z]
        if not Z: continue
        kb = sum(f.stat().st_size for f in (AUDIO / z).glob('*.js')) / 1024
        lu, pi = [m[2] for m in Z], [m[3] for m in Z]
        print(f'{z}: {len(Z)} clips, {sum(m[1] for m in Z) / 60:.1f} min, {kb:.0f} KB en total; LUFS {min(lu):.1f} a {max(lu):.1f}; pico máximo {max(pi):.1f} dBTP')
        print('   más largos:', ', '.join(f"{m[0][1]}/{m[0][2]} {m[1]:.1f}s" for m in sorted(Z, key=lambda m: -m[1])[:6]))
    for m in malos: print('  revisar', '/'.join(m[0]), f'{m[1]:.2f}s {m[2]:.1f} LUFS {m[3]:.1f} dBTP')
    if falta or sobra: raise SystemExit(1)
    print('Todo en su sitio.')


# ───────────────────────── 6. Whisper escucha el resultado ─────────────────────────
NUMEROS = {'1': 'uno', '2': 'dos', '3': 'tres', '5': 'cinco'}
# Letras y sílabas se escriben de muchas formas que suenan igual; todo se lleva a una.
def suena_igual(s, voz):
    s = normaliza(s)
    s = ' '.join(NUMEROS.get(p, p) for p in s.split())
    for a, b in (('qu', 'k'), ('ch', '1'), ('ll', 'y'), ('ñ', '2'), ('ph', 'f'), ('sh', '1')): s = s.replace(a, b)
    s = re.sub(r'c(?=[ei])', 'z', s); s = re.sub(r'g(?=[ei])', 'j', s)
    s = s.replace('gu', 'g') if re.search('gu[ei]', s) else s
    s = s.replace('c', 'k').replace('v', 'b').replace('h', '').replace('x', 'ks').replace('w', 'u')
    if voz == 'mx': s = s.replace('z', 's')
    s = re.sub(r'y\b', 'i', s)
    return re.sub(r'(.)\1+', r'\1', s.replace(' ', ''))

def nombres_oidos(voz, pack):
    """Formas en que Whisper escribe el nombre de una letra."""
    n = nombre_letra(voz, pack).lower(); l = LETRA.get(pack, pack)
    return {n, l} | {'w': {'doble u', 'uve doble', 'w', 'doble v', 'v doble'}, 'v': {'uve', 'v', 'ube'}, 'c': {'ce', 'se', 'c'} if voz == 'mx' else {'ce', 'c'},
                     'h': {'hache', 'h', 'ache'}, 'y': {'ye', 'y', 'ya'} - {'ya'}, 'i': {'i', 'y'}}.get(pack, set())

def acierta(x, oido):
    voz, o = x['voz'], suena_igual(oido, x['voz'])
    if o == suena_igual(x['texto'], voz): return True
    if x['pack'] == 'comun': return False
    n = nombre_letra(voz, x['pack']).lower()
    base = normaliza(x['texto'], acentos=True)
    if x['id'] == 'suena' and x['pack'] in 'aeiou': base = f"la {n} suena así {x['pack']}"
    return any(o == suena_igual(re.sub(rf'\b{n}\b', v, base), voz) for v in nombres_oidos(voz, x['pack']))

def parecido(x, oido):
    import difflib
    return difflib.SequenceMatcher(None, suena_igual(x['texto'], x['voz']), suena_igual(oido, x['voz'])).ratio()

def verifica(o):
    """Transcribe los MP3 finales. Guarda trabajo/whisper-<modelo>.json y resume por tipo."""
    import time
    from faster_whisper import WhisperModel
    from concurrent.futures import ThreadPoolExecutor
    w = WhisperModel(o.whisper, device='cpu', compute_type='int8', cpu_threads=1, num_workers=o.procesos)
    hay = lee_paquetes(); fich = Path(o.trabajo) / f"whisper-{o.whisper.split('/')[-1]}.json"
    ya = json.loads(fich.read_text()) if fich.exists() else {}
    T = [x for x in lista(o.solo, o.voz) if (x['voz'], x['pack'], x['id']) in hay]
    def uno(x):
        import numpy as np
        b = hay[x['voz'], x['pack'], x['id']]; h = hashlib.md5(b).hexdigest(); k = f"{x['voz']}/{x['pack']}/{x['id']}"
        if ya.get(k, {}).get('md5') == h: return k, ya[k]
        a = np.concatenate([np.zeros(6000, np.float32), descodifica(b, 16000), np.zeros(6000, np.float32)])
        s, _ = w.transcribe(a, language='es', beam_size=5, temperature=0, condition_on_previous_text=False, without_timestamps=True)
        return k, dict(md5=h, oido=' '.join(t.text.strip() for t in s))
    t0 = time.time()
    with ThreadPoolExecutor(o.procesos) as ex:
        for n, (k, r) in enumerate(ex.map(uno, T), 1):
            ya[k] = r
            if n % 100 == 0: fich.write_text(json.dumps(ya, ensure_ascii=False, indent=0)); print(n, f'{time.time() - t0:.0f}s', flush=True)
    fich.write_text(json.dumps(ya, ensure_ascii=False, indent=0))
    resume(T, ya)

def resume(T, ya):
    cuenta, fallos = {}, []
    for x in T:
        r = ya[f"{x['voz']}/{x['pack']}/{x['id']}"]['oido']; ok = acierta(x, r)
        c = cuenta.setdefault((x['voz'], tipo(x['id']) if x['pack'] != 'comun' else 'comun'), [0, 0, 0.0]); c[0] += ok; c[1] += 1; c[2] += 1 if ok else parecido(x, r)
        if not ok: fallos.append((x, r))
    for (v, t), (a, b, p) in sorted(cuenta.items()): print(f'{v} {t:9} {a:3}/{b:<3} exactas {100 * a / b:5.1f}%  parecido medio {100 * p / b:5.1f}%')
    for x, r in fallos: print('  ', f"{x['voz']}/{x['pack']}/{x['id']}", '|', x['texto'], '|', r)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('que', choices=['todo', 'graba', 'empaqueta', 'verifica', 'comprueba'])
    p.add_argument('--modelos', default='modelos', help='carpeta con los .onnx de Piper')
    p.add_argument('--trabajo', default='trabajo-voces', help='carpeta para las tomas intermedias (fuera del repositorio)')
    p.add_argument('--voz', nargs='*', choices=list(VOCES))
    p.add_argument('--solo', help='expresión regular sobre voz/pack/id')
    p.add_argument('--otra-vez', action='store_true', help='repite aunque ya haya tomas')
    p.add_argument('--rondas', type=int, default=0, help='rondas de tomas de más')
    p.add_argument('--procesos', type=int, default=os.cpu_count())
    p.add_argument('--whisper', default='small')
    o = p.parse_args()
    for paso in (['graba', 'empaqueta', 'verifica', 'comprueba'] if o.que == 'todo' else [o.que]): globals()[paso](o)
