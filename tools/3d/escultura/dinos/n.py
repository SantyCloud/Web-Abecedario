# Nina: dino oveja, con el cuerpo y el flequillo de nube
D=Dino('n','#ff9f45',v='#ffe3bd',g='#ff8d38',iris='#2f9df4',mejilla='#ff5a5a',tri=3600); bl,ab,li='#ffffff','#dcefff','#b9dcfa'
D.cola([[10,150,4],[22,162,9],[46,160,14],[66,154,14]],-14)
D.mas(E(98,136,-4,36,26,22),k=10)
for x,z in((76,13),(116,13)): D.pata(x,z,alto=34,w=12.5)
nube=junta(E(98,134,4,54,34,34),*[E(x,y,z,r,r,r*q) for x,y,z,r,q in((36,148,0,20,.9),(45,124,-4,21,.9),(72,108,-10,18,.9),(124,106,-10,19,.9),(150,116,-4,22,.9),(160,142,0,19,.9),(143,154,8,18,.9),(118,162,8,17,.9),(90,163,9,17,.9),(62,158,10,18,.9),(62,130,18,17,.9),(136,132,18,17,.9))],k=4)
D.pieza(bl,nube,g=ab,tri=1500).letra(98,138,43,'#e8622a',sobre=nube)
for q in('M42 141q-9 -2 -9 -11','M151 144q9 0 11 -8','M64 159q-9 4 -14 -3'): D.pega(li,trazo(q,4.4),sobre=nube)
D.cabeza('suave',102,68,1,0,z=16,ojos=dict(x=-8,y=-2,r=16,x2=29,y2=-4),sonrisa=(6,18,46,15,6),nariz=(53,3,2.2,7),colorete=(-25,18),pest='#a8481c')
pelo=junta(*[E(x,y,z,r,r*.95,r*.9) for x,y,z,r in((-45,-29,4,14),(-28,-47,2,16),(4,-51,2,18),(29,-44,2,15),(39,-31,8,12),(-32,-28,20,13),(-10,-34,27,14),(13,-34,28,14),(32,-29,22,11),(0,-44,10,20))],k=4)
D.pieza(bl,pelo,en='cabeza',g='#e4f3ff',tri=1000)
for q in('M-35 -32q0 -8 8 -9','M4 -40q4 -7 11 -5'): D.pega(li,trazo(q,3.8),en='cabeza',sobre=D._local(pelo))
D.sig=(100,130); D.guarda()
