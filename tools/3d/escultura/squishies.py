"""Los squishies: un muñequito de espuma por letra (J.squishies en js/datos.js). Cada uno es una receta corta, aquí abajo.
   python squishies.py a e i        esculpe esos y deja ../../../3d/squishies/<id>.bin      (sin ids: todos; receta explicada en LEEME.md)
Medidas del dibujo: caja 200x200, x a la derecha, y hacia ABAJO, centro (100,100), el muñeco ocupa de 10 a 190; z viene hacia quien mira
(de -60 a 75). Se usan las formas de dino_base.py: E, tubo, inflada, pincho, aro, junta, menos… (volúmenes) y el, svg, trazo, estrella, flor, espejo… (planas)."""
import sys; from dino_base import *; from scipy.spatial import cKDTree
SAL=AQUI+'/../../../3d/squishies'; U_=90. # unidades del dibujo que mide 1 del modelo
BOCAS={'sonrisa':(0,.10,0),'gato':(1,.105,0),'o':(2,.10,0),'abierta':(0,.12,1),'nada':(0,0,0)}; HECHOS={}
par_=lambda f,eje=100:junta(f,lambda p:f(p*V(-1,1,1)+V(2*eje,0,0))) # el mismo volumen a los dos lados
espejo_=lambda g:une(g,espejo(g)) # la misma forma plana a los dos lados
def plana(g): return lambda p:g(p[:,0],p[:,1]) # forma plana g(x,y) como zona de color que atraviesa todo
def mole(x,y,z,rx,ry,rz,n=2.5,pera=0.):
    """bola acolchada: cuanto mayor n, más cojín (2 = elipsoide); pera: cuánto se ensancha por abajo. De frente queda casi lisa"""
    c,r=V(x,y,z),V(rx,ry,rz)
    def f(p): q=np.abs(p-c)/r; w=1+pera*np.clip((p[:,1]-y)/ry,-1.2,1.2); q[:,0]/=w; q[:,2]/=w; k=np.maximum((q**n).sum(1),1e-9)**(1/n); return (k-1)*k**(n-1)/np.maximum(largo(q**(n-1)/r),1e-6)
    return f
