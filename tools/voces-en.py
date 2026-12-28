#!/usr/bin/env python3
"""Graba las locuciones de la versión en inglés de EE. UU. con Kokoro v1.0 (voz neuronal, sin conexión).

Lee tools/frases-en.json y escribe audio/en/<pack>.js, con la misma forma que los paquetes en español:
  J.audio["en/m"] = { "nombre": "...", ... };   (MP3 en base64)

Cómo trabaja, para cada locución:
  1. Escribe sus fonemas a mano: diccionario del modelo + las correcciones de DICC. Nada se deja a la
     suerte: «Rapi» es siempre RAH-pee y cada letra lleva su nombre.
  2. Sintetiza varias tomas (ritmo, mezcla de voces, puntuación, guiones de «decir»), siempre detrás de otra palabra, que se corta
     («wow! ‖ bear! ¦ wow!»): en frío a esta voz le sale una vocal delante. La melodía se le pone aparte (Kokoro.alegre).
  3. Las puntúan un reconocedor de fonemas (Allosaurus) y dos Whisper; además, ritmo, melodía y ruidos.
  4. El acabado y el volumen son los de tools/voces.py: las dos versiones suenan igual de fuerte.
Los «suena» van aparte (SUENA): los sonidos sueltos se montan pieza a pieza y cada uno se mide.

Instalar (Python 3.10 o más, y ffmpeg en el sistema):
  pip install onnx onnxruntime sherpa-onnx soundfile scipy pyloudnorm praat-parselmouth allosaurus torch
  En --modelos: kokoro-multi-lang-v1_0, sherpa-onnx-whisper-small.en y sherpa-onnx-whisper-tiny.en
  (github.com/k2-fsa/sherpa-onnx/releases) y allosaurus/uni2005 (github.com/xinjli/allosaurus/releases)
Usar:
  python tools/voces-en.py graba --modelos DIR --trabajo DIR            # lo que falte; se puede cortar y seguir
  python tools/voces-en.py graba --solo '^m/' --otra-vez --rondas 1     # repetir algunas con más tomas
  (para quedarse con otra toma, cambiar «elegida» en DIR/tomas/en/<pack>/<id>.json)
  python tools/voces-en.py empaqueta --trabajo DIR                      # escribe audio/en/*.js; después, node tools/parte-voces.mjs
  python tools/voces-en.py verifica                                     # Whisper escucha lo empaquetado
  python tools/voces-en.py comprueba                                    # que no falte nada, volumen y duración
"""
import argparse, base64, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import voces as V

RAIZ = Path(__file__).resolve().parent.parent
FRASES = RAIZ / 'tools' / 'frases-en.json'
SR = V.SR = 24000                      # el del modelo; así nada se remuestrea de más
HILOS = int(os.environ.get('VOCES_HILOS', '2'))

# ───────────────────────── 1. Del texto a los fonemas ─────────────────────────
# Alfabeto de Kokoro: A=ei  I=ai  O=ou  W=au  Y=oi  ʤ  ʧ  ᵊ=schwa mínima  ɾ=la t/d floja de «letter».
NOMBRES = dict(a='ˈA', b='bˈi', c='sˈi', d='dˈi', e='ˈi', f='ˈɛf', g='ʤˈi', h='ˈAʧ', i='ˈI', j='ʤˈA', k='kˈA', l='ˈɛl', m='ˈɛm',
               n='ˈɛn', o='ˈO', p='pˈi', q='kjˈu', r='ˈɑɹ', s='ˈɛs', t='tˈi', u='jˈu', v='vˈi', w='dˈʌbəljˌu', x='ˈɛks', y='wˈI', z='zˈi')
DICC = {   # lo que falta en el diccionario del modelo, o conviene decir mejor a un niño que aprende
    'rapi': 'ɹˈɑpi', 'borrón': 'bɔɹˈOn', 'abby': 'ˈæbi', 'achoo': 'ɑʧˈu', 'i’m': 'ˌIm', 'brrr': 'bɹˈɜɹː', 'dinos': 'dˈInOz', 'donut': 'dˈOnˌʌt',
    'dress-up': 'dɹˈɛsˌʌp', 'eddie': 'ˈɛdi', 'engines': 'ˈɛnʤᵊnz', 'hee': 'hˈi', 'hmm': 'hˈmm', 'lottie': 'lˈɑɾi', 'splish': 'splˈɪʃ', 'swallowed': 'swˈɑlOd',
    'that’s': 'ðˈæts', 't-rex': 'tˈiɹˌɛks', 'upsy': 'ˈʌpsi', 'willa': 'wˈɪlə', 'yumi': 'jˈumi', 'uh-oh': 'ˈʌ ˈO', 'catch': 'kˈæʧ', 'iguana': 'ɪɡwˈɑnə',
    'a': 'ɐ', 'an': 'ən', 'to': 'tə', 'and': 'ænd', 'says': 'sˌɛz', 'rabbit': 'ɹˈæbɪt', 'rocket': 'ɹˈɑkɪt', 'finish': 'fˈɪnɪʃ', 'made': 'mˈAd', 'go': 'ɡˈO', 'on': 'ɔn',
    'not': 'nˈɑt', 'up': 'ˈʌp', 'down': 'dˈWn', 'put': 'pˈʊt', 'so': 'sˈO', 'can’t': 'kˈænt', 'can': 'kæn', 'let’s': 'lˈɛts', 'wake-up': 'wˈAkˌʌp', 'yo-yo': 'jˈOjˌO',
    'what': 'wˈʌt', 'which': 'wˈɪʧ', 'this': 'ðɪs', 'that': 'ðˈæt', 'you’re': 'jʊɹ', 'it’s': 'ɪts', 'is': 'ɪz', 'close': 'klˈOs', 'read': 'ɹˈid', 'will': 'wˈɪl', 'get': 'ɡˈɛt', 'got': 'ɡˈɑt',
}
VOCAL = 'aAeiIoOuWYæɑɐɔəɛɜɪʊʌᵊᵻ'
_lex = {}
def lexico(modelos):
    if not _lex:
        for l in open(Path(modelos) / 'kokoro-multi-lang-v1_0' / 'lexicon-us-en.txt', encoding='utf8'):
            p = l.split()
            if len(p) > 1 and p[0] not in _lex: _lex[p[0]] = ''.join(p[1:])
    return _lex

def fonemas(texto, pack, modelos):
    """Frase → cadena de fonemas con su puntuación. Una mayúscula suelta es el nombre de la letra
    (menos en «comun», donde «A» y «I» son palabras). [entre corchetes]: fonemas ya escritos."""
    L = lexico(modelos); sal = []; ult = 0
    for m in re.finditer(r"\[[^\]]*\]|[A-Za-zóáé]+(?:[’'-][A-Za-zóáé]+)*", texto):
        sal.append(texto[ult:m.start()]); ult = m.end(); w = m[0]; b = w.lower().replace("'", '’')
        if w[0] == '[': p = w[1:-1]
        elif len(w) == 1 and w.isupper() and (pack != 'comun' or w not in 'AI'): p = NOMBRES[b]
        elif w == 'I': p = 'ˌI'
        else: p = DICC.get(b) or L.get(b.replace('’', "'"))
        if not p: raise ValueError(f'sin fonemas: {w!r} en {texto!r}')
        sal.append((b, p))
    sal.append(texto[ult:]); r = ''
    for n, x in enumerate(sal):
        if isinstance(x, str): r += x; continue
        w, p = x; sig = next((y[1] for y in sal[n + 1:] if isinstance(y, tuple)), '').lstrip('ˈˌ')[:1]
        pega = n + 1 < len(sal) and sal[n + 1] == ' '
        if w == 'the': p = 'ði' if pega and sig in VOCAL else 'ðə'
        if w == 'to' and not pega: p = 'tˈu'
        r += p
    return re.sub(r'\s+', ' ', r).strip()

