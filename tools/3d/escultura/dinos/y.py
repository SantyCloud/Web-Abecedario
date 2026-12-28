# Yoyo: dilofosaurio de dos crestas que nunca suelta su yoyó
D=Dino('y','#5ce0b2',v='#fffdd6',g='#3cc797',iris='#ff5f8f',acento='#7b46d9'); cr='#8450e6'
D.cola([[16,160,3],[28,172,9],[56,166,18],[84,158,24]],-12)
D.torso(97,37)
for x in(74,116): D.pie(x,12,uñas=cr)
D.brazo([[74,128,8,-4],[58,140,7,2],[62,154,6.5,8]],'I').brazo([[122,130,8,-4],[147,136,7,4],[165,126,6.5,8]],'D')
D.claro(el(103,153,26,29),0).letra(103,153,38)
D.motas(cr,[[24,165,3.4],[38,165,4.5],[50,153,5]])
D.cabeza('raptor',92,84,.96,0,z=12,ojos=dict(x=-8,y=-3,r=16,x2=28,y2=-5),boca=(6,19,66,12,13),comba=.26,nariz=(68,-2,2.2,8),colorete=(-24,16))
D.motas(cr,[[-32,-12,4],[-24,-24,3.2],[-34,2,3]],en='cabeza')
cresta=svg('M-32 -14C-42 -24 -44 -36 -34 -42C-38 -54 -28 -64 -18 -62C-14 -74 2 -78 10 -69C22 -74 32 -62 28 -52C38 -46 36 -32 26 -26L20 -8Z'); rayas='M-21 -27L-29 -37M-12 -34L-18 -55M2 -36L6 -60M14 -30L25 -46'
for x,y,r,z,k,g,l,al in((25,3,10,-14,'#6434c4','#4a239c','#9a6bee',0),(0,0,-8,2,cr,'#6a38cc','#ff8fc0',0)):
    f=pon2(cresta,x,y,1,r); v=inflada(f,z,7,10); D.pieza(k,v,en='cabeza',g=g,tri=620); D.pieza(l,corte(inflada(f,z,8.2,10),extrude(pon2(trazo(rayas,5),x,y,1,r)),1),en='cabeza',tri=260)
# el yoyó cuelga de la mano y se balancea
D.hueso('cosaD',169,126,34,'brazoD'); yo=lambda r,h,z,b:(lambda p:inter(np.hypot(p[:,0]-169,p[:,1]-160)-r,np.abs(p[:,2]-z)-h,b)); Z=34
D.pieza('#9d8cc0',tubo([[169,123,1.5,Z],[169,136,1.5,Z],[169,150,1.5,Z]]),'cosaD',tri=60).pieza('#ff5480',yo(16,7,Z,7),'cosaD',g='#ea2f6d',tri=420,brillo=True).pieza('#ffe45c',yo(10.8,3,Z+5.5,2.5),'cosaD',tri=220).pieza('#ff4f7b',inflada(estrella(169,160.5,7.6),Z+8.4,1.8,2),'cosaD',tri=120)
D.guarda()
