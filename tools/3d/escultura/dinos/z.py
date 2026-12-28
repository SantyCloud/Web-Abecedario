# Zuzu: velocirraptor de plumas con zapatillas enormes
D=Dino('z','#ff4c86',v='#fff0c4',g='#f0306f',acento='#8a2bd0',iris='#19b7a4',tri=3000,mejilla='#ffb03a'); pl,am,tu='#8f35dc','#ffe75e','#1fc7b4'
pluma=lambda x,y,r,l,w=1:pon2(svg(f'M-7 5C-11 {-l*.42} -5 {-l*.86} 1 {-l}C8 {-l*.7} 11 {-l*.3} 7 5Z'),x,y,w,r)
def pon_pluma(k,x,y,r,l,z,h,en=None,w=1): D.pieza(k,inflada(pluma(x,y,r,l,w),z,3.6,6),h,en=en,tri=200)
D.cola([[20,116,4],[36,128,8],[58,142,15],[84,146,22]],-12)
for k,r,z in((am,-64,-15),(pl,-34,-12),(tu,-3,-9)): pon_pluma(k,21,119,r,31,z,'cola2')
D.torso(100,36,90,176)
D.mas(tubo([[118,154,12,-6],[142,158,9.5,-2],[153,168,8,2]]),'base',6).mas(tubo([[82,154,13,8],[74,166,10,14],[74,178,8.5,16]]),'base',6)
D.brazo([[76,122,8,-6],[58,122,7,0],[50,108,6,6]],'I').brazo([[128,122,7.5,-6],[144,130,6.5,0],[156,126,6,5]],'D')
for k,r,z in((tu,150,12),(pl,178,9),(am,206,6)): pon_pluma(k,62,122,r,25,z,'brazoI')
D.claro(el(106,146,25,27),0).letra(106,146,36)
def zapato(x,y,g,z,k=1.12):
    R=rot('z',g); L=lambda f:(lambda p:f(((p-V(x,y,z))@R)/k)*k); alto=svg('M-23 -2V-24C-23 -30 -8 -31 -5 -26C0 -18 12 -18 20 -14C29 -10 32 -5 31 -2Z'); arriba=inflada(alto,0,13.5,10); planta=lambda xx,zz:np.hypot(xx-np.clip(xx,-13,18),zz)-14.5
    f=lambda p:u(arriba(p),elip(p,(17,-6,0),(14,9.5,13.5)),5)
    D.pieza(am,L(f),'base',g='#ffd04a',tri=560).pieza(tu,L(lambda p:inter(planta(p[:,0],p[:,2]),np.abs(p[:,1]+.3)-4.4,3)),'base',tri=300)
    for a,b,c,d in((-3,-22,5,-26),(4,-18,12,-22)): D.pieza('#ffffff',L(tubo([[a,b,2.1,12.2],[(a+c)/2,(b+d)/2,2.2,12.6],[c,d,2.1,9]])),'base',tri=70)
    D.pega(pl,pon2(trazo('M-18 -20H-10L-18 -10H-10',3.4),x,y,k,g),sobre=L(f),hueso='base',alto=1,tri=130)
zapato(76,184,0,22); zapato(155,180,-13,8)
D.cabeza('raptor',90,70,1.02,0,z=12,ojos=dict(x=-8,y=-5,r=16,x2=28,y2=-7),boca=(6,19,66,12,14),dientes=[.24,.72],comba=.26,nariz=(68,-2,2.2,8),colorete=(-24,16))
for q in('M-50 -9L-31 -4','M-50 5L-31 8'): D.pega(pl,trazo(q,6.5),en='cabeza')
D.za.append(lambda p:np.maximum(extrude(trazo('M31 110L22 136M45 116L36 148M63 122L52 162',6.5))(p),1.5-D._patas(p)))
for k,x,y,r,z in((am,-29,-26,-60,2),(pl,-20,-33,-37,5),(tu,-6,-37,-13,8)): pon_pluma(k,x,y,r,33,z,'cabeza',en='cabeza',w=1.12)
D.guarda()
