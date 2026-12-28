# Eko: estegosaurio con placas de estrella
D=Dino('e','#8455ff',v='#d9c8ff',g='#6d45f5',iris='#ff9d2e'); c,a,a2='#8455ff','#ffd945','#ffbe35'
D.cola([[8,123,4,-24],[23,140,10,-20],[52,143,21,-10]])
D.mas(tubo([[46,144,22,-8],[86,137,35,0],[118,133,29,8],[130,118,22,12]]),k=8).patas([48,103],[67,122],alto=36)
D.claro(svg('M30 182C50 162 120 174 150 162V200H30Z'),-60)
for x,y,r,g,z in((40,116,18,-116,-16),(62,92,23,-108,-8),(92,69,27,-96,-4)): D.pieza(a,inflada(estrella(x,y,r,g),z,6.5,9),g=a2)
for x,y,r,z in((20,128,-62,-22),(31,133,-30,-22)): D.pieza(a,pincho(x,y,11,25,r,z),'cola2',g=a2)
D.motas('#b79bff',[[30,142,4.5],[41,136,3],[112,146,4],[104,136,2.6]])
D.medalla('#fff3c4',estrella(74,141,33,-90,5,.72)).letra(74,143,37)
D.cabeza('suave',126,86,.95,0,z=20,ojos=dict(x=-8,y=-6,r=16,x2=28),boca=(4,16,48,13,12),dientes=[.3],nariz=(53,0,2.2,7),colorete=(-25,13))
for q in((-28,-26,7),(-14,-34,4.8)): D.pega(ORO,estrella(*q),en='cabeza')
D.guarda()
