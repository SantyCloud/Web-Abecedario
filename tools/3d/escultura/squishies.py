"""Los squishies: un muñequito de espuma por letra (J.squishies en js/datos.js). Cada uno es una receta corta, aquí abajo.
   python squishies.py a e i        esculpe esos y deja ../../../3d/squishies/<id>.bin      (sin ids: todos; receta explicada en LEEME.md)
Medidas del dibujo: caja 200x200, x a la derecha, y hacia ABAJO, centro (100,100), el muñeco ocupa de 10 a 190; z viene hacia quien mira
(de -60 a 75). Se usan las formas de dino_base.py: E, tubo, inflada, pincho, aro, junta, menos… (volúmenes) y el, svg, trazo, estrella, flor, espejo… (planas)."""
import sys; from dino_base import *
SAL=AQUI+'/../../../3d/squishies'; U_=90. # unidades del dibujo que mide 1 del modelo
BOCAS={'sonrisa':(0,.10,0),'gato':(1,.105,0),'o':(2,.10,0),'abierta':(0,.12,1),'nada':(0,0,0)}; HECHOS={}
par_=lambda f,eje=100:junta(f,lambda p:f(p*V(-1,1,1)+V(2*eje,0,0))) # el mismo volumen a los dos lados
espejo_=lambda g:une(g,espejo(g)) # la misma forma plana a los dos lados
def plana(g): return lambda p:g(p[:,0],p[:,1]) # forma plana g(x,y) como zona de color que atraviesa todo
class Squishy:
    """c: color · g: color de abajo (degradado) · k: cuánto se funden los bultos"""
    def __init__(s,id,c,g=None,k=16,tri=2300): s.__dict__.update(id=id,k=k,F=[],P=[dict(c=c,g=g,f=s._cuerpo,tri=tri,z=[],b=0.)],ca=None,ex={},t0=time.time())
    def _cuerpo(s,p):
        d=np.full(len(p),999.)
        for f,k in s.F: d=u(d,f(p),k)
        return d
    def mas(s,*F,k=None): s.F+=[(f,k or s.k) for f in F]; return s                          # suma bultos al cuerpo, fundidos
    def pieza(s,color,*F,g=None,tri=None,brillo=0.,k=5): s.P.append(dict(c=color,g=g,f=junta(*F,k=k) if len(F)>1 else F[0],tri=tri,z=[],b=brillo)); return s # trozo de otro color. brillo 0..1: nacarado
    def zona(s,color,f,g=None,en=0,z=0): s.P[en]['z'].append((color,g,(lambda h:(lambda p:np.maximum(h(p),z-p[:,2])))(f if f.__code__.co_argcount-len(f.__defaults__ or ())==1 else plana(f)))); return s # pinta por delante (z>0) el cuerpo, o la pieza en=-1 (la última). f plana o volumen
    def cara(s,x=100,y=100,k=1.,boca='sonrisa',ojos=(.36,.098,.128),mofletes=(.55,-.12,.13,.8),rosa=None,by=-.13):
        """x,y: entre los ojos · k: tamaño · ojos: separación, ancho, alto · mofletes: x, y, tamaño, fuerza"""
        t,m,a=BOCAS[boca]; s.ca=dict(cara=[round((x-100)/U_,4),round((100-y)/U_,4),k,1],ojos=[*ojos,0],boca=[by,m,t,a],mof=list(mofletes),**({'rosa':rosa} if rosa else {})); return s
    def guarda(s):
        todo=lambda p:np.minimum.reduce([q['f'](p) for q in s.P]); G=[]
        for q in s.P:
            f=q['f']; c=cajon(f,(-15,-15,-90),(215,215,110)); e=(c[1]-c[0]).max(); Z=[z for *_,z in q['z']]
            v,N,t=malla_(f,*c,float(np.clip(e/52,.6,2.6)),q['tri'],zonas=Z)
            de=np.zeros(len(t),int); m=v[t].mean(1)
            for i,z in enumerate(Z): de[z(m)<0]=i+1
            for i,(co,g) in enumerate([(q['c'],q['g'])]+[(a,b) for a,b,_ in q['z']]):
                w=t[de==i]
                if len(w): k,w=np.unique(w,return_inverse=True); G.append((v[k],N[k],np.reshape(w,(-1,3)),co,g,q['b']))
        v,N=np.concatenate([a[0] for a in G]),np.concatenate([a[1] for a in G]); n=np.cumsum([0]+[len(a[0]) for a in G]); t=np.concatenate([a[2]+n[i] for i,a in enumerate(G)])
        ao=sombra(todo,v,N,100.); fina=np.mean([np.clip(1+evalua(todo,v-N*h)/h,0,1) for h in(12,24,40)],0) # por dónde es fino y deja pasar la luz
        M=np.stack([np.concatenate([np.full(len(a[0]),a[5]) for a in G]),0*fina,0*fina,fina],-1); w=(v-V(100,100,0))*V(1,-1,1)/U_
        P=Paquete(); P.mete('cuerpo',w,N*V(1,-1,1),t[:,::-1],np.clip(ao*.9+.1,0,1),M,col=[[len(a[0]),a[3],*([a[4]] if a[4] else [])] for a in G],**s.ca,**s.ex); os.makedirs(SAL,exist_ok=True); P.guarda(f'{SAL}/{s.id}.bin'); print(f'{s.id}: {time.time()-s.t0:.1f} s')
