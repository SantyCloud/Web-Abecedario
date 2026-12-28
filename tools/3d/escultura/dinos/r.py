# Rorro: dino robot con antena, tornillos, pinzas y cola de anillos
c,o,r,N,cy='#d3dff4','#8fa3cc','#ff5148','#273264','#7af2ff'
D=Dino('r',c,v=c,g='#b4c5e6',iris='#35e0ff',mejilla='#ff7f92',tri=2800); D.parpado='#5b78cf'
def C(x,y,z,a,b,d,r,gira=0,eje='y'): R=rot(eje,-gira) if gira else None; return lambda p:caja(p,(x,y,z),(a,b,d),r,R)
def disco(x,y,z,a,k,rr,g):
    """anillo macizo de la cola: eje a lo largo de la x girada g grados"""
    w=np.radians(g); e=V(np.cos(w),np.sin(w),0); q0=V(x,y,z); return lambda p:(lambda q:(lambda u_:(lambda i,j:np.minimum(np.maximum(i,j),0)+np.hypot(np.maximum(i,0),np.maximum(j,0))-rr)(np.abs(u_)-a+rr,largo(q-u_[:,None]*e)-k+rr))(q@e))(p-q0)
# cola: anillos rojos y grises ensartados
D.hueso('cola',66,163,-12); D.hueso('cola2',36,159,-13,'cola')
D.pieza(o,tubo([[10,134,3],[20,149,5],[35,159,7],[50,163,8],[72,163,9]],-13),'cola',tri=160)
for x,y,k,a,f,h in((11,134,6.5,62,r,'cola2'),(20,149,10,46,c,'cola2'),(34,158.5,13,28,r,'cola2'),(50,163,15.5,10,c,'cola'),(66,163,17.5,0,r,'cola')): D.pieza(f,disco(x,y,-13,8.6,k,3.4,a),h,tri=190,brillo=f==r)
# piernas y zapatones
for x in(80,122):
    D.pieza(o,tubo([[x,156,9],[x,176,9]],2,n=1),'base',tri=110).pieza(r,lambda p,x=x:np.maximum(u(caja(p,(x+3,182,9),(20,8.5,21),7),elip(p,(x+3,177,4),(17,11,16)),6),p[:,1]-188),'base',tri=330,brillo=True)
D.pieza(o,tubo([[102,92,14],[102,116,14]],2,n=1),tri=140)
for y in(101,107): D.pieza('#6f84b8',aro(102,y,2,14,1.7,(0,1,.02)),tri=150)
# cuerpo con pantalla
cu=C(102,141,0,38.5,31.5,29,13); D.mas(cu,k=.1)
pan=lambda x,y,a,b,rr:(lambda X,Y:(lambda i,j:np.hypot(np.maximum(i,0),np.maximum(j,0))+np.minimum(np.maximum(i,j),0)-rr)(np.abs(X-x)-a+rr,np.abs(Y-y)-b+rr))
D.pieza(o,corte(lambda p:np.abs(cu(p)-.2)-1.6,extrude(quita(pan(103,141,32,25,10),pan(103,141,28,21,7)),8)),tri=420).pega(N,pan(103,141,29,22,8),alto=1,brillo=True,sobre=cu)
D.letra(103,141,37,'#4ff0ff',sube=1.6)
for x,y in((69,117),(135,117),(69,165),(135,165)): D.bola('#8b9fcd',x,y,D.frente(x,y,cu)[0],2.6,2.6,1.6)
# brazos de manguera con pinza
garra=svg('M-6 9C-16 3 -16 -15 -5.5 -19L-3.4 -6H3.4L5.5 -19C16 -15 16 3 6 9Z')
for l,P,x,y,a in(('I',[[62,126,6,6],[44,129,6,8],[32,113,6,14]],28,103,-20),('D',[[142,126,6,6],[157,132,6,8],[161,145,6,14]],162,156,170)):
    h=D.hueso('brazo'+l,*P[0][:2],6); D.pieza(o,tubo(P),h,tri=200).pieza(r,junta(inflada(pon2(garra,x,y,1,a),15,6.5,6),E(P[2][0],P[2][1],14,7.5),k=3),h,tri=260,brillo=True); D.bola(r,P[0][0]+(2 if l=='I' else -2),125,8,10,10,10,h,brillo=True)
# cabeza de lata: cráneo, morro y mandíbula
S=C(0,-14,0,49,28.5,36,13); H=C(60,-3,13,33,18,25,11,16); J=junta(C(0,28,0,46,15,32,11),C(56,28,12,36,14.5,23,11,16),k=4)
D.cabeza('rex',84,64,1,0,z=10,formas=([S,H],7),morro=False,ojos=dict(x=-13,y=-13,r=14.5,x2=24,y2=-13,r2=13.5),nariz=(70,-9,3,11),colorete=(59,6,5.5))
D.pega(N,pan(5,-13,39,21.5,9),en='cabeza',alto=1.8,brillo=True,tri=420,zmin=20)
for x,y,q in((-13,-13,14.5),(24,-13,13.5)): D.pieza(cy,aro(x,y,D.frente(x+q*1.35,y,D._local(S),en=True)[0]+2.4,q*1.04,1.9,(0,0,1),1.14),en='cabeza',tri=260,brillo=True)
D.pieza('#aebde0',J,en='cabeza',g='#8b9fcd',tri=950,paso=1.35); boca=D._local(J)
D.pega(N,svg('M4 14H86V22Q44 33 4 24Z'),en='cabeza',sobre=boca,alto=1.2)
for x in(12,27,42,57,72): z=D.frente(x,17,boca,en=True)[0]; D.pieza('#ffffff',tubo([[x,12.5,5.4,z-2],[x,17,3.6,z-.6],[x,22,.9,z]],n=1),en='cabeza',tri=60)
for x,y,q in((-36,27,3),(-25,35,2.5)): D.bola('#6f84b8',x,y,D.frente(x,y,boca,en=True)[0],q,q,q*.6,en='cabeza')
D.bola(r,-47,7,8,9,11,11,en='cabeza',brillo=True)
for x,y,a in((-28,-38,-18),(-46,-26,-46),(-49,-6,-78)): D.pieza(r,pincho(x,y,20,20,a,-4),en='cabeza',tri=150,brillo=True)
D.hueso('cosaI',78,24,6,'cabeza'); D.pieza(o,tubo([[-6,-38,2.8],[-6,-54,2.8]],0),'cosaI',en='cabeza',tri=70).pieza('#6f84b8',tubo([[-6,-43.5,7,0],[-6,-41,8,0]],n=1),'cabeza',en='cabeza',tri=90)
D.bola(ORO,-6,-56,0,8.6,hueso='cosaI',en='cabeza',fino=2,brillo=True)
D.guarda()