# ───────────────────────── 2. Síntesis ─────────────────────────
ORDEN = 'af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky'.split()   # orden de voices.bin
class Kokoro:
    """El modelo, con tres mandos de más: duración de cada fonema y la curva de tono.
    Y con dos salidas de más: cuánto dura cada fonema (para cortar) y el tono que ha pensado."""
    CUADRO = 600                       # muestras por unidad de duración
    ADELANTO = 2160                    # el sonido sale unos 90 ms antes de lo que dicen las duraciones (medido con eses)
    def __init__(self, modelos, trabajo):
        import onnxruntime as ort
        d = Path(modelos) / 'kokoro-multi-lang-v1_0'; f = Path(trabajo) / 'kokoro-mando.onnx'
        if not f.exists() or not f.with_name('kokoro-melodia.onnx').exists(): self.pon_mandos(d / 'model.onnx', f)
        o = ort.SessionOptions(); o.intra_op_num_threads = HILOS
        self.s, self.st = (ort.InferenceSession(str(x), o, providers=['CPUExecutionProvider']) for x in (f, f.with_name('kokoro-melodia.onnx')))
        self.voces = np.fromfile(d / 'voices.bin', np.float32).reshape(-1, 510, 256)
        self.ids = {}; self.trozos = {}
        for l in open(d / 'tokens.txt', encoding='utf8'):
            c, i = l.rstrip('\n').rsplit(' ', 1); self.ids[c] = int(i)

    @staticmethod
    def pon_mandos(orig, dest):
        import onnx
        from onnx import helper, TensorProto as T
        m = onnx.load(str(orig)); g = m.graph; nn = []
        for n in g.node:
            if n.name == '/Round':
                nn.append(helper.make_node('Mul', [n.input[0], 'dur_mult'], ['dur_retocada'], name='retoque_dur')); n.input[0] = 'dur_retocada'
            nn.append(n)
            if n.name == '/If':          # la curva de tono, en Hz, dos valores por unidad de duración
                f0 = n.output[0]; n.output[0] = 'f0_modelo'
                nn += [helper.make_node('Mul', ['f0_modelo', 'f0_mul'], ['f0_x'], name='retoque_f0x'), helper.make_node('Add', ['f0_x', 'f0_mas'], [f0], name='retoque_f0m')]
        del g.node[:]; g.node.extend(nn)
        g.input.extend([helper.make_tensor_value_info(k, T.FLOAT, [1, None]) for k in ('dur_mult', 'f0_mul', 'f0_mas')])
        g.output.append(helper.make_tensor_value_info(f0, T.FLOAT, [1, None]))
        onnx.save(m, str(dest))
        # el mismo modelo solo hasta la curva de tono (y las duraciones): pensarla cuesta poco; hacer el sonido, mucho
        def usa(n):                      # entradas de un nodo, y las que piden por dentro los bucles y condiciones
            r = set(n.input)
            for a in n.attribute:
                if a.type == onnx.AttributeProto.GRAPH: r |= {i for q in a.g.node for i in usa(q)} | {o.name for o in a.g.output}
            return r
        de = {o: k for k, n in enumerate(g.node) for o in n.output}; dur = g.output[1]; pila, van, usados = ['f0_modelo', dur.name], set(), set()
        while pila:
            x = pila.pop()
            if x in usados: continue
            usados.add(x); k = de.get(x)
            if k is not None and k not in van: van.add(k); pila += usa(g.node[k])
        q = helper.make_graph([g.node[k] for k in sorted(van)], 'tono', [i for i in g.input if i.name in usados], [helper.make_tensor_value_info('f0_modelo', T.FLOAT, [1, None]), dur], [i for i in g.initializer if i.name in usados])
        r = helper.make_model(q, opset_imports=m.opset_import); r.ir_version = m.ir_version; onnx.save(r, str(Path(dest).with_name('kokoro-melodia.onnx')))

    def estilo(self, mezcla, n):
        """{'af_heart': .7, 'af_bella': .3} → vector de estilo para una frase de n fonemas."""
        t = sum(mezcla.values()); return sum(self.voces[ORDEN.index(v), min(509, max(0, n - 1))] * (p / t) for v, p in mezcla.items())[None].astype(np.float32)

    def piensa(self, ent, tono, viveza):
        """La curva de tono del modelo (Hz), estirada alrededor de su centro, y cuánto dura cada ficha."""
        f, d = self.st.run(None, {k: ent[k] for k in ('tokens', 'style', 'speed', 'dur_mult')}); f = f[0] * tono; v = f > 60
        if v.sum() > 4: m = np.exp(np.log(f[v]).mean()); f[v] = np.clip(m * (f[v] / m) ** viveza, 110, 520)
        return f, d.astype(int).ravel()

    def alegre(self, f, d, fon, sola, mezcla, vel, tono, viveza, cima=5.5):
        """La palabra fon[i:j] va entre otras para que salga limpia (dicha sola, a esta voz le sale una vocal delante: «uh-bear»),
        pero con la melodía de quien enseña algo: arriba en la sílaba fuerte y luego abajo. Entre otras sonaba a final cansado.
        Con frases cortas, igual («E is for egg» en frío se oía «knee is for egg»): sola lleva entonces un tercer dato."""
        i, j = sola[:2]; frase = len(sola) > 2; s = fon[i:j]; lim = 2 * np.concatenate([[0], np.cumsum(d)]); f = f.copy(); voz = f > 60; ac = s.index('ˈ')
        if frase or not re.search(f'[{VOCAL}]', s[:ac]):      # empieza por la sílaba fuerte: vale la melodía de la palabra dicha sola
            g, e = self.piensa(self.entrada(fon[i:] if frase else s + '!', mezcla, vel, None if frase else 12), tono, viveza); l2 = 2 * np.concatenate([[0], np.cumsum(e)]); x = np.flatnonzero(g > 60)
            for k in range(len(s)):
                r, t = lim[i + k + 1], lim[i + k + 2]
                if t > r: f[r:t] = np.where(voz[r:t], np.exp(np.interp(np.linspace(l2[k + 1], l2[k + 2] - 1, t - r), x, np.log(g[x]))), f[r:t])
            if len(sola) > 3:                        # y la última palabra, bien arriba: «M is for MONKEY!», que es la que se enseña (salía apagada)
                a = s.rindex('ˈ'); r = lim[i + s.rfind(' ', 0, a) + 2]; t = lim[j + 1]; p = max(r + 3, lim[i + 1 + a] * .55 + lim[i + 2 + a] * .45 - (3 if s[a - 1] == ' ' else 6)); q = min(lim[min(j, i + 3 + a)] + 2, t - 2); w = f[r:r + 12][f[r:r + 12] > 60]
                sorda = re.fullmatch(f'ˈ([{VOCAL}]+)[ptkfsʃʧθ]+', s[a:])      # «X», «up»: la voz se acaba en la vocal; o baja ahí, o suena a pregunta
                if sorda: z = lim[i + 1 + a] - 7; q = lim[i + a + 2 + len(sorda[1])] - 8; p = max(z + 2, round(z + .36 * (q - z))); r = min(r, z) if s[a - 1] == ' ' else min(r, p - 3); q = max(q, p + 4)      # (el sonido va 7 cuadros por delante)
                y = np.clip(12 * np.log2(np.median(w) / (209 * tono)), -1.5, 1.5) if len(w) else 0; c = np.interp(np.arange(r - 2, t + 2), [r, max(r + 1, min(p - (3 if sorda else 6), lim[i + 1 + a] - 2)), p, max(p + (4 if sorda else 6), q)], [y, y, sola[3], -3.2]); c = np.convolve(c, np.ones(5) / 5, 'valid'); f[r:t] = np.where(voz[r:t], 209 * tono * 2 ** (c / 12), f[r:t])
        else:                                        # «banana»: dicha sola sube en la primera, que no es la fuerte; se le dibuja la curva
            r, t, p, q = lim[i + 1], lim[j + 1], lim[i + 1 + ac] * .55 + lim[i + 2 + ac] * .45, lim[min(j, i + 3 + ac)] + 2; q = min(q, t - 2); base = 2.5 if 'ˌ' in s[:ac] else 1.3
            c = np.interp(np.arange(r - 2, t + 2), [r, max(r + 1, lim[i + 1 + ac] - 2), p, max(p + 4, q)], [base, base - .6, cima, -4.6]); c = np.convolve(c, np.ones(5) / 5, 'valid'); f[r:t] = np.where(voz[r:t], 209 * tono * 2 ** (c / 12), f[r:t])
        return f

    def entrada(self, fon, mezcla, vel, largo=None, mult=None):
        ids = [0] + [self.ids[c] for c in fon] + [0]; dm = np.ones((1, len(ids)), np.float32)
        for i, x in (mult or {}).items(): dm[0, i + 1] = x
        return dict(tokens=np.array([ids], np.int64), style=self.estilo(mezcla, largo or len(fon)), speed=np.array([vel], np.float32), dur_mult=dm)

    def di(self, fon, mezcla, vel=1.0, tono=1.0, viveza=1.0, largo=None, mult=None, sola=None):
        """→ audio, [(fonema, inicio, fin)] en muestras. mult: {índice: factor de duración}.
        viveza > 1 agranda las subidas y bajadas de la voz; largo: hace como si la frase tuviera esos fonemas; sola: véase alegre()."""
        ent = dict(self.entrada(fon, mezcla, vel, largo, mult), f0_mul=np.full((1, 1), tono, np.float32), f0_mas=np.zeros((1, 1), np.float32))
        if viveza != 1 or sola:
            f, d = self.piensa(ent, tono, viveza)
            if sola: f = self.alegre(f, d, fon, sola, mezcla, vel, tono, viveza)
            ent.update(f0_mul=np.zeros((1, 1), np.float32), f0_mas=f[None].astype(np.float32))
        a, d, _ = self.s.run(None, ent)
        from scipy.signal import butter, sosfiltfilt        # el modelo deja un empujón de continua bajo la voz: fuera, o haría «pum» al cortar
        a = sosfiltfilt(butter(4, 65, 'highpass', fs=SR, output='sos'), a.astype(np.float64)).astype(np.float32)
        fin = np.cumsum(d) * self.CUADRO - self.ADELANTO; ini = np.maximum(0, fin - d * self.CUADRO)
        return a, [(c, int(ini[k + 1]), int(fin[k + 1])) for k, c in enumerate(fon)]

# ───────────────────────── 3. Oídos ─────────────────────────
# Qué símbolos de Allosaurus valen por cada sonido del inglés (oye a 8 kHz: f, s y θ se le parecen).
OIDOS = {
    'æ': 'æ a ɛ ä', 'ɛ': 'ɛ e e̞ æ', 'ɪ': 'ɪ i e̞ ɨ ɪ', 'ɑ': 'ɑ a ä ɒ ɔ ɐ', 'ʌ': 'ʌ ɐ ə a ɑ ä', 'ɔ': 'ɔ ɒ ɑ o a', 'ʊ': 'ʊ u ɵ o ɯ', 'i': 'i iː ɪ i̞ ij', 'u': 'u uː ʊ ʉ̞  ɯ y', 'ɜ': 'ɹ̩ ə ɹ ɻ̩ ʌ ɻ',
    'ə': 'ə ʌ ɪ ɐ ɨ ɛ a', 'A': 'e eː ɛ e̞ ɪ', 'O': 'o oː ʊ ɔ o̞ ʌ', 'p': 'p pʰ p̚ pː', 'b': 'b p bː b̥ b̞', 't': 't tʰ t̚ tː t̪ ʔ', 'd': 'd t d̥ d̪  ɾ d̚', 'k': 'k kʰ kː k̟̚', 'ɡ': 'ɡ g k ɡ̥ ɡʲ', 'm': 'm mː ɱ mʲ', 'n': 'n nː ɲ n̪ ŋ', 'ŋ': 'ŋ n ŋ̟ ɴ',
    'f': 'f fː θ fʲ', 'v': 'v ʋ f v̞ b̞', 's': 's sː s̪ ʂ θ z', 'z': 'z s z̪ ʐ', 'θ': 'θ f t s t̪', 'ð': 'ð d v d̪  l', 'ʃ': 'ʃ ʂ ɕ', 'ʒ': 'ʒ ʐ ʑ ʃ', 'h': 'h ɦ x hʷ', 'l': 'l ɫ lː l̪ lʲ', 'ɹ': 'ɹ ɻ r ɹ̩ ɾ', 'w': 'w ʋ u ʊ', 'j': 'j i ʝ ij', 'ɾ': 'ɾ d t ɽ r n',
    'ʧ': 't͡ʃ tʃ t͡ɕ tɕ tʂ', 'ʤ': 'd͡ʒ dʒ d͡ʑ d͡ʒː t͡ʃ tɕ ʒ', 'ʔ': 'ʔ',
}
def sonidos(fon):
    """Fonemas de Kokoro → lista de sonidos que se tienen que oír."""
    s = re.sub(r'[^A-Zɑɐæɔəɛɜɪʊʌᵊᵻɡŋɹɾʃʒʤʧθða-z]', '', fon.replace('ʔ', '')); r = []
    for c in s: r += {'I': ['ɑ', 'ɪ'], 'W': ['ɑ', 'ʊ'], 'Y': ['ɔ', 'ɪ'], 'ᵊ': [], 'ɐ': ['ə'], 'ᵻ': ['ɪ'], 'o': ['O'], 'e': ['ɛ'], 'a': ['ɑ']}.get(c, [c])
    return r

NUM = {'1': 'one', '2': 'two', '3': 'three', '5': 'five', '6': 'six', '9': 'nine', '10': 'ten', '0': 'zero'}
def normaliza(s):
    s = s.lower().replace('’', "'").replace('ó', 'o')
    return [NUM.get(p, p) for p in re.sub(r"[^a-z0-9' ]", ' ', re.sub(r"(?<=\w)-(?=\w)", ' ', s)).replace("'", '').split()]

def distancia(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        ant, d[0] = d[0], i
        for j, y in enumerate(b, 1): ant, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, ant + (x != y))
    return d[-1]

def solo_pesos(f):
    """El modelo de Allosaurus viene en el formato antiguo de PyTorch, que podría llevar código: se mira
    por dentro sin abrirlo y solo se acepta si no hay más que tablas de números."""
    import pickletools
    with open(f, 'rb') as h:
        usa = {a if o.name == 'GLOBAL' else o.name for _ in range(5) for o, a, _ in pickletools.genops(h) if o.name in ('GLOBAL', 'STACK_GLOBAL', 'INST', 'OBJ', 'NEWOBJ', 'NEWOBJ_EX', 'EXT1', 'EXT2', 'EXT4')}
    if usa - {'collections OrderedDict', 'torch FloatStorage', 'torch._utils _rebuild_tensor_v2'}: raise SystemExit(f'{f}: lleva algo más que pesos: {usa}')

