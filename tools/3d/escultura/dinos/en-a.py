# Abby (la A en inglés): el caimán de q.py con una cresta verde en vez de la vela de queso, para que no digan «cheese», que empieza por C
D=Dino('en-a','#1fb27c',v='#fff3b8',g='#159a69',iris='#ff8a1f',letra='A')
D.cola([[6,170,3],[22,176,9],[50,168,17],[84,158,24]],-10)
D.torso(100,38)
for x in(78,122): D.pie(x,12)
D.brazo([[76,126,8.5,-4],[62,140,7,2],[68,154,6.5,8]],'I').brazo([[128,126,8,-4],[146,134,7,0],[156,126,6.5,6]],'D')
D.claro(el(106,152,27,30),0).letra(106,152,39)
D.cabeza('espino',92,78,1.02,0,z=12,ojos=dict(x=-8,y=-4,r=16,x2=24,y2=-6),boca=(6,18,78,9,13),dientes=[.16,.36,.62,.82],comba=.24,nariz=(76,-4,2.2,8),colorete=(-23,15))
D.motas('#4fe0a6',[[-28,-14,4],[-22,-26,3],[-32,0,3]],en='cabeza')
# la cresta: cinco escamas grandes y redondas con su nervio
CRESTA='M84 46C85 24 75 9 61 11C48 13 42 24 45 36C25 33 13 50 24 69C6 72 3 93 16 106C2 115 4 137 20 142C13 156 21 167 35 167H84Z'
cresta=inflada(svg(CRESTA),-28,12,6); D.pieza('#a6ec62',cresta,tri=1500,g='#5fcb45')
for n in('M74 38Q65 31 57 25','M66 62Q50 55 36 47','M60 92Q40 90 18 86','M58 120Q38 122 18 124','M62 144Q46 150 32 156'): D.pega('#45ad3c',trazo(n,5),sobre=cresta,hueso='cuerpo',alto=.5)
D.guarda()
