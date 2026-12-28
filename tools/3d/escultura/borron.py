"""Borrón, la mancha de tinta. Medidas del dibujo: x = (X-150)/100, y = (290-Y)/100. La cara va sobre el mismo elipsoide
   en la mancha grande y en la gota, así ojos, boca y brazos sirven para las dos.  python borron.py [carpeta de salida]"""
import json,numpy as np,os,sys,time; from sdf import *
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=sys.argv[1] if len(sys.argv)>1 else AQUI+'/../../../3d'; T0=time.time(); P=Paquete(); PASO=.024
C,R=(0,1.45,0),(1.10,1.0,.95)
frente=lambda x,y:R[2]*np.sqrt(np.clip(1-(x/R[0])**2-((y-C[1])/R[1])**2,.02,1))
sv=lambda X,Y,mas=0:((X-150)/100,(290-Y)/100,float(frente((X-150)/100,(290-Y)/100))+mas)
nucleo=lambda p:elip(p,C,R)
# goterones: ángulo desde el frente, dónde acaban y grosor (los de delante copian el dibujo)
GOT=[(-46,.30,.125),(-14,.0,.145),(14,.26,.115),(41,.12,.14),(74,.50,.13),(-80,.46,.135),(104,.10,.12),(136,.34,.12),(166,.02,.14),(-162,.30,.12),(-134,.06,.13),(-108,.34,.12)]
def gotas(p):
    d=np.full(len(p),9.)
    for a,y,r in GOT:
        s,c=np.sin(np.radians(a)),np.cos(np.radians(a)); q=lambda e,h:(s*1.02*e,h,c*.88*e)
        d=np.minimum(d,cadena(p,[q(.84,.98),q(.86,.72),q(.80,max(.5,y+.3)),q(.78,y+r*1.12)],[r*1.35,r*1.15,r*.80,r*1.12])[0])
    return d
def cuerpo(p):
    d=nucleo(p)
    for c,r in(((-.60,2.13,-.12),.27),((.63,2.20,-.12),.28),((.06,2.26,-.18),.32),((-.45,2.02,-.55),.30),((.42,2.08,-.58),.30)): d=u(d,bola(p,c,r),.20)
    return u(d,gotas(p),.17)
def gota(p):
    d=-u(-nucleo(p),p[:,1]-.62,.30) # base casi plana
    return u(d,cadena(p,[(0,1.72,0),(.02,2.22,0),(.10,2.62,0),(.23,2.93,0),(.42,3.16,0)],[.88,.54,.29,.15,.045])[0],.25)
ojos=lambda p:np.minimum(elip(p,sv(112,118),(.36,.40,.24)),elip(p,sv(191,116),(.31,.35,.22)))
BR=[sv(57,176),sv(55,152),sv(57,128),sv(62,106),sv(73,84),sv(94,62)]; BL=[sv(63,128),sv(66,113),sv(74,97)]
def brillos(v): # pincelada rosa y su reflejo claro, pintados siguiendo la forma
    return np.stack([-cadena(v,BR,[.03,.07,.092,.09,.07,.022])[0]/.09,-cadena(v,BL,[.012,.036,.016])[0]/.09,-np.ones(len(v)),-np.ones(len(v))],-1)
for n,f,hi,tri in(('cuerpo',cuerpo,2.75,7600),('gota',gota,3.3,4200)):
    v,N,t=malla(f,(-1.35,-.06,-1.2),(1.35,hi,1.2),PASO,tri); P.mete(n,v,N,t,sombra(f,v,N,1.4)*(.55+.45*sombra(lambda p:np.minimum(f(p),ojos(p)),v,N,1.2)),brillos(v))
