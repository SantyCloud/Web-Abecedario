# Isi: cuellilargo que lleva una isla con palmera en el lomo
D=Dino('i','#27bdf0',v='#c9f4ff',g='#1a9be4',acento='#ffe08a',iris='#1a7fe0'); arena='#ffe08a'
D.cola([[5,151,3,-24],[21,162,9,-20],[50,152,22,-8]])
D.mas(tubo([[48,152,25,-6],[88,148,31,0],[116,128,21,4],[129,96,15.5,8],[134,62,14,10]]),k=9).patas([42,97],[58,114],alto=32)
D.claro(svg('M40 200C40 172 100 182 118 158C132 138 138 100 150 70L170 200Z'),-60)
isla=E(64,130,-6,41,28,29); D.pieza(arena,junta(isla,E(64,108,-6,16,7,14),k=8),g='#ffd873')
D.tinta(svg('M10 96H110L106 122Q98 131 90 124T76 124T62 124T48 126T34 130T22 138Z'))
D.hueso('planta',64,112,-6); D.pieza('#c07d42',tubo([[64,116,7,-6],[63,90,5.6,-6],[51,56,5,-6]]),'planta',g='#a9682f')
for y,x,g in((106,63.5,7),(95,63.5,6),(84,61.5,5.9),(73,58,5.6)): D.pieza('#94592a',corte(tubo([[64,116,7.8,-6],[63,90,6.4,-6],[51,56,5.8,-6]]),extrude(trazo([[x-14,y+1],[x+14,y-1]],3)),.6),'planta')
hoja=lambda l:svg(f'M0 5C{l*.3} -14 {l*.8} -12 {l+4} 7C{l*.8} 4 {l*.72} 9 {l*.62} 5C{l*.5} 10 {l*.35} 10 0 5Z')
for r,l,m,k in((-160,32,-.3,'#35c94f'),(200,36,.45,'#3fd35a'),(-60,28,-.5,'#2bb845'),(-12,36,.35,'#3fd35a'),(26,30,.7,'#35c94f'),(-108,28,.1,'#2fc04a'),(150,24,.8,'#2bb845')):
    D.pieza(k,inflada(pon2(hoja(l),50,52,1,r),(lambda m:(lambda x,y:-5+m*np.hypot(x-50,y-52)))(m),3.2,5),'planta',g='#27a83f')
for x,y,z in((45,60,1),(57,61,0),(51,62,-10)): D.bola('#94592a',x,y,z,6,hueso='planta',fino=1)
for q in('M26 145q6 -7 12 0','M108 128q5 -6 10 0t10 0','M116 104q5 -6 10 0t10 0'): D.pega('#8ce4ff',trazo(q,3.6))
D.medalla('#ffffff',el(70,150,24.5)).letra(70,150,35,'#0b4f8a')
D.cabeza('suave',135,50,.88,0,z=18,ojos=dict(x=-6,y=-5,r=16.5,x2=30),boca=(6,17,46,14,11),nariz=(52,0,2.3,7),colorete=(-23,14),pest=hondo(D.c))
D.motas('#8ce4ff',[[-22,-28,4],[-10,-34,3]],en='cabeza')
D.guarda()
