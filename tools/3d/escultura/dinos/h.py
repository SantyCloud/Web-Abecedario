# Hugo: bebé que no quiere salir de su huevo
D=Dino('h','#b57aff',v='#ecdcff',g='#a566f5',iris='#19b7a4'); ca,ca2,vd,mo='#fff4de','#ffe3b6','#25c9b5','#b77cff'
D.cola([[182,128,3],[178,146,8],[156,158,13],[128,156,16]],-14)
D.mas(E(100,140,0,46,40,34),k=10); D.pie(71,20,1.05).pie(131,20,1.05)
pico=lambda a,n:np.abs(((a/(2*np.pi)*n)%1)*2-1)*2-1
def cuenco(p):
    x,z=p[:,0]-100,p[:,2]; a=np.arctan2(x/64,z/52); e=E(100,126,0,65,58,53)(p); return inter(np.abs(e+1.6)-2.2,(121.5+7*pico(a,13)-p[:,1])*.62,1.6)
D.pieza(ca,cuenco,g=ca2,tri=1500,paso=1.35)
liso=E(100,126,0,65.6,58.6,53.6)
D.letra(100,153,42,sobre=liso)
for k,L in((vd,[[52,142,8],[62,166,6],[100,179,4.5]]),(mo,[[146,138,7],[138,168,7.5]])):
    for q in L: D.pega(k,el(*q),sobre=liso,alto=.9)
D.cabeza('suave',100,78,1.02,0,z=6,ojos=dict(x=-8,y=-3,r=17,x2=30,y2=-5),boca=(4,19,48,16,13),dientes=[.5],nariz=(53,2,2.2,7),colorete=(-27,18))
# la otra mitad, de gorro
R=rot('z',-10); K=lambda f:(lambda p:f((p-V(-4,-25,0))@R))
cap=lambda p:inter(np.abs(E(0,-6,0,45,47,45)(p)+1.6)-2.2,(p[:,1]-(.5+6*pico(np.arctan2(p[:,0],p[:,2])+.12,11)))*.62,1.6)
D.pieza(ca,K(cap),en='cabeza',g=ca2,tri=1000,paso=1.3); li=D._local(K(E(0,-6,0,45.6,47.6,45.6)))
for k,L in((vd,[[-22,-24,7.5],[12,-35,6.5]]),(mo,[[25,-14,5.8],[-3,-16,4.4]])):
    for q in L: D.pega(k,D._plano(pon2(el(*q),-4,-25,1,-10)),sobre=li)
# manitas agarradas al borde
for x,a in((52,-6),(149,6)):
    z=32; s_=1 if x<100 else -1; D.pieza(D.c,junta(E(x,119,z,11,9.5,10),*[tubo([[x+d,118,4.2,z+6],[x+d+a*.1,126,4,z+11-abs(d)*.15-s_*d*-.25],[x+d+a*.1,131,3.4,z+9-s_*d*-.25]],n=2) for d in(-7,0,7)],k=2),g='#a566f5',tri=360)
D.sig=(100,146); D.guarda()