def malla_blanda(f,lo,hi,paso,tri,Z=()):
    """malla de triángulos casi iguales (así se dobla bien al apachurrar): reparte puntos por la forma como celdas de panal. Más juntos delante, en lo pequeño y en los bordes de color"""
    lo,hi=V(*lo),V(*hi); n=np.ceil((hi-lo)/paso).astype(int)+1; ax=[lo[i]+paso*np.arange(n[i]) for i in range(3)]; D=evalua(f,np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)).reshape(n)
    v,t,_,_=marching_cubes(D,0,spacing=(paso,)*3); v=v+lo
    for _ in range(2): v=v-np.clip(evalua(f,v),-paso,paso)[:,None]*grad_(f,v)
    N=grad_(f,v); K=max(12,tri//2); a=np.zeros(len(v)); c=v[t]; ar=largo(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0])); [np.add.at(a,t[:,i],ar) for i in range(3)]
    fino=np.clip(evalua(f,v+N*9)/9,.0,1); h=np.clip(1+evalua(f,v-N*22)/22,0,1); w=(.12+.88*np.clip((N[:,2]+.45)/.4,0,1))*(1+2.2*h) # detrás casi nada; en lo fino, más
    for z in Z: w*=1+3.*np.exp(-(z(v)/5)**2)
    w=a*w*w; r=np.random.default_rng(3); X=np.concatenate([v,N*9],1); S=X[r.choice(len(v),min(K,len(v)//4),False,w/w.sum())]
    for _ in range(26):
        q=cKDTree(S).query(X)[1]; m=np.bincount(q,w,len(S)); o=m>0; S=np.stack([np.bincount(q,w*X[:,i],len(S))[o]/m[o] for i in range(6)],-1)
    q=cKDTree(S).query(X)[1]; T_=q[t]; T_=T_[(T_[:,0]!=T_[:,1])&(T_[:,1]!=T_[:,2])&(T_[:,0]!=T_[:,2])]; T_=T_[np.unique(np.sort(T_,1),axis=0,return_index=True)[1]]; v,t=S[:,:3],T_
    k,t=np.unique(t,return_inverse=True); v,t=v[k],np.reshape(t,(-1,3))
    for _ in range(3): v=v-np.clip(evalua(f,v),-6,6)[:,None]*grad_(f,v)
    if Z:
        v,t=rayas(v,t,Z)
        for z in Z:
            v,t,_=recorta(v,t,z,f,1.4,True); m=(np.abs(z(v))[t]<.4).all(1)
            if m.any(): c=t[m]; n=len(v)+np.arange(len(c)); v=np.concatenate([v,v[c].mean(1)]); t=np.concatenate([t[~m]]+[np.stack([c[:,i],c[:,(i+1)%3],n],-1) for i in range(3)])
        for _ in range(3): v=v-np.clip(evalua(f,v),-3,3)[:,None]*grad_(f,v)
    N=grad_(f,v); c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); mal=(c*N[t[:,0]]).sum(1)<0; t[mal]=t[mal][:,::-1]; return v,N,t
class Squishy:
    """c: color · g: color de abajo (degradado) · k: cuánto se funden los bultos"""
    def __init__(s,id,c,g=None,k=16,tri=2300): s.__dict__.update(id=id,k=k,F=[],P=[dict(c=c,g=g,f=s._cuerpo,tri=tri,z=[],b=0.)],X=[],ca=None,pa=None,ex={},t0=time.time())
    def _cuerpo(s,p):
        d=np.full(len(p),999.)
        for f,k in s.F: d=u(d,f(p),k)
        return d
    def mas(s,*F,k=None): s.F+=[(f,k or s.k) for f in F]; return s                          # suma bultos al cuerpo, fundidos
    def pieza(s,color,*F,g=None,tri=None,brillo=0.,k=5): s.P.append(dict(c=color,g=g,f=junta(*F,k=k) if len(F)>1 else F[0],tri=tri,z=[],b=brillo)); return s # trozo de otro color. brillo 0..1: nacarado
    def zona(s,color,f,g=None,en=0,z=0): s.P[en]['z'].append((color,g,(lambda h:(lambda p:np.maximum(h(p),z-p[:,2])))(f if f.__code__.co_argcount-len(f.__defaults__ or ())==1 else plana(f)))); return s # pinta por delante (z>0) el cuerpo, o la pieza en=-1 (la última). f plana o volumen
    def pegatina(s,color,*P,sobre=0,g=None):
        """lunares, cuadros o rombos pequeños de borde perfecto: cada uno, una lista de puntos [x,y] alrededor. sobre: número de pieza (0 = el cuerpo, -1 = la última)"""
        for q in P:
            q=np.array(q,float); c=q.mean(0); n=len(q); T_=[(0,1+i,1+(i+1)%n) for i in range(n)]+[t for i in range(n) for j in[(i+1)%n] for t in((1+i,1+n+i,1+n+j),(1+i,1+n+j,1+j))]; s.X.append((color,g,sobre%len(s.P),np.concatenate([c[None],c+(q-c)*.55,q]),np.array(T_)))
        return s
    def cinta(s,color,*L,ancho=4.,sobre=0,g=None):
        """rayas finas de puntas redondas pegadas a la forma (red, pliegues, sonrisa): cada una, una lista de puntos [x,y]"""
        for l in L:
            l=np.array(l,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))]; D=d[-1]; e=ancho/2; t=np.unique(np.r_[0,e*.3,e,np.linspace(e,D-e,max(2,int(D/6.5)+1)),D-e*.3,D]); P=np.stack([np.interp(t,d,l[:,i]) for i in(0,1)],-1); v=np.gradient(P,t,axis=0); v/=np.maximum(np.hypot(*v.T),1e-6)[:,None]
            r=np.sqrt(np.clip(1-(np.clip(np.maximum(e-t,t-D+e),0,e*.93)/e)**2,0,1))[:,None]*e; W=np.stack([-v[:,1],v[:,0]],-1)*r; n=len(t); s.X.append((color,g,sobre%len(s.P),np.concatenate([P-W,P,P+W]),np.array([q for i in range(n-1) for k in(0,n) for q in((k+i,k+i+1,k+n+i),(k+i+1,k+n+i+1,k+n+i))])))
        return s
    def cara(s,x=100,y=100,k=1.,boca='sonrisa',ojos=(.36,.098,.128),mofletes=(.55,-.12,.13,.8),rosa=None,by=-.13):
        """x,y: entre los ojos · k: tamaño · ojos: separación, ancho, alto · mofletes: x, y, tamaño, fuerza"""
        t,m,a=BOCAS[boca]; s.ca=dict(cara=[round((x-100)/U_,4),round((100-y)/U_,4),k,1],ojos=[*ojos,0],boca=[by,m,t,a],mof=list(mofletes),**({'rosa':rosa} if rosa else {})); return s
    def panza(s,x=100,y=136,w=96,h=78): s.pa=(x,y,w/2,h/2); return s # hueco liso para una letra: se guarda su relieve (polinomio) y la figura la pega encima
    def _relieve(s):
        x,y,w,h=s.pa; a,b=[q.ravel() for q in np.meshgrid(np.linspace(0,1,9),np.linspace(-1,1,13))]; z=np.arange(100,-1,-1.); f=s.P[0]['f']
        D=evalua(f,np.stack([np.repeat(x+a*w,len(z)),np.repeat(y-b*h,len(z)),np.tile(z,len(a))],-1)).reshape(len(a),-1)<0; v=np.stack([x+a*w,y-b*h,z[D.argmax(1)]],-1)
        for _ in range(5): v[:,2]-=np.clip(evalua(f,v),-2,2)/np.maximum(grad_(f,v)[:,2],.35)
        X=np.stack([a**(2*i)*b**j for i in range(3) for j in range(4)],-1); c=np.linalg.lstsq(X,v[:,2]/U_,rcond=None)[0]; print('  panza: error %.2f'%(np.abs(X@c-v[:,2]/U_).max()*U_)); return [round(float(q),4) for q in((x-100)/U_,(100-y)/U_,w/U_,h/U_,*c)]
    def guarda(s):
        todo=lambda p:np.minimum.reduce([q['f'](p) for q in s.P]); G=[]
        for q in s.P:
            f=q['f']; c=cajon(f,(-15,-15,-90),(215,215,110)); e=(c[1]-c[0]).max(); Z=[z for *_,z in q['z']]
            v,N,t=malla_blanda(f,*c,float(np.clip(e/90,.4,1.9)),q['tri'] or int(np.clip(e*5,90,420)),Z)
            de=np.zeros(len(t),int); m=v[t].mean(1)
            for i,z in enumerate(Z): de[z(m)<0]=i+1
            for i,(co,g) in enumerate([(q['c'],q['g'])]+[(a,b) for a,b,_ in q['z']]):
                w=t[de==i]
                if len(w): k,w=np.unique(w,return_inverse=True); G.append((v[k],N[k],np.reshape(w,(-1,3)),co,g,q['b']))
        z=np.arange(100,-60,-1.); J_={}
        for co,g,k,q,t in s.X: # lo pegado: se posa sobre su pieza, un pelo por delante, y se junta por color
            f=s.P[k]['f']; h=evalua(f,np.stack([np.repeat(q[:,:1],len(z),1),np.repeat(q[:,1:],len(z),1),np.tile(z,(len(q),1))],-1).reshape(-1,3)).reshape(len(q),-1)<0; ok=h.any(1); v=np.c_[q,z[h.argmax(1)]]; t=t[ok[t].all(1)]
            if len(t):
                for _ in range(6): v[:,2]-=np.clip(evalua(f,v),-1,1)*.8
                N=grad_(f,v); t=t[(N[t][:,:,2]>.12).all(1)]; a=v[t]; m=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])[:,2]<0; t[m]=t[m][:,::-1]; J_.setdefault((co,g),[]).append((v+N*.8,N,t))
        for (co,g),L in J_.items():
            n=np.cumsum([0]+[len(a[0]) for a in L]); t=np.concatenate([a[2]+n[i] for i,a in enumerate(L)]); k,w=np.unique(t,return_inverse=True); G.append((np.concatenate([a[0] for a in L])[k],np.concatenate([a[1] for a in L])[k],np.reshape(w,(-1,3)),co,g,0.))
        v,N=np.concatenate([a[0] for a in G]),np.concatenate([a[1] for a in G]); n=np.cumsum([0]+[len(a[0]) for a in G]); t=np.concatenate([a[2]+n[i] for i,a in enumerate(G)])
        ao=sombra(todo,v,N,100.); fina=np.mean([np.clip(1+evalua(todo,v-N*h)/h,0,1) for h in(12,24,40)],0) # por dónde es fino y deja pasar la luz
        dy=188-v[:,1].max(); dy=dy if dy>2 else 0.; v=v+V(0,dy,0); s.ca['cara'][1]=round(s.ca['cara'][1]-dy/U_,4)
        if s.pa: s.ex['panza']=s._relieve(); s.ex['panza'][1]=round(s.ex['panza'][1]-dy/U_,4) # que todos se apoyen en el suelo de la caja
        M=np.stack([np.concatenate([np.full(len(a[0]),a[5]) for a in G]),0*fina,0*fina,fina],-1); w=(v-V(100,100,0))*V(1,-1,1)/U_
        P=Paquete(); P.mete('cuerpo',w,N*V(1,-1,1),t[:,::-1],np.clip(ao*.9+.1,0,1),M,col=[[len(a[0]),a[3],*([a[4]] if a[4] else [])] for a in G],**s.ca,**s.ex); os.makedirs(SAL,exist_ok=True); P.guarda(f'{SAL}/{s.id}.bin'); print(f'{s.id}: {time.time()-s.t0:.1f} s')