# letras tragadas: asoman un poco de la tinta
TR=json.load(open(AQUI+'/trazos.json')); L=[]
for c,X,Y,g,z in(('a',88,217,-14,31),('m',128,229,8,27),('e',168,227,-8,31),('s',206,217,16,29),('ñ',229,184,12,26),('o',60,184,-10,27),('b',150,60,10,25),('u',240,132,18,23)):
    d=TR[c]; e=z/100*.92; pts=[(np.array(t)-V(d['w']/2,62 if c in 'amesuo' else 50))*V(1,-1)/100 for t in d['t']]; A=np.concatenate([t[:-1] for t in pts]); B=np.concatenate([t[1:] for t in pts]); r=.12
    def f(p):
        q=p[:,:2]; D=np.full(len(p),9.)
        for a,b in zip(A,B): pa=q-a; ba=b-a; h=np.clip(pa@ba/max(ba@ba,1e-9),0,1); D=np.minimum(D,((pa-h[:,None]*ba)**2).sum(1))
        return np.sqrt(D+(p[:,2]*.9)**2)-r
    lo=np.minimum(A.min(0),B.min(0))-.15; hi=np.maximum(A.max(0),B.max(0))+.15; v,N,t=malla(f,(*lo,-.16),(*hi,.16),.03,230)
    x,y=(X-150)/100,(290-Y)/100; zs=np.linspace(1.3,0,400); s=cuerpo(np.stack([np.full(400,x),np.full(400,y),zs],-1)); zz=zs[np.argmax(s<0)] # dónde está la piel
    n=grad(cuerpo,V(x,y,zz)[None])[0]; n/=np.linalg.norm(n); up=V(0,1,0)-n*n[1]; up/=np.linalg.norm(up); M=np.stack([np.cross(up,n),up,n],1)@rot('z',-g); L.append((v*e@M.T+V(x,y,zz)+n*.012,N@M.T,t))
o=np.cumsum([0]+[len(a[0]) for a in L]); v=np.concatenate([a[0] for a in L]); N=np.concatenate([a[1] for a in L]); t=np.concatenate([a[2]+k for a,k in zip(L,o)]); P.mete('letras',v,N,t,np.full(len(v),.95))
# manos: la muñeca en el 0,0, los dedos hacia arriba y la palma al frente
def mano(dedos):
    def f(p):
        d=elip(p,(0,.06,0),(.135,.135,.095))
        for a,b,r in dedos: d=u(d,caps(p,a,b,r*.92,r*1.06),.05)
        return d
    return f
MANOS={'abierta':[((-.06,.10,0),(-.20,.24,.02),.056),((.0,.12,0),(.01,.33,0),.058),((.07,.10,0),(.21,.22,.02),.056)],
 'dedo':[((-.03,.12,0),(-.05,.40,0),.060),((.06,.13,.06),(.07,.09,.10),.058),((-.09,.05,.04),(.0,.07,.12),.052)],
 'puno':[((-.085,.12,.05),(-.085,.07,.10),.058),((.0,.14,.05),(.0,.08,.115),.060),((.085,.12,.05),(.085,.07,.10),.058)]}
for n,d in MANOS.items(): f=mano(d); v,N,t=malla(f,(-.32,-.12,-.16),(.32,.50,.24),.016,900); P.mete(n,v,N,t,sombra(f,v,N,.7))
# gorro de cocinero: cinta roja y copa de merengue. El 0 es la base
def banda(p): r=np.sqrt(p[:,0]**2+(p[:,2]*1.06)**2); w=np.stack([np.abs(r-.60-.10*(p[:,1]-.1))-.05,np.abs(p[:,1]-.12)-.17],-1)+.05; return largo(np.maximum(w,0))+np.minimum(w.max(-1),0)-.05
def copa(p):
    d=elip(p,(0,.62,0),(.60,.46,.56))
    for i in range(7): a=2*np.pi*(i+.35)/7; d=u(d,elip(p,(.52*np.sin(a),.64+.05*np.cos(3*a),.48*np.cos(a)),(.33,.30,.33)),.045)
    for i in range(3): a=2*np.pi*(i+.1)/3; d=u(d,elip(p,(.24*np.sin(a),.94,.22*np.cos(a)),(.36,.30,.36)),.05)
    return u(d,caps(p,(0,.2,0),(0,.5,0),.52,.54),.05)
gc=lambda p:np.minimum(copa(p),banda(p)); v,N,t=malla(gc,(-1,-.12,-1),(1,1.35,1),.026,5200); P.mete('cocinero',v,N,t,sombra(gc,v,N,1.5),np.stack([(copa(v)-banda(v)+.004)*8,*[-np.ones(len(v))]*3],-1))
P.guarda(SAL+'/borron.bin'); print(round(time.time()-T0,1),'s')
