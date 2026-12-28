# Indy (la I en inglés): el parasaurio de m.py con un bichito en la mano en vez de la manzana: insect, y no apple
D=Dino('en-i','#b5623a',v='#ffe2b3',g='#9a4a2a',acento='#ff9838',iris='#3fae4a',tri=3900,mejilla='#ff6a5a',letra='I')
D.cola([[12,134,4],[24,152,10],[50,164,18],[80,158,24]],-14)
D.torso(98)
for x in(76,120): D.pie(x,14,1.02)
D.claro(trazo('M18 128L10 150M34 138L24 166M53 142L42 180',7.5),-60,acento=True)
D.claro(el(104,152,27,30),0).letra(104,152,38)
D.brazo([[74,126,8.5,-6],[58,138,7,0],[60,152,6.5,8]],'I').brazo([[122,128,8,-6],[145,144,7.5,3],[164,146,7,9]],'D')
D.cabeza('pico',92,72,1,0,z=12,formas=([E(0,-2,0,40,41,40),E(2,16,3,40,23,36),E(48,9,22,37,14,25,25),E(29,17,12,31,19.5,27)],13),ojos=dict(x=-8,y=-6,r=16,x2=25),boca=(6,18,58,12,12),nariz=(59,2,2.4,9),colorete=(-24,14))
D.mas(D._local(tubo([[14,-26,17,-4],[-14,-43,16,-6],[-42,-56,12,-9],[-70,-54,8,-10]])),'cabeza',8)
D.tinta(D._plano(quita(trazo('M-24 -76L-15 -24M-43 -80L-35 -34M-61 -76L-56 -36',8.5),el(0,-3,43,42))))
# el bichito, sentado en la mano (que se mueve poco, para no darse en el morro): caparazón gordo de frente, cabeza oscura con ojos saltones, antenas y seis patas
D.brio=(1,.25); X,Y,z,h,ne=174,128,35,'brazoD','#35427a'; en=lambda s,q:X+s*q
capa=E(X,Y,z,16.5,15.5,14.5); D.pieza('#5fdc42',capa,h,g='#1fa64c',brillo=True,tri=420).pega('#17803c',trazo([[X,Y-14],[X,Y+13]],2.2),sobre=capa,hueso=h,tri=60)
D.pieza(ne,E(X,Y-15.5,z+4,12.5,9.5,10.5),h,g='#252c58',tri=200)
for s in(-1,1):
    D.bola('#ffffff',en(s,5.4),Y-17,z+12.4,5.2,5.8,3.4,h,mira=(s*.3,-.1,1),fino=2,tapa=(0,0,1)).bola('#1c1233',en(s,4.8),Y-16.4,z+15.2,2.8,3.4,1.5,h,mira=(s*.2,0,1),tapa=(0,0,1)).bola('#ffffff',en(s,4.8)-1,Y-17.9,z+16.6,1.1,1.2,.6,h,tapa=(0,0,1))
    D.pieza(ne,tubo([[en(s,5),Y-22,1.7,z+4],[en(s,8),Y-27,1.5,z+5],[en(s,12.5),Y-27.5,1.4,z+6]],n=3),h,tri=50).bola('#ffd23f',en(s,13),Y-27.6,z+6,2.9,2.9,2.9,h)
    for y,a in((-7,-3),(0,0),(6,3)): D.pieza(ne,tubo([[en(s,13),Y+y,2.2,z],[en(s,18.5),Y+y+a-1.5,2,z+2],[en(s,21.5),Y+y+a+2,1.8,z+3]],n=2),h,tri=36)
    for x,y,r in((8,-5,3.1),(8.5,5,2.6)): D.pega('#d9ff8f',el(en(s,x),Y+y,r),sobre=capa,hueso=h,tri=44)
D.guarda()
