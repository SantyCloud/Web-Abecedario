"""Copia a img/cosas/<id>.webp la versión 3D de cada dibujo que usa el juego (Fluent Emoji de Microsoft, licencia MIT).
Uso: python3 tools/cosas3d.py <carpeta assets de @lobehub/fluent-emoji-3d>   (necesita Pillow)
Para una palabra nueva: apunta aquí el nombre de su dibujo y su código unicode, y vuelve a ejecutarlo."""
import os, sys
from PIL import Image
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
de, a = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/cosas')
os.makedirs(a, exist_ok=True)
for x in TABLA.split():
    nombre, codigo = x.split('=')
    f = next((f for s in ('', '-fe0f') if os.path.exists(f := os.path.join(de, codigo + s + '.webp'))), None)
    if not f: print('FALTA', nombre, codigo); continue
    im, sale = Image.open(f).convert('RGBA').resize((192, 192), Image.LANCZOS), os.path.join(a, nombre + '.webp')
    for q, alfa in ((88, 90), (82, 90), (76, 90), (70, 85), (64, 75), (58, 60), (52, 40)):  # menos de 9 KB cada uno
        im.save(sale, quality=q, alpha_quality=alfa, method=6)
        if os.path.getsize(sale) < 8900: break
