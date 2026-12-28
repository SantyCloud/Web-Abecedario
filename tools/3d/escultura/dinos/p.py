# Pipo: hadrosaurio de pico de pato, con pañuelo de lunares
D=Dino('p','#ffdf52',v='#fffbe0',g='#ffc83a',acento='#ff8a24',iris='#2a8be0',tri=4400,mejilla='#ff7a4a'); pk,r='#ff8a24','#ff4545'
D.cola([[10,142,3],[22,156,9],[50,166,18],[84,158,24]],-14)
for x,y,a,w in((25,141,-58,14),(38,149,-42,17),(55,149,-26,19)): D.pieza(pk,pincho(x,y,w,w+2,a,-16),'cola2' if x<40 else 'cola',g='#ff6f1a')
D.torso(99,38)
for x in(74,122): D.pie(x,14,1.12,color=pk,uñas='#ffd3a0')
D.claro(el(105,152,28,30),0).letra(106,152,38)
D.brazo([[74,127,8.5,-6],[56,125,7.5,-2],[44,112,7,4]],'I').brazo([[126,126,8,-6],[144,134,7,0],[148,148,6.5,8]],'D')
D.cabeza('pico',90,76,1.04,0,z=12,ojos=dict(x=-8,y=-2,r=16,x2=24,y2=-4),nariz=(58,2,2.3,9),colorete=(-25,17,7.5),morro=False)
pic,crn=extrude(D._plano(svg('M36 -24C30 -2 34 8 22 22C16 30 20 40 30 44H100V-30Z')),-60),D._local(lambda p:_red(CAB['pico'][0],p,13)); D.za.append(lambda p:np.maximum(pic(p),crn(p)-1.5)) # el pico, sin pintar el hombro
D.pega('#c9540f',trazo('M28 17C44 20 64 14 76 4',3.6),en='cabeza')
for q in([[-2,-34,7.5,-3],[-11,-52,6.4,-4],[-24,-59,3.4,-5]],[[6,-36,7.5,0],[5,-58,6.4,-1],[-4,-69,3.4,-2]]): D.mas(D._local(tubo(q)),'cabeza',4)
# pañuelo: una cáscara sobre la cabeza, con su nudo al viento
pan=corte(E(0,-2,0,43.4,44.2,43.4),extrude(svg('M-70 2L-42 -13C-14 -30 22 -30 40 -18L70 -4V-80H-70Z')),2.2); D.pieza(r,pan,en='cabeza',g='#ef2f3c',tri=560)
for x,y,q in((-24,-29,4),(-8,-36,4.1),(9,-33,4.1),(24,-31,3.8),(-36,-18,3.4),(1,-43,3.4)): z=D.frente(x,y,D._local(pan),en=True)[0]; n=V(x/43.4**2,(y+2)/44.2**2,z/43.4**2); D.bola('#ffffff',x,y,z,q,q,1.1,en='cabeza',mira=n,fino=2,tapa=(0,0,1))
D.hueso('capa',*D._sale(V(-41,-17,6))[0],'cabeza')
for d,w,l,z in(('M-36 -23C-52 -28 -62 -20 -72 -10C-60 -12 -52 -10 -40 -13Z',0,0,4),('M-43 -18C-55 -10 -58 2 -56 14C-48 4 -42 -2 -34 -12Z',0,0,8)): D.pieza(r,D._local(inflada(svg(d),z,4.2,6)),'capa',g='#e02a3a')
D.pieza(r,D._local(E(-41,-17,8,7,7.5,6.5)),'capa',g='#ef2f3c')
D.guarda()
