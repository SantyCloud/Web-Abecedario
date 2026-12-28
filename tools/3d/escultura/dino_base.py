"""Base de los 27 dinos amigos. Se esculpe con las MISMAS medidas del dibujo de js/arte-dinos.js (caja 200x200, x a la
derecha, y hacia abajo, pies en y=188) más la z, que viene hacia quien mira. Así las formas y detalles del 2D se copian tal cual.
   python dino_base.py a e i        esculpe dinos/a.py, dinos/e.py… y deja ../../../3d/dinos/<id>.bin   (receta en LEEME.md, «Dinos»)"""
import os,sys,time,numpy as np; from sdf import *; from scipy.ndimage import map_coordinates
from fontTools.svgLib.path import parse_path; from fontTools.pens.basePen import BasePen
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=os.environ.get('SAL') or AQUI+'/../../../3d/dinos'; TINTA,CREMA,ORO='#2b1540','#fff6e0','#ffd23f'
# ---------- colores: los mismos cálculos del dibujo ----------
def aLch(h):
    v=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); r,g,b=np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
    l,m,s=np.cbrt(.4122*r+.5363*g+.0514*b),np.cbrt(.2119*r+.6807*g+.1074*b),np.cbrt(.0883*r+.2817*g+.63*b); A,B=1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s
    return .2105*l+.7936*m-.0041*s,np.hypot(A,B),np.degrees(np.arctan2(B,A))%360
def aHex(L,C,h):
    A,B=C*np.cos(np.radians(h)),C*np.sin(np.radians(h)); l,m,s=(L+.3963*A+.2158*B)**3,(L-.1056*A-.0639*B)**3,(L-.0895*A-1.2915*B)**3
    v=np.clip([4.0767*l-3.3077*m+.2309*s,-1.2684*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s],0,1); v=np.where(v<=.0031308,12.92*v,1.055*v**(1/2.4)-.055); return '#'+''.join('%02x'%round(float(x)*255) for x in np.clip(v,0,1))
def tono(c,kL,kC,hacia,g):
    L,C,h=aLch(c)
    if C<.03: h,C=hacia,.05
    d=((hacia-h+540)%360)-180; return aHex(min(.99,L*kL),C*kC,h+np.sign(d)*min(abs(d),g))
def mezcla(a,b,t): x,y=[np.array([int(q[i:i+2],16) for i in(1,3,5)]) for q in(a,b)]; return '#'+''.join('%02x'%round(q) for q in x+(y-x)*t)
hondo=lambda c:tono(c,.5,.8,310,20); sombreado=lambda c:tono(c,.86,1.04,300,8); luz=lambda c:tono(c,1.14,.85,100,14)
# ---------- formas planas: funciones g(x,y) < 0 dentro ----------
class _Pluma(BasePen):
    def __init__(s): super().__init__(None); s.t=[]
    def _moveTo(s,p): s.t.append([p])
    def _lineTo(s,p): s.t[-1].append(p)
    def _curveToOne(s,a,b,c):
        p=np.array(s._getCurrentPoint()); u_=np.linspace(0,1,9)[1:,None]; s.t[-1]+=list(map(tuple,(1-u_)**3*p+3*(1-u_)**2*u_*np.array(a)+3*(1-u_)*u_*u_*np.array(b)+u_**3*np.array(c)))
    def _closePath(s): pass
    def _endPath(s): pass
def poli(P):
    """polígono cerrado por puntos"""
    P=np.array(P,float); P=P[np.r_[True,np.abs(np.diff(P,axis=0)).sum(1)>1e-6]]
    if np.abs(P[0]-P[-1]).sum()<1e-6: P=P[:-1]
    lo,hi=P.min(0)-9,P.max(0)+9; n=np.ceil((hi-lo)/.45).astype(int)+1; X,Y=np.meshgrid(lo[0]+.45*np.arange(n[0]),lo[1]+.45*np.arange(n[1]),indexing='ij'); D=polig(X.ravel(),Y.ravel(),P).reshape(n) # una vez en una rejilla fina: mucho más rápido
    def g(x,y): a,b=np.clip(x,lo[0],hi[0]),np.clip(y,lo[1],hi[1]); return map_coordinates(D,[(a-lo[0])/.45,(b-lo[1])/.45],order=1,mode='nearest')+np.hypot(x-a,y-b)
    return g
def svg(d):
    """un trazado cerrado de SVG, copiado tal cual del dibujo"""
    q=_Pluma(); parse_path(d,q); L=[poli(t) for t in q.t if len(t)>2]; return lambda x,y:np.minimum.reduce([g(x,y) for g in L])
def curva(d):
    """los puntos de un trazado abierto de SVG (para trazo o tubo)"""
    q=_Pluma(); parse_path(d,q); return [np.array(t,float) for t in q.t]
def trazo(d,ancho):
    """línea redondeada (stroke) de un trazado de SVG o de una lista de puntos"""
    T_=curva(d) if isinstance(d,str) else [np.array(d,float)]
    def g(x,y):
        r=np.full(np.shape(x),1e9)
        for t in T_:
            for a,b in zip(t[:-1],t[1:]): e=b-a; h=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/max(e@e,1e-9),0,1); r=np.minimum(r,np.hypot(x-a[0]-h*e[0],y-a[1]-h*e[1]))
        return r-ancho/2
    return g
def el(x,y,rx,ry=None,rot=0):
    ry=rx if ry is None else ry; c,s=np.cos(np.radians(rot)),np.sin(np.radians(rot))
    def g(X,Y): a,b=(X-x)*c+(Y-y)*s,-(X-x)*s+(Y-y)*c; k0=np.hypot(a/rx,b/ry); return k0*(k0-1)/np.maximum(np.hypot(a/rx**2,b/ry**2),1e-9)
    return g
def estrella(x,y,r,rot=-90,n=5,k=.55): return poli([(x+(r*k if i%2 else r)*np.cos(np.radians(rot+i*180/n)),y+(r*k if i%2 else r)*np.sin(np.radians(rot+i*180/n))) for i in range(2*n)])
def flor(x,y,r,n,h=1.1,ky=1,giro=0):
    """borde de n bultos redondos (nube, pétalos, volante)"""
    a=np.arange(n)/n*2*np.pi+giro; c=r*np.sin(np.pi/n)*h; C=[(x+(r*np.cos(t)+r*np.cos(t+2*np.pi/n))/2,y+ky*(r*np.sin(t)+r*np.sin(t+2*np.pi/n))/2) for t in a]; q=[el(X,Y,c) for X,Y in C]+[el(x,y,r*.97,r*.97*ky)]
    return lambda X,Y:np.minimum.reduce([g(X,Y) for g in q])
une=lambda *G:(lambda x,y:np.minimum.reduce([g(x,y) for g in G]))
quita=lambda a,b:(lambda x,y:np.maximum(a(x,y),-b(x,y)))
corta=lambda a,b:(lambda x,y:np.maximum(a(x,y),b(x,y)))
def pon2(g,x,y,k=1,rot=0):
    """translate(x y) rotate(rot) scale(k) del dibujo"""
    c,s=np.cos(np.radians(rot)),np.sin(np.radians(rot)); return lambda X,Y:g(((X-x)*c+(Y-y)*s)/k,(-(X-x)*s+(Y-y)*c)/k)*k
