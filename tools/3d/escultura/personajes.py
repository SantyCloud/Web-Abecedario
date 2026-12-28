"""Los amigos de Rapi: comparten su esqueleto, sus proporciones y la ropa (el casco encaja en todos).
   python personajes.py lulu mimi [-p .02]   → 3d/heroe-<id>.bin   (-p: paso de la malla; .02 para pruebas rápidas)
Cada uno es un archivo heroes/<id>.py que se ejecuta sobre las formas de rapi.py: redefine las que cambian (craneo, quijada, boca,
abajo, mano, garras, surcos, cola, panza…) y al final llama a piel(), malla2(), rigida() y guarda(). Medidas: pies en y=0, frente +z."""
import sys,time
AQUI=__file__.rsplit('/',1)[0] if '/' in __file__ else '.'; sys.path.insert(0,AQUI)
ARG=sys.argv[1:]; PASO_=.014
if '-p' in ARG: i=ARG.index('-p'); PASO_=float(ARG[i+1]); del ARG[i:i+2]
BASE=open(AQUI+'/rapi.py').read().split('K=.05;')[0].replace('PASO=float(sys.argv[1]) if len(sys.argv)>1 else .014','PASO=PASO_')
BASE+='''
P=Paquete(); q=lambda d,k=.05:d/k; nada=lambda p:np.full(len(p),E_)
HU=['cadera','pecho','cabeza','mandibula','brazoD','anteD','manoD','brazoI','anteI','manoI','musloD','piernaD','musloI','piernaI','cola1','cola2','cola3','cola4']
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
def piel(zonas,mejilla=None,tri=11000,lo=(-.62,.36,-1.42),hi=(.62,2.16,.9),mas=None,ao=None):
    """el cuerpo entero, con huesos. zonas: hasta 3 formas que se pintan (panza, raya, dentro de la boca)"""
    v,N,t=malla(cuerpo,lo,hi,PASO,tri); m=np.stack([np.clip(-q(z(v)),-1,1) for z in zonas]+[-np.ones(len(v))]*(3-len(zonas))+[-mejilla(v)/.09 if mejilla else -np.ones(len(v))],-1); h,w=pesos(v,mas); P.mete('cuerpo',v,N,t,sombra(ao or todo,v,N),m,h,w)
def malla2(n,f,lo,hi,paso,tri,zonas=(),D=None,ao=None,k=.05,blando=.035):
    """otra pieza que se dobla con los huesos: D(v) → {hueso: distancia}"""
    v,N,t=malla(f,lo,hi,paso*PASO/.014,tri); m=np.stack([np.clip(-q(z(v),k),-1,1) for z in zonas]+[-np.ones(len(v))]*(4-len(zonas)),-1); n2,W=reparte(D(v),blando=blando); h,w=cuatro(n2,W); P.mete(n,v,N,t,sombra(ao or f,v,N),m,h,w)
def rigida(n,f,lo,hi,paso,tri,zonas=(),ao=None,k=.05):
    v,N,t=malla(f,lo,hi,paso*PASO/.014,tri); P.mete(n,v,N,t,sombra(ao or f,v,N),np.stack([np.clip(-q(z(v),k),-1,1) for z in zonas]+[-np.ones(len(v))]*(4-len(zonas)),-1) if zonas else None)
def botones(n,f,sitios,alto=.35,lados=14):
    """lunares o pecas con relieve pegados a la forma f: sitios = [(x,y,z,radio)…]; solo la mitad derecha, la otra es su espejo"""
    vv,NN,tt=[],[],[]
    for x,y,z,r in [(sx*a,b,c,d) for a,b,c,d in sitios for sx in(1,-1)]:
        c=np.array([[x,y,z]],float); 
        for _ in range(6): c=c-evalua(f,c)[:,None]*grad(f,c)
        n0=grad(f,c)[0]; a=np.cross((0,1,0),n0); a/=np.linalg.norm(a); b=np.cross(n0,a); b0=sum(len(k) for k in vv); pts=[];nor=[]
        for i,g in enumerate(np.linspace(0,np.pi/2,5)):
            for j in range(lados if i else 1):
                h=2*np.pi*j/lados; e=np.sin(g)*(np.cos(h)*a+np.sin(h)*b); w=c[0]+e*r; w=w-evalua(f,w[None])[0]*grad(f,w[None])[0]; pts.append(w+n0*r*alto*(np.cos(g)-.12)); m=e+n0*(.25+np.cos(g)); nor.append(m/np.linalg.norm(m))
        T=[(0,1+j,1+(j+1)%lados) for j in range(lados)]+[k for i in range(3) for j in range(lados) for k in((1+i*lados+j,1+(i+1)*lados+j,1+(i+1)*lados+(j+1)%lados),(1+i*lados+j,1+(i+1)*lados+(j+1)%lados,1+i*lados+(j+1)%lados))]
        vv.append(np.array(pts)); NN.append(np.array(nor)); tt.append(np.array(T)+b0)
    v,N,t=np.concatenate(vv),np.concatenate(NN),np.concatenate(tt); P.mete(n,v,N,t)
def guarda(id): P.guarda(AQUI+'/../../../3d/heroe-'+id+'.bin'); print(id,sum(e['t'] for e in P.h.values()),'triángulos')
'''
for id in ARG:
    t0=time.time(); G={'__file__':__file__,'PASO_':PASO_,'AQUI':AQUI}; exec(BASE,G); exec(open(f'{AQUI}/heroes/{id}.py').read(),G); print(round(time.time()-t0,1),'s')
