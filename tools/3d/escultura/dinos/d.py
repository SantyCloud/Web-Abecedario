# Dodo: plesiosaurio en su flotador de dónut
D=Dino('d','#3f97ff',v='#dff2ff',g='#2b7fe8',iris='#25c0b0')
D.cola([[25,112,4.5],[24,128,8],[40,146,13],[70,152,18]],-22)
D.mas(inflada(svg('M25 124C8 119 1 102 5 90C14 90 22 97 26 106C32 97 42 92 50 96C50 112 40 123 25 124Z'),-22,5.5,9),'cola2',5)
D.mas(E(100,146,0,36,30,28),k=6).mas(tubo([[102,84,17,2],[102,104,18,1],[101,126,27,0]]),k=10)
D.claro(el(104,136,26,34),0).letra(104,127,34)
D.brazo([[72,130,9,-8],[51,139,10.5,14],[33,156,7.5,24]],'I',dedos=False).brazo([[132,130,9,-8],[153,140,10,14],[169,156,7,24]],'D',dedos=False)
D.cabeza('suave',98,58,1.08,0,z=12,ojos=dict(x=-8,y=-6,r=17,x2=30),boca=(4,17,50,14,14),dientes=[.42,.62],nariz=(53,0,2.3,7),colorete=(-26,15))
D.motas('#2276db',[[-30,-18,4.5],[-20,-30,3.4],[-34,-6,3]],en='cabeza')
# el dónut: rosquilla tumbada e inclinada hacia quien mira; el glaseado es la misma forma, más gorda y con borde que gotea
R=rot('x',-9); C=V(100,161.5,0); A,r=60,19; don=lambda f:(lambda p:f(((p-C)@R)/V(1,1,.78))*.85)
def ros(p,k=0): return np.hypot(np.hypot(p[:,0],p[:,2])-A,p[:,1]*1.08)-r-k
borde=lambda p:(lambda t:p[:,1]-3.5-4.2*np.sin(9*t+.6)-2.2*np.sin(5*t+2))(np.arctan2(p[:,2],p[:,0]))
D.pieza('#f3b061',don(ros),'base',g='#dd8c3f',tri=900).pieza('#ff86c4',don(lambda p:inter(ros(p,1.9),borde(p),2.6)),'base',g='#ff5fae',tri=1600)
rng=np.random.RandomState(4); K=['#ffffff',ORO,'#6be3ff','#8a5cff']
for i in range(38):
    t=(i+.5)/38*2*np.pi; f=[-.95,-.35,.15,-.62][i%4]*1.0; q=V((A+(r+2)*np.cos(f-.6))*np.cos(t),(r+2)*np.sin(f-.6)/1.08,(A+(r+2)*np.cos(f-.6))*np.sin(t)); n=V(np.cos(f-.6)*np.cos(t),np.sin(f-.6),np.cos(f-.6)*np.sin(t))
    if n[2]<-.45: continue
    w=np.cross(n,rng.randn(3)); w/=np.linalg.norm(w); a,b=[((q+e*w*3.4)*V(1,1,.78))@R.T+C for e in(-1,1)]; D.pieza(K[i%4],(lambda a,b:(lambda p:caps(p,a,b,1.9,1.9)))(a,b),'base',tri=44,sombrea=False)
D.guarda()
