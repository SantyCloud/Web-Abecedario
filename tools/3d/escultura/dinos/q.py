# Quique: espinosaurio con una vela de queso
D=Dino('q','#1fb27c',v='#fff3b8',g='#159a69',iris='#ff8a1f')
D.cola([[6,170,3],[22,176,9],[50,168,17],[84,158,24]],-10)
D.torso(100,38)
for x in(78,122): D.pie(x,12)
D.brazo([[76,126,8.5,-4],[62,140,7,2],[68,154,6.5,8]],'I').brazo([[128,126,8,-4],[146,134,7,0],[156,126,6.5,6]],'D')
D.claro(el(106,152,27,30),0).letra(106,152,39)
D.cabeza('espino',92,78,1.02,0,z=12,ojos=dict(x=-8,y=-4,r=16,x2=24,y2=-6),boca=(6,18,78,9,13),dientes=[.16,.36,.62,.82],comba=.24,nariz=(76,-4,2.2,8),colorete=(-23,15))
D.motas('#4fe0a6',[[-28,-14,4],[-22,-26,3],[-32,0,3]],en='cabeza')
# la cuña de queso, con sus agujeros hundidos
hoyos=[[26,104,9.5,11],[47,62,6,7],[24,138,6,7],[44,126,5],[42,84,4],[56,36,4.5],[14,122,3]]
queso=inflada(svg('M62 14C69 12 76 17 76 25V166H24C16 166 12 162 11 154L8 137A9.5 9.5 0 0 0 4 118L2 106C1 101 3 97 6 93L17 77A12.5 12.5 0 0 0 31 57L56 20C58 17 60 15 62 14Z'),-28,12,6)
queso=menos(queso,junta(*[E(x,y,-15,r[0],r[-1],r[0]*.8) for x,y,*r in hoyos]),1.6)
D.pieza('#ffd84a',queso,tri=1500,g='#ffb930')
for x,y,*r in hoyos: D.pega('#e9951f',el(x,y,r[0]*.93,r[-1]*.93),sobre=queso,hueso='cuerpo',alto=.5)
D.guarda()
