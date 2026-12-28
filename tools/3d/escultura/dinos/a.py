# Aki: pterosaurio aviador, con gafas y bufanda al viento
D=Dino('a','#ff5f45',acento='#ffd03c',iris='#19a89a',tri=4100); c,al=D.c,'#ffd03c'
D.cola([[58,177,3],[76,171,8],[96,160,14]],-12)
D.torso(102,30,98,184,0,.95).mas(tubo([[100,92,14],[101,118,17]]),k=9)
for x in(86,119): D.pie(x,10,.85,color='#ff9d2e')
ala=svg('M88 112C78 92 62 76 40 70C31 68 26 74 25 81C17 92 7 106 3 128C14 120 26 121 34 131C42 124 54 126 61 139C71 135 82 143 96 158Z'); hondo_=lambda x,y:-14-.0016*(x-90)**2-.10*np.abs(np.sin((x-3)*.105))*30
hu=[[96,120,8,-6],[66,88,7.5,-14],[37,74,6.5,-22],[18,94,4.5,-26],[4,127,2,-28]]; dedos=[[[37,75,4.5,-22],[31,63,3,-20]],[[40,76,4.5,-22],[44,63,3,-20]]]
for h,m in(('alaI',lambda q:q),('alaD',lambda q:espejo(q,102))):
    D.hueso(h,*(90 if h=='alaI' else 114,126),-10); D.pieza(al,inflada(m(ala),m(hondo_) ,3.2,7),h,g='#ffb038')
    D.pieza(c,junta(*[tubo(m(q)) for q in(hu,*dedos)],k=2),h)
    for q in([[40,76,2.6,-19],[39,100,2.2,-15.5],[34,129,1.6,-19]],[[44,78,2.6,-19],[57,104,2.2,-15],[61,137,1.6,-13]]): D.pieza('#ff9a26',tubo(m(q)),h)
D.claro(el(106,153,23,29),0).letra(106,152,38)
D.cabeza('ptero',100,66,1,-3,z=8,ojos=dict(x=-6,y=0,r=14.5,x2=25,y2=-3),boca=(14,17,55,14,10),nariz=(60,-1,2,0),colorete=(-22,18),morro=False)
D.tinta(D._plano(svg('M46 -20C40 0 44 16 36 40H110V-20Z')))
cre=tubo([[6,-24,16,-4],[-30,-43,11,-8],[-58,-43,5,-10]]); D.pieza(al,cre,en='cabeza',g='#ffae3a')
for q in('M-22 -70L-13 -18','M-42 -66L-35 -24'): D.pieza(c,corte(lambda p:cre(p)-.9,extrude(trazo(q,7)),.8),en='cabeza')
# gafas de aviador en la frente
cinta=lambda p:inter(np.abs(E(0,-2,0,39,37,38)(p)-.6)-1.7,np.abs(p[:,1]+17+.36*p[:,2]-.06*p[:,0])-3.8,2)
D.pieza('#8a4a2a',cinta,en='cabeza')
for x,y,r,d in((-9,-27,13,(-.08,-.30,1)),(20,-30,11.5,(.20,-.24,1))):
    z=D.frente(x,y,D._local(junta(*CAB['ptero'][0][:2])),en=True)[0]+(4 if x<0 else 8); D.pieza(ORO,aro(x,y,z,r*.82,r*.27,d),en='cabeza',tri=320,g='#ffb01f',brillo=True)
    D.bola('#3fd9cf',x,y,z,r*.8,r*.8,r*.42,en='cabeza',brillo=True,mira=d,fino=2)
# bufanda
D.hueso('capa',84,112,20); D.pieza('#19c3b1',inflada(svg('M90 106C70 98 58 116 44 110C36 107 28 108 18 114L24 125L14 134C28 138 38 130 48 134C62 138 74 128 90 124Z'),lambda x,y:16+5*np.sin(x*.11),4.2,6),'capa',g='#12aa9c')
for q in('M33 100L30 146','M45 100L42 146'): D.pieza('#ffffff',corte(inflada(svg('M90 106C70 98 58 116 44 110C36 107 28 108 18 114L24 125L14 134C28 138 38 130 48 134C62 138 74 128 90 124Z'),lambda x,y:16+5*np.sin(x*.11),4.9,6),extrude(trazo(q,4.6)),.5),'capa',tri=160)
D.pieza('#19c3b1',tubo([[74,102,7,2],[84,110,8.5,17],[102,114,9,22],[120,109,8.5,17],[130,101,7,2]]),g='#12aa9c')
D.guarda()