def de(id):
    def pon(f): HECHOS[id]=f; return f
    return pon
# ---------- las recetas ----------
CACAO='#7b4a3a'
@de('a')
def abeja():
    S=Squishy('a','#ffd84f','#ffb93a').mas(E(100,112,0,76,66,62))
    for a,b in((131,145),(158,171)): S.zona(CACAO,lambda x,y,a=a,b=b:np.abs(y-(a+b)/2+(x-100)**2*.0016)-(b-a)/2,z=-99)  # rayas que siguen la panza
    S.pieza('#d9f1ff',par_(inflada(pon2(el(0,0,33,23),158,44,1,-38),-14,11,17)),g='#b5dcff')                                   # alas
    S.pieza(CACAO,par_(tubo([[86,56,4.6,22],[78,36,4.2,26],[66,24,4,30]])),tri=260).pieza('#ff8fb0',par_(E(64,21,31,9.5)),tri=260) # antenas
    S.pieza('#ffc23f',par_(E(72,176,20,17,11,17)),g='#f59f2e')
    return S.cara(100,98,1.0,'sonrisa')
@de('e')
def elefante():
    S=Squishy('e','#b4ccff','#8fadf5').mas(E(100,100,0,62,58,56),E(100,136,-2,56,44,50),par_(E(74,176,14,20,15,20)),par_(E(50,140,22,13,17,14)))
    S.mas(tubo([[100,104,17,46],[100,122,15,64],[104,138,12.5,74],[118,144,11,78],[129,134,10.5,78]]),k=9)                      # trompa
    oreja=lambda k:inflada(pon2(svg('M0 -6C-6 -34 -34 -50 -58 -36C-80 -22 -78 18 -58 32C-36 46 -8 30 0 10Z'),52,84,k),-6,11,18)
    S.pieza('#a8c2fd',par_(oreja(1)),g='#8fadf5',tri=900).zona('#ffc4dc',espejo_(pon2(svg('M0 -6C-6 -34 -34 -50 -58 -36C-80 -22 -78 18 -58 32C-36 46 -8 30 0 10Z'),44,83,.66)),g='#ffa5cb',en=-1,z=-6)
    for x in(63,74,85): S.pieza('#eef3ff',par_(E(x,184,31-abs(x-74)*.25,5,4.4,4)),tri=90)
    S.pieza('#8fadf5',tubo([[92,46,4.4,6],[90,32,4,8],[80,24,3.4,9]]),tubo([[106,46,4.4,6],[109,31,4,8],[119,25,3.4,9]]),tri=220)
    return S.cara(100,96,1.0,'nada',ojos=(.40,.095,.125),mofletes=(.50,-.20,.12,.75))
@de('i')
def iman():
    U=tubo([[38,40,24],[38,96,26],[50,136,32],[100,152,38],[150,136,32],[162,96,26],[162,40,24]],aplasta=1.05); S=Squishy('i','#ff7a86','#f4517a').mas(U,k=.1)
    S.zona('#f4f0ff',lambda x,y:y-58,g='#cfc6ee',z=-99)
    return S.cara(100,140,.92,'gato')
@de('o')
def oso():
    S=Squishy('o','#d9995c','#bd7741').mas(E(100,86,0,66,56,56),E(100,140,-2,60,46,50),par_(E(68,178,16,20,14,20)),par_(E(44,132,24,14,20,15,28,'z')))
    S.mas(par_(E(48,38,-2,23,22,15)),k=8); S.pieza('#ffd9ae',par_(E(48,39,9,13.5,13,7)),tri=300)
    S.zona('#ffe3bf',el(100,146,33,30)); S.pieza('#ffe9cf',E(100,103,44,25,18.5,18)).pieza('#6a3b32',E(100,92,61,8.5,6,5),tri=160,brillo=.6)
    S.pieza('#ffd9ae',par_(E(68,180,33,10,8,4)),tri=200)
    return S.cara(100,86,1.0,'gato',by=-.24,ojos=(.40,.095,.125),mofletes=(.56,-.16,.125,.75))