def de(id):
    def pon(f): HECHOS[id]=f; return f
    return pon
def estrellita(x,y,z,r,giro=0,n=5): return junta(E(x,y,z,r*.52,r*.52,r*.42),*[E(x+r*.52*np.sin(a),y-r*.52*np.cos(a),z,r*.25,r*.5,r*.30,np.degrees(a),'z') for a in np.radians(giro+np.arange(n)*360/n)],k=r*.26) # estrella gordita
def cordones(f,L,r=3,hunde=.35):
    """cordoncillos en relieve pegados a la superficie de f (gofre, red de la piña, pliegues): L = listas de puntos [x,y]"""
    T=[]
    for l in L:
        l=np.array(l,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))]; t=np.linspace(0,d[-1],max(3,int(d[-1]/9)+1)); x,y=np.interp(t,d,l[:,0]),np.interp(t,d,l[:,1]); z=np.arange(90,-61,-1.5)
        D=f(np.stack([np.tile(x[:,None],len(z)),np.tile(y[:,None],len(z)),np.tile(z,(len(x),1))],-1).reshape(-1,3)).reshape(len(x),-1)<0; ok=D.any(1); T.append(tubo([(a,b,r,c-r*hunde) for a,b,c in zip(x[ok],y[ok],z[D.argmax(1)][ok])],n=1))
    return junta(*T)
# ---------- las recetas ----------
CACAO='#7b4a3a'
@de('a')
def abeja():
    S=Squishy('a','#ffe256','#ffc23f',tri=2100).mas(E(100,112,0,76,66,62))
    for a,b in((131,145),(158,171)): S.zona(CACAO,lambda x,y,a=a,b=b:np.abs(y-(a+b)/2+(x-100)**2*.0016)-(b-a)/2,z=-99) # rayas que siguen la panza
    S.pieza('#dff4ff',par_(inflada(pon2(el(0,0,33,23),158,44,1,-38),-14,11,17)),g='#b9e0ff')                           # alas
    S.pieza(CACAO,par_(tubo([[86,56,4.6,22],[78,36,4.2,26],[66,24,4,30]])),tri=240).pieza('#ff8fb0',par_(E(64,21,31,9.5)),tri=200) # antenas
    return S.pieza('#ffc23f',par_(E(72,176,20,17,11,17)),g='#f8a838').cara(100,100,1.05)
@de('e')
def elefante():
    S=Squishy('e','#bcd2ff','#9cb6fa').mas(E(100,100,0,60,58,56),E(100,136,-2,55,44,50),par_(E(74,176,14,20,15,20)),par_(E(50,140,22,13,17,14)))
    S.mas(tubo([[100,106,17,46],[100,124,15,64],[104,140,12.5,74],[118,146,11,78],[129,136,10.5,78]]),k=9)              # trompa
    oreja=svg('M0 -4C-4 -30 -24 -44 -42 -34C-60 -24 -58 12 -44 26C-28 40 -8 28 0 10Z')
    S.pieza('#b3cbff',par_(inflada(pon2(oreja,54,82),-6,11,16)),g='#9cb6fa',tri=900).zona('#ffc9df',espejo_(pon2(oreja,49,81,.68)),g='#ffb0d0',en=-1,z=-6)
    for x in(63,74,85): S.pieza('#f3f6ff',par_(E(x,184,31-abs(x-74)*.25,5,4.4,4)),tri=80)
    S.pieza('#9cb6fa',tubo([[98,48,5,4],[95,34,5,8],[101,24,4.6,10],[109,28,3.6,10]]),tri=130)                             # flequillo
    return S.cara(100,98,1.0,'nada',ojos=(.40,.10,.13),mofletes=(.49,-.21,.12,.7))
@de('i')
def iman():
    S=Squishy('i','#ff8590','#f9608a',tri=2700).mas(tubo([[52,42,25],[45,70,26]]+[[100-57*np.cos(a),98+57*np.sin(a),27+6*np.sin(a)] for a in np.linspace(0,np.pi,9)]+[[155,70,26],[148,42,25]],n=3),k=.1)
    S.zona('#faf6ff',lambda x,y:y-60,g='#d8d0f4',z=-99).zona('#e0506f',lambda x,y:np.abs(y-61)-2.6,z=-99)
    S.pieza('#ffe066',inflada(poli([(105,14),(82,50),(97,50),(90,80),(119,41),(104,41),(117,14)]),8,10,8),g='#ffc13d',brillo=.7,tri=380) # chispa entre las puntas
    return S.cara(100,140,.98,'gato')
@de('o')
def oso():
    S=Squishy('o','#e3a466','#cc8a4e',tri=2800).mas(E(100,86,0,66,56,56),E(100,140,-2,60,46,50),par_(E(68,178,16,20,14,20)),par_(E(44,132,24,14,20,15,28,'z')))
    S.mas(par_(E(48,38,-2,23,22,15)),k=8).zona('#ffdcb5',espejo_(el(48,40,13.5,13)))
    S.zona('#ffe8cb',el(100,146,33,30)).pieza('#fff0dc',E(100,103,44,25,18.5,18),tri=260).pieza('#6a3b32',E(100,92,61,8.5,6,5),tri=110,brillo=.6)
    return S.zona('#ffdcb5',espejo_(el(68,181,10,7)),z=20).cara(100,86,1.0,'gato',by=-.24,ojos=(.40,.10,.13),mofletes=(.56,-.16,.125,.7))
