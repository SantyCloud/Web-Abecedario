# Victor (la V en inglés): el carnotauro de c.py sin su corona, para que no digan «king», que empieza por K. Con capa y cuello blanco
D=Dino('en-v','#e8364f',v='#ffe0c9',g='#cf274a',iris='#ffb01f',mejilla='#ff9aa0',letra='V'); k,ma='#4a68f0','#ffe9c2'
D.cola([[186,146,3],[178,160,8],[156,168,14],[128,164,20]],-13)
D.torso(101,37,94,185); D.pie(80,14,1).pie(124,14,1)
D.claro(el(104,152,26,29),0).letra(104,153,38)
D.brazo([[72,130,8,-6],[58,142,7,-2],[68,155,6.5,6]],'I').brazo([[132,130,8,-6],[148,139,7,-1],[152,124,6.5,5]],'D')
D.hueso('capa',88,112,-8); plie=lambda x,y:-17-.10*np.maximum(y-112,0)+3.6*np.sin((x+.42*(y-112))*.21)*np.clip((y-112)/40,0,1)
D.pieza(k,inflada(svg('M80 104C52 124 30 150 16 182C28 188 38 180 46 186C56 190 62 182 72 186C84 190 100 186 112 176L128 108Z'),plie,3.6,5),'capa',g='#3550dc',tri=620)
cuello=junta(*[E(x,y,z,9.5,8.5,9) for x,y,z in((68,111,4),(76,117,15),(88,121,22),(101,123,25),(114,121,23),(127,117,16),(136,111,5))],k=3); D.pieza('#ffffff',cuello,g='#e8ecfb',tri=700)
D.cabeza('rex',94,74,1,0,z=14,ojos=dict(x=-8,y=-4,r=15.5,x2=31,y2=-6),sonrisa=(8,19,62,13,7,.26),nariz=(57,1,2.6,8),colorete=(-28,16))
for P in([[-30,-22,10,-2],[-43,-33,7.5,0],[-47,-46,3.6,3]],[[34,-26,9,0],[44,-35,6.8,2],[46,-46,3.2,5]]): D.pieza(ma,tubo(P),en='cabeza',g='#ffd9a0',tri=220)
# cuernitos cortos y, donde iba la corona, más motas: que sea un dino con capa y nada más
D.motas('#ff7d86',[[-36,-10,3.8],[-29,-22,3],[-40,4,2.8],[-9,-36,5.4,3.8],[6,-40,4,2.8],[19,-35,3.2,2.4]],en='cabeza')
D.guarda()
