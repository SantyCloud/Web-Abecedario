# Uli: ceratops unicornio, con volante y cola de arcoíris
D=Dino('u','#ff86c6',v='#ffe3f2',g='#ff6cb5',acento='#ffe9a8',iris='#a04dff',mejilla='#ff4f8f',tri=3550); AR=['#ff5d7d','#ff9f33','#ffe14d','#62dc85','#4cc3ff','#a874ff']
D.hueso('cola',40,138,-14)
for i,k in enumerate(('#a874ff','#4cc3ff','#ffe14d','#ff5d7d')): D.pieza(k,tubo([[42,138,6,-12],[21-i,121+i*7,7.4,-20+i*4],[11-i*2,138+i*9,6.6,-18+i*5],[16-i*4,153+i*8,2.6,-16+i*5]]),'cola',tri=175+(i==3)*125)
D.mas(tubo([[43,143,20,-8],[64,142,28,-2],[92,142,33,0],[116,135,28,8],[124,118,20,10]]),k=8).patas([48,102],[66,121],alto=36,uñas=ORO)
D.claro(svg('M30 184C50 164 120 176 150 164V200H30Z'),-60)
D.medalla('#ffffff',el(69,149,24.5)).letra(69,149.5,34,'#7a1f6b')
D.cabeza('cera',124,84,1.03,0,z=22,ojos=dict(x=-8,y=-3,r=15.5,x2=27,y2=-5),boca=(4,18,44,17,11),nariz=(57,4,2,0),colorete=(-24,16),morro=False,pest='#8a2f77')
D.tinta(D._plano(svg('M52 -16C44 -2 48 12 54 32H80V-16Z')))
for i,k in enumerate(AR[:5]): D.pieza(k,inflada(flor(-10+i*.6,-9+i*.6,52-i*5,11,1.12),(lambda i:(lambda x,y:-27+i*3.6-.0012*((x+10)**2+(y+9)**2)))(i),5,6),en='cabeza',tri=(800,560,420,320,220)[i])
# cuerno con espiral y flequillo de nube
D.pieza(ORO,pincho(9,-30,29,56,19,12,4),en='cabeza',g='#ffc02e',tri=300,raya=('#ff8a1f',une(*[trazo(q,4.6) for q in('M-10 -35Q10 -26 34 -29','M-4 -50Q14 -42 36 -44','M4 -64Q18 -58 40 -59')])))
D.pieza('#ffffff',junta(*[E(x,y,z,r) for x,y,z,r in((-5,-31,30,9),(1,-40,24,9.5),(12,-37,28,10.5),(19,-30,27,7.5),(5,-28,33,7.5))],k=2.5),en='cabeza',g='#e9ecff',tri=350)
D.guarda()