@de('u')
def unicornio():
    S=Squishy('u','#fff7ff','#ead8ff').mas(E(100,100,0,66,57,56),E(100,142,-2,56,41,48),par_(E(70,178,16,18,14,18)),par_(E(46,138,24,12,18,13,24,'z')))
    S.mas(par_(E(50,50,-2,12,25,10,-26,'z')),k=6).pieza('#ffbcd8',par_(E(51,51,6,6.5,17,5,-26,'z')),tri=180)
    for c,x,y,z,r in(('#ffa8cf',80,46,24,17),('#cdb0ff',116,43,20,18),('#9be8da',139,56,12,15),('#ffa8cf',156,78,2,16),('#cdb0ff',163,104,-6,15),('#9be8da',160,128,-12,13)): S.pieza(c,E(x,y,z,r,r*.92,r*.95),tri=170) # crines
    S.pieza('#ffe38a',lambda p:tubo([[100,50,13.5,28],[100,32,10,31],[100,14,4.5,34]])(p)+1.1*np.sin(p[:,1]*.62+np.arctan2(p[:,2]-30,p[:,0]-100)),g='#ffc861',tri=420,brillo=.9)
    return S.pieza('#dcc0ff',par_(E(70,184,20,16.5,8.5,16.5)),tri=260).cara(100,106,1.05)
@de('m')
def mono():
    S=Squishy('m','#c98a63','#ab6c4a',tri=2700).mas(E(100,92,0,64,58,56),E(100,140,-2,54,44,48),par_(E(70,178,16,20,13.5,20)),par_(E(46,138,24,13,20,14,28,'z')),par_(E(34,92,-6,24,25,15)))
    S.zona('#ffe6c9',une(el(80,84,29,27),el(120,84,29,27),el(100,108,40,26)),z=10).zona('#ffe6c9',el(100,152,29,25)).zona('#ffc4b3',espejo_(corta(el(33,93,14,15.5),lambda x,y:x-38)))
    S.mas(tubo([[104,38,9,8],[110,24,7,12],[122,20,5,14]]),tubo([[96,38,8,8],[90,26,6,12],[80,24,4,14]]),k=7).pieza('#ab6c4a',tubo([[146,164,8,-24],[176,160,7.5,-22],[184,136,7,-18],[170,124,6.5,-16],[162,136,6,-15]]),tri=260)
    return S.cara(100,90,1.0,'abierta',by=-.17,ojos=(.34,.10,.13),mofletes=(.46,-.17,.115,.75))
@de('p')
def pulpo():
    S=Squishy('p','#ffaebf','#ff8dac',tri=2500).mas(E(100,82,0,70,65,60),E(100,122,0,58,30,50)); M=[]
    for x,y,z,dx in((66,152,34,-20),(100,160,46,0),(134,152,34,20),(43,140,10,-22),(157,140,10,22)):
        a,b=(x+dx*1.1 if dx else x+13,y+7); S.mas(tubo([[100+(x-100)*.7,122,19,z*.6],[x,y,17,z],[x+dx*.75,y+14,14,z+8],[a,b,11,z+15]]),k=9); M.append(E(a,b,z+23,6,6,4.5))
    return S.pieza('#ffe0e6',junta(*M),tri=420).zona('#ffd3dc',une(el(58,44,11,9,-30),el(78,31,7,6),el(45,62,6,7))).cara(100,98,1.08,'o')
@de('s')
def sandia():
    G=svg('M100 14C114 14 122 22 130 36L182 128C190 144 184 158 168 166C126 186 74 186 32 166C16 158 10 144 18 128L70 36C78 22 86 14 100 14Z'); S=Squishy('s','#ff8f98','#ff7088',tri=2700).mas(inflada(G,0,40,44),k=.1)
    borde=lambda d:(lambda x,y:148-d-(x-100)**2*.0032-y); S.zona('#fffbe6',borde(9),z=-99).zona('#98e08c',borde(0),g='#5fca80',z=-99) # la piel sigue la curva de abajo
    for x,y,r in((100,42,0),(79,68,14),(122,66,-14),(101,74,4)): S.zona('#7a3b4c',el(x,y,4.4,6.6,r))
    return S.cara(100,104,1.05,'abierta',rosa='#ff4d78')
@de('l')
def luna():
    S=Squishy('l','#ffec9c','#ffd873',tri=2700).mas(inflada(lambda x,y:-u(-el(96,102,85)(x,y),el(146,70,60)(x,y),16),0,37,42),k=.1)
    for x,y,r in((52,52,9),(124,172,10),(26,96,6),(74,34,5.5)): S.zona('#ffdf84',el(x,y,r,r*.9))
    return S.pieza('#ffbad8',estrellita(147,98,14,32,10),g='#ff9cc8',brillo=.5,tri=420).cara(67,122,.87)
@de('t')
def tortuga():
    S=Squishy('t','#aee68c','#74c772',tri=2000).mas(E(58,102,30,49,44,42),E(116,142,2,56,28,44),E(82,126,16,30,28,30),E(82,171,24,21,17,21),E(150,170,16,21,18,21),tubo([[158,146,14],[181,151,10],[191,158,7]]))
    hexa=lambda x,y,r,kx=1,g=0:(lambda X,Y,q=poli([(np.cos(a)*(r-5),np.sin(a)*(r-5)) for a in np.radians(g+np.arange(6)*60)]):q((X-x)/kx,Y-y)-5) # placas redondeadas
    S.pieza('#eda766',corte(E(122,104,-4,64,66,56),lambda p:p[:,1]-140,8),g='#d98a52',tri=1100)
    for q in(hexa(134,82,21),hexa(171,100,17,.62,30),hexa(158,54,13,.9,20),hexa(98,58,17,.95,0),hexa(146,122,15,1.2,0),hexa(107,112,13)): S.zona('#ffd08e',q,en=-1,z=-10)
    return S.pieza('#ffe9bd',tubo([[122+61*np.cos(a),138,9.5,-4+52*np.sin(a)] for a in np.linspace(-.6,np.pi+.6,13)]),g='#f8cf92',tri=480).cara(59,102,.86,mofletes=(.44,-.15,.11,.8),ojos=(.34,.10,.13))
