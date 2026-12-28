# Vivi: dinita vaca con su cencerro
D=Dino('v','#fbf7ff',v='#ffb3c6',g='#efe6ff',acento='#54426e',iris='#2f9df4',tri=3100,mejilla='#ff8fb0',filo='#ffffff'); D.parpado='#ffb3c6'; m,cu='#54426e','#ffe3ab'
mancha=lambda x,y,a,k:poli([(x+a*(1+.18*np.sin(t*3+k))*np.cos(t),y+a*(1+.18*np.sin(t*3+k))*np.sin(t)) for t in np.arange(40)/40*2*np.pi])
D.cola([[8,128,5],[20,148,10],[48,164,18],[80,158,24]],-14)
D.torso(100,38,92)
for x in(76,122): D.pie(x,12,uñas=m)
D.brazo([[74,128,8,-4],[58,140,7,2],[62,152,6.5,8]],'I').brazo([[128,127,8,-4],[149,133,7,2],[164,125,6.5,6]],'D')
D.za.append(lambda p:np.maximum(extrude(une(svg('M-10 100H30L22 146L-10 150Z'),mancha(48,154,9,1),mancha(68,146,13,1),mancha(135,160,12,2)))(p),1.5-D._patas(p)))
D.cabeza('cera',92,78,1.02,0,z=10,ojos=dict(x=-8,y=-5,r=15.5,x2=27,y2=-7),boca=(4,19,44,18,12),nariz=(57,6,2.4,0),colorete=(-26,15),pest=TINTA,rasgos='#c24a74',morro='M-20 56C-26 30 -12 12 8 9C24 6 34 6 42 -2C50 -10 60 -12 80 -12V60H-20Z')
D.tinta(D._plano(mancha(-20,-20,20,0)),0)
# melena de nube, detrás de la cara
nube=lambda r,z,q,rz:junta(*[E(-10+r*np.cos(a),-10+r*np.sin(a),z,q,q,rz) for a in np.arange(10)/10*2*np.pi+.3],E(-10,-10,z,r,r,rz*.8),k=3)
D.pieza('#ff9fb8',nube(46,-16,17,15),en='cabeza',tri=900,g='#ff86a8').pieza('#ffd0dc',nube(38,-4,13.5,12),en='cabeza',tri=560)
D.pieza(cu,tubo([[28,-28,7.5,-2],[40,-41,6,-3],[39,-57,2.6,-3]]),en='cabeza').pieza(cu,tubo([[-14,-28,8.5,18],[-24,-45,7,18],[-18,-64,2.8,16]]),en='cabeza').pieza(cu,pincho(53,-5,13,16,16,z=24,inclina=15),en='cabeza')
# cencerro
D.pieza('#f0503f',tubo([[66,112,6,0],[78,122,7,22],[100,128,7.5,33],[122,122,7,22],[136,112,6,0]]),g='#d93a36',tri=360)
perfil=poli([(-11,127),(11,127),(15,133),(19,146),(24,162),(29,169),(28,174),(-28,174),(-29,169),(-24,162),(-19,146),(-15,133)]); camp=lambda p:perfil(np.hypot(p[:,0]-100,(p[:,2]-30)/.6),p[:,1])*.75-1
D.pieza('#e0912a',E(100,177,38,7.5,7,7),brillo=True,tri=160).pieza('#ffea70',camp,g='#ffcb3e',brillo=True,tri=700).letra(100,153,33,sobre=camp)
D.guarda()
