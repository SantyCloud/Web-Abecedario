# Wili: dimetrodón con vela de wifi y cascos de música
D=Dino('w','#bdea38',v='#f6ffd0',g='#9fdc22',iris='#ff4f9a'); ve,ro='#8348ea','#ff55b6'
D.cola([[6,164,3,-24],[20,160,9,-20],[46,146,22,-8]])
D.mas(tubo([[42,146,23,-8],[84,144,31,0],[118,136,27,8]]),k=8).patas([46,102],[62,122],alto=34)
D.claro(svg('M10 186C50 164 120 174 150 160V200H10Z'),-60)
forma=svg('M24 150C2 140 -4 112 6 96C-2 76 8 52 26 48C32 26 54 16 72 24C90 14 112 26 116 48C130 58 134 84 124 100L110 150Z'); vela=inflada(forma,lambda x,y:-14-.0016*(x-66)**2,8,14)
D.pieza(ve,vela,tri=1000,g='#5f2ccc')
for r,k in((84,ro),(62,ORO),(40,'#4ff0ff')): D.pega(k,corta(trazo(f'M{62-r*.7} {120-r*.71}A{r} {r} 0 0 1 {62+r*.7} {120-r*.71}',10),lambda x,y:forma(x,y)+3),sobre=vela,hueso='cuerpo',alto=1.8,tri=280)
D.motas('#86c516',[[34,134,4.5],[46,128,3.4]])
D.medalla('#ffffff',el(72,146,25)).letra(72,147,32,'#4a1fa0')
D.cabeza('suave',124,98,.94,0,z=20,ojos=dict(x=-8,y=-4,r=16,x2=29),boca=(4,18,48,15,14),nariz=(53,2,2.3,7),colorete=(-19,20))
D.motas('#86c516',[[-30,-20,4],[-18,-32,3]],en='cabeza')
# cascos
D.pieza(ro,tubo([[-39,0,4.2,8],[-41,-24,4.6,6],[-24,-46,4.8,3],[4,-53,4.8,0],[27,-46,4.7,-6],[39,-28,4.4,-15],[35,-8,4,-27]]),en='cabeza',tri=320,g='#f0439a')
m=(-.55,-.05,.85); R=_mira(m); disco=lambda x,y,z,r,h,b:(lambda p:(lambda q:inter(np.hypot(q[:,0]/.8,q[:,1])*.9-r*.9,np.abs(q[:,2])-h,b))((p-V(x,y,z))@R))
D.pieza('#5a28c0',disco(-37,2,17,15,4,3),en='cabeza').pieza(ro,disco(-40,2,21.5,17,5.5,6),en='cabeza',g='#e83a92').pieza(ORO,disco(-42,2,25.5,10.5,4,4),en='cabeza',g='#ffb01f')
D.guarda()
