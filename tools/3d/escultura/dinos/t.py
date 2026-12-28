# Tito: tiranosaurio atigrado que toca el tambor
D=Dino('t','#ff8f1f',v='#fff0c9',g='#ff7a1a',acento='#6e2a18',iris='#2fae5a',tri=2450); ro='#f03a4a'
D.cola([[12,122,6],[22,146,11],[48,164,18],[80,158,26]],-16)
D.torso(98,38).tinta(corta(trazo('M0 129L26 123M8 147L38 135M25 166L47 143M46 182L57 147',7.5),lambda x,y:x-59))
for x in(70,130): D.pie(x,18,1.05)
D.brazo([[72,116,8.5,0],[55,118,7.6,10],[47,122,7.4,20]],'I').brazo([[126,118,8.5,0],[149,119.5,7.6,8],[161,119,7.4,18]],'D')
D.cabeza('rex',96,66,1.05,0,z=12,ojos=dict(x=-7,y=-4,r=16,x2=32,y2=-7),boca=(8,19,62,15,16),dientes=[.2,.8],nariz=(57,0,2.6,8),colorete=(-20,21))
for q in('M-8 -56C-6 -40 -4 -32 0 -25C6 -34 8 -42 8 -56Z','M-30 -52C-22 -38 -18 -32 -12 -27C-12 -38 -14 -44 -16 -56Z','M22 -56C20 -40 16 -34 12 -27C22 -30 30 -38 36 -48Z','M-56 -5C-40 -5 -34 -2 -28 2C-36 7 -44 8 -56 7Z','M-56 13C-40 12 -34 14 -28 18C-34 22 -42 24 -56 25Z'): D.tinta(D._plano(svg(q)),0)
# tambor, un poco inclinado para que se vea el parche; cada trozo en sus medidas (x, alto, fondo)
R=rot('x',-17); tam=lambda f:(lambda p:f(((p-V(104,155.5,36))@R)/V(1,1,.74))*.85); ra=lambda p:np.hypot(p[:,0],p[:,2]); caja=tam(lambda p:inter(ra(p)-38,np.abs(p[:,1])-19.5,1.5))
D.pieza(ro,caja,g='#dc2740',tri=430)
for y in(-19,19): D.pieza(ORO,tam(lambda p,y=y:np.hypot(ra(p)-38.5,(p[:,1]-y)*.8)-3),brillo=True,tri=370,g='#ffbe2e')
D.pieza('#fff7e2',tam(lambda p:inter(ra(p)-37,np.abs(p[:,1]+19)-1.6,1)),tri=240)
for x in(77.5,130.5): D.pega('#ffc845',poli([(x,151.5),(x+6.5,162),(x,172.5),(x-6.5,162)]),sobre=caja,hueso='cuerpo',alto=1.4,tri=110) # rombos, no cuerdas en zigzag: junto a la T parecían letras V
D.letra(104,163,32,'#ffffff',1.4,caja)
for a,b,h in(([45,120,2.6,44],[86,130,2.4,38],'brazoI'),([164,116,2.6,42],[124,129,2.4,38],'brazoD')): D.pieza('#c97b3a',tubo([a,b]),h,tri=110).bola('#ffffff',b[0],b[1],b[3],6.8,6.2,6.8,h,fino=2,brillo=True)
D.guarda()
