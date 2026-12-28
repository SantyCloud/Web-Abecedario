# Coco: carnotauro rey, con corona y capa
D=Dino('c','#e8364f',v='#ffe0c9',g='#cf274a',iris='#ffb01f',mejilla='#ff9aa0'); k,ma='#4a68f0','#ffe9c2'
D.cola([[186,146,3],[178,160,8],[156,168,14],[128,164,20]],-13)
D.torso(101,37,94,185); D.pie(80,14,1).pie(124,14,1)
D.claro(el(104,152,26,29),0).letra(104,153,38)
D.brazo([[72,130,8,-6],[58,142,7,-2],[68,155,6.5,6]],'I').brazo([[132,130,8,-6],[148,139,7,-1],[152,124,6.5,5]],'D')
D.hueso('capa',88,112,-8); plie=lambda x,y:-17-.10*np.maximum(y-112,0)+3.6*np.sin((x+.42*(y-112))*.21)*np.clip((y-112)/40,0,1)
D.pieza(k,inflada(svg('M80 104C52 124 30 150 16 182C28 188 38 180 46 186C56 190 62 182 72 186C84 190 100 186 112 176L128 108Z'),plie,3.6,5),'capa',g='#3550dc',tri=620)
cuello=junta(*[E(x,y,z,9.5,8.5,9) for x,y,z in((68,111,4),(76,117,15),(88,121,22),(101,123,25),(114,121,23),(127,117,16),(136,111,5))],k=3); D.pieza('#ffffff',cuello,g='#e8ecfb',tri=700)
for x,y in((76,118),(90,123),(106,124.5),(121,120.5),(133,113)): D.pega(TINTA,el(x,y,2,3.4),sobre=cuello)
D.cabeza('rex',94,74,1,0,z=14,ojos=dict(x=-8,y=-4,r=15.5,x2=31,y2=-6),sonrisa=(8,19,62,13,7,.26),nariz=(57,1,2.6,8),colorete=(-28,16))
for P in([[-30,-22,10,-2],[-45,-35,7.5,0],[-49,-54,2.6,4]],[[34,-26,9,0],[45,-37,6.8,2],[47,-53,2.4,6]]): D.pieza(ma,tubo(P),en='cabeza',g='#ffd9a0',tri=220)
D.motas('#ff7d86',[[-36,-10,3.8],[-29,-22,3],[-40,4,2.8]],en='cabeza')
# corona redonda con siete picos, joyas y banda; va un poco echada hacia delante para que se vea redonda
def corona(p):
    x,z=p[:,0]-3,p[:,2]+2; a=np.arctan2(x,z); y=p[:,1]; R=29.5-.18*(y+36); t=np.abs(((a/(2*np.pi)*7)%1)*2-1); alto=-50-19*t**1.25
    return inter(np.maximum(np.abs(np.hypot(x,z)-R)-2.8,y+27),(alto-y)*.42,2.2)
eje=V(3,-38,-2); R=rot('z',-3)@rot('x',11); K=lambda f:(lambda p:f((p-eje-V(1,-2,0))@R+eje)); J=lambda x,y,z:R@(V(x,y,z)-eje)+eje+V(1,-2,0)
D.pieza(ORO,K(corona),en='cabeza',g='#ffb52e',tri=850,brillo=True,paso=1.05).pieza('#ff8f1a',K(aro(3,-37,-2,30.4,3.4,(0,1,.0001))),en='cabeza',tri=300,brillo=True)
for i,y,q,k in((0,-47,(5,6),'#22c4b2'),(-.5,-45,(3.7,3.7),'#ff4d6d'),(.5,-45,(3.7,3.7),'#ff4d6d'),(-1,-47,(4,4.8),'#22c4b2'),(1,-47,(4,4.8),'#22c4b2')):
    a=i*2*np.pi/7; n=R@V(np.sin(a),.1,np.cos(a)); D.bola(k,*J(3+33.6*np.sin(a),y,-2+33.6*np.cos(a)),*q,3,en='cabeza',brillo=True,mira=n)
for i in(-3,-2,-1,0,1,2,3): a=i*2*np.pi/7; D.bola(ORO,*J(3+35.6*np.sin(a),-69.5,-2+35.6*np.cos(a)),3.7,en='cabeza',brillo=True)
D.guarda()