@de('d')
def delfin():
    S=Squishy('d','#93dafa','#58b2ee',tri=2900).mas(tubo([[72,112,50,6],[98,113,49,4],[130,101,39,-4],[155,77,24,-10],[165,52,13,-14]]))
    S.mas(tubo([[70,128,26,34],[48,141,18,52],[30,147,14,58]]),k=12).mas(inflada(pon2(svg('M0 16C-12 4 -36 6 -42 -12C-26 -22 -8 -16 0 -6C8 -16 26 -22 42 -12C36 6 12 4 0 16Z'),163,36,.86,24),-14,12,14),inflada(pon2(svg('M-22 16C-16 -8 -4 -26 22 -32C15 -14 17 2 24 16Z'),106,64),0,13,15),k=8)
    S.mas(E(122,160,30,25,11.5,15,38,'z'),k=8).zona('#f6fcff',svg('M4 148C24 150 44 150 62 143C76 138 92 144 108 162C116 172 120 190 120 200H4Z'),g='#dcecfb')
    S.cinta('#2f2a5c',curva('M21 149C40 152 62 148 74 132')[0],ancho=4.4) # la sonrisa de siempre de los delfines
    return S.cara(83,100,.95,'nada',ojos=(.36,.10,.13),mofletes=(.52,-.18,.12,.8))
@de('n')
def nube():
    S=Squishy('n','#f5f8ff','#bdd8ff',k=9,tri=2700).mas(E(100,112,0,64,45,48),E(48,118,0,37,33,36),E(153,120,0,36,31,36),E(72,76,-2,36,35,36),E(121,64,-2,43,42,42),E(80,132,8,34,26,36),E(122,134,8,34,25,36))
    for x,y in((58,172),(100,179),(142,172)): S.pieza('#9ad6ff',tubo([[x,y-16,2],[x,y-7,6],[x,y+1,10]],10),g='#6db9fb',brillo=.6,tri=170)
    return S.cara(100,108,1.08)
@de('f')
def foca():
    S=Squishy('f','#f6f8ff','#c4d3f5',tri=2900).mas(E(98,116,0,78,62,58),tubo([[138,112,38,-24],[164,76,19,-28],[169,58,12,-28]]))
    S.mas(E(152,45,-28,18,11,10,32,'z'),E(182,49,-28,17,11,10,-52,'z'),par_(E(29,160,26,25,12,18,-26,'z'),98),k=8).mas(par_(E(85,125,52,18,14,13),98),k=9)
    S.pieza('#54486b',E(98,113,64,9.5,6.8,5),tri=130,brillo=.7).zona('#c3cfee',espejo(espejo_(el(70,72,7,5,-20)),99),en=0)
    return S.cara(98,104,1.06,'gato',by=-.265,ojos=(.38,.112,.146),mofletes=(.60,-.17,.125,.8))
@de('r')
def rana():
    B=par_(E(66,164,42,12,21,13,14,'z')); S=Squishy('r','#ade982','#62c76c',tri=3300).mas(E(100,102,0,72,48,54),E(100,142,-2,60,42,48),par_(E(60,58,8,27,27,26)),par_(E(40,154,4,26,24,30)))
    S.mas(par_(E(50,182,26,25,9.5,19)),k=8).zona('#f3ffd2',lambda p:np.maximum(el(100,152,38,30)(p[:,0],p[:,1]),3-B(p))).mas(B,k=5)
    S.cara(100,57,1.0,ojos=(.445,.125,.155),mofletes=(.58,-.52,.135,.8),by=-.44); S.ca['boca'][1]=.17; return S
@de('c')
def conejo():
    S=Squishy('c','#eadcff','#c9affc',tri=2600).mas(E(100,106,0,63,50,54),E(100,150,-2,52,36,46),par_(E(72,180,18,20,11.5,20)),par_(E(50,146,24,12,17,13,26,'z')))
    S.mas(E(74,46,-2,17,38,13,-9,'z'),k=10).mas(tubo([[122,66,14,-2],[132,36,16,0],[150,26,16,6],[165,42,15,12],[167,58,12,14]],aplasta=.8),k=10)
    S.zona('#ffc4dc',une(el(74,44,8.5,27,-9),trazo('M130 47C134 32 145 27 153 32C160 37 161 45 162 55',12)),z=2).zona('#fffaff',el(100,156,28,23)).pieza('#fffaff',E(160,162,-18,15,14,14),g='#eadcff',tri=170)
    S.pieza('#fffaff',par_(E(91,122,45,13,10,11)),tri=260).pieza('#ff8db4',E(100,113,57,6.5,5,4),tri=110,brillo=.5)
    return S.cara(100,104,1.02,'gato',by=-.21)
@de('b')
def ballena():
    S=Squishy('b','#84b4ff','#5b8cf5',tri=2700).mas(E(94,120,0,79,62,60),tubo([[140,118,40,-20],[170,88,18,-26],[175,74,12,-26]]))
    S.mas(inflada(pon2(svg('M0 16C-12 4 -36 6 -42 -12C-26 -22 -8 -16 0 -6C8 -16 26 -22 42 -12C36 6 12 4 0 16Z'),169,61,.72,12),-26,12,14),par_(E(22,152,24,21,12,16,-34,'z'),94),k=8)
    S.zona('#f1f9ff',lambda x,y:138+(x-94)**2*.0036-y,g='#cfe2fb').cinta('#b4cff7',*[[[94+c,150+c*c*.0036],[94+c*.92,163],[94+c*.74,174]] for c in(-33,-11,11,33)],ancho=4.6)
    S.pieza('#b9efff',par_(tubo([[84,62,8,6],[81,42,8,8],[67,26,9,10],[51,30,9,12],[46,43,7,12]]),84),g='#7fd2fb',brillo=.6,tri=620)
    S.cara(94,108,1.1); S.ca['boca'][1]=.12; return S