def espejo(q,eje=100):
    """lo mismo al otro lado de la vertical x=eje: vale para formas planas y para listas de puntos de tubo"""
    return (lambda x,y:q(2*eje-x,y)) if callable(q) else [[2*eje-a[0],*a[1:]] for a in q]
# ---------- volúmenes: funciones f(p) < 0 dentro ----------
def E(x,y,z,rx,ry=None,rz=None,gira=0,eje='y'):
    """elipsoide; gira: grados (con eje y, el lado derecho viene hacia quien mira; con eje z, gira como en el dibujo)"""
    ry=rx if ry is None else ry; rz=rx if rz is None else rz; R=None if not gira else rot(eje,-gira if eje=='y' else gira); return lambda p:elip(p,(x,y,z),(rx,ry,rz),R)
def _suave(pts,n=4):
    P=np.array([(*q[:3],q[3] if len(q)>3 else 0.) for q in pts],float); m=len(P); g=lambda i:P[max(0,min(m-1,i))]; S=[]
    for i in range(m-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n): t=k/n; S.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    S=np.array(S+[P[-1]]); S[:,2]=np.maximum(S[:,2],.6); return S
def _cadena(p,C,r):
    """como cadena, pero con conos exactos: sin bultos donde el grosor cambia deprisa"""
    d=np.full(len(p),9.);t=np.zeros(len(p))
    for i in range(len(C)-1):
        ba=C[i+1]-C[i]; L=max(np.linalg.norm(ba),1e-6); k=np.clip((r[i+1]-r[i])/L,-.95,.95); pa=p-C[i]; x=pa@ba/L; y=np.sqrt(np.maximum((pa*pa).sum(-1)-x*x,0)); h=np.clip((x+y*k/np.sqrt(1-k*k))/L,0,1); q=np.hypot(x-h*L,y)-(r[i]+(r[i+1]-r[i])*h); m=q<d; d=np.where(m,q,d); t=np.where(m,i+h,t)
    return d,t
def tubo(pts,z=0,n=4,aplasta=1):
    """tubo de grosor variable: [x,y,radio] o [x,y,radio,z] como en el dibujo. aplasta<1: más fino en z"""
    S=_suave(pts,n); C=np.stack([S[:,0],S[:,1],(S[:,3]+z)/aplasta],-1)
    lo,hi=(C-S[:,2:3]).min(0)-9,(C+S[:,2:3]).max(0)+9 # lejos basta con saber por lo bajo cuánto falta
    def f(p,con_t=False):
        q=p if aplasta==1 else p/V(1,1,aplasta); m=((q>lo)&(q<hi)).all(1); d,t=9+largo(np.maximum(np.maximum(lo-q,q-hi),0)),np.zeros(len(q))
        if m.any(): d[m],t[m]=_cadena(q[m],C,S[:,2])
        d*=min(aplasta,1); return (d,t/(len(C)-1)) if con_t else d
    return f
def inflada(g,z=0,grosor=5,borde=None):
    """forma plana hinchada como un cojín. z: número o función z(x,y); grosor: mitad del grueso; borde: cuánto tarda en engordar"""
    b=borde or grosor*1.6
    def f(p): x,y=p[:,0],p[:,1]; a=np.maximum(g(x,y)+b,0)/b; h=(p[:,2]-(z(x,y) if callable(z) else z))/grosor; return (np.sqrt(a*a+h*h)-1)*min(b,grosor)*.8
    return f
def pincho(x,y,w,h,rot_=0,z=0,inclina=0,punta=.12,grueso=None):
    """cono redondeado que nace en (x,y) con ancho w y alto h; rot_ 0 = hacia arriba, girando como en el dibujo; inclina>0 viene hacia quien mira"""
    a,b=np.radians(rot_),np.radians(inclina); D=V(np.sin(a)*np.cos(b),-np.cos(a)*np.cos(b),np.sin(b)); c=V(x,y,z); return tubo([(*(c+D*h*t)[:2],r,(c+D*h*t)[2]) for t,r in((-.05,w*.5),(.3,w*.42),(.62,w*.27),(1-w*punta/h,w*punta))],n=2)
def aro(x,y,z,r,grueso=2.6,mira=(0,0,1),alto=1.):
    """anillo (gafas, ruedas, coronas): r hasta el centro del tubo; mira: hacia dónde da la cara; alto: estira en y"""
    R=_mira(mira); return lambda p:(lambda q:np.hypot(np.hypot(q[:,0],q[:,1]/alto)-r,q[:,2])-grueso)((p-V(x,y,z))@R)
def junta(*F,k=0): return (lambda p:np.minimum.reduce([f(p) for f in F])) if not k else (lambda p:_red(F,p,k))
def _red(F,p,k):
    d=F[0](p)
    for f in F[1:]: d=u(d,f(p),k)
    return d
def menos(a,b,k=1.): return lambda p:resta(a(p),b(p),k)
def corte(a,b,k=1.): return lambda p:inter(a(p),b(p),k)
extrude=lambda g,z0=-999,z1=999:(lambda p:np.maximum(g(p[:,0],p[:,1]),np.maximum(z0-p[:,2],p[:,2]-z1)))
# ---------- cabezas, con el centro del cráneo en 0,0 y mirando a la derecha a 3/4 ----------
CAB={'rex':([E(0,-4,0,46,43,43),E(6,18,5,46,25,39),E(36,13,18,39,25,28,28)],14),
 'suave':([E(0,-2,0,43,41,41),E(6,17,5,43,23,37),E(33,13,17,34.5,22,26,28)],13),
 'raptor':([E(0,-3,0,42,40,41),E(4,16,4,41,23,36),tubo([[26,12,24,10],[50,9,18.5,23],[73,8,13.5,35]],n=8)],13),
 'pico':([E(0,-2,0,40,41,40),E(2,16,3,40,23,36),E(48,9,22,37,14,25,25)],13),
 'cera':([E(2,0,0,43,40,41),E(8,18,4,44,23,36),E(38,12,16,31,20,24,28)],12),
 'ptero':([E(0,-2,0,39,37,38),E(4,15,4,38,22,34),tubo([[26,9,22,10],[52,11,16.5,23],[74,11.5,9.5,34],[88,12.5,3.8,40]],n=8)],11),
 'espino':([E(-1,-3,0,39,38,39),E(4,14,3,38,22,34),tubo([[26,9,22,10],[54,5,15.5,24],[82,5,13.5,36]],n=8)],12),
 'cupula':([E(1,-16,0,44,42,42),E(4,14,4,45,26,38),E(36,14,17,31,21,25,28)],13),
 'frente':([E(0,-2,0,43,42,41),E(0,17,15,35,22,31)],12)}
