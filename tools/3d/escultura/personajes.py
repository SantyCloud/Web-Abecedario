"""Los amigos de Rapi: comparten su esqueleto, sus proporciones y la ropa (el casco encaja en todos).
   python personajes.py lulu mimi [-p .02] [-s velo,cuerno]   → 3d/heroe-<id>.bin
   -p: paso de la malla (.02 para pruebas rápidas) · -s: rehace solo esas piezas y deja las demás como estaban
Cada uno es un archivo heroes/<id>.py que se ejecuta sobre las formas de rapi.py: redefine las que cambian (craneo, quijada, boca,
abajo, mano, garras, surcos, cola, panza…) y al final llama a piel(), malla2(), rigida() y guarda(). Medidas: pies en y=0, frente +z."""
import sys,time
AQUI=__file__.rsplit('/',1)[0] if '/' in __file__ else '.'; sys.path.insert(0,AQUI)
ARG=sys.argv[1:]; PASO_=.014
if '-p' in ARG: i=ARG.index('-p'); PASO_=float(ARG[i+1]); del ARG[i:i+2]
SOLO=None
if '-s' in ARG: i=ARG.index('-s'); SOLO=ARG[i+1].split(','); del ARG[i:i+2]
BASE=open(AQUI+'/rapi.py').read().split('K=.05;')[0].replace('PASO=float(sys.argv[1]) if len(sys.argv)>1 else .014','PASO=PASO_')
BASE+='''
P=Paquete(); q=lambda d,k=.05:d/k; nada=lambda p:np.full(len(p),E_)
HU=['cadera','pecho','cabeza','mandibula','brazoD','anteD','manoD','brazoI','anteI','manoI','musloD','piernaD','musloI','piernaI','cola1','cola2','cola3','cola4']
def malla(f,lo,hi,paso,tri,B=6): # como la de sdf.py, pero solo mira de cerca los trozos por donde pasa la superficie: unas diez veces más rápida
    lo,hi=V(*lo),V(*hi); n=(np.ceil((hi-lo)/paso/B).astype(int)*B); ax=[lo[i]+paso*(np.arange(0,n[i],B)+(B-1)/2) for i in range(3)]
    C=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); dc=evalua(f,C); cerca=np.abs(dc)<paso*B*.87*1.7; m=n//B; D=np.repeat(np.repeat(np.repeat(np.sign(dc).reshape(m)*9.,B,0),B,1),B,2)
    o=paso*(np.arange(B)-(B-1)/2); O=np.stack(np.meshgrid(o,o,o,indexing='ij'),-1).reshape(-1,3); Q=(C[cerca][:,None]+O[None]).reshape(-1,3); d=evalua(f,Q); ix=np.array(np.unravel_index(np.nonzero(cerca)[0],m)).T*B; oi=np.stack(np.meshgrid(*[np.arange(B)]*3,indexing='ij'),-1).reshape(-1,3); I=(ix[:,None]+oi[None]).reshape(-1,3); D[I[:,0],I[:,1],I[:,2]]=d
    v,t,_,_=marching_cubes(D,0,spacing=(paso,)*3); v=v+lo
    if len(t)>tri: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-tri/len(t),agg=4)
    v=v.astype(float)
    for _ in range(3): d=evalua(f,v); v=v-np.clip(d,-paso,paso)[:,None]*grad(f,v)
    N=grad(f,v); c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); return v,N,(t[:,::-1] if (c*N[t[:,0]]).sum()<0 else t)
garras=nada; surcos=lambda p:0. # sin uñas ni pliegues, salvo que el personaje los pida
suave=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def tramoscola(t,d=0.): # reparte lo que va por la cola entre sus cuatro huesos (t: 0..28 a lo largo de COLA)
    return {f'cola{i+1}':d+.05*np.maximum(np.abs(t-(6.4+i*6.2))-3.1,0) for i in range(4)}
def reparte(D,finos=(),blando=.035): # de distancias por hueso a 4 huesos con su peso
    n=[h for h in HU if h in D]; W=np.stack([np.exp(-np.clip(D[h],0,2)/(.022 if h[:4] in('braz','ante','mano') or h in finos else blando)) for h in n],-1); return n,W
def cuatro(n,W):
    ix=np.array([HU.index(h) for h in n]+[0]*max(0,4-len(n))); W=np.concatenate([W,np.zeros((len(W),max(0,4-W.shape[1])))],1); o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-12); w=np.round(w*255); w[:,0]+=255-w.sum(1); return ix[o],w
def pesos(v,mas=None):
    """huesos del cuerpo. mas(v) → {hueso: distancia} para orejas y demás; abajo(v) → 0..1: lo que mueve la mandíbula"""
    D={'cadera':elip(v,(0,.86,-.07),(.25,.2,.25)),'pecho':u(elip(v,(0,1.1,.02),(.245,.24,.225)),caps(v,(0,1.2,.02),(0,1.36,.02),.15),.1),'cabeza':cabeza0(v),'mandibula':quijada(v)}
    d,t=cola(v); D['cadera']=np.minimum(D['cadera'],np.where(t<3,d,E_)); D.update(tramoscola(t,d)); s=v[:,0]>=0
    for l,m in(('D',s),('I',~s)):
        x=lambda f:np.where(m,f(v),E_); D['brazo'+l]=x(brazo);D['ante'+l]=x(ante);D['mano'+l]=np.minimum(x(mano),x(garras));D['muslo'+l]=x(muslo);D['pierna'+l]=x(pierna)
    extra=mas(v) if mas else {}; D.update(extra); n,W=reparte(D); a=abajo(v)*(D['cabeza']<.05); c,j=n.index('cabeza'),n.index('mandibula'); s=W[:,c]+W[:,j]; W[:,j]=s*a; W[:,c]=s*(1-a); return cuatro(n,W)
todo=lambda p:np.minimum.reduce([cuerpo(p),casco(p)])
def ya(n): # ¿se queda la pieza que había?
    if not SOLO or n in SOLO: return False
    import json,struct
    b=open(FINAL,'rb').read(); L=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+L]); e=dict(h[n])
    for k,z in(('p',e['v']*8),('n',e['v']*4),('m',e['v']*4),('h',e['v']*4),('w',e['v']*4),('i',e['t']*(12 if e['i32'] else 6))):
        if k in e:
            while len(P.b)%4: P.b.append(0)
            a=4+L+e[k]; e[k]=len(P.b); P.b.extend(b[a:a+z])
    P.h[n]=e; return True
def piel(zonas,mejilla=None,tri=6500,cara=8500,cuello=1.27,lo=(-.62,.36,-1.42),hi=(.62,2.16,.9),mas=None,ao=None):
    """el cuerpo entero, con huesos. zonas: hasta 3 formas que se pintan (panza, raya, dentro de la boca).
    La cabeza (por encima de cuello) va con malla más fina, para que la boca salga limpia; las dos se pisan un poco y no se nota."""
    if ya('cuerpo'): return
    v,N,t=malla(cuerpo,(lo[0],cuello,-.62),(hi[0],hi[1],.72),PASO*.72,cara); v2,N2,t2=malla(cuerpo,lo,(hi[0],cuello+.05,hi[2]),PASO,tri); t=np.concatenate([t,t2+len(v)]); v,N=np.concatenate([v,v2]),np.concatenate([N,N2]); m=np.stack([np.clip(-q(z(v)),-1,1) for z in zonas]+[-np.ones(len(v))]*(3-len(zonas))+[-mejilla(v)/.09 if mejilla else -np.ones(len(v))],-1); h,w=pesos(v,mas); P.mete('cuerpo',v,N,t,sombra(ao or todo,v,N),m,h,w)
def alisa(a,t,n=3): # reparte la sombra entre vecinos: sin motas
    for _ in range(n):
        s=np.zeros(len(a)); c=np.zeros(len(a))
        for i,j in((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)): np.add.at(s,t[:,i],a[t[:,j]]); np.add.at(c,t[:,i],1)
        a=.4*a+.6*s/np.maximum(c,1)
    return a
def malla2(n,f,lo,hi,paso,tri,zonas=(),D=None,ao=None,k=.05,blando=.035,mas=()):
    """otra pieza que se dobla con los huesos: D(v) → {hueso: distancia}. mas: otras partes con su propia finura, [(forma, lo, hi, paso, tri)…]"""
    if ya(n): return
    v,N,t=[],[],[]
    for g in [(f,lo,hi,paso,tri)]+list(mas): a,b,c=malla(*g[:3],g[3]*PASO/.014,g[4]); t.append(c+sum(map(len,v))); v.append(a); N.append(b)
    v,N,t=np.concatenate(v),np.concatenate(N),np.concatenate(t); m=np.stack([np.clip(-q(z(v),k),-1,1) for z in zonas]+[-np.ones(len(v))]*(4-len(zonas)),-1); n2,W=reparte(D(v),blando=blando); h,w=cuatro(n2,W); m=np.stack([alisa(m[:,i],t,1) for i in range(4)],-1); N=np.stack([alisa(N[:,i],t,2) for i in range(3)],-1); N/=largo(N)[:,None]; P.mete(n,v,N,t,.35+.65*alisa(sombra(ao or f,v,N),t),m,h,w)
def rigida(n,f,lo,hi,paso,tri,zonas=(),ao=None,k=.05):
    if ya(n): return
    v,N,t=malla(f,lo,hi,paso*PASO/.014,tri); P.mete(n,v,N,t,alisa(sombra(ao or f,v,N),t,1),np.stack([np.clip(-q(z(v),k),-1,1) for z in zonas]+[-np.ones(len(v))]*(4-len(zonas)),-1) if zonas else None)
def botones(n,f,sitios,alto=.35,lados=14):
    """lunares o pecas con relieve pegados a la forma f: sitios = [(x,y,z,radio)…]; solo la mitad derecha, la otra es su espejo"""
    if ya(n): return
    vv,NN,tt=[],[],[]
    for x,y,z,r in [(sx*a,b,c,d) for a,b,c,d in sitios for sx in(1,-1)]:
        c=np.array([[x,y,z]],float); 
        for _ in range(6): c=c-evalua(f,c)[:,None]*grad(f,c)
        n0=grad(f,c)[0]; a=np.cross((0,1,0),n0); a/=np.linalg.norm(a); b=np.cross(n0,a); b0=sum(len(k) for k in vv); pts=[]; nor=[]
        for i,g in enumerate(np.linspace(0,np.pi/2,5)):
            for j in range(lados if i else 1):
                h=2*np.pi*j/lados; e=np.sin(g)*(np.cos(h)*a+np.sin(h)*b); w=c[0]+e*r; w=w-evalua(f,w[None])[0]*grad(f,w[None])[0]; pts.append(w+n0*r*alto*(np.cos(g)-.12)); m=e+n0*(.25+np.cos(g)); nor.append(m/np.linalg.norm(m))
        T=[(0,1+j,1+(j+1)%lados) for j in range(lados)]+[k for i in range(3) for j in range(lados) for k in((1+i*lados+j,1+(i+1)*lados+j,1+(i+1)*lados+(j+1)%lados),(1+i*lados+j,1+(i+1)*lados+(j+1)%lados,1+i*lados+(j+1)%lados))]
        vv.append(np.array(pts)); NN.append(np.array(nor)); tt.append(np.array(T)+b0)
    v,N,t=np.concatenate(vv),np.concatenate(NN),np.concatenate(tt); P.mete(n,v,N,t)
def hilos(n,lista,lados=8):
    """tubitos finos (bigotes, rayita de la boca): lista = [(puntos, radios)…]"""
    if ya(n): return
    vv,NN,tt=[],[],[]; b0=0
    for pts,rs in lista:
        pts=np.array(pts,float); m=len(pts); rs=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(rs)),rs); T=np.gradient(pts,axis=0); T/=largo(T)[:,None]; a=np.cross(T,(0,0,1.)); a/=np.maximum(largo(a),1e-6)[:,None]; b=np.cross(T,a); h=2*np.pi*np.arange(lados)/lados
        N=np.cos(h)[None,:,None]*a[:,None]+np.sin(h)[None,:,None]*b[:,None]; X=pts[:,None]+N*rs[:,None,None]; vv+=[X.reshape(-1,3),pts[[0]]-T[[0]]*rs[0]*.7,pts[[-1]]+T[[-1]]*rs[-1]*.7]; NN+=[N.reshape(-1,3),-T[[0]],T[[-1]]]; k=lambda i,j:b0+i*lados+j%lados; A,B=b0+m*lados,b0+m*lados+1
        tt+=[(k(i,j),k(i,j+1),k(i+1,j+1)) for i in range(m-1) for j in range(lados)]+[(k(i,j),k(i+1,j+1),k(i+1,j)) for i in range(m-1) for j in range(lados)]+[(A,k(0,j+1),k(0,j)) for j in range(lados)]+[(B,k(m-1,j),k(m-1,j+1)) for j in range(lados)]; b0+=m*lados+2
    v,N,t=np.concatenate(vv),np.concatenate(NN),np.array(tt); c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); mal=(c*N[t].sum(1)).sum(1)<0; t[mal]=t[mal][:,::-1]; P.mete(n,v,N,t)
def pega(f,x,y,z): # el punto de la forma f que queda delante de (x, y)
    c=np.array([[x,y,z]],float)
    for _ in range(12): c[:,2]-=evalua(f,c)*.9
    return c[0]
def guarda(id): P.guarda(FINAL); print(id,sum(e['t'] for e in P.h.values()),'triángulos')
'''
for id in ARG:
    t0=time.time(); G={'__file__':__file__,'PASO_':PASO_,'SOLO':SOLO,'FINAL':f'{AQUI}/../../../3d/heroe-{id}.bin'}; exec(BASE,G); exec(open(f'{AQUI}/heroes/{id}.py').read(),G); print(round(time.time()-t0,1),'s')