@de('g')
def gato():
    S=Squishy('g','#fff6e6','#ffe3c6',tri=2700).mas(E(100,92,0,68,52,56),E(100,144,-2,50,40,44),par_(E(64,172,10,21,18,26)))
    S.mas(par_(pincho(64,56,44,50,-20,-2,punta=.2)),k=10).mas(par_(E(84,168,40,12,19,14)),k=5).mas(tubo([[140,170,12,-20],[172,166,12,-22],[185,142,11,-20],[176,120,11,-18]]),k=8)
    S.zona('#ffbd78',une(el(148,44,38,38,30),el(180,122,22,14)),g='#ffa862',z=-60).zona('#bd8c70',el(48,40,34,34,-30),z=-60).zona('#ffc4d6',espejo_(pon2(svg('M-10 12C-8 -2 -4 -12 0 -16C4 -12 8 -2 10 12Z'),57,42,1,-20)),z=3)
    S.pieza('#ff8db4',tubo([[50,119,6,-6],[53,124,6.5,20],[74,133,7,41],[100,136,7.5,49],[126,133,7,41],[147,124,6.5,20],[150,119,6,-6]]),tri=300).pieza('#ffd968',E(100,144,55,11,11,9),g='#ffb93d',brillo=.8,tri=170).pieza('#ff8db4',E(100,103,56,6,4.6,4),tri=110,brillo=.5)
    return S.cara(100,94,1.04,'gato',by=-.20)
@de('h')
def helado():
    S=Squishy('h','#ffbcd6','#ff8fbb',tri=2100).mas(E(100,76,0,62,53,54),E(50,106,8,15,17,18),E(74,114,34,16,18,16),E(102,108,42,16,14,14),E(128,115,34,15,18,16),E(151,105,8,14,15,18))
    G=svg('M46 100C60 92 140 92 154 100C160 108 156 118 151 126L113 182C106 192 94 192 87 182L49 126C44 118 40 108 46 100Z'); C=inflada(G,0,40,40); y=np.arange(104.,190,4); L=[np.stack([x,y],-1)[G(x,y)<-3] for a in(58,86,114) for x in(a+(y-100)*.68,200-a-(y-100)*.68)]
    S.pieza('#eda961',C,g='#d98b49',tri=420).pieza('#ffd492',cordones(C,[l for l in L if len(l)>2],3.6,.3),g='#f3b56e',tri=900) # gofre en relieve
    S.pieza('#ff5d72',E(92,18,10,13,12.5,13),brillo=.8,tri=160).pieza('#f7bf78',tubo([[134,50,10,-4],[156,14,10,-6]]),g='#eda961',tri=200).cinta('#d98b49',*[[[x-11,y-13],[x,y-4],[x+11,y+1]] for x,y in((138,49),(145,37),(152,25))],ancho=3.6,sobre=-1)
    for c,q in(('#fff3a8',((66,48,30),(118,40,-40),(146,72,80))),('#8fe6da',((90,38,-20),(134,56,30),(52,74,70))),('#ffffff',((76,60,-60),(106,50,20)))): S.cinta(c,*[[[x-7*np.cos(np.radians(a)),y-7*np.sin(np.radians(a))],[x+7*np.cos(np.radians(a)),y+7*np.sin(np.radians(a))]] for x,y,a in q],ancho=6)
    return S.cara(100,86,.96,'abierta')
@de('j')
def jirafa():
    S=Squishy('j','#ffe08a','#ffc558',tri=2450).mas(E(100,66,2,51,38,44),tubo([[100,84,27,0],[100,120,25,-4],[100,140,32,-4]]),E(100,160,-4,46,28,40),par_(E(74,180,18,17,11,19)))
    S.mas(par_(E(38,58,-4,21,11,10,20,'z')),k=8).mas(par_(tubo([[82,36,7,6],[77,20,6.5,8]])),k=6).pieza('#b8764a',par_(E(76,15,8,10,9,10)),tri=220)
    S.zona('#eda050',une(el(70,38,11,8,-30),el(128,36,12,8,20),el(100,31,9,5),el(86,118,9,11),el(114,128,10,9),el(94,142,10,8),el(68,154,10,11),el(130,154,11,12),el(102,170,12,9)),z=-10)
    S.zona('#ffc4b3',espejo_(el(37,58,12,5.5,20)),z=0).pieza('#fff0d2',E(100,88,30,35,20,26),tri=420).zona('#c98a5c',espejo_(el(88,80,3.4,2.6)),en=-1).pieza('#b8764a',par_(E(74,185,20,17.5,7.5,17)),tri=240)
    return S.cara(100,64,.90,by=-.30,mofletes=(.50,-.11,.12,.8))
@de('nn')
def pina():
    S=Squishy('nn','#ffdf66','#ffb43c',tri=2050).mas(E(100,128,0,55,60,53),E(100,140,0,54,48,52)); L=[]; y=np.linspace(70,187,80); w=55*np.sqrt(np.clip(1-((y-131)/59.5)**2,0,1))
    for s in(1,-1):
        for c in np.arange(-3,3.1,.6): # la red: hélices cruzadas, con la cara lisa
            t=s*(y-131)*.021+c; x=100+w*np.sin(t); ve=(np.abs(t)<1.35)&(w>8)&(el(100,121,50,29)(x,y)>2)
            for g in np.split(np.arange(80),np.where(np.diff(ve.astype(int)))[0]+1):
                if len(g)>4 and ve[g[0]]: L.append(np.stack([x[g],y[g]],-1))
    S.cinta('#f7a13c',*L,ancho=4)
    S.pieza('#8fdf7c',*[pincho(100+dx,78,w,h,r,z,i,punta=.14) for dx,w,h,r,z,i in((0,40,70,0,-4,0),(-9,36,62,-27,-2,0),(9,36,62,27,-2,0),(-15,32,52,-58,0,0),(15,32,52,58,0,0),(-8,30,42,-15,18,14),(9,30,40,17,18,14))],g='#4fbb6c',tri=1000,k=4)
    return S.cara(100,121,.97)
