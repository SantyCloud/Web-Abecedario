# Gogo: tricerátops con un globo atado a la cola
D=Dino('g','#3f7bff',v='#cfe3ff',g='#2f64ea',acento='#ffd98a',iris='#ff9d1f',tri=3800,mejilla='#ff8fa8'); n,hu='#ff8f2e',CREMA
D.cola([[19,126,4,-20],[30,142,10,-17],[56,144,21,-9]])
D.mas(tubo([[50,144,23,-7],[90,143,33,0],[116,138,27,8]]),k=8).patas([48,103],[67,122],alto=36)
D.claro(svg('M20 182C50 162 120 172 150 160V200H20Z'),-60).motas(n,[[45,129,4.6],[58,125,5.4],[36,140,3.4]])
D.medalla('#ffffff',el(72,147,25)).letra(72,147,36,'#1d2f8a')
# globo
D.hueso('planta',20,127,-20,'cola2'); D.pieza('#8a7fae',tubo([[20,128,1.5],[19,114,1.4],[28,98,1.4],[28,82,1.4]],-22),'planta',tri=150,brillo=False)
D.pieza('#ff4a55',junta(E(29,37,-26,27.5,29,26),tubo([[28,46,20],[28,66,8.5],[28,77,3]],-26),k=9),'planta',g='#ee2f50',tri=620,brillo=True).pieza('#ff4a55',tubo([[28,78,3],[28,84,6.5]],-26,n=1),'planta',tri=90,brillo=True)
D.bola('#ffffff',17,27,-5.5,4.6,8.5,2.2,'planta',fino=1,mira=(-.45,-.35,1),brillo=True)
D.cabeza('cera',118,92,1.02,0,z=20,ojos=dict(x=-8,y=-2,r=15.5,x2=26,y2=-5),boca=(4,19,44,18,12),colorete=(-25,17),morro='M-24 52C-26 30 -8 18 4 19C18 25 32 24 42 18C48 20 52 24 54 40V60H-24Z')
D.tinta(D._plano(svg('M54 -16C45 -2 49 12 55 34H80V-16Z')),0); z=D.frente(60,7,D._local(junta(*CAB['cera'][0],k=12)),en=True)[0]; D.bola('#c9812a',60,7,z,2.2,2.8,1.4,en='cabeza',mira=(.6,0,.8))
# gola con su borde de pinchos
go=svg('M-14 -62C4 -66 20 -58 30 -44C46 -34 44 2 30 24C10 42 -36 42 -54 22C-70 4 -72 -24 -56 -42C-46 -54 -30 -60 -14 -62Z'); zg=lambda x,y:-13+.0035*((x+12)**2+(y+10)**2)
D.pieza(n,inflada(go,zg,6.5,9),en='cabeza',g='#ff7424',tri=620).pieza('#ffc14a',inflada(el(-13,-9,43,40),lambda x,y:zg(x,y)+3.2,4.6,7),en='cabeza',g='#ffab33',tri=420)
for x,y,a in((-57,-37,-52),(-39,-54,-32),(-13,-63,-6),(13,-57,20),(-65,-12,-78)): D.pieza(hu,pincho(x-4*np.sin(np.radians(a)),y+4*np.cos(np.radians(a)),16,18,a,-1),en='cabeza',tri=100)
for P in([[26,-24,9,14],[36,-43,7,18],[55,-58,2.4,24]],[[-12,-26,10,24],[-11,-47,8,28],[2,-69,2.6,36]]): D.pieza(hu,tubo(P),en='cabeza',g='#ffe3b0',tri=260)
D.pieza(hu,pincho(52,-6,15,21,16,33,14),en='cabeza',g='#ffe3b0',tri=170)
D.sig=(120,92); D.guarda()