class Oidos:
    """Allosaurus (fonemas, no adivina palabras) y Whisper tiny y small (palabras)."""
    def __init__(self, modelos):
        self.base = Path(modelos); self.w = {}; self.al = None
    def whisper(self, a, cual='small.en', relleno=0.4):
        """→ (texto oído, seguridad media de 0 a 1)."""
        import sherpa_onnx as so
        from scipy.signal import resample_poly
        if cual not in self.w:
            d = self.base / f'sherpa-onnx-whisper-{cual}' / cual
            self.w[cual] = so.OfflineRecognizer.from_whisper(encoder=f'{d}-encoder.int8.onnx', decoder=f'{d}-decoder.int8.onnx', tokens=f'{d}-tokens.txt', num_threads=HILOS)
        z = np.zeros(int(relleno * 16000), np.float32); s = self.w[cual].create_stream()
        s.accept_waveform(16000, np.concatenate([z, resample_poly(a, 16000, SR).astype(np.float32), z])); self.w[cual].decode_stream(s)
        p = s.result.ys_log_probs; return s.result.text.strip(), float(np.exp(np.mean(p))) if len(p) else 0.0

    def probs(self, a):
        """Cuadros × 230 fonos, de Allosaurus."""
        from scipy.signal import resample_poly
        if self.al is None:
            import torch; torch.set_num_threads(HILOS)
            from allosaurus.pm.factory import read_pm
            from allosaurus.am.factory import read_am
            d = self.base / 'allosaurus/uni2005'; conf = argparse.Namespace(device_id=-1); solo_pesos(d / 'model.pt')
            orig = torch.load; torch.load = lambda *a, **k: orig(*a, **{**k, 'weights_only': False})
            try: pm, am = read_pm(d, conf), read_am(d, conf)
            finally: torch.load = orig
            voc = {'<nada>': 0}
            for l in open(self.base / 'allosaurus/uni2005/phone.txt', encoding='utf8'):
                c, i = l.rstrip('\n').rsplit(' ', 1); voc[c] = int(i)
            self.al, self.voc, self.inv = (torch, pm, am), voc, {i: c for c, i in voc.items()}
        torch, pm, am = self.al
        class A: pass
        x = np.concatenate([np.zeros(1600), resample_poly(a, 8000, SR), np.zeros(1600)]); x = x / (np.abs(x).max() + 1e-9) * 0.6
        o = A(); o.samples = (x * 32767).astype(np.int16) + np.random.default_rng(0).integers(-3, 4, len(x)); o.sample_rate = 8000
        f = pm.compute(o); T = torch.from_numpy
        with torch.no_grad(): L = am(T(np.expand_dims(f, 0).astype(np.float32)), T(np.array([len(f)], np.int32)))
        L = L.detach().numpy()[0]; L = L - L.max(1, keepdims=True); p = np.exp(L); return p / p.sum(1, keepdims=True)

    def fono(self, P):
        o, q = [], None
        for x in P.argmax(1):
            if x != q and x: o.append(self.inv[int(x)].strip())
            q = x
        return ' '.join(o)

    def fonetica(self, a, espera):
        """0 = cada sonido se oye clavado; más negativo, peor. Y lo que ha oído."""
        P = self.probs(a); nulo = P[:, 0]
        col = {c: P[:, [self.voc[s] for s in set(re.split(' +', v)) if s in self.voc]].sum(1) for c, v in OIDOS.items()}
        mejor = np.log(np.maximum.reduce([nulo, P.max(1), *col.values()]) + 1e-9).sum()
        s = V.ctc(np.stack([col[c] for c in espera], 1), espera, nulo)
        return min(0.0, (s - mejor) / max(3, len(espera))), self.fono(P)

def oreja(a, sr=SR):
    """Medidas de la voz: tono, melodía (desviación en semitonos), limpieza (HNR), temblor, brillo, chasquidos."""
    import parselmouth
    from parselmouth.praat import call
    from scipy.signal import welch
    s = parselmouth.Sound(a.astype(np.float64), sr); p = s.to_pitch(0.01, 110, 600); f = p.selected_array['frequency']; v = f[f > 0]
    if len(v) < 5: return dict(tono=0, melodia=0, rango=0, hnr=0, jitter=0, shimmer=0, brillo=0)
    st = 12 * np.log2(v / np.median(v)); h = s.to_harmonicity().values; h = h[h > 0]
    pp = call(s, 'To PointProcess (periodic, cc)', 110, 600)
    fr, P = welch(a, sr, nperseg=1024); b = lambda x, y: P[(fr >= x) & (fr < y)].sum()
    return dict(tono=round(float(np.median(v))), melodia=round(float(st.std()), 2), rango=round(float(np.percentile(st, 95) - np.percentile(st, 5)), 1), hnr=round(float(h.mean()) if len(h) else 0, 1),
                jitter=round(100 * call(pp, 'Get jitter (local)', 0, 0, 0.0001, 0.02, 1.3), 2), shimmer=round(100 * call([s, pp], 'Get shimmer (local)', 0, 0, 0.0001, 0.02, 1.3, 1.6), 1), brillo=round(float(10 * np.log10(b(3000, 9000) / b(200, 3000))), 1))

# ───────────────────────── 4. Tomas ─────────────────────────
VOZ = {'af_heart': 0.6, 'af_sarah': 0.4}      # la más viva y clara de las 14 probadas: dulzura de Heart, melodía de Sarah
ESTILOS = {'explica': dict(vel=0.84, viveza=1.12, tono=1.02), 'anima': dict(vel=0.97, viveza=1.25, tono=1.05)}
ANIMA_COMUN = re.compile(r'^(hola2?|bien\d+|racha\d|loop|turbo|meta|regalo|pegatina|rayitos|estreno|jefe.*|mundo\d|final|adios|elige_fin|elige_puente|hay_compra)$')
ANIMA_LETRA = {'explota', 'atrapa', 'lanza', 'rescate', 'dino'}      # los mismos repartos que en tools/once.py
clave = lambda x: f"{x['pack']}/{x['id']}"
def estilo(x):
    if x['pack'] == 'comun': return 'anima' if ANIMA_COMUN.match(x['id']) else 'explica'
    return 'anima' if x['id'] in ANIMA_LETRA else 'explica'
def corto(x): return x['id'] == 'nombre' or x['id'].startswith('p_')

