"""Escultura con campos de distancia: formas que se funden suavemente, pasadas a malla ligera."""
import numpy as np, struct, json
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
def largo(p): return np.sqrt((p*p).sum(-1))
def elip(p,c,r,R=None):
    q=p-V(*c); q=q@R if R is not None else q; r=V(*r); k0=largo(q/r); k1=largo(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-9)
def bola(p,c,r): return largo(p-V(*c))-r
def caps(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a,b=V(*a),V(*b); pa=p-a; ba=b-a; h=np.clip(pa@ba/(ba@ba),0,1); return largo(pa-h[:,None]*ba)-(ra+(rb-ra)*h)
def caja(p,c,b,r,R=None):
    q=p-V(*c); q=q@R if R is not None else q; q=np.abs(q)-(V(*b)-r); return largo(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def cadena(p,pts,rs):
    """tubo suave por varios puntos; devuelve distancia y posición 0..n-1 a lo largo"""
    d=np.full(len(p),1e3);t=np.zeros(len(p))
    for i in range(len(pts)-1):
        a,b=V(*pts[i]),V(*pts[i+1]); pa=p-a; ba=b-a; h=np.clip(pa@ba/(ba@ba),0,1); q=largo(pa-h[:,None]*ba)-(rs[i]+(rs[i+1]-rs[i])*h); m=q<d; d=np.where(m,q,d); t=np.where(m,i+h,t)
    return d,t
def spline(pts,n):
    from scipy.interpolate import CubicSpline
    pts=np.array(pts,float); t=np.linspace(0,1,len(pts)); return CubicSpline(t,pts)(np.linspace(0,1,n))
def u(a,b,k=.05): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def resta(a,b,k=.03): return -u(-a,b,k)
def inter(a,b,k=.02): return -u(-a,-b,k)
def rot(eje,g):
    g=np.radians(g);c,s=np.cos(g),np.sin(g); return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[eje]
def polig(x,y,P):
    """distancia con signo a un polígono 2D"""
    P=np.array(P,float); d=np.full(x.shape,1e9); s=np.ones(x.shape)
    for i in range(len(P)):
        a,b=P[i],P[i-1]; ex,ey=b-a; wx,wy=x-a[0],y-a[1]; h=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,(wx-ex*h)**2+(wy-ey*h)**2)
        c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx; s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)
def evalua(f,P,trozo=400000): return np.concatenate([f(P[i:i+trozo]) for i in range(0,len(P),trozo)])
def grad(f,P,e=.0015):
    g=np.stack([evalua(f,P+V(*(e*(np.arange(3)==i))))-evalua(f,P-V(*(e*(np.arange(3)==i)))) for i in range(3)],-1); return g/np.maximum(largo(g),1e-9)[:,None]
def malla(f,lo,hi,paso,tri):
    lo,hi=V(*lo),V(*hi); n=np.ceil((hi-lo)/paso).astype(int)+1; ax=[lo[i]+paso*np.arange(n[i]) for i in range(3)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); D=evalua(f,G).reshape(n)
    v,t,_,_=marching_cubes(D,0,spacing=(paso,)*3); v=v+lo
    if len(t)>tri: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-tri/len(t),agg=4)
    v=v.astype(float)
    for _ in range(3): # pega los vértices a la forma exacta
        d=evalua(f,v); v=v-np.clip(d,-paso,paso)[:,None]*grad(f,v)
    N=grad(f,v); c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (c*N[t[:,0]]).sum()<0: t=t[:,::-1]
    return v,N,t
def sombra(f,v,N,esc=1.):
    o=np.zeros(len(v)); w=1.
    for h in (.02,.05,.1,.18,.3): o+=w*np.clip(h*esc-evalua(f,v+N*h*esc),0,None)/(h*esc); w*=.75
    return np.clip(1-o*.42,.12,1)
class Paquete:
    def __init__(s): s.h={};s.b=bytearray()
    def mete(s,nombre,v,N,t,ao=None,masc=None,hueso=None,peso=None,**extra):
        lo,hi=v.min(0),v.max(0); esc=(hi-lo).max()/2; cen=(lo+hi)/2; e={'v':len(v),'t':len(t),'esc':round(float(esc),6),'cen':[round(float(x),6) for x in cen],**extra}
        def pon(k,a):
            while len(s.b)%4: s.b.append(0)
            e[k]=len(s.b); s.b.extend(a.tobytes())
        q=np.zeros((len(v),4),np.int16); q[:,:3]=np.round((v-cen)/esc*32767); pon('p',q)
        n=np.zeros((len(v),4),np.int8); n[:,:3]=np.round(N*127); n[:,3]=np.round((np.ones(len(v)) if ao is None else ao)*127); pon('n',n)
        if masc is not None: pon('m',np.round(np.clip(masc,-1,1)*127).astype(np.int8))
        if hueso is not None: pon('h',hueso.astype(np.uint8)); pon('w',peso.astype(np.uint8))
        e['i32']=int(len(v)>65535); pon('i',t.astype(np.uint32 if e['i32'] else np.uint16)); s.h[nombre]=e; print(f'{nombre:12} {len(v):6} vértices {len(t):6} triángulos')
    def guarda(s,f):
        j=json.dumps(s.h,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(f,'wb').write(struct.pack('<I',len(j))+j+bytes(s.b)); print(f,round((len(j)+len(s.b))/1024),'KB')
