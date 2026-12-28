"""Copia a img/cosas/<id>.webp la versión 3D de cada dibujo que usa el juego (Fluent Emoji de Microsoft, licencia MIT).
Uso: python3 tools/cosas3d.py <carpeta assets de @lobehub/fluent-emoji-3d> [dibujos…]   (necesita Pillow; sin nombres, toda la tabla)
Para una palabra nueva: apunta aquí el nombre de su dibujo y su código unicode, y vuelve a ejecutarlo.
Los de PROPIOS no salen del paquete, o no se entendían: se esculpen aquí mismo, y solo si se piden por su nombre (o «propios» = todos).
Esos necesitan el Python de tools/3d/escultura (numpy, scipy, scikit-image, fontTools…) y tardan de 5 a 40 s cada uno."""
import os, sys
from PIL import Image, ImageChops, ImageFilter
TABLA = """
airplane=2708 deciduous-tree=1f333 honeybee=1f41d elephant=1f418 star=2b50 ladder=1fa9c desert-island=1f3dd magnet=1f9f2 church=26ea bear=1f43b
eye=1f441 ewe=1f411 grapes=1f347 unicorn=1f984 keycap-1=0031-fe0f-20e3 monkey-face=1f435 red-apple=1f34e motorcycle=1f3cd raised-hand=270b duck=1f986
pizza=1f355 octopus=1f419 dog-face=1f436 sun=2600 watermelon=1f349 chair=1fa91 snake=1f40d crescent-moon=1f319 lion=1f981 open-book=1f4d6 lemon=1f34b
tiger-face=1f42f turtle=1f422 tomato=1f345 locomotive=1f682 game-die=1f3b2 dolphin=1f42c tooth=1f9b7 t-rex=1f996 cloud=2601 tangerine=1f34a nose=1f443
nest-with-eggs=1faba sunflower=1f33b fire=1f525 seal=1f9ad ghost=1f47b frog=1f438 robot=1f916 wrapped-gift=1f381 mouse-face=1f42d house=1f3e0
rabbit-face=1f430 rocket=1f680 crown=1f451 spouting-whale=1f433 womans-boot=1f462 bicycle=1f6b2 owl=1f989 cat-face=1f431 rooster=1f413 balloon=1f388
guitar=1f3b8 soft-ice-cream=1f366 egg=1f95a ant=1f41c helicopter=1f681 giraffe=1f992 soap=1f9fc amphora=1f3fa boy=1f466 pineapple=1f34d
snow-capped-mountain=1f3d4 spider=1f577 cow-face=1f42e volcano=1f30b violin=1f3bb candle=1f56f cheese-wedge=1f9c0 mosquito=1f99f package=1f4e6
koala=1f428 kiwi-fruit=1f95d martial-arts-uniform=1f94b taxi=1f695 saxophone=1f3b7 boxing-glove=1f94a yo-yo=1fa80 motor-boat=1f6e5
person-in-lotus-position=1f9d8 mans-shoe=1f45e fox=1f98a carrot=1f955 wireless=1f6dc sandwich=1f96a sauropod=1f995 flying-saucer=1f6f8 rainbow=1f308
trophy=1f3c6 drum=1f941 soccer-ball=26bd basketball=1f3c0 castle=1f3f0 ferris-wheel=1f3a1 roller-coaster=1f3a2 racing-car=1f3ce sailboat=26f5
ship=1f6a2 palm-tree=1f334 cactus=1f335 mushroom=1f344 butterfly=1f98b shark=1f988 whale=1f40b penguin=1f427 panda=1f43c dragon=1f409 alien=1f47d
jack-o-lantern=1f383 ice-cream=1f368 doughnut=1f369 birthday-cake=1f382 gem-stone=1f48e kite=1fa81 artist-palette=1f3a8 pencil=270f
"""
# solo los usa la versión en inglés (tools/en)
TABLA_EN = """
angry-face=1f620 astronaut=1f9d1-200d-1f680 automobile=1f697 banana=1f34c bat=1f987 bathtub=1f6c1 bed=1f6cf beetle=1fab2 beverage-box=1f9c3 billed-cap=1f9e2
briefs=1fa72 canned-food=1f96b chicken=1f414 child=1f9d2 crab=1f980 crocodile=1f40a crying-face=1f622 cup-with-straw=1f964 electric-plug=1f50c fish=1f41f foot=1f9b6
goal-net=1f945 goat=1f410 gorilla=1f98d high-voltage=26a1 hot-face=1f975 hugging-face=1f917 hut=1f6d6 jar=1fad9 jeans=1f456 jellyfish=1fabc kangaroo=1f998 key=1f511
keycap-0=0030-fe0f-20e3 keycap-10=1f51f keycap-6=0036-fe0f-20e3 keycap-9=0039-fe0f-20e3 lady-beetle=1f41e lollipop=1f36d maple-leaf=1f341 minibus=1f690
otter=1f9a6 pen=1f58a person-running=1f3c3 pig-face=1f437 pot-of-food=1f372 pushpin=1f4cc rat=1f400 red-heart=2764 red-question-mark=2753 safety-vest=1f9ba
shushing-face=1f92b socks=1f9e6 spider-web=1f578 steaming-bowl=1f35c taco=1f32e tent=26fa top-hat=1f3a9 triangular-flag=1f6a9 umbrella=2602 up-arrow=2b06 window=1fa9f
wolf=1f43a wood=1fab5 world-map=1f5fa worm=1fab1 yarn=1f9f6 yawning-face=1f971 zebra=1f993
"""
de, a = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/cosas')
busca = lambda codigo: next((f for s in ('', '-fe0f') if os.path.exists(f := os.path.join(de, codigo + s + '.webp'))), None)
def guarda(im, nombre):
    sale = os.path.join(a, nombre + '.webp')
    for q, alfa in ((88, 90), (82, 90), (76, 90), (70, 85), (64, 75), (58, 60), (52, 40)):  # menos de 9 KB cada uno
        im.save(sale, quality=q, alpha_quality=alfa, method=6)
        if os.path.getsize(sale) < 8900: break

