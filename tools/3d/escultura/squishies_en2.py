"""Squishies de la versión en inglés, segunda tanda: medusa (jellyfish), paraguas (umbrella), cebra (zebra), reina (queen) y volcán (volcano).
   python squishies_en2.py en-j en-u        esculpe esos y deja ../../../3d/squishies/<id>.bin      (sin ids: los cinco)
Mismas medidas y formas que squishies.py: caja 200x200, x a la derecha, y hacia ABAJO, z hacia quien mira."""
import sys,squishies; from squishies import *; from dino_base import _suave; from scipy.interpolate import PchipInterpolator
_malla=squishies.malla_blanda
def malla_limpia(*a):
    """la malla de siempre, pero ninguna normal mira mucho más atrás que sus triángulos: en los cantos cerrados (vuelo del paraguas, corona) saldrían astillas blancas"""
    v,N,t=_malla(*a); c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); z=c[:,2]/np.maximum(largo(c),1e-9); m=np.full(len(v),-1.)
    for i in(0,1,2): np.maximum.at(m,t[:,i],np.where(z>.1,z*.7,-1))
    N=N.copy(); N[:,2]=np.maximum(N[:,2],m); return v,N/largo(N)[:,None],t
squishies.malla_blanda=malla_limpia
def torno(P,kz=.9,z=0,cantos=(8,14),cx=100):
    """forma de torno (volcán, vestido, capa): P = [y, radio] de arriba abajo. kz: fondo respecto al ancho; cantos: cuánto se redondean los bordes de arriba y de abajo"""
    P=np.array(P,float); R=PchipInterpolator(P[:,0],P[:,1]); dR=R.derivative(); a,b=P[0,0],P[-1,0]
    def f(p): y=np.clip(p[:,1],a,b); d=(np.hypot(p[:,0]-cx,(p[:,2]-z)/kz)-R(y))/np.sqrt(1+dR(y)**2); return inter(inter(d,a-p[:,1],cantos[0]),p[:,1]-b,cantos[1])
    return f
def fase(p,cx,rx,rz,G): return np.interp(np.degrees(np.abs(np.arctan2((p[:,0]-cx)/rx,p[:,2]/rz))),G,np.r_[0,np.arange(1,len(G))-.5]) # en qué gajo cae: 0 = el del centro; las costuras, en .5, 1.5…
def campana(cx,cy,rx,ry,rz,G,onda,filo,infla=3.,canto=10,lado=1.,atras=0.):
    """media bola de gajos hinchados con el borde de abajo en ondas (paraguas, medusa). G: grados donde acaba cada gajo, desde 0; onda: cuánto sube el borde en medio del gajo (negativa: cuelga); lado: cuánto de esa onda queda en los costados; atras: cuánto sube el borde por detrás, para que por delante asomen las puntas"""
    def f(p): r=np.hypot((p[:,0]-cx)/rx,p[:,2]/rz); s=np.abs(np.cos(np.pi*fase(p,cx,rx,rz,G)))*np.clip(r*1.6-.3,0,1); m=(1+infla*(s*s-.5)/rx)[:,None]; o=onda*s*(lado+(1-lado)*np.clip(p[:,2]/rz/np.maximum(r,.2),0,1)**2)+atras*np.clip(.55-p[:,2]/rz,0,1); q=np.concatenate([cx+(p[:,:1]-cx)/m,p[:,1:2],p[:,2:]/m],1); return inter(elip(q,(cx,cy,0),(rx,ry,rz)),p[:,1]-(filo-o),canto)
    return f
