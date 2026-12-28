# Ñoño: dino piña, con sus hojas y sus rombos
D=Dino('nn','#ffd24a',v='#fff7da',g='#ffb53a',acento='#dc7212',iris='#2fa84a',tri=1760); v,cl,os='#3dba52','#6fdc5c','#2f9f43'
hoja=lambda x,y,r,l,w=1:pon2(svg(f'M-9 6C-15 {-l*.45} -7 {-l*.85} 0 {-l}C7 {-l*.85} 15 {-l*.45} 9 6Z'),x,y,w,r)
D.cola([[30,154,6],[46,162,11],[70,160,18]],-14)
for x,y,r,l,k,z in((31,157,-86,29,v,-8),(33,152,-48,31,cl,-13)): D.pieza(k,inflada(hoja(x,y,r,l),z,4.2,7),'cola2')
bulto=E(100,136,0,54,50,45); D.mas(bulto,k=10)
for x in(76,124): D.pie(x,16,1,color=v)
D.brazo([[54,128,8.5,-8],[40,137,7.5,-2],[31,126,7,4]],'I',color=v).brazo([[146,128,8.5,-8],[160,138,7.5,-2],[169,128,7,4]],'D',color=v)
# rombos: la rejilla se curva con la barriga
rej=trazo(''.join(f'M{100+x} 90L{100+x+70} 200M{100+x+17} 90L{100+x-56} 200' for x in range(-124,140,31)),4); cur=lambda x,y:rej(100+50*np.arcsin(np.clip((x-100)/54,-1,1)),y)
D.za.append(lambda p:np.maximum(np.maximum(extrude(quita(cur,el(102,151,33)))(p),bulto(p)-3),108-p[:,1]))
D.claro(el(102,151,31.5),0).letra(102,149,47,'#7a3510')
craneo=[E(0,-2,0,46,41,42),E(0,17,4,45,24,38),E(44,12,16,21,20,24)]
D.cabeza('nn',98,76,.98,0,z=10,formas=(craneo,13),ojos=dict(x=-9,y=-4,r=16,x2=26,y2=-6),boca=(2,18,40,17,12),nariz=(57,3,2.4,0),colorete=(-26,12),morro=False)
D.pieza(v,corte(lambda p:_red(craneo,p,13)-1.5,extrude(svg('M52 -12C43 2 48 12 50 24C50 28 48 32 46 40H80V-14Z')),1.8),en='cabeza',tri=310,paso=.9,sombrea=False)
D.hueso('planta',98,42,2,'cabeza')
for x,y,r,l,k,z,m in((-27,-28,-54,36,os,-6,-.1),(28,-28,48,35,os,-6,-.1),(-16,-32,-29,44,v,0,0),(17,-32,25,43,v,0,0),(0,-32,-3,50,cl,5,.1),(-9,-35,-16,24,cl,14,.35),(10,-35,17,22,'#55cc55',14,.35)):
    D.pieza(k,inflada(hoja(x,y,r,l),(lambda x,y,z,m:(lambda X,Y:z+m*np.hypot(X-x,Y-y)))(x,y,z,m),4.6,7),'planta',en='cabeza',tri=165)
D.pieza('#fff3d0',pincho(-36,22,16,18,-108,z=20,inclina=25),en='cabeza')
D.guarda()