@de('v')
def vaca():
    S=Squishy('v','#ffe6ee','#ffc3d6',tri=2150).mas(E(100,94,0,64,52,55),E(100,146,-2,55,40,46),par_(E(48,142,24,13,18,14,26,'z')),par_(E(72,176,18,20,15,20)))
    S.mas(par_(E(28,78,-6,23,13,10,18,'z')),k=8).zona('#ff9dbf',une(el(140,66,30,30,30),el(40,120,16,20),el(134,160,20,14,-20),el(62,150,13,12)),g='#ff86b0',z=-20).zona('#ffb4cc',espejo_(el(27,79,14,6.5,18)),z=-4)
    S.pieza('#fff2d8',par_(tubo([[66,50,9.5,0],[57,36,8,0],[60,22,5,2]])),g='#ffdca8',tri=300).pieza('#ffb3cb',E(100,116,38,37,21,26),tri=460).zona('#e0668f',espejo_(el(84,108,4.6,3.6)),en=-1)
    S.pieza('#ff5f7c',lambda p:junta(E(94,34,24,11,11,10),E(106,34,24,11,11,10),E(100,43,26,9,11,9),k=6)(p),g='#f0476c',brillo=.5,tri=240).pieza('#7fd67c',*[E(100+9*np.sin(a),24-5*np.cos(a),24,4.5,8,5,np.degrees(a),'z') for a in(-1.2,0,1.2)],tri=170)
    S.pieza('#d982a2',par_(E(72,185,20,20,7.5,18)),tri=240); return S.cara(100,92,1.02,by=-.29,mofletes=(.55,-.16,.12,.8))
@de('q')
def queso():
    R=rot('x',-26); C=V(100,104,0); pl=poli([(-68,28),(62,40),(58,-54)]); L=lambda p:(p-C)@R; H=47
    def cuna(p): q=L(p); a,b=pl(q[:,0],q[:,2])+2,np.abs(q[:,1])-H+22; return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-22 # cuña de cojín, vista un poco desde arriba
    Z=np.arange(90,-90,-1.); ho=[(x,y,Z[np.argmax(cuna(np.stack([0*Z+x,0*Z+y,Z],-1))<0)]+s,r) for x,y,r,s in((150,68,16,4),(102,65,12,3),(58,81,9,2),(40,153,11,4),(160,155,12,4))]; f=cuna
    for a in ho: f=menos(f,E(*a),8)
    S=Squishy('q','#ffdc5e','#ffb93e',tri=2500).mas(f,k=.1).zona('#fff09c',lambda p:L(p)[:,1]+H-7,z=-99)
    return S.zona('#f7a838',lambda p:np.minimum.reduce([E(x,y,z,r+1.6)(p) for x,y,z,r in ho]),z=-99).cara(98,118,1.0)
@de('z')
def zorro():
    S=Squishy('z','#ffab66','#f98a49',tri=2350).mas(E(100,94,0,62,48,54),par_(E(52,110,6,29,19,24,24,'z')),E(100,148,-2,50,38,44),par_(E(74,178,18,19,13,20)),par_(E(82,160,34,11,18,12)))
    S.mas(par_(pincho(64,60,46,56,-19,-2,punta=.18)),k=10).zona('#8a5140',lambda x,y:y-32-np.abs(x-100)*.06,z=-60).zona('#fff0e0',espejo_(pon2(svg('M-10 14C-8 -2 -4 -12 0 -16C4 -12 8 -2 10 14Z'),57,49,1,-19)),z=3)
    S.zona('#fff8ee',une(espejo_(svg('M20 104C40 90 84 98 100 118V146C70 146 30 140 20 104Z')),el(100,156,27,26)))
    S.pieza('#ffab66',tubo([[136,172,14,-24],[166,164,20,-26],[180,136,18,-24],[176,108,8,-20],[172,98,3,-18]]),g='#f98a49',tri=420).zona('#fff8ee',lambda x,y:y-132+4*np.sin(x*.5),en=-1,z=-99)
    S.pieza('#fff8ee',E(100,116,48,16,11,14),tri=170).pieza('#5a3540',E(100,109,61,8,6,5),tri=110,brillo=.6).pieza('#8a5140',par_(E(74,184,20,19.5,8,18)),tri=200)
    return S.cara(100,96,1.0,'gato',by=-.27,mofletes=(.55,-.19,.12,.75))
@de('y')
def yoyo():
    n=V(-.56,-.06,.82); n/=np.linalg.norm(n); C=V(106,126,0); A,B=C+n*31,C-n*31
    def disco(c,r,h,b=16): return lambda p:(lambda q,a:(lambda d,e:np.hypot(np.maximum(d,0),np.maximum(e,0))+np.minimum(np.maximum(d,e),0)-b)(np.sqrt(np.maximum((q*q).sum(1)-a*a,0))-r+b,np.abs(a)-h+b+((q*q).sum(1)-a*a)*.0016))(p-c,(p-c)@n) # rueda gordita de canto redondo
    S=Squishy('y','#c3a8ff','#9d83fa',tri=1700).mas(disco(A,62,21),k=.1).zona('#ffe680',lambda x,y:np.abs(np.hypot((x-A[0]+9)/.83,y-A[1]-1)-52)-4.4,g='#ffcf52',z=10)
    S.pieza('#8debdc',disco(B,62,21),g='#56cfc4',tri=800).pieza('#ff8fbf',disco(C,50,12,8),tri=300) # el hilo enrollado, entre las dos ruedas
    return S.pieza('#ff8fbf',tubo([[108,86,6,0],[113,56,6,0],[110,38,6,0]]),aro(108,23,0,11.5,5.8),g='#ff7ab2',tri=560).cara(A[0]-7,122,.84,'abierta',mofletes=(.46,-.17,.105,.8),ojos=(.32,.105,.135))
@de('k')
def koala():
    S=Squishy('k','#d3d2fa','#aeb0f0',tri=3400).mas(E(100,96,0,61,50,54),E(100,148,-2,53,38,46),par_(E(72,178,18,20,13,20)),par_(E(48,146,24,13,18,14,28,'z')))
    S.mas(par_(E(39,58,-4,31,30,20)),k=8).zona('#ffd3e2',espejo_(el(41,61,18.5,18))).zona('#fbfaff',el(100,158,29,23))
    return S.pieza('#6a5a86',E(100,98,52,12.5,16.5,10),g='#514370',tri=200,brillo=.6).cara(100,90,1.0,by=-.32,ojos=(.38,.10,.13),mofletes=(.54,-.18,.125,.8))
