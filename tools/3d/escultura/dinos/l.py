# Lalo: lambeosaurio de la noche, con cresta de luna
D=Dino('l','#4a5ae0',v='#b9c4ff',g='#3b45c4',acento='#fff0a8',iris='#ffb52e',tri=4600,mejilla='#ff7ac0'); lu='#ffe873'
D.cola([[12,176,3],[30,176,9],[56,166,18],[84,158,24]],-14)
D.torso(98)
for x in(76,120): D.pie(x,14,1.02)
D.claro(el(104,152,27,30),0,acento=True).letra(104,152,38,'#2b2a7a')
D.brazo([[74,126,8.5,-6],[54,122,7.2,-2],[44,106,6.8,4]],'I').brazo([[124,128,8,-6],[146,136,7.2,2],[164,126,6.8,8]],'D')
D.cabeza('pico',92,86,.96,0,z=12,formas=([E(0,-2,0,40,41,40),E(2,16,3,40,23,36),E(48,9,22,37,14,25,25),E(29,17,12,31,19.5,27)],13),ojos=dict(x=-8,y=-5,r=16.5,x2=25),boca=(6,19,58,13,12),nariz=(59,2,2.4,9),colorete=(-24,16))
D.pieza(lu,inflada(svg('M-22 -26C-48 -50 -38 -86 2 -90C-13 -77 -14 -55 4 -47C18 -41 33 -47 40 -58C45 -34 26 -14 4 -16C-6 -17 -16 -20 -22 -26Z'),-3,9.5,13),en='cabeza',g='#ffcd42',tri=700)
D.pega('#fff7cf',estrella(-5,-33,7.2),en='cabeza').pega('#fff7cf',estrella(11,-29,4.4),en='cabeza')
D.motas('#dfe5ff',[[-32,-2,2.2],[-28,-20,2.9],[-20,27,2.2]],en='cabeza').motas('#c3ccff',[[66,148,2.8],[70,163,2.2],[56,164,2.6],[40,170,2.2]])
D.guarda()
