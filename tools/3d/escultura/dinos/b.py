# Bubu: dino emplumado que parece un búho, con bufanda
na,cr='#ff9a3a','#ffeccb'; D=Dino('b','#2794bd',v=cr,g='#17759e',acento=na,iris='#ff9d1f',tri=2850,mejilla='#ff8fa8'); c=D.c
D.cola([[177,130,7],[170,152,10],[150,166,14],[120,164,20]],-13)
pl=svg('M-9 8C-14 -12 -10 -30 0 -40C10 -30 14 -12 9 8Z')
for a,k,z in((-18,c,-15),(42,c,-15),(12,na,-11)):
    g=pon2(pl,177,133,1,a); D.pieza(k,inflada(g,z,5.5,8),'cola2',tri=200)
    if k==c: D.pieza(cr,corte(inflada(lambda x,y,g=g:g(x,y)-.9,z,6.2,8.4),extrude(pon2(svg('M-16 -26Q0 -20 16 -26V-50H-16Z'),177,133,1,a)),.6),'cola2',tri=120)
D.torso(100,38,92,185); D.pie(80,14,1,color=na).pie(121,14,1,color=na)
D.claro(el(102,154,28,30),0).letra(102,156,36)
ala=svg('M72 114C52 102 36 108 28 124C20 140 20 156 26 168C34 170 38 164 40 158C42 170 50 172 54 162C58 168 66 166 68 156C74 146 80 130 72 114Z')
for h,m in(('alaI',lambda q:q),('alaD',lambda q:espejo(q,99.5))):
    D.hueso(h,72 if h=='alaI' else 127,122,8); g=m(ala); z=lambda x,y:(lambda d:17-.0085*np.maximum(d-22,0)**2)(np.abs(x-99.5)); D.pieza(c,inflada(g,z,7.5,10),h,g='#1b6f96',tri=440); k=len(D.piezas)-1
    for q in('M40 160C38 146 42 136 48 130','M54 163C52 150 56 140 60 134'): L=np.array(m(curva(q)[0][::2].tolist())); Z=D.frente(L[:,0],L[:,1],D.piezas[k]['f']); D.pieza('#7fdcf2',tubo([[X,Y,1.7,zz-.3] for (X,Y),zz in zip(L,Z) if zz==zz],n=2),h,tri=110)
D.cabeza('rex',94,70,1,0,z=14,formas=([E(0,-4,0,51,40,42),E(2,16,4,47,25,37),E(42,14,17,31,19,26,28)],13),ojos=dict(x=-11,y=-5,r=17.5,x2=30,y2=-7,r2=15.5),boca=(12,19,50,17,11),dientes=[.28],nariz=(55,5,2.4,8),colorete=(-31,20),morro='M-26 56C-30 34 -10 20 8 18C28 25 44 24 56 16C64 12 70 10 80 8V60H-26Z')
D.claro(D._plano(une(el(-12,-4,28,29),el(29,-6,25,27),el(-14,20,15,13))),0)
for q,p in(('M-20 -24C-44 -36 -52 -52 -54 -70C-34 -66 -10 -56 2 -34Z','M-64 -80L-26 -64L-50 -40Z'),('M14 -32C22 -52 40 -64 58 -68C56 -50 48 -30 36 -18Z','M64 -80L32 -62L54 -40Z')):
    D.mas(D._local(inflada(svg(q),lambda x,y:2+.12*(y+30),8,12)),'cabeza',5); D.tinta(D._plano(svg(p)))
D.motas('#8fe0f5',[[9,-34,3.4,5.5],[-1,-36,2.6,4.5,-8],[19,-34,2.6,4.5,10]],en='cabeza')
# bufanda de rayas
ro,ra='#ff5c4d',ORO; tz=lambda x,y:29+2.5*np.sin(y*.16); cae=svg('M66 114L88 118L85 160Q73 165 61 157Z'); D.hueso('capa',78,118,28)
D.pieza(ro,inflada(cae,tz,4.6,6),'capa',g='#ef4440',tri=300)
for q in('M54 142L94 148','M54 129L94 135'): D.pieza(ra,corte(inflada(cae,tz,5.2,6),extrude(trazo(q,5.4)),.5),'capa',tri=120)
bu=[[62,106,7,4],[70,113,9,16],[84,118.5,10,25],[100,120,10.5,28],[117,118.5,10,25],[131,113,9,16],[138,106,7,4]]; T1,T2=tubo(bu),tubo([[x,y,q+.7,z] for x,y,q,z in bu])
D.pieza(ro,T1,g='#ef4440',tri=440)
for q in('M76 98L70 132','M93 100L89 136','M110 100L113 136','M127 98L133 132'): D.pieza(ra,corte(T2,extrude(trazo(q,5.4)),.5),tri=130)
D.guarda()