@de('u')
def unicornio():
    S=Squishy('u','#fff4fb','#e9d3ff').mas(E(100,98,0,64,56,56),E(100,140,-2,56,42,48),par_(E(70,177,16,18,15,18)),par_(E(47,138,24,12,18,13,24,'z')))
    S.mas(par_(pincho(62,58,26,34,-22,0,0,.3)),k=8); S.pieza('#ffb3d4',par_(pincho(62,55,13,22,-22,9,0,.3)),tri=220)
    for c,x,y,r,z in(('#ff9cc8',84,42,17,16),('#c4a5ff',112,40,18,18),('#8fe3d4',136,54,16,12),('#ff9cc8',152,76,15,4),('#c4a5ff',160,102,15,-4),('#8fe3d4',160,128,13,-10),('#ffd37a',62,52,12,14)): S.pieza(c,E(x,y,z,r,r*.92,r*.95),tri=260)
    S.pieza('#ffd25e',lambda p:tubo([[100,40,14,26],[100,22,9.5,30],[100,2,3.2,34]])(p)+1.3*np.sin((p[:,1]*.75+np.arctan2(p[:,2]-30,p[:,0]-100)*1)),g='#ffb648',tri=700,brillo=.9)
    S.pieza('#d9b8ff',par_(E(70,184,20,16.5,8.5,16.5)),tri=360)
    return S.cara(100,102,1.0,'sonrisa')
@de('m')
def mono():
    S=Squishy('m','#b9764f','#965638').mas(E(100,92,0,64,58,56),E(100,140,-2,54,44,48),par_(E(70,178,16,20,13.5,20)),par_(E(46,138,24,13,20,14,28,'z')),par_(E(34,92,-6,24,25,15)))
    S.zona('#ffe0bd',une(el(80,84,29,27),el(120,84,29,27),el(100,108,40,26)),z=10); S.zona('#ffe0bd',el(100,152,29,25))
    S.pieza('#ffb9a6',par_(E(32,93,6,14,15.5,7)),tri=320).mas(tubo([[104,38,9,8],[110,24,7,12],[122,20,5,14]]),tubo([[96,38,8,8],[90,26,6,12],[80,24,4,14]]),k=7)
    S.pieza('#965638',tubo([[146,164,8,-24],[176,160,7.5,-22],[184,136,7,-18],[170,124,6.5,-16],[162,136,6,-15]]),tri=420)
    return S.cara(100,88,1.0,'abierta',by=-.17,ojos=(.34,.095,.125),mofletes=(.46,-.17,.115,.8))
@de('p')
def pulpo():
    S=Squishy('p','#ff9db0','#ff7a9c').mas(E(100,80,0,68,64,60),E(100,122,0,58,30,50))
    for x,y,z,dx in((66,152,34,-22),(100,160,46,0),(134,152,34,22),(40,140,8,-26),(160,140,8,26)): S.mas(tubo([[100+(x-100)*.7,122,19,z*.6],[x,y,17,z],[x+dx*.75,y+14,14,z+8],[x+dx*1.1 if dx else x+13,y+7,11,z+15]]),k=9)
    S.zona('#ffc9d2',une(el(58,42,11,9,-30),el(78,30,7,6),el(45,60,6,7)))
    S.pieza('#fff0c9',par_(tubo([[52,28,3,20]]*2)),tri=8) if 0 else None
    return S.cara(100,94,1.05,'o')
@de('s')
def sandia():
    T_=svg('M100 14C114 14 122 22 130 36L182 128C190 144 184 158 168 166C126 186 74 186 32 166C16 158 10 144 18 128L70 36C78 22 86 14 100 14Z'); S=Squishy('s','#ff7f8c','#ff5f7e').mas(inflada(T_,0,40,44),k=.1)
    arco_=lambda d:(lambda x,y:-(y-(148-d)+.0030*(x-100)**2*-1+(x-100)**2*.0062)); S.zona('#fff6dc',arco_(9),z=-99).zona('#7ed67f',arco_(0),g='#46b56a',z=-99)
    for x,y,r in((100,44,0),(76,70,14),(124,70,-14),(60,122,20),(140,122,-20)): S.zona('#6b2f45',el(x,y,4.6,7,r))
    return S.cara(100,102,1.0,'abierta',mofletes=(.55,-.12,.125,.9),rosa='#ff3f6e')
@de('l')
def luna():
    G=quita(el(98,102,86),el(136,76,62)); S=Squishy('l','#ffe58a','#ffc95c').mas(inflada(lambda x,y:-u(-el(98,102,84)(x,y),el(140,74,60)(x,y),14),0,36,40),k=.1)
    for x,y,r in((44,60,9),(118,172,10),(30,112,6),(66,40,5.5)): S.zona('#ffd36f',el(x,y,r,r*.9))
    S.pieza('#ffb0d2',inflada(estrella(142,84,30,-80,5,.62),6,13,17),g='#ff8cc0',brillo=.5,tri=520)
    return S.cara(66,122,.82,'sonrisa')
if __name__=='__main__':
    for i in [a for a in sys.argv[1:] if a!='-v'] or HECHOS: HECHOS[i]().guarda()