MORRO={'rex':'M-26 58C-30 32 -10 18 8 18C28 25 50 23 64 14C72 10 80 8 92 5V60H-26Z','suave':'M-22 52C-26 30 -8 17 6 17C20 23 36 22 48 14C56 10 64 8 80 5V60H-22Z','raptor':'M-26 56C-30 32 -8 18 8 19C28 26 50 23 66 12C78 8 90 6 100 4V70H-26Z','pico':'M-30 52C-32 30 -8 18 8 18C26 24 44 20 58 12C70 8 86 5 100 2V60H-30Z','espino':'M-28 48C-30 28 -8 16 8 17C30 24 56 20 78 9C90 6 100 4 110 2V60H-28Z','frente':'M-34 56C-38 26 -22 8 0 8C22 8 38 26 34 56Z'}
MORRO['cupula']=MORRO['cera']=MORRO['ptero']=MORRO['suave']
_ico=None
def ico(n):
    f=(1+5**.5)/2; v=[V(*q)/np.hypot(1,f) for q in((-1,f,0),(1,f,0),(-1,-f,0),(1,-f,0),(0,-1,f),(0,1,f),(0,-1,-f),(0,1,-f),(f,0,-1),(f,0,1),(-f,0,-1),(-f,0,1))]; t=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    for _ in range(n):
        m={};
        def mid(a,b):
            k=(min(a,b),max(a,b))
            if k not in m: q=v[a]+v[b]; v.append(q/np.linalg.norm(q)); m[k]=len(v)-1
            return m[k]
        t=[x for a,b,c in t for x in((a,mid(a,b),mid(a,c)),(b,mid(b,c),mid(a,b)),(c,mid(a,c),mid(b,c)),(mid(a,b),mid(b,c),mid(a,c)))]
    return np.array(v),np.array(t)
def cara(v,N,t):
    """quita lo que mira hacia atrás: los dinos siempre se ven de frente (giran 15 grados como mucho) y así lo que se ve sale más fino"""
    t=t[(N[t][:,:,2]>-.42).any(1)]; k,t=np.unique(t,return_inverse=True); return v[k],N[k],np.reshape(t,(-1,3))
ICO=[ico(i) for i in range(3)]
# ---------- malla rápida: solo calcula cerca de la superficie ----------
def cajon(f,lo=(-25,-25,-110),hi=(225,192,120),paso=7.):
    q=None
    for p in(16.,paso): # primero a lo bruto y luego fino
        ax=[np.arange(l,h+p,p) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); q=G[evalua(f,G)<p*1.05]
        if not len(q): return None
        lo,hi=np.maximum(q.min(0)-p,V(*lo)),np.minimum(q.max(0)+p,V(*hi))
    return lo-1,hi+1
_TE=V(1,-1,-1,-1,-1,1,-1,1,-1,1,1,1).reshape(4,3)
def grad_(f,P,e=.12): g=sum(evalua(f,P+q*e)[:,None]*q for q in _TE); return g/np.maximum(largo(g),1e-9)[:,None]
def afina(v,t,Z,mide=2.6,mas=None):
    """parte en trozos los triángulos por donde pasa un cambio de color, para que el borde salga curvo y limpio"""
    m=np.full(len(t),Z is None)
    for z in Z or (): a=z[t]; m|=(a.min(1)<0)&(a.max(1)>0)
    if mas is not None: m|=mas
    A=np.sort(np.concatenate([t[m][:,[0,1]],t[m][:,[1,2]],t[m][:,[2,0]]]),1); A=np.unique(A,axis=0); return parte(v,t,A[largo(v[A[:,0]]-v[A[:,1]])>mide])
def parte(v,t,A):
    """pone un punto en medio de esos lados y rehace sus triángulos"""
    D={(a,b):len(v)+i for i,(a,b) in enumerate(A.tolist())}; w=np.concatenate([v,(v[A[:,0]]+v[A[:,1]])/2]); T_=[]
    for a,b,c in t.tolist():
        x,y,z=[D.get((min(p,q),max(p,q))) for p,q in((a,b),(b,c),(c,a))]
        for _ in range(3): # gira hasta un caso conocido
            if (x is not None and y is None and z is None) or (x is not None and y is not None and z is None) or (x is None)==(y is None)==(z is None): break
            a,b,c,x,y,z=b,c,a,y,z,x
        if x is None and y is None and z is None: T_.append((a,b,c))
        elif z is not None and x is not None and y is not None: T_+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
        elif y is not None: T_+=[(x,b,y),(a,x,y),(a,y,c)]
        else: T_+=[(a,x,c),(x,b,c)]
    return w,np.array(T_)
def recorta(v,t,g,f,iman=1.1,tres=False):
    """corta la malla justo por la línea g(x,y)=0 (el borde de la boca). Devuelve también el signo de cada vértice"""
    v=v.copy(); G2=g if tres else(lambda q:g(q[:,0],q[:,1])); a=G2(v); k=np.where(np.abs(a)<iman)[0]
    for _ in range(3 if len(k) else 0): # los vértices cercanos se van a la línea, para no dejar astillas
        q=v[k]; b=G2(q); e=.2; gx=(G2(q+V(e,0,0))-G2(q-V(e,0,0)))/(2*e); gy=(G2(q+V(0,e,0))-G2(q-V(0,e,0)))/(2*e); w=np.maximum(gx*gx+gy*gy,.3); q=q-np.stack([b*gx/w,b*gy/w,b*0],-1); n=grad_(f,q); v[k]=q-np.stack([0*b,0*b,np.clip(evalua(f,q),-2,2)/np.where(np.abs(n[:,2])<.3,1e9,n[:,2])],-1)
    a=G2(v); si=np.where(np.abs(a)<.12,0,np.sign(a)).astype(int); D={}; nue=[]; T_=[]
    def medio(i,j):
        c=(min(i,j),max(i,j))
        if c not in D: D[c]=len(v)+len(nue); nue.append(c)
        return D[c]
    for t_ in t.tolist():
        z=[si[i] for i in t_]
        if min(z)>=0 or max(z)<=0: T_.append(t_); continue
        while not((z[0]*z[1]<0 and z[0]*z[2]<0) or (z[0]==0 and z[1]*z[2]<0)): t_=t_[1:]+t_[:1]; z=z[1:]+z[:1]
        i,j,k=t_
        if z[0]==0: m=medio(j,k); T_+=[[i,j,m],[i,m,k]]
        else: m,n=medio(i,j),medio(i,k); T_+=[[i,m,n],[m,j,k],[m,k,n]]
    if nue:
        A=np.array(nue); p,q=v[A[:,0]],v[A[:,1]]; x,y=np.zeros(len(A)),np.ones(len(A)); sp=np.sign(a[A[:,0]])
        for _ in range(9): m=(x+y)/2; w=np.sign(G2(p+(q-p)*m[:,None]))==sp; x,y=np.where(w,m,x),np.where(w,y,m)
        v=np.concatenate([v,p+(q-p)*((x+y)/2)[:,None]]); si=np.r_[si,np.zeros(len(A),int)]
    return v,np.array(T_),si