def lunar(x,y,rx,ry=None,gira=0): a,g=np.linspace(0,2*np.pi,15)[:-1],np.radians(gira); u_,w=rx*np.cos(a),(ry or rx)*np.sin(a); return np.stack([x+u_*np.cos(g)-w*np.sin(g),y+u_*np.sin(g)+w*np.cos(g)],-1) # mancha redonda para pegatina
def rayas_(S,color,*L,sobre=0,paso=4.,hilos=5,g=None):
    """rayas gordas que engordan o afinan, pegadas a la forma: cada una, [x, y, medio ancho]… Se empiezan fuera del muñeco: cada hilo se corta en la silueta (cebra), y los extremos de dentro salen redondos"""
    f=S.P[sobre]['f']; z=np.arange(100,-60,-1.); K=np.linspace(-1,1,hilos)
    def posa(q): # el punto de la piel que se ve de frente, y si mira lo bastante hacia aquí
        h=evalua(f,np.c_[np.repeat(q,len(z),0),np.tile(z,len(q))]).reshape(len(q),-1)<0; v=np.c_[q,z[h.argmax(1)]]
        for _ in range(4): v[:,2]-=np.clip(evalua(f,v),-1,1)*.8
        return v,h.any(1)&(grad_(f,v)[:,2]>.17)
    for l in L:
        P=_suave([(*q,0) for q in l],10)[:,:3]; v=np.gradient(P[:,:2],axis=0); v/=np.maximum(np.hypot(*v.T),1e-6)[:,None]; n=np.stack([-v[:,1],v[:,0]],-1); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; D=d[-1]; s=np.linspace(0,D,int(D/.4)+2); c=lambda t,A:np.interp(t,d,A)
        def punto(t,k): # con los extremos redondos
            r=c(t,P[:,2]); r=r*np.sqrt(np.clip(1-np.clip(1-np.minimum(t/P[0,2],(D-t)/P[-1,2]),0,.985)**2,0,1)); return np.stack([c(t,P[:,i])+c(t,n[:,i])*r*k for i in(0,1)],-1)
        ini=[s[np.argmax(posa(punto(s,k))[1])] for k in K]; m=posa(punto(s,0))[0]; a=ini[hilos//2]; m=m[s>=a]; w=s[s>=a]; h=np.r_[0,np.cumsum(largo(np.diff(m,axis=0)))]; e=P[-1,2]; u_=np.interp(np.linspace(0,h[-1],max(4,int(h[-1]/paso)+2)),h,w)
        t=np.unique(np.r_[u_[u_<D-e*.9],D-e*np.array([.9,.5,.2,.05,0])]); t=np.unique(np.r_[t,P[0,2]*np.array([.05,.2,.5])]) if a==0 else t; u_=(t-a)/(D-a); m=len(t)
        S.X.append((color,g,sobre%len(S.P),np.concatenate([punto(b+u_*(D-b),k) for b,k in zip(ini,K)]),np.array([x for i in range(m-1) for k in range(0,(hilos-1)*m,m) for x in((k+i,k+i+1,k+m+i),(k+i+1,k+m+i+1,k+m+i))])))
    return S
@de('en-j')
def medusa():
    S=Squishy('en-j','#dcc4ff','#a98bf5',tri=2100).mas(campana(100,100,84,88,68,(0,24,62,98,140,180),-10,101,4,canto=16),k=.1); S.P[0]['b']=.7
    hilo=lambda x,z,y,d:tubo([[x,92,12,z],[x+d,120,12,z+2],[x-d*.6,(y+109)/2,11.7,z+4],[x,y-11,11,z+6]],n=6)
    S.pieza('#a5ecf2',hilo(45,-2,166,-3),hilo(100,32,188,-4),hilo(155,-2,166,3),g='#6fd3e4',brillo=.5,tri=1000).pieza('#ffc3e2',hilo(72,22,180,4),hilo(128,22,180,-4),g='#ff9fd0',brillo=.5,tri=740)
    return S.pegatina('#f3e8ff',lunar(60,42,13,9.5,-38),lunar(80,26,7,6)).cara(100,75,1.06,'gato')
@de('en-u')
def paraguas():
    G=(0,38,75,108,144,180); S=Squishy('en-u','#a98bf5','#8f74ea',tri=1500).mas(campana(100,112,88,92,72,G,16,124,10,canto=9,lado=.4,atras=10),k=.1)
    S.zona('#ffd0e3',lambda p:(np.abs(np.abs(fase(p,100,88,72,G)-1)-1)-.5)*.6*np.hypot(p[:,0]-100,p[:,2]),g='#ffa9cb',z=-30).pieza('#7b61d4',campana(100,112,80,84,64,G,16,127,10,canto=8,lado=.4,atras=10),tri=500) # gajos y, más oscuro, el revés
    S.pieza('#c98a63',tubo([[100,100,8.5,0],[100,140,8.5,0],[100,162,9,2],[109,178,9,4],[125,178,9,6],[134,161,9,8]],n=6),g='#a86a48',tri=520).pieza('#ffe066',E(100,20,0,9,11,9),brillo=.7,tri=150)
    return S.cara(100,77,.97,ojos=(.34,.098,.128),mofletes=(.47,-.13,.11,.8))
@de('en-z')
def cebra():
    S=Squishy('en-z','#ffffff','#e6e2f5',tri=1500).mas(E(100,92,0,58,53,54),E(100,146,-2,52,40,46),par_(E(46,136,24,13,17,14,28,'z')),par_(E(72,176,18,20,15,20)))
    S.mas(par_(E(58,40,-2,13,25,10,-24,'z')),k=8).mas(tubo([[138,166,9,-32],[166,170,8,-32],[180,156,7,-30]]),k=8).pegatina('#ffc4d6',lunar(57,38,5.5,14,-24),lunar(143,38,5.5,14,24))
    for ray,h in(([[28,57,7],[50,62.5,6],[65,70,3]],[[28,77,5],[43,78,4.5],[52.5,80,2.8]],[[75,48,4.4],[75.5,55,4.4],[78,65,2.4]],[[52.5,166.5,3.9],[66,165.5,3.9],[82,163,2.5]],[[52.5,177,3.3],[64,175,3.6],[80,173.5,2.4]]),3),(([[18,130,5],[40,130,4.5],[53,132,2.5]],[[18,143,5],[40,143.5,4.5],[52,146,2.5]]),5): rayas_(S,'#5a4b7c',*ray,*[[[200-x,y,w] for x,y,w in l] for l in ray],hilos=h,paso=5) # cara, patas y brazos
    S.pieza('#cfc8e6',E(100,117,38,29,21,27),tri=340).pegatina('#8d80ad',lunar(90,109,3.8,3.2),lunar(110,109,3.8,3.2),sobre=-1)
    S.pieza('#5a4b7c',E(100,24,2,13,15,16),par_(E(86,32,2,10,13,14,-24,'z')),tubo([[100,28,12,20],[100,42,11.5,42],[101,55,9,51],[104,66,5.5,53]]),*[tubo([[100+s*7,30,10,20],[100+s*13,41,9,39],[100+s*19,51,5.5,45]]) for s in(-1,1)],tri=800,k=9).pieza('#5a4b7c',E(184,142,-30,11,15,11,-12,'z'),tri=150)
    S.pieza('#5a4b7c',par_(E(72,185,20,20,7.5,18)),tri=240); return S.cara(100,90,1.0,'gato',by=-.31,mofletes=(.55,-.18,.12,.8))
@de('en-q')
def reina():
    S=Squishy('en-q','#ffdcbd','#ffc8a0',tri=720).mas(mole(100,92,-2,48,45,48,2.4),par_(E(52,161,30,9)))
    cara=lambda x,y:u(u(el(111,99,35,41,-16)(x,y),el(78,115,23,23)(x,y),9),np.maximum(np.abs(x-100)-40-(y-112)*.5,112-y),8) # por aquí asoma: flequillo de lado y melena abierta por abajo
    S.pieza('#94553f',menos(E(100,88,-4,66,54,56),lambda p:np.maximum((cara(p[:,0],p[:,1])-(p[:,2]-24)*.45)*.91,-8-p[:,2]),6),g='#74402f',tri=720); rayas_(S,'#b8765a',[[113,50,1.6],[92,56,2],[72,69,2],[58,86,1.4]],[[101,48,1.4],[78,55,1.9],[60,68,1.4]],[[128,52,1.4],[145,64,1.9],[153,80,1.4]],sobre=-1,paso=9.,hilos=3) # mechones
    S.pieza('#ff9cc4',torno([[124,20],[138,27],[156,40],[176,53],[188,58]],.9),par_(E(62,148,18,11,18,13,34,'z')),g='#ff7fb2',tri=500,k=8).zona('#fff8ff',lambda p:np.maximum(177-p[:,1],p[:,1]-200),en=-1,z=-99)
    S.pieza('#7d4632',E(100,96,-14,60,49,36),tri=170).pieza('#94553f',par_(E(34,110,4,21,20,18)),g='#74402f',tri=320)
    t=np.linspace(.4,3.6*np.pi,40); rayas_(S,'#c98468',*[[(100+s*(-66+(2+1.15*a)*np.cos(a)),110+(2+1.15*a)*np.sin(a),1.9) for a in t] for s in(1,-1)],sobre=-1,paso=5.5,hilos=3)
    S.pieza('#a98bf5',lambda p:np.maximum(torno([[124,26],[142,52],[166,66],[188,74]],.7,-14)(p),p[:,2]-2),g='#8f74ea',tri=240)
    an=lambda p:np.arctan2(p[:,0]-100,p[:,2]-2); corona=lambda p:inter(inter(np.abs(np.hypot(p[:,0]-100,p[:,2]-2)-31-(48-p[:,1])*.14)-5,(20+22*np.abs(2*np.abs(np.mod(an(p)*3/np.pi+.5,1)-.5))**.8-p[:,1])*.6,4),p[:,1]-51,4)
    S.pieza('#ffd968',corona,aro(100,47,2,33,5.5,mira=(0,1,0)),*[E(100+35*np.sin(a),17,2+35*np.cos(a),7) for a in(-np.pi/3,0,np.pi/3)],g='#ffbf45',brillo=.8,tri=600,k=3)
    S.pieza('#ff5f8c',E(100,40,38,6.5,7.5,5),brillo=.9,tri=110).pieza('#fffaff',*[E(100+a*9.6,133+7*(1-(a/3.2)**2),38-a*a*1.3,5.6) for a in range(-3,4)],brillo=.8,tri=420,k=0)
    return S.cara(100,99,.98,ojos=(.32,.10,.13),mofletes=(.405,-.175,.095,.8))
@de('en-v')
def volcan():
    f=torno([[62,29],[84,38],[112,51],[140,64],[165,75],[188,82]],.8,cantos=(12,24)); S=Squishy('en-v','#b58ad6','#8a63b8',tri=2000).mas(f,k=.1).pegatina('#7f59ae',lunar(40,170,10,7,-20),lunar(161,163,7,9,-25),lunar(146,180,6.5,4.5))
    chorro=lambda x,y:u(u(u(y-76,trazo([[68,66],[58,106]],18)(x,y),10),trazo([[99,64],[100,94]],20)(x,y),10),trazo([[130,64],[143,115]],19)(x,y),10)
    S.pieza('#ffbe55',lambda p:inter(f(p)-6,chorro(p[:,0],p[:,1]),8),g='#ff5a70',brillo=.6,tri=1150).pieza('#ffa24f',E(52,50,10,8),E(38,70,8,6),E(155,44,10,7.5),g='#ff7a60',brillo=.6,tri=330)
    S.pieza('#fffaff',E(100,52,0,14,16,14),E(100,31,0,23,19,20),E(76,36,2,17,14,15),E(125,34,2,19,15,15),E(110,19,-4,16,13,14),g='#dccdf2',tri=680,k=6)
    return S.cara(100,142,1.0,'abierta')
if __name__=='__main__':
    for i in [a for a in sys.argv[1:] if a!='-v'] or [i for i in HECHOS if i.startswith('en-')]: HECHOS[i]().guarda()
