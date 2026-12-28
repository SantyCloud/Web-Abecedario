# Fifi: dilofosaurio flor; su volante son pétalos y sus bracitos, hojas
D=Dino('f','#2fc98a',v='#d4fbd0',g='#1aa56e',iris='#ff8a1f',mejilla='#ff8fa8',tri=3900); hj,hj2,ner='#7fe04f','#5cc93f','#3fae3a'
D.cola([[24,142,3,-6],[34,158,7,-8],[54,166,12,-10],[82,162,18,-12]],0)
D.torso(100,37,96,185); D.pie(77,14,1).pie(121,14,1)
D.claro(el(101,158,27,27),0).letra(101,160,34)
hoja=svg('M4 3C-2 -16 -22 -27 -40 -21C-37 -5 -20 8 4 3Z')
for g,z,h in((pon2(hoja,26,144,1,20),lambda x,y:-3-.10*(26-x),'cola2'),(pon2(hoja,75,143,1.05,6),lambda x,y:19-.012*(75-x)**1.0*8+3*np.sin((75-x)*.08),'brazoI'),(espejo(pon2(hoja,75,143,1.05,-2),100.5),lambda x,y:19-.10*(x-126)+3*np.sin((x-126)*.08),'brazoD')):
    if h!='cola2': D.hueso(h,74 if h[-1]=='I' else 127,142,18)
    x0,y0,k,a={'cola2':(26,144,1,20),'brazoI':(75,143,1.05,6),'brazoD':(75,143,1.05,-2)}[h]; a=np.radians(a); v=[(x0+k*(X*np.cos(a)-Y*np.sin(a)),y0+k*(X*np.sin(a)+Y*np.cos(a)),q) for X,Y,q in((-5,-3,1.1),(-14,-8.5,1.3),(-24,-14.5,1.2),(-33,-18,.8))]
    if h=='brazoD': v=espejo(v,100.5)
    D.pieza(hj,inflada(g,z,4,7),h,g=hj2,tri=260).pieza(ner,tubo([[X,Y,q,float(z(X,Y))+3.7] for X,Y,q in v],n=3),h,tri=80)
D.cabeza('frente',100,70,.97,0,z=18,formas=([E(0,-2,0,45,41,41),E(3,17,14,37,23,31)],12),ojos=dict(x=-17,y=-7,r=15.5,x2=24,y2=-7,r2=14.5),boca=(-9,17,23,17,11),nariz=(3,9,2,8),colorete=(-31,13,6.5),morro='M-28 27A32 23 0 1 1 36 27A32 23 0 1 1 -28 27Z',pest='#0f6b48',pivote=(0,32))
D.pega(mezcla(D.c,D.mejilla,.78),el(37,13,6.2,4.8),'cabeza',alto=.55)
# la corola se abre como un plato: arriba queda detrás y abajo pasa por delante del cuerpo
for n,r,rx,ry,k,k2,g0,z0 in((9,50,23.5,17,'#ff5aac','#f53c98',10,-4),(9,41,20,13.5,'#ffa6d6','#ff86c6',30,2)):
    for i in range(n):
        a=i*360/n+g0; t=np.radians(a); D.pieza(k,inflada(el(r*np.cos(t),r*np.sin(t),rx,ry,a),(lambda z0,t:lambda x,y:z0+.24*y+.0014*(x*x+y*y)-.012*(x*np.sin(t)-y*np.cos(t))**2)(z0,t),4.6,9),en='cabeza',g=k2,tri=130)
for x,y,r in((-14,-35,-18),(14,-36,14)): D.pieza('#ffd945',pincho(x,y,14,18,r,14,12),en='cabeza',g='#ffbe35')
D.sig=(100,74); D.guarda()