@de('x')
def taxi():
    G=svg('M10 128C10 108 22 99 46 95L60 62C67 46 78 38 96 38H116C136 38 148 46 156 62L170 94C184 98 190 108 190 126V138C190 156 180 164 164 164H36C20 164 10 156 10 140Z')
    S=Squishy('x','#ffe158','#ffbe3c',tri=2300).mas(inflada(G,0,48,44),k=.1)
    V1=svg('M70 81L79 60C81 54 86 51 92 51H98C101 51 103 53 103 56V78C103 82 101 84 98 84H74C70 84 69 83 70 81Z'); V2=svg('M112 56C112 53 114 51 117 51H122C132 51 138 55 142 62L151 78C153 82 151 84 147 84H117C114 84 112 82 112 79Z')
    S.zona('#d3f4ff',une(V1,V2),g='#93d8fb').pegatina('#5a4b7c',*[[(x+a*(1 if b else .6),y+c*(1 if d else .6)) for a,c,b,d in((-4.7,-4.7,1,0),(-4.7,-4.7,0,1),(4.7,-4.7,0,1),(4.7,-4.7,1,0),(4.7,4.7,1,0),(4.7,4.7,0,1),(-4.7,4.7,0,1),(-4.7,4.7,1,0))] for i in range(12) for j in(0,1) if(i+j)%2 for x,y in[(51+9.8*i,92+9.8*j)]])
    S.pieza('#5f5080',par_(E(52,166,28,22,22,18)),tri=640).zona('#f2efff',espejo_(el(52,166,10.5,10.5)),en=-1)
    S.pieza('#fff7d6',inflada(svg('M86 34L89 22C90 18 92 16 96 16H116C120 16 122 18 123 22L126 34C127 40 124 42 120 42H92C88 42 85 40 86 34Z'),0,15,11),g='#ffe08a',brillo=.6,tri=240)
    return S.pieza('#fffbe0',E(17,122,18,9,12,12),tri=130,brillo=.7).pieza('#ff8a8a',E(185,122,18,8,11,12),tri=130,brillo=.7).cara(100,126,.88,mofletes=(.52,-.12,.12,.8))
@de('w')
def sandwich():
    G=svg('M30 74C14 66 14 38 42 34C60 30 104 30 122 34C150 38 150 66 134 74C138 100 138 140 134 168C133 176 128 180 120 180H44C36 180 31 176 30 168C26 140 26 100 30 74Z')
    P=lambda dx,dy,m=0,w=0,n=15:(lambda X,Y:G(X-dx,Y-dy)-m-w*np.sin(np.arctan2(Y-dy-112,X-dx-82)*n))
    S=Squishy('w','#f0b36c','#dd9350',tri=1500).mas(inflada(P(0,0),32,20,18),k=.1).zona('#fff4d6',P(0,0,-9),g='#ffe7b8')
    S.pieza('#a6e67f',inflada(P(12,-3,6,3.6,18),8,10,10),g='#77cc66',tri=1100).pieza('#ffd65e',inflada(P(21,-6,1),-6,8,8),g='#ffbf45',tri=280).pieza('#ff9fb4',inflada(P(29,-9,1,2,11),-18,8,8),tri=340)
    return S.pieza('#f0b36c',inflada(P(42,-14),-39,18,16),g='#dd9350',tri=460).cara(82,112,.92,'abierta',mofletes=(.50,-.13,.12,.8))
# ---------- los mochis: bichitos sin nombre para el juego de buscar letras (la letra va en la panza) ----------
# Los colores van por su papel (piel, tripa, adorno; con un 2, el de abajo): las tintas están en J.mochis (js/datos.js)
def mochi(i,cuerpo,**o): return Squishy(f'mochi{i}','piel','piel2',tri=2300,**o).mas(cuerpo).zona('tripa',lambda x,y:((np.abs(x-100)/58)**2.8+(np.abs(y-136)/44)**2.8)**(1/2.8)*44-44,g='tripa2').panza()
@de('mochi1')
def gotita(): # gota con rulito
    S=mochi(1,mole(100,122,0,80,64,58,2.4,.10)).mas(tubo([[100,84,42,0],[99,58,27,2],[102,39,16,4],[114,23,11.5,6],[128,22,9.5,8],[132,33,8.5,9]]),k=14)
    return S.mas(par_(E(66,182,18,21,8,18)),par_(E(20,130,14,11,14,12)),k=8).cara(100,71,.88,'o')
@de('mochi2')
def bolita_(): # bolita con dos antenitas
    S=mochi(2,mole(100,117,0,83,71,60,2.3,.04)).mas(par_(tubo([[76,58,9,0],[70,40,6.5,2],[65,29,6,4]])),k=8).pieza('adorno',par_(E(62,24,5,13,12.5,12)),g='adorno2',brillo=.35,tri=260)
    return S.mas(par_(E(64,183,18,21,7.5,18)),k=8).cara(100,73,.88,'gato')
@de('mochi3')
def almohadita(): # almohadita con una bolita de color en cada esquina (del color de la piel parecería un oso)
    S=mochi(3,mole(100,115,0,79,70,56,3.4)).mas(par_(E(39,60,0,14,14,16,45,'z')),par_(E(38,165,0,14,14,16,45,'z')),k=12)
    return S.pieza('adorno',par_(E(27,49,2,13.5)),par_(E(26,172,4,13.5)),g='adorno2',tri=640).cara(100,71,.88)
@de('mochi4')
def flancito(): # flancito con brotecito
    S=mochi(4,mole(100,119,0,77,69,58,3.1,.15)).pieza('adorno',tubo([[100,56,6.5,0],[100,42,5.5,2],[101,34,5.5,3]]),E(79,27,4,20,12,9,20,'z'),E(122,24,4,21,12.5,9,-26,'z'),g='adorno2',tri=420)
    return S.cara(100,75,.88,'abierta')
@de('mochi5')
def monstruito(): # monstruito con un cuernito gordo de rayas
    S=mochi(5,mole(100,118,0,79,70,60,2.5,.12)).pieza('adorno',tubo([[100,58,20,3],[100,45,15.5,4],[101,31,10,6],[102,21,6.5,7]]),g='adorno2',tri=300).zona('tripa',lambda x,y:np.abs(np.abs(y-38+(x-100)**2*.012)-7)-2.6,g='tripa2',en=-1,z=-99)
    return S.mas(par_(tubo([[30,118,13,10],[15,102,11.5,14],[14,93,10,16]])),k=8).mas(par_(E(66,183,18,20,7.5,18)),k=8).cara(100,74,.88,'gato')
if __name__=='__main__':
    for i in [a for a in sys.argv[1:] if a!='-v'] or HECHOS: HECHOS[i]().guarda()