# ---------- los propios: formas de tools/3d/escultura/dino_base.py, en la caja del dibujo plano por 10 (320×320, y hacia abajo) más la z hacia quien mira ----------
def propios(cuales):
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '3d/escultura')); sys.dont_write_bytecode = True
    import numpy as np, dino_base as B
    from dino_base import V, E, tubo, inflada, junta, corte, menos, pincho, aro, svg, trazo, el, une, poli, pon2, caja, elip, largo, inter, resta, rot, evalua
    rgb = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); U = lambda *q: V(*q) / np.linalg.norm(q)
    SOL, CIELO, REBOTE = U(-.42, -.78, .62), U(.75, -.15, .55), U(.35, .9, .15)
    en = lambda f, x, y, z, R=np.eye(3): lambda p: f((p - V(x, y, z)) @ R)

    def pinta(piezas, giro=(0, 0), cen=(160, 160, 0), k=1, lado=192, ss=3, lejos=1500):
        """foto con la luz de Fluent. piezas: [forma, color, {g: color de abajo, brillo, rebote, zonas: [(color o [arriba, abajo], forma plana o volumen)]}]"""
        n = lado * ss; e = 160 + ((np.arange(n) + .5) / n * 320 - 160) / k; X, Y = (q.ravel() for q in np.meshgrid(e, e))
        R = rot('y', giro[0]) @ rot('x', giro[1]); o = V(160, 160, lejos); d = np.stack([X, Y, np.zeros(n * n)], -1) - o; d /= largo(d)[:, None]
        O, D, F = (o - V(160, 160, 0)) @ R.T + V(*cen), d @ R.T, [p[0] for p in piezas]; todo = lambda P: np.min([f(P) for f in F], 0)
        t = np.full(n * n, lejos - 330.); vivo = np.arange(n * n); da = np.zeros(n * n, bool)
        for _ in range(110):  # avanza cada rayo hasta tocar
            q = evalua(todo, O + D[vivo] * t[vivo][:, None]); h = q < .12; da[vivo[h]] = True; t[vivo] += q * .9; vivo = vivo[~h & (t[vivo] < lejos + 330)]
            if not len(vivo): break
        I = np.flatnonzero(da); P = O + D[I] * t[I][:, None]; quien = np.argmin([evalua(f, P) for f in F], 0); N = B.grad_(todo, P, .35)
        hueco, w = np.ones(len(I)), 1.  # rincones más oscuros
        for h in (5, 12, 25, 45): hueco -= w * np.clip(h - evalua(todo, P + N * h), 0, None) / h * .3; w *= .75
        hueco = np.clip(hueco, 0, 1); K = SOL @ R.T; som, s = np.ones(len(I)), np.full(len(I), 6.)
        for _ in range(14): q = evalua(todo, P + N * 1.5 + K * s[:, None]); som = np.minimum(som, np.clip(q / s * 5 + .25, 0, 1)); s += np.clip(q, 5, 24)
        N, Q, col = N @ R, -d[I], np.zeros((len(I), 3))
        for j, (_, c, *m) in enumerate(piezas):
            i = np.flatnonzero(quien == j); m = m[0] if m else {}
            if not len(i): continue
            p, nn, y = P[i], N[i], P[i][:, 1]; g = m.get('g') or B.tono(c, .88, 1.08, 330, 16); br = m.get('brillo', .35)
            y = np.clip((y - np.percentile(y, 3)) / max(np.ptp(y) * .95, 20), 0, 1)[:, None]; b = rgb(c) * (1 - y) + rgb(g) * y
            for zc, zf in m.get('zonas', ()):
                e = zf(p) if zf.__code__.co_argcount == 1 else zf(p[:, 0], p[:, 1]); q = np.clip(.5 - e / 1.2, 0, 1)[:, None]; zc = [zc, zc] if isinstance(zc, str) else zc
                b = b * (1 - q) + (rgb(zc[0]) * (1 - y) + rgb(zc[1]) * y) * q
            x = np.clip((.25 + .75 * np.clip(nn @ SOL * .5 + .5, 0, 1) ** 1.15) * (.62 + .38 * som[i]) * (.5 + .5 * hueco[i]) * 1.28, 0, 1.12)[:, None]
            osc = b * b * (1.05 - .25 * b.mean(1, keepdims=True)) * V(.86, .78, 1.02) + V(.02, 0, .05)  # la sombra, más viva y hacia el violeta
            q = osc * (1 - np.minimum(x, 1)) + b * np.minimum(x, 1) + np.maximum(x - 1, 0) * (1 - b) * .6; fr = 1 - np.clip((nn * Q[i]).sum(1), 0, 1)
            q += (np.clip(nn @ REBOTE, 0, 1) * fr ** 1.2 * hueco[i])[:, None] * V(.38, .14, .32) * m.get('rebote', 1) + (np.clip(nn @ CIELO, 0, 1) ** 3 * fr ** 1.5)[:, None] * V(.18, .2, .26)
            h = np.clip(nn @ U(*(SOL + V(0, 0, 1))), 0, 1); col[i] = q + ((h ** (18 + 90 * br) * br * .75 + h ** 7 * .1 * min(br * 2, 1)) * som[i])[:, None]
        A = np.zeros((n * n, 4)); A[I, :3] = np.clip(col, 0, 1); A[I, 3] = 1; A = A.reshape(lado, ss, lado, ss, 4)
        A = np.concatenate([A[..., :3].sum((1, 3)) / np.maximum(A[..., 3:].sum((1, 3)), 1), A[..., 3:].mean((1, 3))], -1)
        return Image.fromarray(np.round(A * 255).astype(np.uint8), 'RGBA')

    def encima(codigo, k, x, piezas, sombra=.3, baja=5):
        """un dibujo de Fluent reducido (k), con el pie en (x, 303), y piezas nuestras por delante que le echan un poco de sombra"""
        b = Image.open(busca(codigo)).convert('RGBA'); w = round(192 * k); L = Image.new('RGBA', (192, 192)); L.alpha_composite(b.resize((w, w), Image.LANCZOS), (round(x * .6 - w / 2), round(303 * .6 - w * .9375)))
        q = pinta(piezas); s = np.array(ImageChops.offset(q.getchannel('A'), 0, baja).filter(ImageFilter.GaussianBlur(3)))[..., None] / 255 * sombra
        n = np.array(L).astype(float); n[..., :3] = n[..., :3] * (1 - s) + V(110, 40, 40) * s; L = Image.fromarray(n.astype(np.uint8), 'RGBA'); L.alpha_composite(q); return L

    def iglu():
        c, r = V(160, 288, -30), V(138, 222, 130); filas, veces = [0, 17, 34, 50.5, 66], [16, 16, 13, 9]
        def cupula(p, junta_=False):  # media bola de bloques: filas por altura y cortes alternos
            q = (p - c) / r; la = np.degrees(np.arcsin(np.clip(-q[:, 1] / np.maximum(largo(q), 1e-6), -1, 1))); lo = np.degrees(np.arctan2(q[:, 0], q[:, 2])); d = np.full(len(p), 99.)
            for l in filas[1:]: d = np.minimum(d, np.abs(la - l) * 3.1)
            for i, v in enumerate(veces): g = 360 / v; e = np.abs((lo + (g / 2 if i % 2 else 0) + g / 2) % g - g / 2) * 2.45 * np.cos(np.radians(la)); d = np.where((la > filas[i]) & (la <= filas[i + 1]), np.minimum(d, e), d)
            return d - 3.4 if junta_ else elip(p, c, r) + 5.5 * np.exp(-(d / 5.5) ** 2)
        arco = lambda w, y: svg(f'M{160 - w} 300V{y}C{160 - w} {y - w * 1.3} {160 + w} {y - w * 1.3} {160 + w} {y}V300Z'); fuera, puerta = arco(66, 232), arco(39, 240)
        juntas = lambda x, y: np.where(y > 245, np.minimum(np.abs(y - 250), np.abs(y - 276)), np.abs((np.degrees(np.arctan2(x - 160, 240 - y)) + 18) % 36 - 18) * .9) - 1.7
        tunel = menos(lambda p: inter(fuera(p[:, 0], p[:, 1]), np.maximum(p[:, 2] - 150, 30 - p[:, 2]), 14), lambda p: puerta(p[:, 0], p[:, 1]), 7); suelo = lambda p: p[:, 1] - 288
        return pinta([[corte(cupula, suelo, 6), '#ecf6ff', dict(g='#a3cffb', zonas=[('#7fb4f0', lambda p: cupula(p, True))], brillo=.25, rebote=.35)],
            [corte(lambda p: tunel(p) + 3.5 * np.exp(-((juntas(p[:, 0], p[:, 1]) + 1.7) / 4) ** 2), suelo, 5), '#ffffff', dict(g='#d3e8ff', zonas=[('#93c0f3', lambda x, y: juntas(x, y))], brillo=.25, rebote=.35)],
            [corte(lambda p: np.maximum(puerta(p[:, 0], p[:, 1]) - 6, np.maximum(p[:, 2] - 118, 20 - p[:, 2])), suelo), '#27408c', dict(g='#4668c0', brillo=0, rebote=0)],
            [junta(E(160, 297, 10, 148, 15, 120), E(66, 292, 70, 52, 17, 50), E(252, 293, 66, 56, 16, 48), k=14), '#ffffff', dict(g='#c3dcff', brillo=.1, rebote=.25)]], giro=(0, 8), cen=(161, 174, 0), k=.94)

    def leche():  # cartón con manchas de vaca y vaso: el de Fluent parecía agua
        R, c, cv = rot('y', -32), (116, 211, -20), (232, 232, 70)
        techo = lambda p: inter(inter((np.abs(p[:, 2]) - 60) * .72 + (-88 - p[:, 1]) * .695, p[:, 1] + 84, 5), np.abs(p[:, 0]) - 60, 6)
        m1, m2 = une(el(-30, -34, 24, 30, 20), el(-12, -52, 20, 17), el(38, 52, 20, 24, -20), el(30, -10, 11, 14)), une(el(-30, -20, 15, 24, 10), el(20, 40, 24, 19, 30), el(26, -62, 17, 15))
        manchas = lambda p: np.where(p[:, 2] > 56, m1(p[:, 0], p[:, 1]), np.where(p[:, 0] > 56, m2(p[:, 2], p[:, 1]), 9))
        vaso = lambda p: (np.hypot(p[:, 0], p[:, 2]) - (47 - p[:, 1] * .075)) * .97; dentro = lambda p: vaso(p) + 6
        return pinta([[en(lambda p: caja(p, (0, 0, 0), (62, 90, 62), 7), *c, R), '#ffffff', dict(g='#dfe6ff', zonas=[('#3a3448', en(manchas, *c, R))], brillo=.4, rebote=.5)],
            [en(techo, *c, R), '#3f9bff', dict(g='#2f7df0', brillo=.5)], [en(lambda p: caja(p, (0, -150, 0), (62, 17, 6.5), 3), *c, R), '#5fb2ff', dict(g='#3f8ff8', brillo=.5)],
            [en(lambda p: inter(np.maximum(vaso(p), -np.maximum(dentro(p), p[:, 1] - 20)), np.abs(p[:, 1]) - 68, 4), *cv), '#d4efff', dict(g='#b6dcff', zonas=[(['#ffffff', '#f1f0ff'], en(lambda p: np.maximum(-44 - p[:, 1], p[:, 1] - 58), *cv))], brillo=.9, rebote=.5)],
            [en(lambda p: inter(dentro(p) - 1.5, np.abs(p[:, 1] - 6) - 52, 3), *cv), '#ffffff', dict(g='#ffffff', brillo=.1, rebote=.2)]], giro=(0, 13), cen=(162, 177, 0), k=.97)

    def autobus():  # el amarillo de los colegios de EE. UU.
        am, neg = '#ffcd2e', '#2f2a3a'; cuadro = lambda p, x, y, w, h, e: caja(np.stack([p[:, e], p[:, 1], 0 * p[:, 0]], -1), (x, y, 0), (w, h, 9), min(w, h) * .33)
        paso = lambda p: np.minimum(*[np.maximum(np.hypot(p[:, 0] - x, p[:, 1] - 244) - 38, 48 - p[:, 2]) for x in (74, 244)])
        ventanas = lambda p: np.where(p[:, 2] > 50, np.minimum.reduce([cuadro(p, 124 + i * 52, 118, 20, 24, 0) for i in range(4)]), 9); luna = lambda p: np.where(p[:, 0] < 84, cuadro(p, 0, 114, 46, 27, 2), 9)
        raya = lambda y: lambda p: np.where(p[:, 2] > 50, np.abs(p[:, 1] - y) - 3.6, 9); rejilla = lambda p: np.where(p[:, 0] < 24, np.maximum(np.abs(p[:, 2]) - 23, np.abs(p[:, 1] - 207) - 15), 9)
        rueda = lambda x, z, r, w: lambda p: inter(np.hypot(p[:, 0] - x, p[:, 1] - 256) - r, np.abs(p[:, 2] - z) - w, r * .19)
        ocho = lambda r: poli([(126 + r * np.cos(t), 180 + r * np.sin(t)) for t in np.arange(8) * np.pi / 4 + np.pi / 8]); borde = ocho(17)
        return pinta([[lambda p: resta(caja(p, (188, 150, 0), (118, 92, 60), 20), paso(p), 3), am, dict(g='#ff9f1c', zonas=[(neg, lambda p: ventanas(p) - 5), (['#8fe3ff', '#38b6f5'], ventanas), (neg, lambda p: luna(p) - 5), (['#a5eaff', '#4cc0f8'], luna), (neg, raya(158)), (neg, raya(200))], brillo=.6)],
            [lambda p: resta(caja(p, (62, 204, 0), (44, 38, 50), 15), paso(p), 3), am, dict(g='#ff9f1c', zonas=[(neg, rejilla)], brillo=.6)],
            [junta(lambda p: caja(p, (34, 240, 0), (17, 11, 54), 6), lambda p: np.maximum(caja(p, (176, 238, 0), (128, 12, 57), 5), -paso(p))), '#4a4358', dict(g='#322c40')],
            [junta(*[rueda(x, z, 32, 11) for x in (74, 244) for z in (46, -46)]), '#3b3548', dict(g='#241f30', brillo=.2)], [junta(rueda(74, 61, 15, 4), rueda(244, 61, 15, 4)), '#f1eef8', dict(g='#c4bfd6')],
            [junta(E(18, 196, 33, 6, 10, 10), E(18, 196, -33, 6, 10, 10)), '#fffbe0', dict(g='#ffe9a0', brillo=.8)], [junta(E(86, 56, 34, 8, 9, 10), E(86, 56, -34, 8, 9, 10), E(292, 56, 34, 8, 9, 10)), '#ff4b55', dict(g='#d92b48', brillo=.9)],
            [inflada(ocho(23), 72, 5, 3), '#ff3f4f', dict(g='#dd2444', zonas=[('#ffffff', lambda p: -borde(p[:, 0], p[:, 1]))], brillo=.5)]], giro=(-33, 9), cen=(161, 163, 0), k=.97)

    def iguana():  # con cresta, papada y cola a rayas: la de Fluent es una lagartija
        cola = tubo([[210, 186, 27], [250, 212, 20], [286, 196, 14], [298, 150, 10.5], [282, 112, 8], [256, 108, 6], [246, 124, 4]], n=5)
        lomo = junta(tubo([[84, 120, 28], [112, 146, 40], [150, 170, 46], [196, 180, 38], [222, 190, 26]]), E(70, 106, 12, 42, 30, 32), E(44, 116, 18, 27, 20, 24), k=14)
        puas = junta(*[pincho(*q) for q in ((66, 78, 15, 16, -4), (88, 86, 17, 24, 8), (110, 99, 19, 31, 18), (134, 113, 20, 34, 24), (158, 122, 20, 33, 20), (181, 133, 19, 29, 22), (203, 147, 17, 24, 30), (224, 166, 15, 19, 38), (243, 184, 13, 15, 30))])
        pata = lambda q, z: junta(tubo(q, z), *[tubo([[q[-1][0] - 3, q[-1][1], 7], [q[-1][0] + x, q[-1][1] + y, 5]], z + w) for x, y, w in ((-19, 4, 10), (-14, 9, 16), (-2, 11, 18))], k=5)
        def rayas(p): d, t = cola(p, True); return np.where(t > .12, np.abs((t * 7.5) % 1 - .5) * 70 - 13, 9)
        return pinta([[lomo, '#63d64a', dict(g='#22a860', zonas=[('#c9f28a', el(74, 128, 13, 12)), ('#2c9a55', trazo('M22 126C36 131 50 131 64 124', 4))], brillo=.45)], [cola, '#5bd04b', dict(g='#25ad5e', zonas=[('#1d7f55', rayas)], brillo=.4)],
            [junta(pata([[116, 176, 20], [98, 206, 15], [116, 236, 12], [110, 254, 11]], 30), pata([[206, 188, 27], [176, 208, 20], [206, 232, 13], [198, 254, 11]], 30)), '#6bdc50', dict(g='#25ad5e', brillo=.4)],
            [pata([[140, 186, 18], [152, 214, 14], [160, 250, 10]], -30), '#2faa58', dict(g='#1c8a52', brillo=.2)], [puas, '#ffd23c', dict(g='#ff9d2e', brillo=.4)],
            [inflada(svg('M40 128C42 168 62 196 96 188C108 178 104 150 100 128Z'), 14, 9, 10), '#ffb648', dict(g='#ff7f3a', brillo=.3)], [E(58, 92, 38, 10, 11, 8), '#fff6c8', dict(g='#ffe58a', brillo=.6)],
            [E(55, 92, 44, 6, 8, 5), '#2b1f3a', dict(g='#2b1f3a', brillo=1, rebote=0)], [E(57, 88, 49, 2.2), '#ffffff', dict(rebote=0)], [E(24, 110, 34, 2.6, 3, 3), '#1b7a4a'],
            [tubo([[32, 276, 15], [90, 268, 18], [170, 272, 19], [240, 266, 17], [288, 273, 14]]), '#b9764a', dict(g='#7d4533', brillo=.15)]], giro=(8, 4), cen=(162, 168, 0), k=.97)

    def aceituna():
        A, c, w, h = U(-.66, .26, .7), V(166, 158, 0), 102, 146  # tumbada, con el hueco hacia quien mira
        def carne(p): q = p - c; e = q @ A; return (np.hypot(largo(q - e[:, None] * A) / w, e / h) - 1) * w * .92
        return pinta([[menos(carne, lambda p: largo(p - (c + A * (h + 6))) - w * .46, 7), '#a9d941', dict(g='#4f9a2c', brillo=.9)], [E(*(c + A * (h - 13)), w * .36), '#ff5a48', dict(g='#e0263c', brillo=.8)]], k=1.1)

    def jabon():
        barra = lambda p: caja(p, (150, 176, 10), (104, 34, 62), 30) + 5 * np.clip(.5 - np.where(p[:, 1] < 168, np.hypot((p[:, 0] - 150) / 62, (p[:, 2] - 10) / 30) - 1, 1) * 4, 0, 1)
        bolas = lambda t, k=0: junta(*[E(*q) for q in t], k=k)
        return pinta([[barra, '#ff9ccb', dict(g='#ff6bb0', brillo=.7)], [lambda p: resta(caja(p, (152, 228, 10), (136, 26, 88), 24), caja(p, (152, 206, 10), (122, 24, 74), 20), 5), '#7fdcf2', dict(g='#3fb4e0', brillo=.6)],
            [bolas(((72, 170, 66, 20), (98, 150, 58, 17), (206, 150, 56, 19), (256, 170, 50, 16), (50, 186, 62, 14), (226, 190, 70, 14)), 4), '#ffffff', dict(g='#dfeaff', brillo=.2, rebote=.4)],
            [bolas(((66, 132, 46, 31), (104, 112, 30, 22), (36, 160, 60, 17), (246, 140, 46, 24), (270, 108, 30, 13), (228, 176, 72, 17), (84, 72, 30, 12), (130, 66, 20, 8))), '#d8f2ff', dict(g='#b9a5ff', brillo=1.6, rebote=.8)]], giro=(-22, 24), cen=(155, 172, 10), k=.96)

    def elfo():  # el de Fluent con gorro en punta
        gorro = corte(tubo([[160, 100, 64], [164, 72, 46], [178, 44, 28], [204, 28, 15], [232, 38, 8]], n=6), lambda p: p[:, 1] - 94, 8)
        return encima('1f9dd', .86, 160, [[gorro, '#46c455', dict(g='#1f9a4e', brillo=.25)], [tubo([[92, 96, 13, 6], [124, 103, 15, 42], [160, 105, 15.5, 54], [196, 103, 15, 42], [228, 96, 13, 6]], n=5), '#ff5563', dict(g='#d9264a', brillo=.25)],
            [E(238, 50, 8, 16), '#ffd84a', dict(g='#ff9f2b', brillo=.9)]])

    def reina():  # la princesa de Fluent con capa de armiño y cetro
        doble = lambda f: junta(f, lambda p: f(p * V(-1, 1, 1) + V(300, 0, 0))); oro = dict(g='#f0a22a', brillo=.9)
        capa = corte(inflada(svg('M112 212C76 204 27 222 17 304L128 304C122 270 116 244 112 212Z'), 12, 16, 22), lambda p: p[:, 1] - 302, 2)
        piel = corte(tubo([[106, 208, 13, 20], [100, 228, 15, 30], [106, 262, 15.5, 34], [122, 310, 16, 34]], n=6), lambda p: p[:, 1] - 299, 2)
        mota = une(*[pon2(el(0, 0, 3.6, 6.4), x, y, 1, r) for x, y, r in ((101, 214, 20), (94, 236, 10), (108, 248, -8), (100, 268, -10), (115, 284, -14))])
        return encima('1f478', .98, 150, [[doble(capa), '#f5455c', dict(g='#c01f4a', brillo=.2)], [doble(piel), '#ffffff', dict(g='#ece6fb', zonas=[('#3b3148', lambda x, y: np.minimum(mota(x, y), mota(300 - x, y)))], brillo=.1, rebote=.4)],
            [tubo([[276, 292, 7, 20], [276, 150, 7, 20]], n=1), '#ffcf3f', oro], [E(276, 146, 20, 13, 7, 13), '#ffdb58', oro], [E(276, 124, 20, 19), '#ff5a78', dict(g='#d81f56', brillo=1)], [junta(aro(276, 124, 20, 20, 3.4), E(276, 99, 20, 7)), '#ffdb58', oro]], .25, 3)

    def hombre():  # con bigote: si no, a tamaño de tarjeta es igual que «kid»
        medio = tubo([[160, 214, 13, 74], [138, 212, 15, 76], [112, 219, 12.5, 66], [92, 212, 6, 56], [84, 201, 3, 52]], n=6)
        return encima('1f468', 1, 160, [[junta(medio, lambda p: medio(p * V(-1, 1, 1) + V(320, 0, 0)), k=8), '#8a4a30', dict(g='#5f2c22', brillo=.3)]], .2, 3)

    for nombre, f in zip(PROPIOS, (iglu, leche, autobus, iguana, aceituna, jabon, elfo, reina, hombre)):
        if nombre in cuales or 'propios' in cuales: guarda(f(), nombre)

PROPIOS = 'igloo glass-of-milk bus lizard olive bar-of-soap person-elf princess man'.split()  # en el mismo orden que sus funciones
pide = sys.argv[2:]
for x in (TABLA + TABLA_EN).split():
    nombre, codigo = x.split('=')
    if pide and nombre not in pide: continue
    if not (f := busca(codigo)): print('FALTA', nombre, codigo); continue
    guarda(Image.open(f).convert('RGBA').resize((192, 192), Image.LANCZOS), nombre)
if any(x in PROPIOS or x == 'propios' for x in pide): propios(pide)