def rayas(v,t,zonas):
    """parte los triángulos que se saltan una raya o un hueco más fino que ellos"""
    for _ in range(5): # un lado no puede cruzar el borde más de una vez
        A=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); A,n=np.unique(A,axis=0,return_inverse=True); a,b=v[A[:,0]],v[A[:,1]]; m=np.zeros(len(A),bool)
        for z in zonas: s=np.stack([z(a+(b-a)*k)<0 for k in np.linspace(.02,.98,6)]); m|=(s[1:]!=s[:-1]).sum(0)>1
        m&=largo(b-a)>2.6; m=m[np.ravel(n)].reshape(3,-1).any(0)
        if not m.any(): break
        v,t=afina(v,t,(),mas=m)
    return v,t
def malla_(f,lo,hi,paso,tri,B=4,zonas=()):
    lo,hi=V(*lo),V(*hi); m=np.ceil((hi-lo)/(paso*B)).astype(int)+1; ax=[lo[i]+paso*(B*np.arange(m[i])+(B-1)/2) for i in range(3)]; C=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); dc=evalua(f,C)
    D=np.repeat(np.repeat(np.repeat(np.sign(dc).reshape(m)*99.,B,0),B,1),B,2); k=np.where(np.abs(dc)<paso*(B*.866+1)*1.5)[0]; off=np.stack(np.meshgrid(*[np.arange(B)]*3,indexing='ij'),-1).reshape(-1,3); I=np.stack(np.unravel_index(k,m),-1)*B
    J=(I[:,None]+off[None]).reshape(-1,3); D[J[:,0],J[:,1],J[:,2]]=evalua(f,lo+paso*J)
    v,t,_,_=marching_cubes(D,0,spacing=(paso,)*3); v=v+lo
    if not tri: c=v[t]; tri=int(np.clip(40+3*np.sqrt(largo(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0])).sum()/2),70,480)) # según lo grande que sea
    for ag in(4,6,8):
        if len(t)>tri*1.08: v,t=fs.simplify(np.asarray(v,np.float32),np.asarray(t,np.int32),target_reduction=1-tri/len(t),agg=ag)
    v=v.astype(float)
    if zonas:
        v=v-np.clip(evalua(f,v),-paso,paso)[:,None]*grad_(f,v); v,t=rayas(v,t,zonas); v,t=afina(v,t,[z(v) for z in zonas],3.2)
        for z in zonas:
            v,t,_=recorta(v,t,z,f,.7,True) # el borde, cortado justo por la línea
            A=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); A=np.unique(A,axis=0); b=np.abs(z(v))<.4; A=A[b[A].all(1)]; v,t=parte(v,t,A[np.abs(z(v[A].mean(1)))>.45]) # un lado que cruza una raya de borde a borde se vería como un hilo del otro color
            m=(np.abs(z(v))[t]<.4).all(1) # triángulos con las tres puntas en el borde: un punto en medio dice de qué color son
            if m.any(): c=t[m]; n=len(v)+np.arange(len(c)); v=np.concatenate([v,v[c].mean(1)]); t=np.concatenate([t[~m]]+[np.stack([c[:,i],c[:,(i+1)%3],n],-1) for i in range(3)])
    for _ in range(3): d=evalua(f,v); v=v-np.clip(d,-paso,paso)[:,None]*grad_(f,v)
    return v,grad_(f,v),t
