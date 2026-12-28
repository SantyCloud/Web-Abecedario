# Kiko: paquicefalosaurio karateca
D=Dino('k','#8fa9e0',v='#e3ebff',g='#7d97cf',iris='#c44a2a',tri=3300); w,r,cu='#ffffff','#f5394c','#ffbd6e'
D.cola([[14,156,4],[28,168,10],[58,164,18],[84,160,18]],-14)
D.mas(tubo([[100,104,17],[100,150,24]]),k=8)
for x in(66,134): D.pie(x,10,1.05)
# kimono blanco, abierto en pico
per=poli([(-23,104),(23,104),(32,122),(39,146),(47,168),(50,179),(-50,179),(-47,168),(-39,146),(-32,122)]); bata=lambda p:perf(p)*.9; perf=lambda p:per(np.hypot(p[:,0]-101,p[:,2]/.8),p[:,1])-1.5
def manga(pts,fin,z=20): # tubo cortado en el puño
    f=tubo(pts,z); a,b=[np.array(q)[[0,1]] for q in pts[-2:]]; d=(b-a)/np.linalg.norm(b-a); return lambda p:inter(f(p),(p[:,0]-b[0])*d[0]+(p[:,1]-b[1])*d[1]-fin,2.5)
mI,mD=manga([[72,120,11,-6],[48,132,12.5,-1],[32,122,11,4]],3),manga([[130,120,11,-6],[146,132,11.5,0],[155,130,10.5,4]],2)
D.brazo([[72,120,7,-6],[48,132,7,-1],[31,119,7,4],[23,101,8,7]],'I',z=20).brazo([[130,120,7,-6],[146,132,7,0],[158,129,7,4]],'D',z=20,dedos=False)
D.mas(junta(E(165,126,26,10.5,10,11),*[E(171,y,30,5,3.6,7) for y in(119.5,126,132.5)],k=1.5),'brazoD',2)
D.pieza(w,bata,g='#e6ecff',tri=650).pieza(w,mI,'brazoI',g='#eef2ff',tri=300).pieza(w,mD,'brazoD',g='#eef2ff',tri=300)
cuello=svg('M84 98L103 129L122 98Z')
D.pega(D.c,cuello,sobre=bata,hueso='cuerpo',alto=.6)
for q,a in(('M83 100Q92 118 106 134L99 147',4.6),('M123 100Q118 116 106 132',4.6),('M103 164V178',3)): D.pega('#c3cef2',trazo(q,a),sobre=bata,hueso='cuerpo',tri=130)
cinta=lambda p:inter(perf(p)*.9-2.6,svgc(p[:,0],p[:,1]),1.6); svgc=svg('M46 149C80 157 124 157 155 149V161C124 169 80 169 46 161Z')
D.pieza('#33204d',cinta,g='#2b1540',tri=380)
z0=D.frente(102,160,cinta)[0]; D.pieza('#33204d',tubo([[100,161,5,z0],[92,173,5.6,z0+4],[85,182,4.6,z0+4]],aplasta=.6)).pieza('#33204d',tubo([[104,161,5,z0],[113,172,5.6,z0+4],[121,179,4.6,z0+4]],aplasta=.6)).pieza('#5a3a85',E(102,160,z0+2,8,6.8,5.5),tri=160)
D.pega(r,el(103,131.5,20),sobre=bata,hueso='cuerpo',alto=2.4,tri=170).letra(103,131.5,31,'#ffffff',sube=3,sobre=bata)
D.cabeza('cupula',98,74,.98,0,z=12,ojos=dict(x=-8,y=2,r=15,x2=29,y2=0),boca=(8,22,42,20,9),nariz=(52,4,2.2,7),colorete=(-26,19,6))
# cúpula, bolitas y cinta de la frente
cr=lambda e:E(1,-16,0,44+e,42+e,42+e); D.pieza(cu,corte(cr(1.6),extrude(svg('M-60 -18C-30 -30 30 -30 60 -18V-70H-60Z')),1.5),en='cabeza',g='#ffa94a',tri=460,brillo=True).pega('#ffdeb0',el(-15,-45,11,5.5,-24),en='cabeza',sobre=D._local(cr(1.6)),hueso='cabeza',alto=.7)
for x,y in((-40,-26),(-28,-33),(-13,-37),(3,-38.5),(19,-37.5),(33,-33),(43,-26)): D.bola('#ffe0ad',x,y,D.frente(x*.97,y,D._local(cr(1)),en=True)[0],5.6,en='cabeza',tapa=(0,0,1))
D.pieza(r,corte(cr(3.4),extrude(svg('M-50 -8C-20 -23 26 -24 52 -11L52 -24C26 -34 -20 -33 -50 -20Z')),1.6),en='cabeza',g='#dd2440',tri=380); D.bola('#ffffff',4,-26,D.frente(4,-26,D._local(cr(3.4)),en=True)[0],5.6,5.6,2.4,en='cabeza',fino=2)
D.hueso('capa',56,58,8,'cabeza')
for q in([[-38,-15,4.6,4],[-57,-22,6.4,2],[-73,-13,3,4]],[[-38,-13,4.6,6],[-55,-5,6.4,8],[-67,8,3,10]]): D.pieza(r,tubo(q,aplasta=.7),'capa',en='cabeza',g='#dd2440')
D.bola(r,-42,-15,8,6,6,6,'capa',en='cabeza')
for x,y in((-31,23),(-38,14),(51,-13)): z=D.frente(x,y,en=True)[0]; D.bola(cu,x,y,z if z==z else 0,3.8,en='cabeza')
D.ceja(hondo(D.c),-24,-12.5,-5,-13,arco=2.4); D.ceja(hondo(D.c),20,-13.5,37,-13,arco=2.2)
D.guarda()