def sin_soplido(a, ultimo):
    """Kokoro acaba muchas frases con un soplido agudo que parece una «s» («apples», «turtles»). Si el último
    sonido lleva voz, se corta poco después de la última vibración; a b, d y g se les deja su explosión final."""
    if ultimo in 'szfʃʧθtkph': return a
    n = min(len(a), int(0.9 * SR)); r = rasgos(a[-n:]); v = np.flatnonzero((r['voz'] > .6) & (r['db'] > r['db'].max() - 30))
    if not len(v): return a
    k = v[-1]; t = max(0, k - 50); silba = [i for i in range(t, k + 1) if (r['ag'][i:i + 3] > -19).all()]      # el soplido empieza a veces encima de la voz
    if silba and ultimo not in 'bdɡʤ' and k - silba[0] < 26: k = silba[0] - 6
    j = len(a) - n + k * r['h'] + 400 + int((0.13 if ultimo in 'bdɡʤ' else 0.045) * SR)
    if j >= len(a): return a
    b = a[:j].copy(); m = int(0.05 * SR); b[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return np.concatenate([b, np.zeros(int(0.04 * SR), np.float32)])

EFE = dict(zip('12', 'ɪe')); CANON = str.maketrans('12', 'ɛɛ')      # dos maneras de pedir la ɛ de F, L, M, N, S y X: véase abierta()
def abierta(a, tr, donde):
    """Al final de frase esta voz abre la ɛ de los nombres hasta «ass», «am», «an». Cuánto se acerca la peor de
    ellas a la æ («ass»), o a la ɪ («is») si uno se pasa, más que a la ɛ, en barks (0 = a medio camino). None si no se deja medir."""
    r = []
    for i in donde:
        if tr[i][0] not in 'ɛɪe': continue
        q = rasgos(a[max(0, int(tr[i][1]) - 300):int(tr[i][2]) + 300]); v = (q['voz'] > .7) & (q['db'] > q['db'].max() - 10)
        if v.sum() < 4: continue
        F = np.median(q['F'][v], 0); d = [float(np.hypot(bark(F[0]) - bark(x), bark(F[1]) - bark(y))) for x, y in (FORMANTES['ɛ'], FORMANTES['æ'], FORMANTES['ɪ'])]
        if 350 < F[0] < 1150 and 1200 < F[1] < 2700: r.append(d[0] - min(d[1:]))
    return round(max(r), 2) if r else None

def arranque(a, son):
    """La voz de antes de una b, una d o una g dura a veces 100 ms («mmbear»): se dejan 45."""
    x = np.abs(np.diff(a, 3))[:int(.13 * SR)]; w = 48; e = x[:len(x) // w * w].reshape(-1, w).max(1); s = next((k for k in range(len(e)) if e[k] > .25 * e.max()), 0) * w - int(.045 * SR)
    if son not in 'bdɡʤ' or s < int(.01 * SR): return a
    b = a[s:].copy(); m = int(.012 * SR); b[:m] *= np.sin(np.linspace(0, np.pi / 2, m)) ** 2; return b

def dice(K, guion, mezcla=None, mult=None, sola=False, **aj):
    """Sintetiza un guion de fonemas. «‖»: lo de antes se corta; «¦»: lo de después, también. Corta en
    el punto más callado de la pausa, que el modelo sabe dónde cae. sola: con la melodía de lo que queda dicho solo (True: una palabra; 'frase' o 'remate', con la última palabra bien arriba: véase Kokoro.alegre)."""
    cola = bool(re.search('[.!?]¦', guion))        # lo de después es otra frase, con su pausa en medio: así el final no sale con la voz rota
    i, j = guion.find('‖'), guion.replace('‖', '').find('¦'); g = guion.replace('‖', '').replace('¦', '')
    a, tr = K.di(re.sub('[12]', lambda m: EFE[m[0]], g), mezcla or VOZ, mult=mult, sola=(i, len(re.sub('[¦.!?]+$', '', guion.split('‖')[1].split('¦')[0])) + i, *{'frase': [1], 'remate': [1, 4]}.get(sola, [])) if sola else None, **aj); w = 120; K.abierta = abierta(a / np.abs(a).max(), tr, mult) if mult and re.search('ˈ[ɛ12](?:[flmns]|ks)', g) else None
    def callado(p, q):
        p, q = max(0, int(p)), min(len(a), int(q)); e = [float(np.square(a[k:k + w]).mean()) for k in range(p, max(p + 1, q - w), w)]
        if cola: e = [max(e[max(0, k - 3):k + 4]) for k in range(len(e))]      # silencio de verdad, no el hueco entre dos golpes de voz rota
        return p + w * max(k for k, x in enumerate(e) if x <= min(e) * 2 + 1e-10)
    if cola and min(float(np.square(a[k:k + w]).mean()) for k in range(tr[j - 1][1], tr[min(j + 1, len(tr) - 1)][2], w)) > np.square(a).max() * 1e-4: return None      # no hay pausa: la palabra va pegada a la siguiente
    fin = callado(tr[j - 2 if cola else j - 1][2] - 240, tr[min(j + 1, len(tr) - 1) if cola else j][2] + (0 if cola else 600)) if j > 0 else len(a)
    if i > 0:
        n = i - 1
        while n > 0 and g[n] in ' ,:;.!?…—': n -= 1
        # de la palabra hacia atrás, hasta el primer silencio de 25 ms: así no se cuela la «k» de «look»
        e = np.array([np.square(a[k:k + w]).mean() for k in range(0, tr[i][1] + 1680, w)]); q = e < np.square(a).max() * 2e-5; k = next((k for k in range(len(q) - 1, max(5, tr[n][2] // w - 12), -1) if q[k - 4:k + 1].all()), None)
        if k:                  # la pausa es el primer silencio largo; el de la t de «guitar» viene después
            m = max(5, tr[n][2] // w - 12); S = [z.span() for z in re.finditer('x{5,}', ''.join('x' if v else ' ' for v in q[m:]))]
            if S: k = m + next(b for p, b in S if b - p >= .6 * max(d - c for c, d in S)) - 1
        a = a[(k * w if k else callado(tr[n][2] - 240, tr[i][1] + 240)):fin]
    else: a = a[:fin]
    a = V.recorta(a, SR)
    if a is not None and (cola or not j > 0): a = sin_soplido(a, re.sub(r'[^\wʤʧ]', '', (g[:j] if j > 0 else g).replace('ː', ''))[-1])
    if a is not None and sola is True: a = arranque(a, g[i:].lstrip('ˈ')[0])
    return None if a is None else (a / max(1e-6, np.abs(a).max())).astype(np.float32)

def estira(s, desde, cola):
    """Cuánto se alarga cada fonema de una palabra suelta: entre otras palabras sale demasiado corta. → {índice en el guion: factor}."""
    n, ac = len(re.findall(f'[{VOCAL}]', s)), s.index('ˈ'); m = {2: 2.2, 3: 1.7}.get(len(s) - ac, 1.5) if n == 1 else 1.3 if n == 2 else 1.15      # con más, «pot» parecía «part» y «bus», «buzz»
    return {desde + i: 1.15 if i < ac else m if cola else min(1.4, m) for i in range(len(s))}

def recetas(x, modelos, ronda=0):
    """Tomas que se prueban, de más a menos probable: [(guion de fonemas, ajustes)]."""
    f = lambda t: fonemas(t, x['pack'], modelos); fon = f(x['texto']); e = ESTILOS[estilo(x)]; r = []
    def pon(g, **k):
        # el nombre de la letra, un pelín más largo: es lo que se aprende («This is the letter Emm»)
        nom = re.sub('ɛ', '[ɛ12]', re.escape(NOMBRES[x['pack']])) if x['pack'] != 'comun' and (x['id'] == 'nombre' or not corto(x)) else '¿'; m = {i: 1.0 if corto(x) else 1.3 for q in re.finditer(nom + r'(?=[ .,!?]|$)', re.sub('[‖¦]', '', g)) for i in range(q.start(), q.end())}
        if x['pack'] == 'z' and x['id'] != 'nombre': m.update({q.start(): 1.9 for q in re.finditer('zˈi(?=[ .,!?]|$)', re.sub('[‖¦]', '', g))})      # con una z corta se queda sin voz y suena a C («see»)
        m.update({q.start() + 1: 2.4 for q in re.finditer('vd ð', re.sub('[‖¦]', '', g))})      # la d de «saved the», que se la come (se oía «save»)
        if x['pack'] == 'x' and x['id'] == 'suena': m.update({q.start(): 4 for q in re.finditer('…', re.sub('[‖¦]', '', g))})      # «fox… box… six!», con aire (véase separa)
        r.append((g, {**e, **k, 'mult': m}))
    # Dicha en frío, a la frase le sale delante un trocito de voz («and G is for goat», «vox» por «fox»): va siempre detrás de
    # otra, que se corta, con la melodía de cuando va sola. Y con otra detrás, la mitad: el final no sale con la voz rota.
    def entre(fr, **k): n = len(r); pon(('wˈW! ‖', 'sˈi? ‖')[n % 2] + fr + '¦ wˈW!' * (n % 4 in (1, 2)), **{'sola': 'frase' if x['pack'] == 'comun' else 'remate', **k, 'vel': k.get('vel', e['vel']) * ((0.84 if len(fr.split()) < 5 else .86 if estilo(x) == 'anima' else .92) if x['pack'] == 'comun' else 0.92)})   # los «Great job!», más despacio
    final = x['pack'] in 'flmnsx' and not corto(x) and re.search(re.escape(NOMBRES[x['pack']]) + '[.!?]', fon)
    if final:                            # la ɛ del nombre a final de frase, pedida de tres maneras: que elija la medida (en medio de la frase sale bien)
        nom = NOMBRES[x['pack']]; con = lambda t, n: re.sub(re.escape(nom) + r'(?=[.!?])', nom.replace('ɛ', n), t)
        for n, k in (('ɛ', {}), ('1', {}), ('ɛ', dict(vel=e['vel'] * 0.95)), ('2', {}), ('1', dict(vel=e['vel'] * 0.95)), ('2', dict(vel=e['vel'] * 1.04, viveza=e['viveza'] + .1)), ('1', dict(mezcla={'af_sarah': 1}))): entre(con(fon, n), **k)
    elif corto(x) or ' ' not in fon:     # palabra suelta (el nombre de la letra, «Awesome!»), sin prisa: es lo que más oye el niño
        s = fon.rstrip('.!'); s = s if 'ˈ' in s else re.sub(f'([{VOCAL}])', r'ˈ\1', s, count=1)
        for a, d, k in (('wˈW! ', '!¦ wˈW!', {}), ('sˈi? ', '!¦ wˈW!', {}), ('wˈW! ', '!¦ wˈW!', dict(mezcla={'af_heart': 1})), ('sˈi? ', '!', {}), ('sˈi? ', '!¦ wˈW!', dict(vel=.71)), ('ˈO! ', '!¦ wˈW!', dict(vel=.72, mezcla={'af_heart': .8, 'af_sarah': .2}))):
            r.append((f'{a}‖{s}{d}', {**e, 'vel': .76, 'sola': True, **k, **({} if corto(x) else {'vel': k.get('vel', .76) + .08}), 'mult': estira(s, len(a), '¦' in d)}))
    else:
        entre(fon); entre(fon, vel=e['vel'] * 0.95, mezcla={'af_heart': 1}); entre(fon, vel=e['vel'] * 1.03, mezcla={'af_heart': 0.4, 'af_bella': 0.6})
        entre(re.sub(r'(?<=[a-zA-Zɹɡŋɾʧʤʃɪə])\.$', '!', fon) if estilo(x) == 'anima' else fon.replace('! ', '. ', 1), viveza=e['viveza'] + 0.12)
        for d in x.get('decir', []):
            if not re.search('[Bb]o-rrone|[Rr]ah-pee|Rápi|‖', d): entre(f(d))       # esos nombres ya van bien en DICC
    if ronda: r = [(g, {**k, 'vel': k['vel'] * (1 + 0.04 * (-1) ** (n + ronda) * ronda), 'largo': 24 + 14 * ronda + 5 * n}) for n, (g, k) in enumerate(r)]
    return r

# ───────────────────────── 5. Nota de cada toma ─────────────────────────
IGUALES = [('ok', 'okay'), ('dress up', 'dressup'), ('uh oh', 'uhoh'), ('t rex', 'trex'), ('yo yo', 'yoyo'), ('wake up', 'wakeup'), ('blast off', 'blastoff')]
SUENA_COMO = {   # formas en que Whisper escribe el nombre suelto de cada letra; todas suenan igual
    'a': 'a ay eh hey', 'b': 'b be bee', 'c': 'c see sea', 'd': 'd dee', 'e': 'e ee he', 'f': 'f ef eff', 'g': 'g gee jee', 'h': 'h aitch', 'i': 'i eye aye hi', 'j': 'j jay', 'k': 'k kay okay', 'l': 'l el ell elle',
    'm': 'm em', 'n': 'n en', 'o': 'o oh', 'p': 'p pee pea', 'q': 'q cue queue', 'r': 'r are our', 's': 's ess', 't': 't tea tee', 'u': 'u you', 'v': 'v vee', 'w': 'w', 'x': 'x ex', 'y': 'y why', 'z': 'z zee'}
NOMBRES_OIDOS = {'rapi': 'ropi ropy ropey rapi roppy robby ruppy rappy ropie rupi', 'borron': 'borone baron boron burrone barone boran borrone moron bourron', 'abby': 'abbey', 'cody': 'kody', 'yumi': 'yumi yumy umi yummy', 'ollie': 'olly ali', 'lottie': 'lotty lahti', 'upsy': 'upsie',
                 'willa': 'wila', 'penny': 'pennie', 'eddie': 'eddy', 'tommy': 'tommie', 'sun': 'son', 'sunny': 'sonny', 'write': 'right', 'bear': 'bare', 'donut': 'doughnut', 'two': 'to too', 'zaps': 'saps', 'hen': 'hin', 'flora': 'flora', 'kip': 'kipp', 'indy': 'indie', 'dino': 'dyno', 'dinos': 'dynos',
                 'hee': 'he', 'yay': 'ye yeah', 'phew': 'whew', 'achoo': 'atchoo', 'socks': 'sox', 'nine': '9', 'brrr': 'brr burr bur', 'blob': 'blob', 'milo': 'mylo', 'seal': 'seel', 'won': 'one', 'ant': 'aunt', 'hatched': 'hatch', 'x': 'ex', 'loop': 'loupe', 'quacky': 'quacky wacky', 'mad': 'mad', 'whats': 'whats'}
def limpia(t, pack):
    s = ' ' + ' '.join(normaliza(t)) + ' '
    for a, b in IGUALES: s = s.replace(f' {a} ', f' {b} ')
    r = s.split(); eq = {w: k for k, v in NOMBRES_OIDOS.items() for w in v.split()}
    if pack != 'comun': eq.update({w: pack for w in SUENA_COMO[pack].split() if w not in ('a', 'and', 'he', 'hi')} if pack != 'a' else {'ay': 'a', 'hey': 'a', 'eh': 'a'})
    return [eq.get(w, w) for w in r]

def separa(a, cuanto=0.30):
    """«fox… box… six!»: al menos 0,3 s entre palabra y palabra, para que se oiga cómo acaba cada una. Los huecos de menos de
    80 ms son la k de dentro de la x y no se tocan."""
    db, v = V.envolvente(a, SR, 10); q = ''.join('x' if x else ' ' for x in db < db.max() - 38); r, ult = [], 0
    for m in re.finditer('x{8,}', q):
        if m.start() > 100 and m.end() < len(q) - 3 and (f := int((cuanto - .01 * len(m[0])) * SR)) > 0: c = (m.start() + m.end()) // 2 * v; r += [a[ult:c], np.zeros(f, np.float32)]; ult = c
    return np.concatenate(r + [a[ult:]])

def silabas(fon): return len(re.findall(f'[{VOCAL}]', fon))
def ritmo(x, fon, dur):
    """Lo que se resta si va deprisa o eterna: se habla a un niño de 5 años que aprende el idioma."""
    if corto(x): return 0.0 if 0.28 <= dur <= 1.5 else -0.5
    v = silabas(fon) / dur; lo, hi = (2.0, 4.3) if estilo(x) == 'explica' else (2.0, 4.6)
    return -min(1.2, 0.7 * max(0, v - hi) + 0.3 * max(0, lo - v))

def entona(a):
    """Palabra suelta: tiene que subir y caer, como quien enseña algo («Bear!»), no quedarse arriba (pregunta), ni plana (lista),
    ni acabar en voz rota. Semitonos sobre 209 Hz, contando solo lo que se oye. → (lo que se resta, medidas)."""
    import parselmouth
    r = rasgos(np.concatenate([np.zeros(600), a, np.zeros(1200)])); p = parselmouth.Sound(np.concatenate([np.zeros(600), a, np.zeros(1200)]).astype(float), SR).to_pitch(.005, 110, 600); T = (np.arange(len(r['db'])) * r['h'] + 300) / SR
    f = np.interp(T, p.xs(), p.selected_array['frequency']); on = r['db'] > r['db'].max() - 22; v = np.flatnonzero(on & (r['voz'] > .7) & (f > 100))
    if len(v) < 8: return .8, dict(rota=1)
    s = 12 * np.log2(f[v] / 209); s = np.array([np.median(s[max(0, k - 2):k + 3]) for k in range(len(s))]); cima, fin = float(np.percentile(s, 95)), float(np.median(s[-6:])); sube = fin - float(s[len(s) // 2:].min())
    sonora = np.flatnonzero(on & (r['ag'] < -14))[-24:]; rota = float((r['voz'][sonora] < .6).mean()); dura = (np.flatnonzero(on)[-1] - np.flatnonzero(on)[0]) * r['h'] / SR
    return round(min(.8, .06 * max(0, 3 - cima) + .08 * max(0, 4 - cima + fin) + .1 * max(0, sube - 2) + .3 * rota + 1.2 * max(0, .45 - dura)), 3), dict(cima=round(cima, 1), cae=round(cima - fin, 1), sube=round(sube, 1), rota=round(rota, 2), suena=round(float(dura), 2))

def nota(J, a, x, guion, fino=False):
    """Una toma medida. fino: además la escucha Whisper small, el bueno (y lento)."""
    g = guion.translate(CANON).split('‖')[-1].split('¦')[0]; dur = len(a) / SR; n, oido = J.fonetica(a, sonidos(g)); pide = limpia(x['texto'], x['pack'])
    w, p = J.whisper(a, 'tiny.en'); m = dict(fon=round(n, 2), oido=oido, tiny=w, dur=round(dur, 2), **oreja(a)); e = distancia(pide, limpia(w, x['pack'])) / max(3, len(pide)); t = n - 0.8 * e
    if fino:
        w2, p2 = J.whisper(a, 'small.en'); e2 = distancia(pide, limpia(w2, x['pack'])) / max(3, len(pide)); m.update(small=w2, seguro=round(p2, 2)); t = n - 0.3 * e - 1.2 * e2 + 0.2 * (p2 - 1)
        m['bien'] = e2 == 0 or (e == 0 and corto(x))
    m['ritmo'] = round(ritmo(x, g, dur), 2)
    y, k = entona(a); y = y if corto(x) else .2 * k['rota']; m.update(k, canto=-round(y, 3)); m['ritmo'] = round(m['ritmo'] - y, 3)
    m['gracia'] = round(0.05 * min(m['melodia'], 4.5) + 0.01 * m['hnr'], 3); m['nota'] = round(t + m['ritmo'], 3)
    return m

# ───────────────────────── 6. Sonidos sueltos ─────────────────────────
# Ninguna voz dice bien una «t» o una «mmm» sueltas: se recortan de una palabra donde salen limpias, mirando
# la señal, y se alargan sin cambiarles el timbre. Cada uno se mide y solo se aceptan los que están en su sitio.
#   vocal: F1 y F2 (Hz) de una mujer de EE. UU. (entre Peterson y Barney 1952 y Hillenbrand 1995)
#   canto: consonante con voz que se puede sostener · aire: solo soplo · golpe: explosión sin voz
#   toque: con voz y sin sostén; lleva detrás la vocal más corta posible (ms desde la explosión)
# Un guion con «‖» va en medio de una frase: en frío a esta voz le sale una vocal delante, y la «yuh» sonaba «ee», y la «wuh», «you».
SONIDO = {   # letra: (tipo, sonido, [(guion, factor de duración)], ms, dB respecto a la voz)
    'a': ('vocal', 'æ', [(f'sˈi? ‖{p}! wˈW!', 2.6) for p in ('bˈæt', 'kˈæt', 'bˈæd', 'pˈæd')], 320, 0),
    'e': ('vocal', 'ɛ', [(f'sˈi? ‖{p}! wˈW!', 2.6) for p in ('ˈɛb', 'ˈɛdi', 'hˈɛd')], 250, 0),
    'i': ('vocal', 'ɪ', [(f'sˈi? ‖{p}! wˈW!', 2.6) for p in ('ˈɪd', 'hˈɪd', 'hˈɪt')], 220, 0),
    'o': ('vocal', 'ɑ', [('spˈɑ!', 1.6), ('ˈɑktəpəs!', 2), ('ˈɑktəpəs.', 1.6), ('ˈɑləv!', 1.6), ('hˈɑt!', 1.6), ('ˈɑb!', 1.6), ('stˈɑp!', 1.6), ('pˈɑpə!', 1.6)], 320, 0),
    'u': ('vocal', 'ʌ', [(f'sˈi? ‖{p}! wˈW!', 2.6) for p in ('ˈʌd', 'ˈʌv', 'hˈʌɡ')], 240, 0),
    'm': ('canto', 'm', [('mˈʌŋki.', 3), ('mˈun.', 3), ('mˈɪlk.', 4), ('mˈWs.', 4)], 500, -2),
    'n': ('canto', 'n', [('nˈOz.', 3), ('nˈɛst.', 4), ('nˈɑt.', 3)], 500, -2),
    'l': ('canto', 'l', [('lˈif.', 3), ('lˈɛmən.', 3), ('lˈIən.', 4), ('lˈʌk.', 3)], 460, -1),
    'r': ('canto', 'ɹ', [('ɹˈObˌɑt.', 3), ('ɹˈæbɪt.', 3), ('ɹˈʌn.', 4), ('ɹˈɑkɪt.', 3)], 420, -1),
    'v': ('cosido', 'v', [(f'sˈi? ‖{p}', 1.4) for p in ('ðə vˈæn!', 'ðə vˈɛst!', 'ə vˈɑ!', 'ə vˈIn!', 'lˈʌvɪŋ.', 'ɡˈɪvɪŋ.', 'ðə vˈYs!')], 340, -3),
    'z': ('cosido', 'z', [(f'sˈi? ‖{p}', 1.5) for p in ('ðə zˈɪp!', 'ðə zˈu!', 'ˈizi.', 'bˈɪzi.', 'lˈAzi.', 'ðə zˈæp!', 'kɹˈAzi.')], 380, -3),
    's': ('aire', 's', [('sˈʌn.', 1.4), ('ˈɛs!', 1), ('bˈʌs.', 1), ('sˈi.', 1.4)], 480, -7),
    'f': ('aire', 'f', [('lˈæfɪŋ.', 1.5), ('stˈʌf.', 1)], 440, -9),       # las de «eff» y «off» se parecían demasiado a la s
    'h': ('aire', 'h', [('hˈʌt.', 1), ('hˈæt.', 1), ('hˈɛlp!', 1)], 280, -9),
    't': ('golpe', 't', [('tˈɜɹɾᵊl!', 1.3), ('tˈʌb!', 1.3), ('tˈIɡəɹ!', 1), ('tˈɛn!', 1), ('tˈu!', 1), ('tˈɑkO!', 1)], 0, -4),
    'p': ('golpe', 'p', [('pˈɪɡ!', 1.3), ('pˈʌp!', 1.3), ('pˈɛn!', 1.3), ('pˈɑp!', 1)], 0, -5),
    'k': ('golpe', 'k', [('kˈæt!', 1.3), ('kˈʌp!', 1.3), ('kˈɪd!', 1.3), ('kˈɑɹ!', 1)], 0, -4),
    'b': ('toque', 'b', [('ðə ‖bˈʌ! wˈW!', 1), ('ə ‖bˈʌ! wˈW!', 1), ('ðə ‖bˈʌ! wˈW!', 1.3)], 170, 0),
    'd': ('toque', 'd', [('ðə ‖dˈʌ! wˈW!', 1), ('ə ‖dˈʌ! wˈW!', 1), ('ðə ‖dˈʌ! wˈW!', 1.3)], 170, 0),
    'g': ('toque', 'ɡ', [('ðə ‖ɡˈʌ! wˈW!', 1), ('ə ‖ɡˈʌ! wˈW!', 1), ('ðə ‖ɡˈʌ! wˈW!', 1.3)], 170, 0),
    'j': ('toque', 'ʤ', [('wˈW! ‖ʤˈʌ!¦ wˈW!', 1), ('wˈW! ‖ʤˈʌ!¦ wˈW!', 1.3)], 210, 0),
    'w': ('toque', 'w', [('wˈW! ‖wˈʌ!¦ wˈW!', 1), ('wˈW! ‖wˈʌ!¦ wˈW!', 1.3)], 200, 0),
    'y': ('toque', 'j', [('wˈW! ‖jˈʌ!¦ wˈW!', 1), ('wˈW! ‖jˈʌ!¦ wˈW!', 1.3)], 200, 0),
    'q': ('toque', 'w', [('ðə kwˈʌ!', 1), ('ə kwˈʌk!', 1), ('ðə kwˈɪk!', 1)], 220, 0),
}
SONIDO['c'] = SONIDO['k']                 # la misma toma, como pide la guía
FORMANTES = {'æ': (870, 1800), 'ɛ': (700, 2000), 'ɪ': (520, 2350), 'ɑ': (850, 1230), 'ʌ': (760, 1420), 'i': (400, 2750), 'u': (420, 1100), 'o': (530, 980), 'e': (470, 2500)}
PROPIAS = {**FORMANTES, 'æ': (990, 1850), 'ɛ': (740, 2040), 'ɪ': (560, 2215), 'ɑ': (812, 1330), 'ʌ': (736, 1620), 'i': (346, 2670)}      # dónde las pone esta voz en palabras de verdad (mediana de 4 a 10 de cada una)
bark = lambda f: 26.81 * f / (1960 + f) - 0.53

def rasgos(a):
    """Cuadros de 5 ms: volumen, voz (0 a 1), parte aguda (dB) y tres formantes."""
    import parselmouth
    from scipy.signal import butter, sosfiltfilt
    a = np.asarray(a, float); h, w = 120, 600; b = sosfiltfilt(butter(4, 900, 'lowpass', fs=SR, output='sos'), a); n = max(1, (len(a) - w) // h)
    vent = np.hanning(w); fr = np.fft.rfftfreq(w, 1 / SR); db, voz, ag, esp = [], [], [], []
    for k in range(n):
        x = a[k * h:k * h + w] * vent; P = np.abs(np.fft.rfft(x)) ** 2 + 1e-12; y = b[k * h:k * h + w]; y = y - y.mean(); c = np.correlate(y, y, 'full')[w - 1:]
        db.append(10 * np.log10(np.square(x).mean() + 1e-12)); ag.append(10 * np.log10(P[fr > 3500].sum() / P.sum())); esp.append(10 * np.log10(np.add.reduceat(P, np.arange(0, len(P), 8))))
        voz.append(float((c[SR // 450:SR // 140] / (c[0] + 1e-12) * w / (w - np.arange(SR // 450, SR // 140))).max()) if np.square(y).mean() > 1e-7 else 0.0)
    s = parselmouth.Sound(a, SR); T = (np.arange(n) * h + w / 2) / SR; F = []
    for mx in (5000, 5500, 6000):
        f = s.to_formant_burg(0.005, 5, mx, 0.025, 50); F.append([[f.get_value_at_time(k, t) for k in (1, 2, 3)] for t in T])
    import warnings
    with warnings.catch_warnings(): warnings.simplefilter('ignore'); F = np.nanmedian(np.array(F), 0)
    return dict(db=np.array(db), voz=np.array(voz), ag=np.array(ag), F=np.nan_to_num(F), esp=np.array(esp), h=h)

def bordes(b, ini=0.010, fin=0.045):
    b = b.copy(); i, j = min(len(b) // 3, int(ini * SR)), min(len(b) // 2, int(fin * SR)); b[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2; b[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2; return b

def alarga(a, ms, f0=None):
    """Alarga (o acorta) un trozo con voz sin cambiarle el timbre; f0=(inicio, fin): curva de tono en Hz."""
    import parselmouth
    from parselmouth.praat import call
    while ms / 1000 * SR > 2.6 * len(a): a = alarga(a, 2500 * len(a) / SR)       # Praat no pasa del triple de una vez
    s = parselmouth.Sound(np.concatenate([np.zeros(480), a, np.zeros(480)]).astype(float), SR); m = call(s, 'To Manipulation', 0.005, 110, 500); d = call('Create DurationTier', 'd', 0, s.duration)
    call(d, 'Add point', 0.02, ms / 1000 * SR / len(a)); call([m, d], 'Replace duration tier')
    if f0:
        t = call('Create PitchTier', 't', 0, s.duration); call(t, 'Add point', 0.02, f0[0]); call(t, 'Add point', s.duration - 0.02, f0[1]); call([m, t], 'Replace pitch tier')
    r = call(m, 'Get resynthesis (overlap-add)').values[0]; return r[480:480 + int(ms / 1000 * SR)].astype(np.float32)

def sopla(a, ms, semilla=0):
    """Alarga un soplo cosiendo pedacitos al azar de sí mismo: el ruido no tiene forma que perder."""
    n, v = int(ms / 1000 * SR), min(len(a), int(0.030 * SR)) // 2 * 2; w = np.sin(np.linspace(0, np.pi, v)) ; r = np.zeros(n + 2 * v); z = np.zeros(n + 2 * v); g = np.random.default_rng(semilla)
    for k in range(0, n + v, v // 2): i = int(g.integers(0, len(a) - v + 1)); r[k:k + v] += a[i:i + v] * w; z[k:k + v] += w ** 2
    return (r / np.sqrt(np.maximum(z, 1e-3)))[v // 2:v // 2 + n].astype(np.float32)

def periodos(x):
    """Los periodos de voz de un trozo: [(dos periodos seguidos, lo que dura el primero)]."""
    import parselmouth
    from parselmouth.praat import call
    s = parselmouth.Sound(np.pad(x, 600).astype(float), SR); p = call(s, 'To PointProcess (periodic, cc)', 120, 400); y = s.values[0]; t = [int(call(p, 'Get time from index', k + 1) * SR) for k in range(call(p, 'Get number of points'))]
    return [(y[max(0, b - (b - a)):c], b - a) for a, b, c in zip(t, t[1:], t[2:]) if 60 < b - a < 200 and 60 < c - b < 200]

def sosten(K, letra, ms, f0, semilla=0, corte=1300):
    """v y z sostenidas. Alargadas a máquina zumbaban siempre igual; aquí la voz de abajo se cose periodo a periodo con trozos de
    verdad, yendo y viniendo, y el roce, con pedacitos al azar de su propio roce, latiendo con la voz. → (sonido, medidas) o None."""
    from scipy.signal import butter, sosfiltfilt, hilbert
    son = SONIDO[letra][1]; T = []; pasa = lambda x, t: sosfiltfilt(butter(4, corte, t, fs=SR, output='sos'), np.pad(x, 600))[600:-600]; e = ESTILOS['explica']; g = np.random.default_rng(semilla); sua = lambda x, n: np.convolve(np.pad(x, n, 'edge'), np.hanning(n + 1 - n % 2) / np.hanning(n + 1 - n % 2).sum(), 'same')[n:-n]
    if letra not in K.trozos:
        for guion, mu in SONIDO[letra][2]:
            j = guion.index('‖'); q = guion.replace('‖', ''); i = q.index(son, j); a, tr = K.di(q, VOZ, vel=e['vel'], tono=e['tono'], mult={i: mu}); a = a / np.abs(a).max(); r = rasgos(a); m = np.zeros(len(r['db']), bool); m[max(0, (tr[i][1] - 300) // r['h'] - 14):(tr[i][2] - 300) // r['h'] + 10] = True
            v = m & (r['voz'] > .8) & (r['db'] > r['db'].max() - 26) & (r['F'][:, 0] < 360) & (((r['ag'] > -34) & (r['ag'] < -6)) if son == 'v' else r['ag'] > -13); u = ventana(v, -r['ag'], 6, 40)
            if u: T.append(a[u[1] * r['h'] + 150:u[2] * r['h'] + 450])
        K.trozos[letra] = sorted(T, key=len, reverse=True)
    T = K.trozos[letra]; P = [p for p in (periodos(pasa(x, 'lowpass')) for x in T) if len(p) >= 4]
    if not P: return None
    P = P[semilla % min(3, len(P))]; n = int(ms / 1000 * SR); lo = np.zeros(n + 1200); k, d, t, deriva = 0, 1, 300, 0.0
    while t < n + 300:
        x, i = P[k]; w = np.concatenate([.5 - .5 * np.cos(np.pi * np.arange(i) / i), .5 + .5 * np.cos(np.pi * np.arange(len(x) - i) / (len(x) - i))]); lo[t - i:t - i + len(x)] += (x - x.mean()) * w
        deriva = .85 * deriva + g.normal(0, .0035); t += round(SR / (np.interp(t / n, np.linspace(0, 1, len(f0)), f0) * (1 + deriva))); k += d      # el tono tiembla un poco, como una voz
        if not 0 <= k < len(P): d = -d; k += 2 * d
    lo = lo[300:300 + n]; rms = lambda x: np.sqrt(np.square(x).mean()); hi = sopla(np.concatenate([pasa(x, 'highpass') for x in T]) if son == 'z' else pasa(saca(K, 'f', *SONIDO['f'][2][0], semilla=semilla)[0][2400:-2400], 'highpass'), ms, semilla);      # el roce de la v es tan débil que se toma de su f
    lat = sua(np.abs(hilbert(lo)), 25); hi = hi * (.45 + .55 * lat / np.percentile(lat, 95))
    hi *= rms(lo) / rms(hi) * (10 ** (-18 / 20) if son == 'v' else rms(pasa(T[0], 'highpass')) / rms(pasa(T[0], 'lowpass'))); y = (lo + hi) * sua(np.interp(np.arange(n), np.array([0, .12, .45, .8, 1]) * n, [0, .8, 1, .85, 0]), 481)
    return bordes((y / np.abs(y).max()).astype(np.float32), .03, .06), dict(coste=0, de=round(len(T[0]) / 24))

def con_voz(K, a, palabra=False, nivel=-11.0):
    """La Z del final de una frase (o la del principio de una palabra) pierde a veces la voz, y para un oído español es una C: «You saved
    the letter C». Donde le falta, se le pone por debajo el zumbido de otra z de esta misma voz, al tono de alrededor."""
    import parselmouth
    from scipy.signal import butter, sosfiltfilt, hilbert
    if 'z' not in K.trozos: sosten(K, 'z', 300, (210, 210))
    n = SR // 200; m = len(a) // n; grave = butter(4, [90, 400], 'bandpass', fs=SR, output='sos'); r = lambda x: 20 * np.log10(np.sqrt(np.mean(x[:m * n].reshape(-1, n) ** 2, 1)) + 1e-7); L, H = r(sosfiltfilt(grave, a)), r(sosfiltfilt(butter(4, 4500, 'highpass', fs=SR, output='sos'), a)); ref = np.percentile(L, 97); L -= ref; H -= np.percentile(H, 97)
    if palabra: b, d = np.flatnonzero(L > -4)[0], 0
    else:                               # hacia atrás desde el final de la última vocal hasta donde empieza
        b = np.flatnonzero(L > -6)[-1]
        while b > 0 and L[max(0, b - 6):b].max() > -9: b -= 1
        d = max(0, b - 34)
    q = [i for i in range(d, b + 4) if H[i] > -14]
    if len(q) < 4: return a
    i, j = max(0, q[0] - (not palabra)), min(m - 1, q[-1] + 3); p = parselmouth.Sound(a.astype(float), SR).to_pitch(.005, 110, 600); f = p.selected_array['frequency']; f0 = np.interp([i * .005, (i + j) * .0025, j * .005], p.xs()[f > 0], f[f > 0])
    lo = sosfiltfilt(butter(3, 420, 'lowpass', fs=SR, output='sos'), np.pad(sosten(K, 'z', (j - i) * 5 + 20, tuple(f0), 1)[0], 600))[600:-600]; e = np.convolve(np.abs(hilbert(lo)), np.ones(240) / 240, 'same'); lo = lo / (e + .05 * e.max()); lo /= np.sqrt(np.square(sosfiltfilt(grave, lo)[200:-200]).mean())
    falta = np.convolve(np.pad(np.sqrt(np.maximum(0, 10 ** (nivel / 10) - 10 ** (L[i:j + 1] / 10))), 2, 'edge'), np.ones(5) / 5, 'valid'); falta[[0, -1]] = 0
    y = a.copy(); k = i * n; w = min(len(lo), len(y) - k); y[k:k + w] += (lo * np.interp(np.arange(len(lo)), (np.arange(len(falta)) + .5) * n, falta) * 10 ** (ref / 20))[:w].astype(np.float32); return y / max(1, np.abs(y).max())

def ventana(vale, coste, minimo, largo):
    """El tramo seguido más largo (hasta `largo` cuadros) donde vale; entre iguales, el de menor coste."""
    mejor = None
    for L in range(min(largo, len(vale)), minimo - 1, -1):
        for k in range(len(vale) - L + 1):
            if vale[k:k + L].all():
                c = float(coste[k:k + L].mean())
                if mejor is None or c < mejor[0]: mejor = (c, k, k + L)
        if mejor: return mejor
    return None

def saca(K, letra, guion, mult, vel=0.9, f0=(222, 205), semilla=0):
    """Un candidato: → (trozo limpio, medidas) o None si en esa palabra no sale."""
    tipo, son, _, ms, _ = SONIDO[letra]; fr = guion.find('‖'); e = ESTILOS['explica']
    if tipo == 'cosido': return sosten(K, letra, ms, (f0[0] - 10, f0[0], f0[1] - 1), semilla)
    if tipo == 'toque' and '¦' in guion:      # la sílaba entera («yuh»), dicha entre otras palabras y con final suave: más natural que cortarla en la vocal
        x = dice(K, guion, vel=e['vel'], viveza=e['viveza'], tono=e['tono'], sola=True, mult={guion.index('ʌ') - 1: mult})
        if x is None: return None
        if son in 'wj':                 # fuera el soplido de delante: se empieza 20 ms antes de la voz
            r = rasgos(np.pad(x, 300)); k = next((k for k in range(len(r['db']) - 4) if ((r['voz'][k:k + 4] > .7) & (r['ag'][k:k + 4] < -12)).all()), 0); x = x[max(0, k * r['h'] - 480):]
        return bordes(x[:int(ms / 1000 * SR)], 0.025 if son in 'wj' else 0.004, 0.07), dict(coste=0)
    i = guion.replace('‖', '').index({'h': guion[2]}.get(son, son), max(0, fr)); a, tr = K.di(guion.replace('‖', ''), VOZ, **(dict(vel=e['vel'], viveza=e['viveza'], tono=e['tono']) if fr > 0 else dict(vel=vel, largo=24)), mult={i: mult}); a = a / np.abs(a).max(); r = rasgos(a); h = r['h']; n = len(r['db'])
    c = lambda x: max(0, min(n, int((x - 300) / h))); fuerte = r['db'] > r['db'].max() - 34; p, q = c(tr[i][1]), c(tr[i][2]); dentro = np.zeros(n, bool); dentro[max(0, p - 14):q + 10] = True
    if tipo == 'vocal':
        m = PROPIAS[son]; d = np.hypot(bark(r['F'][:, 0]) - bark(m[0]), bark(r['F'][:, 1]) - bark(m[1])); u = ventana(dentro & (r['db'] > r['db'].max() - (14 if fr > 0 else 9)) & (r['voz'] > .75) & (d < 1.6), d, 12, 90)
        return None if not u else (bordes(alarga(a[u[1] * h + 180:u[2] * h + 420], ms, f0), 0.012, 0.07), dict(coste=u[0], de=(u[2] - u[1]) * 5))
    if tipo == 'canto':                 # la ventana más quieta (el timbre no se mueve) dentro de la consonante
        v = dentro & (r['voz'] > (.6 if son in 'vz' else .8)) & fuerte; mejor = None
        if son == 'v': v &= (r['F'][:, 0] < 340) & (r['ag'] > -20) & (r['ag'] < -4)      # la v de verdad: poca boca y algo de roce; alrededor el modelo mete vocal
        for L in (30, 24, 18, 13) + ((9, 7) if son == 'v' else ()):
            for k in range(max(0, p - 14), min(n, q + 10) - L):
                if not v[k:k + L].all(): continue
                e, ag = r['esp'][k:k + L], float(np.median(r['ag'][k:k + L])); x = float(e[:, :24].std(0).mean()) + 0.5 * float(r['db'][k:k + L].std()) + 0.13 * (30 - L)
                x += 0.004 * max(0, np.median(r['F'][k:k + L, 2]) - 1700) if son == 'ɹ' else {'v': -0.08, 'z': -0.25}.get(son, 0.12) * ag
                if mejor is None or x < mejor[0]: mejor = (x, k, k + L)
        if not mejor: return None
        x = alarga(a[mejor[1] * h + 240:mejor[2] * h + 360], ms, f0)
        e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); q = np.flatnonzero(e > .5 * np.median(np.sort(e)[-len(e) // 3:]))
        if q[-1] - q[0] < .93 * len(x): x = alarga(x[q[0]:q[-1]], ms, f0)      # de un trozo muy corto, Praat deja mudo el principio
        if son == 'v':                  # al alargarla queda casi en «iii»: se deja solo la voz de abajo y se le pone el roce de su propia f, latiendo con ella
            from scipy.signal import butter, sosfiltfilt, hilbert
            x = sosfiltfilt(butter(4, 1100, 'lowpass', fs=SR, output='sos'), x); s = saca(K, 'f', *SONIDO['f'][2][0])[0]; s = np.resize(s[2400:-2400], len(x)); e = np.abs(hilbert(x)); s = s * (.3 + .7 * e / e.max())
            x = (x + s * np.sqrt(np.square(x).mean() / np.square(s).mean()) * 10 ** (-9 / 20)).astype(np.float32); x /= np.abs(x).max()
        return bordes(x, 0.035, 0.07), dict(coste=round(float(mejor[0]), 2), de=(mejor[2] - mejor[1]) * 5)
    if son == 'h':                      # la h es un soplo con la boca ya puesta en la vocal: aire a través del filtro de la propia voz
        from scipy.signal import lfilter
        u = ventana(dentro & (r['db'] > r['db'].max() - 9) & (r['voz'] > .75), -r['db'], 12, 30)
        if not u: return None
        x = lfilter([1, -.95], [1], a[u[1] * h:u[2] * h + 600]) * np.hanning(u[2] * h + 600 - u[1] * h); R = np.correlate(x, x, 'full')[len(x) - 1:][:23]; R[0] *= 1.001
        from scipy.linalg import solve_toeplitz
        f = np.concatenate([[1], -solve_toeplitz(R[:-1], R[1:])]); y = lfilter([1], np.convolve(f, [1, -.45]), np.random.default_rng(semilla).standard_normal(int(ms / 1000 * SR) + 2400))[2400:]
        return bordes(y / np.abs(y).max(), 0.035, 0.14).astype(np.float32), dict(coste=0, de=(u[2] - u[1]) * 5)
    if tipo == 'aire':
        u = ventana(dentro & (r['voz'] < .45) & (r['db'] > r['db'].max() - 48), -r['db'] - (r['ag'] if son == 's' else 0), 7, 24)
        return None if not u else (bordes(sopla(a[u[1] * h + 200:u[2] * h + 400], ms, semilla), 0.05, 0.09), dict(coste=round(u[0], 1), de=(u[2] - u[1]) * 5))
    # golpes y toques: la explosión es el salto de los agudos; la voz empieza cuando la onda se repite
    from scipy.signal import butter, sosfiltfilt
    x = sosfiltfilt(butter(4, 1500, 'highpass', fs=SR, output='sos'), a); w = 48; e = 10 * np.log10(np.square(x[:len(x) // w * w].reshape(-1, w)).mean(1) + 1e-9); k0, k1 = max(4, (tr[i - (letra == 'q')][1] - 1700) // w), (tr[i][2] + 2400) // w
    s = np.array([e[k:k + 3].mean() - e[max(0, k - 6):k].mean() if e[k:k + 3].mean() > e.max() - 32 else 0 for k in range(k0, min(k1, len(e) - 3))]); z = (k0 + int(np.argmax(s > .7 * s.max()))) * w
    if tipo == 'golpe':
        von = next((k * h + 240 for k in range(c(z) + 3, n - 4) if (r['voz'][k:k + 4] > .72).all() and r['db'][k + 3] > r['db'].max() - 22), None)
        if von is None or not 0.02 * SR < von - z < 0.16 * SR: return None
        return bordes(a[max(0, z - 72):von], 0.002, min(0.03, (von - z) / SR * .45)), dict(coste=0, vot=round((von - z) / 24), salto=round(float(s.max())))
    if letra in 'wy':
        k = next(k for k in range(n) if (r['db'][k:k + 3] > r['db'].max() - 16).all()); z = k * h
    if son in 'bdɡ': y = z - int(0.045 * SR)       # un poco de la voz de antes de la explosión: es lo que distingue la b de la p
    else: y = z - 72
    return bordes(a[max(0, y):z + int(ms / 1000 * SR)], 0.012 if son in 'bdɡ' else 0.004, 0.07 if fr > 0 else 0.05), dict(coste=0, salto=round(float(s.max())), antes=round((z - y) / 24))

def revisa(letra, a):
    """Lo que tiene que cumplir un sonido suelto, medido sobre el trozo ya acabado. → (fallos, medidas)."""
    tipo, son, *_ = SONIDO[letra]; r = rasgos(np.concatenate([np.zeros(720), a, np.zeros(720)])); v = r['db'] > r['db'].max() - 14; F = np.median(r['F'][v], 0); voz = float((r['voz'][v] > .7).mean()); ag = float(np.median(r['ag'][v])); ms = len(a) / SR * 1000
    P = np.abs(np.fft.rfft(a)) ** 2; f = np.fft.rfftfreq(len(a), 1 / SR); centro = float((P * f).sum() / P.sum()); m = dict(ms=round(ms), voz=round(voz, 2), agudo=round(ag, 1), centro=round(centro), F=[int(x) for x in F]); mal = []
    def pide(ok, por): ok or mal.append(por)
    if tipo == 'vocal':
        d = {k: float(np.hypot(bark(F[0]) - bark(x), bark(F[1]) - bark(y))) for k, (x, y) in PROPIAS.items()}; o = sorted(d, key=d.get); q = np.flatnonzero(v); t = len(q) // 3
        g = float(abs(bark(np.median(r['F'][q[:t], 1])) - bark(np.median(r['F'][q[-t:], 1])))); m.update(parecida=o[0], margen=round(d[o[1]] - d[son], 2) if o[0] == son else round(d[o[0]] - d[son], 2), desliza=round(g, 2))
        pide(o[0] == son, f'suena más a {o[0]}'); pide(voz > .85, 'sin voz'); pide(g < 1.3, 'se desliza como un diptongo')
    elif tipo in ('canto', 'cosido'):
        pide(voz > .8, 'le falta voz')
        if son in 'mn': pide(ag < -30 and F[0] < 450, 'no es nasal')
        if son == 'ɹ': pide(F[2] < 2200, 'F3 alta: no es r inglesa')
        if son == 'l': pide(F[0] < 560 and F[1] < 1600 and F[2] > 2100, 'no es l')
        if son == 'z': pide(ag > -14, 'no zumba')
        if son == 'v': pide(-26 < ag < -4 and F[0] < 380, 'no es v')
    elif tipo == 'aire':
        pide(voz < .1, 'lleva voz')
        if son == 's': pide(centro > 6000, 's apagada')
        if son == 'f': pide(3000 < centro < 8000, 'f rara')
        if son == 'h': pide(centro < 4000, 'h silbante')
    elif tipo == 'golpe': pide(voz < .1, 'lleva voz: «uh»'); pide(38 < ms < 130, 'dura mal')
    else:
        w = r['voz'][:max(8, int(.045 * SR / r['h']))]; m['voz_antes'] = round(float((w > .7).mean()), 2); pide(voz > .4, 'le falta voz')
        if son in 'bdɡ': pide(m['voz_antes'] > .3, 'sin voz antes: suena a p, t o k')
        if letra == 'q': pide(m['voz_antes'] < .2, 'la k lleva voz delante')
        ms -= 40 * (letra in 'qwy')
        pide(ms < 230, 'demasiada vocal')
    return mal, m

def sonidos_sueltos(K, trabajo, letras=None, otra=False):
    """Prueba todos los recortes de cada letra y guarda los dos mejores en trabajo/sonidos."""
    import soundfile as sf
    d = Path(trabajo) / 'sonidos'; d.mkdir(parents=True, exist_ok=True); F = d / 'fichas.json'; T = json.loads(F.read_text()) if F.exists() else {}
    for l in letras or SONIDO:
        if l == 'c' or (l in T and not otra): continue
        C = []
        for n, (g, mu) in enumerate(SONIDO[l][2]):
            x = saca(K, l, g, mu, semilla=n)
            if x: mal, m = revisa(l, x[0]); C.append((len(mal), x[1]['coste'] + 0.6 * n * (SONIDO[l][0] in ('golpe', 'toque') or '‖' in g) - 2 * max(0, m.get('margen', 0)) - 0.02 * m['ms'] * (SONIDO[l][0] == 'golpe'), x[0], dict(de=g, falla=mal, **m)))
            if SONIDO[l][0] == 'cosido': break
        C.sort(key=lambda c: c[:2]); T[l] = [c[3] for c in C]
        if C and SONIDO[l][0] in ('vocal', 'cosido'):      # tres veces la mejor, cada una con su melodía y su duración, sin volver a estirar lo estirado
            g, mu = next((g, mu) for g, mu in SONIDO[l][2] if g == C[0][3]['de']); q = SONIDO[l]; C = []
            for k, (f0, z) in enumerate((((222, 205), 1), ((214, 196), .93), ((228, 200), 1))):
                SONIDO[l] = (*q[:3], q[3] * z, q[4]); x = saca(K, l, g, mu, f0=f0, semilla=k)[0]; SONIDO[l] = q; sf.write(d / f'{l}.{k}.wav', x, SR, subtype='FLOAT'); mal, m = revisa(l, x); T[l][0]['falla'] += mal; print('  ', k, mal, m)
        for k, c in enumerate(C[:2]): sf.write(d / f'{l}.{k}.wav', c[2], SR, subtype='FLOAT')
        F.write_text(json.dumps(T, ensure_ascii=False, indent=1)); print(l, len(T[l]), 'recortes;', T[l][0] if T[l] else 'NINGUNO', flush=True)
    return T

# ───────────────────────── 7. Los «suena» ─────────────────────────
# «*»: el sonido suelto. Lo demás, fonemas; «¦» corta ahí, para que la voz quede en suspenso, como quien va a seguir.
def _dice(n, veces, palabra): return [f'{NOMBRES[n]} sˈɛz,¦ ðˈɪs.', *'*' * veces, palabra]
SUENA = {**{l: _dice(l, 3, p) for l, p in dict(a='ˈæpᵊl!', s='sˈʌn!', i='ˈɪɡlu!', d='dˈɑlfən!', f='fˈɪʃ!', n='nˈOz!', o='ˈɑktəpəs!', l='lˈɛmən!', g='ɡˈOt!', b='bˈɛɹ!', e='ˈɛləfənt!', w='wˈɔɾəɹmˌɛlən!',
                                              j='ʤˈɛlifˌɪʃ!', u='ˈʌmbɹˌɛlə!', z='zˈibɹə!', y='jˈOjˌO!', v='vɑlkˈAnO!').items()},
         'n': ['ðə lˈɛɾəɹ ˈɛn sˌɛz,¦ ðˈɪs.', '*', '*', '*', 'nˈOz!'],      # «N says» a secas se oía «and says»
         'm': _dice('m', 2, 'mˈʌŋki!'), 'r': _dice('r', 1, 'ɹˈObˌɑt!'),
         't': ['tˈi.', '*', '*', 'tˈɜɹɾᵊl!'], 'p': ['pˈi.', '*', '*', 'pˈɪɡ!'], 'c': ['sˈi.', '*', '*', 'kˈæt!'], 'k': ['kˈA, ʤˈʌst lˈIk sˈi.', '*', '*', 'kOˈɑlə!'],
         'h': ['ˈAʧ sˈɛz,¦ ðˈɪs.', '*', 'lˈIk wˌɛn jʊɹ ˈWt ʌv bɹˈɛθ.', '*', '*', 'hˈæt!'], 'q': ['kjˈu ænd jˈu sˈA,¦ ðˈɪs.', '*', '*', '*', 'kwˈin!']}      # la x no se dice suelta: va como una frase normal

def activo(a):
    """Volumen (dB) de la parte que suena, sin contar los silencios."""
    db, _ = V.envolvente(a, SR, 10); return float(10 * np.log10(np.mean(10 ** (db[db > db.max() - 18] / 10))))

def monta(K, J, x, trabajo, modelos, ronda=0):
    """Un «suena» entero: la frase y la palabra, elegidas entre varias tomas, con los sonidos sueltos en medio."""
    import soundfile as sf
    l = x['pack']; s0 = 'k' if l == 'c' else l; d = Path(trabajo) / 'sonidos'; tipo, son, _, ms, dB = SONIDO[l]; e = ESTILOS['explica']; piezas, puestas, fich, esp, cortes = [], 0, [], [], []
    lee = lambda k: sf.read(d / f'{s0}.{k}.wav', dtype='float32')[0]; base = lee(0); F = json.loads((d / 'fichas.json').read_text())[s0]; hay2 = len(F) > 1 and not F[1]['falla']
    pal = re.sub(r'(.)\1\1+', r'\1', limpia(x['texto'], l)[-1])      # «rrrobot» es «robot»
    for n, p in enumerate(SUENA[l]):
        if p == '*':
            b = base
            if puestas and (d / f'{s0}.2.wav').exists(): b = lee(puestas)
            elif puestas and tipo in ('vocal', 'canto'): b = bordes(alarga(base, ms * (0.94 if puestas == 1 else 1.0), ((214, 196), (228, 200))[puestas - 1]), 0.02, 0.07)
            elif puestas == 1 and hay2: b = lee(1)
            b = b * 10 ** ((-20 + dB - activo(b)) / 20); esp += [son] if l != 'q' else ['k', 'w']; puestas += 1
        else:
            fin = n == len(SUENA[l]) - 1; C = []
            for k, (v, mz) in enumerate(((0.95, None), (1.0, {'af_heart': 1}), (0.9, {'af_heart': .4, 'af_sarah': .6}))):
                # como las demás (véase recetas): detrás de otra palabra y con su propia melodía
                q = (k + ronda) % 3; an = ('wˈW! ', 'sˈi? ')[q % 2]; s = p.rstrip('.!')
                if ' ' in p: b = dice(K, f'{an}‖{p}', mz, vel=e['vel'] * .92 * v * (1 + .03 * ronda), viveza=e['viveza'], tono=e['tono'], sola='frase')
                else: b = dice(K, f'{an}‖{s}!' + '¦ wˈW!' * (q < 2), mz, vel=.8 * v * (1 + .03 * ronda), viveza=e['viveza'], tono=e['tono'], sola=True, mult=estira(s, 5, q < 2))
                if b is None: continue
                f, o = J.fonetica(b, sonidos(p.split('¦')[0])); m = oreja(b)
                # y que Whisper oiga lo que toca: la palabra, o «L says», sin nada pegado
                toca = [pal] if fin else limpia({'k': 'K just like C', 'q': 'Q and U say', 'n': 'The letter N says', **dict.fromkeys('tpc', l.upper())}.get(l, l.upper() + ' says'), l) if not n else None
                if toca: f -= (1 if fin else 0.5) * distancia(toca, limpia(J.whisper(b, 'small.en')[0], l))
                C.append((f + 0.04 * min(m['melodia'], 4.5) - abs(np.log2(max(m['tono'], 90) / 212)), b, dict(pieza=p, fon=round(f, 2), oido=o, tono=m['tono'])))
            C.sort(key=lambda c: -c[0]); b = C[0][1] * 10 ** ((-20 - activo(C[0][1])) / 20); fich.append(C[0][2]); esp += sonidos(p.split('¦')[0])
        if piezas: piezas.append(np.zeros(int(SR * (0.20 if p == '*' and puestas == 1 else 0.24))))
        if p == '*': cortes.append((sum(map(len, piezas)), sum(map(len, piezas)) + len(b)))      # dónde cae cada sonido, para poder revisarlo
        piezas.append(b)
    a = np.concatenate(piezas); a = (a / np.abs(a).max()).astype(np.float32); f, o = J.fonetica(a, esp); w = J.whisper(a, 'small.en')[0]; dura = len(a) / SR
    oyo = limpia(w, l); m = dict(fon=round(f, 2), oido=o, small=w, dur=round(dura, 2), piezas=fich, cortes=cortes, **oreja(a)); m['bien'] = pal in oyo or ''.join(oyo).endswith(pal); m['gracia'] = 0; m['nota'] = round(f - (not m['bien']), 3)
    return a, m, ' · '.join(SUENA[l])

# ───────────────────────── 8. Grabar ─────────────────────────
def lista(solo=None): return [x for x in json.loads(FRASES.read_text()) if not solo or re.search(solo, clave(x))]
def ficha(o, x): return Path(o.trabajo) / 'tomas' / 'en' / x['pack'] / f"{x['id']}.json"
def hecha(o, x):
    f = ficha(o, x); return f.exists() and json.loads(f.read_text())['texto'] == x['texto']

def graba_una(o, K, J, x):
    todas = []
    for ronda in range(2 + o.rondas):
        if x['id'] == 'suena' and x['pack'] in SUENA:
            a, m, g = monta(K, J, x, o.trabajo, o.modelos, ronda); todas.append((m, a, g))
        else:
            nuevas = []
            for g, k in recetas(x, o.modelos, ronda)[:o.tomas]:
                a = dice(K, g, **k)
                if a is None or len(a) < 0.15 * SR: continue
                if clave(x) == 'x/suena': a = separa(a)
                if x['pack'] == 'z' and (x['id'][:2] == 'p_' or re.search('Z[.!?]$', x['texto'])): a = con_voz(K, a, x['id'][:2] == 'p_')
                ab = K.abierta; nuevas.append((nota(J, a, x, g), a, g)); nuevas[-1][0]['abierta'] = ab; nuevas[-1][0]['ajustes'] = {i: round(j, 3) if isinstance(j, float) else j for i, j in k.items() if i != 'mult'}
            # lo que se resta por una S que tira a «ass». Tras otra vocal la medida se confunde: si el reconocedor oye una ɛ limpia al final, manda él
            abre = lambda m: 0.8 * max(0, m['abierta'] or 0) * (0.2 if re.search('ɛ [flmns]$|ɛ k s$', m['oido']) else 1)
            nuevas.sort(key=lambda t: abre(t[0]) - t[0]['nota'] - t[0]['gracia'])
            for m, a, g in nuevas[:6 if corto(x) else 3 if x['pack'] in 'flmnsx' else 2]:         # Whisper small, solo a las mejores (a las cortas, todas)
                m.update(nota(J, a, x, g, fino=True)); m['nota'] = round(m['nota'] - abre(m), 3); m['bien'] = m['bien'] and abre(m) < 0.64 and not re.search(r'\bass\b', (m['small'] + m['tiny']).lower())
            todas += [t for t in nuevas if 'bien' in t[0]]
        if any(t[0]['bien'] for t in todas): break
    todas.sort(key=lambda t: (not t[0]['bien'], -t[0]['nota'] - t[0]['gracia'])); return todas      # nunca una mal oída si hay otra bien oída

def graba(o):
    import soundfile as sf
    T = [x for x in lista(o.solo) if o.otra_vez or not hecha(o, x)]; t0 = time.time()
    if not T: return print('nada que grabar')
    K, J = Kokoro(o.modelos, o.trabajo), Oidos(o.modelos); sonidos_sueltos(K, o.trabajo, sorted({'k' if x['pack'] == 'c' else x['pack'] for x in T if x['id'] == 'suena' and x['pack'] in SUENA}))
    for n, x in enumerate(T, 1):
        S = graba_una(o, K, J, x); f = ficha(o, x); f.parent.mkdir(parents=True, exist_ok=True)
        S = S[:6 if corto(x) else 2]        # de las cortas se guardan todas, por si hay que elegir otra a mano
        for k, (m, a, g) in enumerate(S): sf.write(f.with_suffix(f'.{k}.wav'), a, SR, subtype='FLOAT')
        f.write_text(json.dumps(dict(texto=x['texto'], elegida=0, probadas=len(S), tomas=[dict(m, guion=g) for m, _, g in S]), ensure_ascii=False, indent=1)); m = S[0][0]
        print(f"{n}/{len(T)} {time.time() - t0:.0f}s {clave(x)} {'bien' if m['bien'] else 'DUDOSA'} {m['nota']} {m['dur']}s | {x['texto']} | {m['small']} | {m['oido']}", flush=True)

# ───────────────────────── 9. Paquetes y revisión ─────────────────────────
def mp3(a):      # 56 kb/s, como el español; a 24 kHz, que es todo lo que da el modelo
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=a.tobytes(), capture_output=True, check=True).stdout

def empaqueta(o):
    """Lo que no tenga tomas en DIR se queda con la voz que ya había en audio/en: así se puede repetir una sola frase. Una letra a medias
    no se empaqueta, salvo con --a-medias; en «comun» vale lo que haya."""
    import soundfile as sf
    G = {}; total = 0; H = paquetes()
    for x in lista(): G.setdefault(x['pack'], []).append(x)
    for pack, X in G.items():
        T = [x for x in X if hecha(o, x)]; hay = [x for x in X if x in T or tuple(clave(x).split('/')) in H]
        if not T or (len(hay) < len(X) and pack != 'comun' and not o.a_medias): continue
        D = {}
        for x in hay:
            if x not in T: D[x['id']] = base64.b64encode(H[pack, x['id']]).decode(); continue
            f = ficha(o, x); D[x['id']] = base64.b64encode(mp3(V.acaba(sf.read(f.with_suffix(f".{json.loads(f.read_text())['elegida']}.wav"), dtype='float32')[0]))).decode()
        f = V.AUDIO / 'en' / f'{pack}.js'; f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text('globalThis.J=globalThis.J||{};J.audio=J.audio||{};\n/* Generado con tools/voces-en.py. Voz y licencia: audio/CREDITOS.md */\n' + f'J.audio["en/{pack}"]={{\n' + ',\n'.join(f'"{i}":"{b}"' for i, b in D.items()) + '\n};\n')
        total += f.stat().st_size; print(f'en/{pack}', len(D), 'de', len(X), 'clips,', len(T), 'de las tomas,', f.stat().st_size // 1024, 'KB', flush=True)
    print(total // 1024, 'KB')

def paquetes(): return {k[1:]: b for k, b in V.lee_paquetes().items() if k[0] == 'en'}

def comprueba(o):
    hay = paquetes(); quiero = {(x['pack'], x['id']) for x in lista()}; print(f'{len(quiero)} locuciones pedidas, {len(hay)} en audio/en. Faltan {len(quiero - set(hay))}, sobran {len(set(hay) - quiero)}'); M = []
    for k, b in sorted(hay.items()): a = V.descodifica(b, SR); M.append((k, len(a) / SR, V.sonoridad(a), V.pico(a)))
    if M: print(f'{sum(m[1] for m in M) / 60:.1f} min; LUFS {min(m[2] for m in M):.1f} a {max(m[2] for m in M):.1f}, mediana {np.median([m[2] for m in M]):.1f}; pico máximo {max(m[3] for m in M):.1f} dBTP')
    for m in M:
        if m[1] < 0.25 or abs(m[2] - V.LUFS) > 1.5 or m[3] > -1: print('  revisar', '/'.join(m[0]), f'{m[1]:.2f}s {m[2]:.1f} LUFS {m[3]:.1f} dBTP')

def verifica(o):
    """Whisper small escucha los MP3 finales, como los oirá el niño."""
    hay = paquetes(); J = Oidos(o.modelos); mal = 0; T = [x for x in lista(o.solo) if (x['pack'], x['id']) in hay]
    for x in T:
        w = J.whisper(V.descodifica(hay[x['pack'], x['id']], SR), 'small.en')[0]; ok = limpia(w, x['pack']) == limpia(x['texto'], x['pack'])
        if not ok: mal += 1; print('  ', clave(x), '|', x['texto'], '|', w, flush=True)
    print(f'{len(T) - mal} de {len(T)} exactas')

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('que', choices=['graba', 'empaqueta', 'verifica', 'comprueba'])
    p.add_argument('--modelos', default='modelos'); p.add_argument('--trabajo', default='trabajo-voces-en', help='tomas intermedias, fuera del repositorio')
    p.add_argument('--solo', help='expresión regular sobre pack/id'); p.add_argument('--otra-vez', action='store_true'); p.add_argument('--rondas', type=int, default=0, help='rondas de más para las difíciles')
    p.add_argument('--tomas', type=int, default=4, help='tomas por ronda'); p.add_argument('--a-medias', action='store_true')
    o = p.parse_args(); globals()[o.que](o)