K_=5. # lo que mide 1 de máscara
class Dino:
    """c: piel · g: piel abajo (degradado) · v: color claro (barriga y morro) · acento: segundo color de la piel (rayas, pico…)"""
    def __init__(s,id,c,v=CREMA,g=None,acento=None,iris='#7a4dff',mejilla='#ff809a',dentro='#7c1b3f',filo=None,tri=4300,letra=None):
        s.__dict__.update(id=id,c=c,v=v,g=g,acento=acento,iris=iris,mejilla=mejilla,dentro=dentro,filo=filo or luz(c),tri=tri); s.L=letra or {'nn':'Ñ'}.get(id,id.upper())
        s.partes=[];s.piezas=[];s.bocas=[];s.zc=[];s.za=[];s.ojos=[];s.medallas=[];s.sitio=None;s.sig=None;s.brio=None;s.parpado=None;s.le=None;s.t0=time.time(); s.hu={'base':(None,(100,188,0)),'cuerpo':('base',(100,170,0))}
    def hueso(s,n,x,y,z=0,padre='cuerpo'):
        """articulación. Se mueven solas: cabeza, cola, cola2, brazoI, brazoD, alaI, alaD, capa, planta, cosaI, cosaD"""
        s.hu[n]=(padre,(x,y,z)); return n
    # ---- piel ----
    def mas(s,f,hueso='cuerpo',k=7,sub=None):
        """suma un volumen a la piel, fundido con lo anterior (k: cuánto se funde)"""
        s.partes.append((f,hueso,k,sub)); return s
    def piel0(s,p):
        d=np.full(len(p),999.)
        for f,_,k,_ in s.partes: d=u(d,f(p),k)
        return d
    def piel(s,p):
        d=s.piel0(p)
        for z in s.zc: d=d-.7*np.clip(.5-z(p)/1.6,0,1) # la barriga y el morro van un pelo en relieve
        return d
    def _abre_boca(s,v,N,t,g,pr,z):
        """corta por el borde de la boca y hunde lo de dentro: paredes de color de boca y labio nítido"""
        solo=lambda x,y:g(x,y); de=(v[t][:,:,2].mean(1)>z)&(N[t][:,:,2].mean(1)>0); fuera=t[~de]; v,t,_=recorta(v,t[de],solo,s.piel); c=g(v[t][:,:,0].mean(1),v[t][:,:,1].mean(1)); fu2,t=t[c>=0],t[c<0]
        for _ in range(2): n0=len(v); v,t=afina(v,t,None,5.2); q=v[n0:]; o=(g(q[:,0],q[:,1])<-.3)[:,None]; v[n0:]=q-o*evalua(s.piel,q)[:,None]*grad_(s.piel,q) if len(q) else q
        v,t,_=recorta(v,t,lambda x,y:g(x,y)+2.4,s.piel,.6); c=g(v[t][:,:,0].mean(1),v[t][:,:,1].mean(1)); a,b=np.concatenate([fu2,t[c>=0]]),t[c<0]
        k,b=np.unique(b,return_inverse=True); b=np.reshape(b,(-1,3)); q=v[k]; n=grad_(s.piel,q); h=np.clip(-g(q[:,0],q[:,1])/2.4,0,1); w=q-V(0,0,1)*(pr*h/np.maximum(n[:,2],.5))[:,None]; m=np.cross(w[b[:,1]]-w[b[:,0]],w[b[:,2]]-w[b[:,0]]); M=np.zeros_like(w)
        for i in range(3): np.add.at(M,b[:,i],m)
        if (m*n[b[:,0]]).sum()<0: M=-M
        M=M/np.maximum(largo(M),1e-9)[:,None]+V(0,0,.7); M/=np.maximum(largo(M),1e-9)[:,None]; return v,np.concatenate([fuera,a]),(w,M,b,.36-.14*h,q)
    def frente(s,x,y,f=None,en=None):
        """z de la superficie por delante en (x,y)"""
        f=f or s.piel; x,y=np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(y,float))
        if en: q=s._sale(np.stack([x,y,0*x],-1)); x,y=q[:,0],q[:,1]
        z=np.linspace(110,-90,134); P=np.stack([np.repeat(x,134),np.repeat(y,134),np.tile(z,len(x))],-1); D=evalua(f,P).reshape(-1,134)<0; i=np.where(D.any(1),D.argmax(1),-1); a=np.where(i>=0,z[i],np.nan); b=a+1.51
        for _ in range(9): m=(a+b)/2; w=f(np.stack([x,y,np.nan_to_num(m)],-1))<0; a,b=np.where(w,m,a),np.where(w,b,m)
        return (a-s.sitio[2])/s.sitio[3] if en else a
    # ---- cuerpo ----
    def cola(s,pts,z=0,k=9,parte=.45):
        """tubo de la punta (primer punto) al cuerpo; se mueve con dos articulaciones"""
        f=tubo(pts,z); S=_suave(pts); a,b=S[-1],S[int(len(S)*parte)]; s.hueso('cola',a[0],a[1],a[3]+z); s.hueso('cola2',b[0],b[1],b[3]+z,'cola'); s.mas(f,'cola',k,('cola2',lambda p:np.clip((parte+.17-f(p,True)[1])/.34,0,1))); return f
    def torso(s,x=100,w=37,t=92,b=185,z=0,fondo=.9):
        """tronco de pera de los que van a dos patas"""
        h=b-t; s.mas(E(x,b-.37*h,z,w,.375*h,w*fondo),k=.1); s.mas(tubo([[x,b-.45*h,w*.72,z],[x,t+w*.56,w*.56,z]]),k=w*.45); return s
    def pie(s,x,z=8,k=1,color=None,uñas=CREMA,mira=12):
        a=np.radians(mira); f=lambda p:inter(u(elip(p,(x,181,z-3),(17*k,15*k,15*k)),elip(p,(x+9*k*np.sin(a),183,z+9*k),(16*k,11*k,17*k)),6*k),p[:,1]-188,3.)
        s.pieza(color,f,'base',tri=430) if color else s.mas(f,'base',5)
        if uñas:
            for t in(-40,0,40): t=np.radians(t)+a; s.bola(uñas,x+9*k*np.sin(a)+14.5*k*np.sin(t),184.2,z+9*k+15.5*k*np.cos(t),4.6*k,4.2*k,4.4*k,'base',tapa=(np.sin(t),-.5,np.cos(t)))
        return s
    def pata(s,x,z,alto=36,w=13,color=None,uñas=CREMA,mira=22):
        """pata de columna de los de cuatro patas"""
        t=188-alto; a=np.radians(mira); f=lambda p:np.maximum(u(caps(p,(x,t+4,z),(x,182,z),w+2,w),elip(p,(x+3*np.sin(a),183,z+3),(w+2.5,8.5,w+2.5)),5),p[:,1]-188); s.mas(f,'base',6)
        if uñas:
            for q in(-44,0,44): q=np.radians(q)+a; s.bola(uñas,x+3*np.sin(a)+(w+1)*np.sin(q),184,z+3+(w+1)*np.cos(q),4.3,4.3,4,'base',tapa=(np.sin(q),-.5,np.cos(q)))
        return s
    def patas(s,cerca,lejos,**o):
        """[x,x] de las de delante y de las del fondo (en el dibujo van más oscuras)"""
        for x,z in zip(cerca,(17,24)): s.pata(x,z,**o)
        for x,z in zip(lejos,(-22,-15)): s.pata(x,z,**o)
        return s
    def brazo(s,pts,lado='D',z=24,k=4,dedos=True,color=None):
        """bracito del hombro (primer punto) a la mano, con tres dedos. lado: I = izquierda de la pantalla, D = derecha"""
        P=[(*q[:3],(q[3] if len(q)>3 else 0)+z) for q in pts]; f=tubo(P); F=[f]; a,b=np.array(P[-2],float),np.array(P[-1],float); d=(b-a)[[0,1,3]]; d/=np.linalg.norm(d); r=b[2]; n=np.cross(d,V(0,0,1)); n/=max(np.linalg.norm(n),1e-6); c=b[[0,1,3]]
        if dedos: F+=[(lambda q,g:(lambda p:caps(p,c+q*r*.3,g,r*.5,r*.42)))((d*np.cos(t)+n*np.sin(t)),c+(d*np.cos(t)+n*np.sin(t))*r*1.25) for t in(-.95,0,.95)]
        h=s.hueso('brazo'+lado,*np.array(P[0])[[0,1,3]]); g=junta(*F,k=r*.35); s.pieza(color,g,h) if color else s.mas(g,h,k); return s
    # ---- zonas de color de la piel (borde nítido) ----
    def claro(s,g,z=-30,acento=False): h=extrude(g,z); (s.za if acento else s.zc).append(lambda p:s._sin_patas(h(p),p)); return s # acento: barriga del color «acento», si no es el del morro
    def _sin_patas(s,d,p):
        m=d<3 # solo donde hace falta: así va mucho más rápido
        if m.any(): d=d.copy(); d[m]=np.maximum(d[m],1.5-s._patas(p[m]))
        return d
    def _patas(s,p): return np.minimum.reduce([f(p) for f,h,*_ in s.partes if h=='base' or h[:5]=='brazo']+[np.full(len(p),99.)]) # la barriga clara no pinta patas ni brazos
    def tinta(s,g,z=-60): s.za.append(extrude(g,z)); return s
    # ---- piezas sueltas ----
    def _local(s,f): x,y,z,k,r=s.sitio; R=rot('z',r); return lambda p:f(((p-V(x,y,z))@R)/k)*k
    def _sale(s,p): x,y,z,k,r=s.sitio; return (np.atleast_2d(p)*k)@rot('z',r).T+V(x,y,z)
    def _plano(s,g): x,y,z,k,r=s.sitio; return pon2(g,x,y,k,r)
    def pieza(s,color,f,hueso='cuerpo',en=None,tri=None,g=None,brillo=False,paso=None,sombrea=True,raya=None):
        """volumen suelto de su color (g: color de abajo). raya=(color, forma plana): parte de la pieza de otro color, con borde limpio (franjas, cintas). en='cabeza': medidas de la cabeza y se mueve con ella"""
        if en: f=s._local(f); hueso=en if hueso=='cuerpo' else hueso
        s.piezas.append(dict(t='f',c=color,f=f,h=hueso,tri=tri,g=g,b=brillo,paso=paso,s=sombrea,ry=raya and (raya[0],s._plano(raya[1]) if en else raya[1]))); return s
    def bola(s,color,x,y,z,rx,ry=None,rz=None,hueso='cuerpo',en=None,fino=1,brillo=False,mira=None,tapa=None):
        """elipsoide barato (uñas, lunares, bolitas). mira: hacia dónde apunta su eje z; tapa: solo se hace el lado que mira ahí"""
        c=V(x,y,z); r=V(rx,rx if ry is None else ry,rx if rz is None else rz)
        if en: c=s._sale(c)[0]; r=r*s.sitio[3]; hueso=en if hueso=='cuerpo' else hueso
        s.piezas.append(dict(t='b',c=color,p=c,r=r,h=hueso,n=fino,b=brillo,g=None,m=mira,s=False,tapa=tapa)); return s
    def pega(s,color,g,en=None,alto=.9,tri=None,brillo=False,zmin=None,sobre=None,hueso=None):
        """pegatina: una forma plana del dibujo puesta sobre la piel (motas, rayas, estrellas…), un pelo en relieve. Sobre una pieza: sobre=su volumen, hueso=el suyo"""
        if sobre and not hueso: hueso='cabeza' if en else 'cuerpo' # se mueve de una vez con su pieza, no como la piel de debajo
        s.piezas.append(dict(t='p',c=color,g2=s._plano(g) if en else g,a=alto,tri=tri,b=brillo,g=None,zm=zmin,s=False,sobre=sobre,h=hueso)); return s
    def motas(s,color,L,en=None):
        for q in L: s.pega(color,el(*q),en)
        return s
    def medalla(s,color,g,grosor=2.6,vuela=1.):
        """chapa lisa para la letra en el costado (la de los de cuatro patas)"""
        s.medallas.append((g,grosor,vuela)); s.piezas.append(dict(t='m',tri=560,c=color,i=len(s.medallas)-1,h='cuerpo',b=False,g=None,s=True)); return s
    def letra(s,x,y,h,color=TINTA,sube=.8,sobre=None): s.le=(x,y,h,color,sube); s.le_f=sobre; return s # sobre: volumen de la pieza donde va, si no es la piel ni una medalla
    # ---- cabeza ----
    def cabeza(s,tipo,x,y,k=1,rot=0,z=14,formas=None,ojos={},boca=None,sonrisa=None,dientes=(),nariz=None,colorete=(-24,14),morro=True,pest=None,pivote=(-4,32),fk=8,comba=.3,rasgos=None):
        """x,y,k,rot: los de «cab» en el dibujo. ojos: dict(x,y,r,x2,y2,r2). boca: (x1,y1,x2,y2,h). nariz: (x,y,r,separación). sonrisa: (x1,y1,x2,y2,h[,sitio del colmillo 0..1])"""
        s.sitio=(x,y,z,k,rot); F,kk=formas or CAB[tipo]; G=lambda p:_red(F,p,kk); s.hueso('cabeza',*s._sale(V(*pivote,-6))[0]); s.mas(s._local(G),'cabeza',fk); solo=s._local(G)
        ox,oy,r=ojos.get('x',-8),ojos.get('y',-6),ojos.get('r',16); lista=[(ox,oy,r),(ojos.get('x2',30),ojos.get('y2',oy-2),ojos.get('r2',r*.86))]
        for i,(a,b,q) in enumerate(lista if ojos is not None and ojos is not False else []):
            zz=s.frente(a,b,solo,en=True)[0]
            if np.isnan(zz): zz=20.
            c=s._sale(V(a,b,zz))[0]; n=grad_(solo,c[None])[0]; d=n*.42+V(.10,-.02,.62); d/=np.linalg.norm(d); q*=k; c=c-d*q*.16
            R=_mira(d); rr=V(q*.95,q*1.1,q*.58); s.ojos.append((c,rr,d)); s.mas((lambda c,rr,R:(lambda p:elip(p,c,rr,R)))(c-d*q*.20,rr*V(1.13,1.12,1.0),R),'cabeza',3.5)
            if pest and i==0:
                for x1,y1,x2,y2 in((-.80,-.72,-1.28,-.98),(-.45,-.98,-.78,-1.42)): s.pieza(pest,tubo([(*(c+V(x1*q,y1*q,q*.12))[:2],q*.12,c[2]+q*.12),(*(c+V(x2*q,y2*q,0))[:2],q*.075,c[2]+q*.05)],n=1),'cabeza',tri=70)
        if morro: mo=extrude(s._plano(svg(MORRO[tipo] if morro is True else morro)),z-18*k); s.zc.append(lambda p:np.maximum(mo(p),solo(p)-2.2))
        if colorete: a,b,*o=colorete; q=o[0] if o else 7; s.pega(mezcla(s.c,s.mejilla,.78),el(a,b,q*1.08,q*.76),'cabeza',alto=.55)
        os_=rasgos or hondo(s.c)
        if boca:
            x1,y1,x2,y2,h=boca; mx,my,w=(x1+x2)/2,(y1+y2)/2,x2-x1; B=s._plano(svg(f'M{x1} {y1}Q{mx} {my+h*comba*2} {x2} {y2}C{x2-w*.06} {my+h*1.05} {mx+w*.2} {my+h*1.25} {mx} {my+h*1.25}S{x1+w*.06} {my+h*1.05} {x1} {y1}Z')); pr=8.5*k; s.bocas.append((B,pr,z)); T2=s._plano(el(mx+w*.05,my+h*1.22,w*.32,h*.56)); d0=lambda p:s.piel0(p)
            s.pieza('#ff7189',lambda p:inter(inter(d0(p)+2.6*k+2.5*k*np.clip(1+T2(p[:,0],p[:,1])/(h*.5*k),0,1)**2,-(d0(p)+pr+2),2.),np.maximum(np.maximum(T2(p[:,0],p[:,1]),B(p[:,0],p[:,1])-.6),z-p[:,2]),1.5),'cabeza',tri=170,sombrea=False)
            for t in dientes:
                X=x1+w*t; Y=(1-t)**2*y1+2*t*(1-t)*(my+h*comba*2)+t*t*y2; Z=s.frente(X,Y-1,solo,en=True)[0]; s.pieza('#ffffff',tubo([[X,Y-2.4,4.2,Z-4.4],[X,Y+2.5,3.2,Z-3.4],[X,Y+6.6,.9,Z-2.4]],n=2),'cabeza',en='cabeza',tri=70,sombrea=False)
            s.pega(os_,trazo(f'M{x1-2.5} {y1+1.5}q0 -3.4 3 -4.5M{x2+2.5} {y2+1.5}q0 -3.4 -3 -4.5',2.6),'cabeza',tri=110)
        if sonrisa:
            x1,y1,x2,y2,h,*co=sonrisa
            for t in co: X=x1+(x2-x1)*t; Y=(1-t)**2*y1+2*t*(1-t)*((y1+y2)/2+h*2)+t*t*y2; Z=s.frente(X,Y,solo,en=True)[0]; s.pieza('#ffffff',tubo([[X,Y-1,4.4,Z-2.6],[X,Y+4,3.3,Z-1.8],[X,Y+8.6,.9,Z-1.6]],n=2),'cabeza',en='cabeza',tri=90,sombrea=False) # colmillito que asoma
            s.pega(os_,trazo(f'M{x1-3} {y1-3}Q{x1-2} {y1} {x1} {y1}Q{(x1+x2)/2} {(y1+y2)/2+h*2} {x2} {y2}Q{x2+2} {y2-1} {x2+3} {y2-4}',3.4),'cabeza',tri=260)
        if nariz:
            a,b,q,sep=(*nariz,9)[:4]
            for X,Y,Q in[(a,b,q)]+([(a+sep,b+.5,q*.85)] if sep else []):
                zz=s.frente(X,Y,solo,en=True)[0]
                if not np.isnan(zz): c=s._sale(V(X,Y,zz))[0]; n=grad_(solo,c[None])[0]; s.bola(os_,*(c-n*.35*Q),Q*k,Q*1.3*k,Q*.6*k,'cabeza',mira=n)
        return s
    def ceja(s,color,x1,y1,x2,y2,a=2.3,arco=0):
        """ceja (en medidas de la cabeza) por delante de los ojos; arco: cuánto sube en medio (con arco y casi recta, cara simpática)"""
        f=lambda p:np.minimum.reduce([s.piel(p)]+[elip(p,c,q,_mira(d)) for c,q,d in s.ojos]); X,Y=np.linspace(x1,x2,3),np.linspace(y1,y2,3)-V(0,arco,0); Z=s.frente(X,Y,f,en=True); Z=np.where(np.isnan(Z),np.nanmin(Z)-5,Z)
        return s.pieza(color,tubo([[x,y,a,z+.6] for x,y,z in zip(X,Y,Z)]),en='cabeza',tri=110)
    # ---- guardar ----
    def _pesos(s,v):
        N=list(s.hu); W=np.zeros((len(v),len(N)))
        for f,h,_,sub in s.partes:
            w=np.exp(-np.clip(f(v),0,60)/3.2)
            if sub: q=sub[1](v); W[:,N.index(sub[0])]=np.maximum(W[:,N.index(sub[0])],w*q); w=w*(1-q)
            W[:,N.index(h)]=np.maximum(W[:,N.index(h)],w)
        return s._junta(W)
    def _junta(s,W):
        if W.shape[1]<4: W=np.pad(W,((0,0),(0,4-W.shape[1])))
        o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9); w=np.round(w*255); w[:,0]+=255-w.sum(1); return o,w
    def _rigido(s,n,h): W=np.zeros((n,len(s.hu))); W[:,list(s.hu).index(h)]=1; return s._junta(W)
    def _visto(s,v,N,t,h,w,otras):
        """quita los triángulos enterrados dentro de otra pieza: no se ven nunca. Si se mueven por separado, tienen que estar bien hondos"""
        W=np.zeros((len(v),max(4,len(s.hu)))); np.put_along_axis(W,np.asarray(h,int),w/255.,1); den=np.zeros(len(t),bool)
        def dentro(P,W): # qué puntos quedan dentro de la pieza (f, hueso b; sin hueso: la piel)
            d=evalua(f,P); k=np.where(d<-1.6)[0]; r=np.zeros(len(P),bool)
            if not len(k): return r
            if b is None: a,c=s._pesos(P[k]); X=np.zeros((len(k),W.shape[1])); np.put_along_axis(X,a,c/255.,1); j=np.minimum(X,W[k]).sum(1); d[k[np.minimum.reduce([z(P[k]) for z in s.bz_]+[np.full(len(k),9.)])<3]]=9 # lo que asoma por la boca se queda
            else: j=W[k][:,list(s.hu).index(b)]
            r[k]=d[k]<np.where(j>.97,-1.6,-9.); return r
        for f,b in otras:
            m=dentro(v,W)[t].all(1)
            for q in(V(1,1,1),V(1,1,0),V(0,1,1),V(1,0,1)): # y también el medio de cada triángulo y de sus lados: uno grande puede asomar
                k=np.where(m)[0]
                if len(k): q=(q/q.sum())[:,None]; m[k]=dentro((v[t[k]]*q).sum(1),(W[t[k]]*q).sum(1))
            den|=m
        t=t[~den]; k,t=np.unique(t,return_inverse=True); return v[k],N[k],np.reshape(t,(-1,3)),h[k],w[k]
    def _ajusta(s,x,y,f):
        """superficie lisa z = q(u,v) que mejor sigue a la piel en esos puntos (en medidas del modelo)"""
        z=s.frente(x,y,f); o=~np.isnan(z); X,Y=x[o].mean(),y[o].mean(); a,b=(x[o]-X)/100,-(y[o]-Y)/100; A=np.stack([a*0+1,a,b,a*a,a*b,b*b],-1); q=np.linalg.lstsq(np.concatenate([A,np.eye(6)*V(0,0,0,.25,.25,.25)]),np.r_[z[o]/100,np.zeros(6)],rcond=None)[0]; return X,Y,q,z[o]/100-A@q
    def guarda(s,sal=SAL):
        t0=time.time(); MZ=[]
        for g,gr,vu in s.medallas:
            a,b=np.meshgrid(np.arange(0,200,5.),np.arange(60,190,5.)); m=g(a,b)<-1; X,Y,q,r=s._ajusta(a[m],b[m],s.piel); q[0]+=np.clip(r,0,None).max()*.75+vu/100
            z=(lambda X,Y,q:(lambda x,y:100*(q[0]+q[1]*(x-X)/100-q[2]*(y-Y)/100+q[3]*((x-X)/100)**2-q[4]*(x-X)*(y-Y)/1e4+q[5]*((y-Y)/100)**2)))(X,Y,q); MZ.append(inflada(g,z,gr,gr*1.3))
        sol=[q['f'] for q in s.piezas if q['t']=='f' and q['s']]+MZ+[(lambda c,r,d:(lambda p:elip(p,c,r,_mira(d))))(*o) for o in s.ojos]
        todo=lambda p:np.minimum.reduce([s.piel(p)]+[f(p) for f in sol]); SO=[(q['f'],q['h']) for q in s.piezas if q['t']=='f' and q['s']]+[(f,'cuerpo') for f in MZ] # los ojos no cuentan: la silueta no los lleva
        lo,hi=cajon(s.piel0); zona=lambda Z:(lambda v:np.minimum.reduce([z(v) for z in Z]) if Z else np.full(len(v),9.)); bz=[(lambda g,z:(lambda v:np.maximum(g(v[:,0],v[:,1]),z-v[:,2])))(g,z) for g,_,z in s.bocas]; ZO=[zona(s.zc),zona(s.za),zona(bz)]
        v,N,t=malla_(s.piel,lo,hi,1.7,s.tri,zonas=ZO); v,N,t=cara(v,N,t); den=[]
        s.bz_=bz
        for b in s.bocas: v,t,d=s._abre_boca(v,N,t,*b); N=grad_(s.piel,v); den.append(d)
        k,t=np.unique(t,return_inverse=True); v,N,t=v[k],N[k],np.reshape(t,(-1,3)); v,N,t,h,w=s._visto(v,N,t,*s._pesos(v),SO)
        M=np.stack([-z(v)/K_ for z in ZO[:2]]+[np.full(len(v),-1.)]*2,-1); ao=sombra(todo,v,N,100.); G=[[(v,N,t,ao,M,h,w,s.c,s.g)],[]]
        for v,N,t,ao,q in den: h,w=s._pesos(q); G[0].append((v,N,t,ao,np.full((len(v),4),-1.),h,w,s.dentro,None))
        for q in s.piezas:
            otras=[(f,b) for f,b in SO if f is not q.get('f') and not(q['t']=='m' and f is MZ[q['i']])]+[(s.piel0,None)] if q['s'] else []
            if q['t']=='b':
                R=_mira(q['m']) if q['m'] is not None else np.eye(3); a,t=ICO[q['n']]; t=t if q['tapa'] is None else t[((a@V(*q['tapa']))[t]>-.62).any(1)]; k_,t=np.unique(t,return_inverse=True); a,t=a[k_],np.reshape(t,(-1,3)); v=(a*q['r'])@R.T+q['p']; N=(a/q['r'])@R.T; N/=largo(N)[:,None]
            else:
                if q['t']=='p':
                    g=q['g2']; a,b=np.meshgrid(np.arange(-10,210,1.),np.arange(-10,190,1.)); m=g(a,b)<.4
                    if not m.any(): print('  pegatina vacía',q['c']); continue
                    base=q['sobre'] or s.piel; a,b=a[m],b[m]; i=np.linspace(0,len(a)-1,min(60,len(a))).astype(int); z=s.frente(a[i],b[i],base); z=z[~np.isnan(z)]
                    if not len(z): print('  pegatina fuera de la piel',q['c']); continue
                    z0=q['zm'] if q['zm'] is not None else max(z.min()-3,np.median(z)-22); f=lambda p:inter(np.maximum(np.abs(base(p)-q['a']+1.3)-1.3,z0-p[:,2]),g(p[:,0],p[:,1]),.8); c=(V(a.min()-2,b.min()-2,z0-2),V(a.max()+2,b.max()+2,z.max()+4)); tri=q['tri'] or int(np.clip(60+3.2*len(a)**.5+.12*len(a),70,300)); e=(c[1]-c[0])[:2].max()
                    paso=np.clip(e/34,.35,1.3)
                else: f=MZ[q['i']] if q['t']=='m' else q['f']; c=cajon(f); e=0 if c is None else (c[1]-c[0]).max(); tri=q.get('tri'); paso=q.get('paso') or np.clip(e/48,.45,1.9)
                if c is None: print('  pieza vacía',q['c']); continue
                v,N,t=malla_(f,*c,paso,tri)
            if q['t']=='p': o=base(v)>q['a']-.4; N[o]=grad_(base,v[o]) # la cara de la pegatina brilla igual que la piel
            if q.get('ry'):
                r_=q['ry']; v,N,t=cara(v,N,t); z=lambda p:r_[1](p[:,0],p[:,1]); v,t=rayas(v,t,[z]); v,t,_=recorta(v,t,r_[1],f,.8); N=grad_(f,v); c=v[t].mean(1); de=r_[1](c[:,0],c[:,1])<0
                for T_,co,g_ in((t[de],r_[0],None),(t[~de],q['c'],q['g'])):
                    k,T_=np.unique(T_,return_inverse=True); v_,N_,T_,h,w=s._visto(v[k],N[k],np.reshape(T_,(-1,3)),*s._rigido(len(k),q['h']),otras)
                    if len(T_): G[q['b']].append((v_,N_,T_,sombra(todo,v_,N_,100.),np.full((len(v_),4),-1.),h,w,co,g_))
                continue
            v,N,t=cara(v,N,t); h,w=s._pesos(v) if q['t']=='p' and not q['h'] else s._rigido(len(v),q['h']); v,N,t,h,w=s._visto(v,N,t,h,w,otras)
            if not len(t): print('  pieza enterrada',q['c']); continue
            if '-v' in sys.argv: print('  ',q['t'],q['c'],q.get('h','piel'),len(t))
            G[q['b']].append((v,N,t,sombra(todo,v,N,100.) if q['t']!='p' else np.clip(sombra(lambda p:np.minimum(todo(p),99),v+N*.5,N,100.)+.12,0,1),np.full((len(v),4),-1.),h,w,q['c'],q['g']))
        ex=dict(zon=[s.v,s.acento or s.c],filo=s.filo,piel=s.parpado or s.c,iris=s.iris,hu=[[n,p,*[round(float(a),4) for a in _mod(V(*c))]] for n,(p,c) in s.hu.items()],ojos=[[round(float(a),4) for a in(*_mod(c),*(r/100),d[0],-d[1],d[2])] for c,r,d in s.ojos])
        if s.brio: ex['brio']=list(s.brio) # cuánto se mueve cada brazo (I, D) respecto a lo normal
        if s.le:
            x,y,hh,col,sube=s.le; a,b=np.meshgrid(np.linspace(-.42,.42,9)*hh,np.linspace(-.5,.5,9)*hh); f=lambda p:np.minimum.reduce([s.piel(p)]+[m(p) for m in MZ+([s.le_f] if s.le_f else [])]); X,Y,q,r=s._ajusta(x+a.ravel(),y+b.ravel(),f); q[0]+=sube/100+np.clip(r,0,None).max()*.6; ex['letra']=dict(c=s.L,x=round((X-100)/100,4),y=round((188-Y)/100,4),h=hh/100,col=col,q=[round(float(a),4) for a in q])
        x,y=s.sig or (s._sale(V(10,-4,0))[0][:2] if s.sitio else (100,90)); z=s.frente(np.array([x-14,x,x+14,x,x]),np.array([y,y,y,y-18,y+18]),todo); ex['sig']=[round((x-100)/100,3),round((188-y)/100,3),round(float(np.nanmax(z))/100+.03,3)]
        P=Paquete()
        for n,L in zip(('cuerpo','brillo'),G):
            if not L: continue
            i=np.cumsum([0]+[len(q[0]) for q in L]); v=np.concatenate([q[0] for q in L]); N=np.concatenate([q[1] for q in L])*V(1,-1,1); T_=[]
            for q,k in zip(L,i):
                a,t=_mod(q[0]),q[2]; m=q[1]*V(1,-1,1); c=np.cross(a[t[:,1]]-a[t[:,0]],a[t[:,2]]-a[t[:,0]]); T_.append((t if (c*m[t[:,0]]).sum()>0 else t[:,::-1])+k)
            P.mete(n,_mod(v),N,np.concatenate(T_),np.concatenate([q[3] for q in L]),np.concatenate([q[4] for q in L]) if n=='cuerpo' else None,np.concatenate([q[5] for q in L]),np.concatenate([q[6] for q in L]),col=[[len(q[0]),q[7],q[8] or 0] for q in L],**(ex if n=='cuerpo' else {}))
        os.makedirs(sal,exist_ok=True); P.guarda(os.path.normpath(f'{sal}/{s.id}.bin')); print(s.id,'· piel',len(G[0][0][2]),'· piezas',sum(len(q[2]) for L in G for q in L)-len(G[0][0][2]),'·',round(time.time()-s.t0,1),'s')
_mod=lambda p:(p-V(100,188,0))*V(.01,-.01,.01)
def _mira(d):
    """ejes con z hacia d (columnas x,y,z)"""
    d=np.asarray(d,float)/np.linalg.norm(d); x=np.cross(V(0,1,0),d); x/=max(np.linalg.norm(x),1e-6); return np.stack([x,np.cross(d,x),d],-1)
if __name__=='__main__':
    for i in[a for a in sys.argv[1:] if a!='-v']: exec(compile(open(f'{AQUI}/dinos/{i}.py',encoding='utf-8').read(),f'{AQUI}/dinos/{i}.py','exec'),dict(globals()))
