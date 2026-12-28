# Jojo: cuellilargo con manchas de jirafa y la lengua fuera
m,cu,pe='#c96a1e','#ff8a3d','#8a4a1f'; D=Dino('j','#ffd945',v='#fff3cc',g='#ffcb42',acento=m,iris='#8a4dff',mejilla='#ff7a5a')
D.cola([[8,122,4,-22],[18,140,8,-20],[42,146,18,-12]],0)
D.mas(tubo([[40,146,18,-10],[64,144,27,-3],[92,142,30,0],[112,122,20,4],[118,92,14.5,7],[121,60,13,10]]),k=8).patas([44,99],[57,116],alto=36,uñas=pe)
for x,y,a,q in((107,54,-74,11),(104,69,-78,13),(101,85,-72,14),(95,101,-52,14),(80,112,-26,14),(62,114,-14,12)): D.pieza(cu,pincho(x,y,q+5,q+3,a,1,punta=.16),g='#ff7026',tri=130)
D.medalla('#fffbe8',el(70,147,25)).letra(70,147,37,'#7a3a12')
D.cabeza('suave',124,54,.9,0,z=20,ojos=dict(x=-8,y=-6,r=17,x2=29),boca=(6,18,48,14,13),nariz=(52,0,2.4,7),colorete=(-26,17),pest=pe)
cab=D.partes[-3][0]
man=extrude(une(*[el(*q) for q in((70,118,12,8,-6),(41,133,9,7,20),(97,116,11,9,20),(110,95,8.5,10,0),(126,82,6.5,9,10),(110,73,6,7.5,0),(125,105,7,10,10),(118,130,10,9,0),(25,146,5,5,0),(104,143,8,7,0),(134,92,3,7,0))]),-60)
D.za.append(lambda p:np.maximum(np.maximum(man(p),2-D._patas(p)),1.5-cab(p))); D.tinta(D._plano(une(el(-27,-30,10,8,-35),el(-42,3,8,9),el(16,-42,8,5))),0)
for x,y,q in((-20,-49,-1),(15,-51,1)): D.pieza('#ffd945',tubo([[x-3*q+(2 if q<0 else -1),-32,5.6,6],[x,y+4,4.6,6]],n=1),en='cabeza',g='#ffbe35',tri=110); D.bola(pe,x-(1 if q<0 else 0),y-3,6,8,en='cabeza',fino=2)
# la lengua cuelga por delante de la barbilla
le=svg('M27.5 22C27 38 28 50 36 50C44 50 44 38 42.5 21Z'); z0=D.frente(35,28,cab,en=True)[0]; zl=lambda x,y:z0+.6-.16*np.abs(y-31)-.012*np.maximum(y-31,0)**2
D.pieza('#ff7189',inflada(le,zl,3.2,5),en='cabeza',g='#ff5c7c',tri=240).pieza('#d94a68',corte(inflada(le,zl,3.7,5),extrude(trazo('M35 28V42',2.2)),.4),en='cabeza',tri=70)
D.sig=(130,52); D.guarda()
