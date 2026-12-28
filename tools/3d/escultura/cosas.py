import sys,os,time,types; from sdf import *
"""El regalo (cosas.bin) y los cinco trofeos (trofeos.bin). Cada objeto es una sola malla: sus partes van pintadas por vértice
   (masc = rojo, verde, azul y luz propia, en negativo oro) y la sombra se hornea con todas las partes a la vez. 1 unidad = 100 del dibujo."""
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=sys.argv[1] if len(sys.argv)>1 else AQUI+'/../../../3d'; SOLO=sys.argv[2].split(',') if len(sys.argv)>2 else None; T0=time.time()
hx=lambda c:np.array([int(c[i:i+2],16) for i in (1,3,5)])/255
def mez(a,b,t): t=np.clip(t,0,1)[:,None]; return hx(a)*(1-t)+hx(b)*t
def sua(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def placa(p,P,h,r,c=(0,0,0),R=None):
    """polígono con grosor y canto redondo"""
    q=p-V(*c); q=q@R if R is not None else q; d=polig(q[:,0],q[:,1],P)+r; w=np.abs(q[:,2])-h+r; return np.sqrt(np.maximum(d,0)**2+np.maximum(w,0)**2)+np.minimum(np.maximum(d,w),0)-r
def torno(p,P,r,c=(0,0,0)): q=p-V(*c); return polig(np.hypot(q[:,0],q[:,2]),q[:,1],P)-r
def anillo(p,c,R,r,ej=1): q=p-V(*c); o=[i for i in range(3) if i!=ej]; return np.hypot(np.hypot(q[:,o[0]],q[:,o[1]])-R,q[:,ej])-r
def bez(*P,n=10):
    """curva de trozos cúbicos: punto inicial y grupos de tres"""
    P=np.array(P,float); out=[P[0]]
    for i in range(0,len(P)-1,3):
        for t in np.linspace(0,1,n+1)[1:]: out.append((1-t)**3*P[i]+3*(1-t)**2*t*P[i+1]+3*(1-t)*t*t*P[i+2]+t**3*P[i+3])
    return np.array(out)
def estrella(r,k=.55,n=5): return [(np.sin(i*np.pi/n)*(r if i%2==0 else r*k),np.cos(i*np.pi/n)*(r if i%2==0 else r*k)) for i in range(2*n)]
def fija(f):
    """la función se queda con los valores de ahora (así se puede crear dentro de un bucle)"""
    return types.FunctionType(f.__code__,f.__globals__,f.__name__,f.__defaults__,tuple(types.CellType(c.cell_contents) for c in f.__closure__)) if callable(f) and f.__closure__ else f
class Cosa:
    def __init__(s): s.l=[]
    def pon(s,f,lo,hi,color,tri=700,paso=.02,luz=0): s.l.append((fija(f),lo,hi,fija(color),tri,paso,fija(luz))); return s
    def fin(s,pk,nombre):
        todo=lambda p:np.min([q[0](p) for q in s.l],0); A=[];n=0
        for f,lo,hi,color,tri,paso,luz in s.l:
            v,N,t=malla(f,lo,hi,paso,tri); c=color(v) if callable(color) else np.tile(hx(color),(len(v),1)); l=luz(v) if callable(luz) else np.full(len(v),luz,float)
            A.append((v,N,t+n,sombra(todo,v+N*.004,N),np.concatenate([c,l[:,None]],1))); n+=len(v)
        pk.mete(nombre,*[np.concatenate([a[i] for a in A]) for i in range(5)])
def estrellita(o,c,r,g=.05,R=None,color=('#ffe25a','#ffae1f'),tri=360,luz=0):
    P=estrella(r); m=r*1.12+.02; o.pon(lambda p:placa(p,P,g,min(g*.9,r*.3),c,R),V(*c)-m,V(*c)+m,(lambda v:mez(color[1],color[0],(v[:,1]-c[1])/r*.6+.55)),tri,r/11,luz)

# ---------- regalo ----------
def regalo(pk):
    o=Cosa(); hueco=lambda p:caja(p,(0,.66,0),(.57,.52,.50),.05)
    dentro=lambda v:(np.abs(v[:,0])<.60)&(np.abs(v[:,2])<.53)&(v[:,1]>.11)
    o.pon(lambda p:resta(caja(p,(0,.46,0),(.66,.46,.59),.11),hueco(p),.05),(-.72,-.04,-.65),(.72,.98,.65),lambda v:np.where(dentro(v)[:,None],hx('#ffe27a'),mez('#ff4a4c','#ff7350',v[:,1]/.75)),2600,.022,lambda v:np.where(dentro(v),.75,0))
    for c,b in [((0,.80,.575),(.145,.155,.04)),((0,.80,-.575),(.145,.155,.04)),((.645,.80,0),(.04,.155,.145)),((-.645,.80,0),(.04,.155,.145))]: o.pon(lambda p:caja(p,c,b,.032),V(*c)-V(*b)-.04,V(*c)+V(*b)+.04,lambda v:mez('#ffd23f','#ffab2e',(v[:,1]-.80)/.12),260,.018)
    for l in (1,-1): o.pon(lambda p:elip(p,(l*.50,.40,.578),(.088,.066,.032)),(l*.5-.12,.3,.52),(l*.5+.12,.5,.64),'#ffb49c',220,.014)
    o.fin(pk,'caja')
    # tapa con lazo: su 0,0,0 es el centro de la boca de la caja
    o=Cosa(); vac=lambda p:caja(p,(0,.05,0),(.675,.18,.61),.04)
    o.pon(lambda p:resta(caja(p,(0,.17,0),(.765,.185,.70),.085),vac(p),.03),(-.82,-.06,-.76),(.82,.40,.76),lambda v:mez('#5b30e0','#8f66ff',v[:,1]/.36),2000,.022)
    for x in (-.56,-.33,.33,.56): o.pon(lambda p:elip(p,(x,.165,.698),(.05,.05,.022)),(x-.07,.1,.65),(x+.07,.24,.74),'#c9b6ff',120,.011)
    for x in (-.5,.5):
        for z in (-.38,.38): o.pon(lambda p:elip(p,(x,.353,z),(.055,.022,.055)),(x-.08,.31,z-.08),(x+.08,.4,z+.08),'#c9b6ff',100,.012)
    oro=lambda v:mez('#ffb52a','#ffdf55',v[:,1]/.42)
    o.pon(lambda p:resta(caja(p,(0,.175,0),(.145,.205,.722),.05),vac(p),.02),(-.2,-.06,-.78),(.2,.42,.78),oro,700,.022)
    o.pon(lambda p:resta(caja(p,(0,.175,0),(.787,.20,.145),.05),vac(p),.02),(-.84,-.06,-.2),(.84,.42,.2),oro,600,.022)
    B=bez((0,0),(.10,.28),(.48,.37),(.51,.15),(.53,-.05),(.20,-.08),(0,0))[:-1]
    for l in (1,-1):
        R=rot('y',-l*24)@rot('z',l*8); P=B*V(l,1); C=(l*.04,.45,.03)
        def lazo(p): q=(p-V(*C))@R; d=polig(q[:,0],q[:,1],P); d=np.abs(d+.042)-.042; w=np.abs(q[:,2])-.15; r=.035; d=d+r; w=w+r; return np.sqrt(np.maximum(d,0)**2+np.maximum(w,0)**2)+np.minimum(np.maximum(d,w),0)-r
        o.pon(lazo,(-.62,.33,-.36) if l<0 else (-.1,.33,-.36),(.1,.95,.36) if l<0 else (.62,.95,.36),lambda v:mez('#ffb224','#ffe05a',(v[:,1]-.4)/.36),1100,.018)
        o.pon(lambda p:placa(p,P*.9+V(l*.03,.008),.07,.05,C,R),(-.62,.33,-.3) if l<0 else (-.1,.33,-.3),(.1,.95,.3) if l<0 else (.62,.95,.3),'#ef8f12',300,.022)
    o.pon(lambda p:caja(p,(0,.47,.05),(.115,.105,.17),.085),(-.16,.33,-.16),(.16,.62,.27),lambda v:mez('#ffc93a','#fff08a',(v[:,1]-.37)/.2),420,.018); o.fin(pk,'tapa')

# ---------- trofeos ----------
def peana(o,c,c2,oro=True):
    o.pon(lambda p:caja(p,(0,.20,0),(.385,.075,.30),.035),(-.42,.1,-.34),(.42,.3,.34),lambda v:mez(c2,c,(v[:,1]-.1)/.13),320,.02)
    o.pon(lambda p:caja(p,(0,.075,0),(.485,.078,.38),.04),(-.52,-.03,-.42),(.52,.18,.42),lambda v:hx(c2)*(.80+.32*sua(0,.14,v[:,1]))[:,None],460,.022)
    if oro: estrellita(o,(0,.105,.385),.125,.045,luz=-.7)
def hojita(o,x,y,z,g,k=1,R=rot('y',0),color=('#2b9c45','#6fdc6a'),tri=300):
    P=bez((0,-.05),(-.15,.05),(-.15,.22),(0,.36),(.15,.22),(.15,.05),(0,-.05))[:-1]*k; Q=rot('z',g)@R; m=.42*k
    def f(p): q=(p-V(x,y,z))@Q; q=q-np.stack([0*q[:,0],0*q[:,0],-.9*(q[:,1]-.1*k)**2/k-.5*np.abs(q[:,0])],1); d=polig(q[:,0],q[:,1],P)+.022; w=np.abs(q[:,2])-.012+.016*np.exp(-(q[:,0]/(.016*k+.004))**2)*(q[:,2]>0); return np.sqrt(np.maximum(d,0)**2+np.maximum(w,0)**2)*.8+np.minimum(np.maximum(d,w),0)*.8-.02
    c=V(x,y,z)+(Q@V(0,.15*k,0)); o.pon(f,c-m*.72,c+m*.72,lambda v:mez(color[0],color[1],(((v-V(x,y,z))@Q)[:,1]/k+.05)/.36),tri,.017*max(k,.7))
def selva(pk):
    o=Cosa(); peana(o,'#a0683f','#744526')
    # copa de oro: pie, cáliz hueco y borde
    copa=[(-.5,.26),(.15,.26),(.115,.33),(.10,.44),(.12,.47),(.22,.52),(.31,.64),(.352,.80),(.362,1.18),(-.5,1.18)]; hueco=[(-.5,.66),(.16,.64),(.27,.76),(.315,.95),(.32,1.4),(-.5,1.4)]
    o.pon(lambda p:resta(torno(p,copa,.012),torno(p,hueco,0),.03),(-.42,.22,-.42),(.42,1.24,.42),lambda v:mez('#ffa81e','#ffe34a',(v[:,1]-.3)/.7)*(1-.35*((np.hypot(v[:,0],v[:,2])<.335)&(v[:,1]>.7)))[:,None],2400,.022,-1)
    o.pon(lambda p:anillo(p,(0,1.17,0),.35,.034),(-.42,1.1,-.42),(.42,1.24,.42),'#ffe071',620,.022,-1); o.pon(lambda p:anillo(p,(0,.47,0),.115,.034),(-.18,.42,-.18),(.18,.52,.18),'#ffe071',260,.018,-1)
    for l in (1,-1):
        A=spline([(l*.33,1.07,0),(l*.52,1.10,.03),(l*.62,.90,.05),(l*.50,.68,.03),(l*.27,.60,0)],15); o.pon(lambda p:cadena(p,A,[.043]*15)[0],(.2,.5,-.08) if l>0 else (-.72,.5,-.08),(.72,1.2,.14) if l>0 else (-.2,1.2,.14),lambda v:mez('#27994a','#6fdc6a',(v[:,1]-.6)/.5),520,.02)
        hojita(o,l*.50,.95,-.05,-l*52,1.0,rot('y',l*-20)); hojita(o,l*.60,.80,.05,-l*84,.72,rot('y',l*10),('#3fc552','#93ec6a'),220)
    hojita(o,-.12,1.08,.02,27,1.05,rot('x',-14)); hojita(o,.12,1.08,.02,-25,1.05,rot('x',-14)); hojita(o,0,1.08,.10,0,1.2,rot('x',12),('#3fc552','#93ec6a'),380); hojita(o,0,1.05,-.12,8,1.1,rot('x',-24))
    for i in range(5): a=i*2*np.pi/5+np.pi/2; c=(np.cos(a)*.088,.84+np.sin(a)*.088,.352); o.pon(lambda p:elip(p,c,(.066,.066,.04)),V(*c)-.09,V(*c)+.09,'#ff5b9a',150,.016)
    o.pon(lambda p:bola(p,(0,.84,.372),.05),(-.08,.76,.3),(.08,.92,.45),'#ffe04a',160,.014); o.fin(pk,'t0')
def playa(pk):
    o=Cosa(); peana(o,'#ffe6b0','#f2bd66')
    for a,k,k2 in [(-64,'#ff5f63','#ff8c80'),(64,'#ff5f63','#ff8c80'),(-43,'#ff7470','#ffa79a'),(43,'#ff7470','#ffa79a'),(-21,'#ff8a80','#ffc4b8'),(21,'#ff8a80','#ffc4b8'),(0,'#ffa094','#ffe2d8')]:
        R=rot('z',-a); L=.84-abs(a)*.0012; z0=.06-abs(a)*.0011
        def gajo(p): q=(p-V(0,.42,-.06))@R; t=np.clip(q[:,1]/L,0,1); an=.045+.125*np.sin(np.clip(t*1.12,0,1)*np.pi/2)**1.1; pz=-.16*np.sin(t*np.pi*.9)+z0*0; y=q[:,1]; ex=np.stack([q[:,0]/an,np.maximum(np.maximum(-y,0),np.maximum(y-L+an*.8,0))/(an*.8),(q[:,2]+pz*-1-.0)/(.075+.02*t)],1); return (largo(ex)-1)*.055
        m=V(np.sin(np.radians(a))*.42,.42+np.cos(np.radians(a))*.42,0); o.pon(gajo,m-.56,m+.56,lambda v,R=R,k=k,k2=k2:mez(k,k2,((v-V(0,.42,-.06))@R)[:,1]/.7),560,.03)
    o.pon(lambda p:u(elip(p,(0,.44,.05),(.36,.13,.25)),anillo(p,(0,.50,.06),.27,.05),.08),(-.42,.25,-.28),(.42,.62,.4),lambda v:mez('#f2595e','#ff8a78',(v[:,1]-.32)/.22),700,.026)
    o.pon(lambda p:bola(p,(0,.60,.16),.155),(-.2,.4,-.04),(.2,.8,.36),lambda v:mez('#d9ecff','#ffffff',(v[:,1]-.45)/.2),520,.03,.12)
    def ola(p):
        d=caja(p,(0,.29,.10),(.47,.05,.27),.045)
        for i,x in enumerate((-.35,-.12,.12,.35)): d=u(d,elip(p,(x,.33,.27),(.135,.115+.012*(i%2),.12)),.06)
        return d
    o.pon(ola,(-.54,.2,-.22),(.54,.48,.44),lambda v:mez('#0f8fd2','#38dbe6',(v[:,1]-.24)/.18),1000,.024)
    for i,x in enumerate((-.35,-.12,.12,.35)):
        y=.33; h=.115+.012*(i%2); A=spline([(x-.095,y+h*.45,.335),(x-.03,y+h*.86,.345),(x+.05,y+h*.70,.355),(x+.075,y+h*.30,.375)],7); o.pon(lambda p:cadena(p,A,[.012,.02,.023,.022,.018,.014,.01])[0],V(x-.15,y-.02,.28),V(x+.13,y+.16,.42),'#e9fdff',170,.013)
    Q=rot('z',-14)@rot('x',-8); E=estrella(.19,.5); C=(.36,.45,.40); o.pon(lambda p:placa(p,E,.05,.045,C,Q)-.012,V(*C)-.24,V(*C)+.24,lambda v:mez('#ff7d2a','#ffb83a',(v[:,1]-.3)/.3),420,.018)
    for x,y in ((0,0),(0,.095),(.085,.03),(-.085,.03),(.055,-.07),(-.055,-.07)): c=V(*C)+Q@V(x,y,.058); o.pon(lambda p:bola(p,c,.019),c-.03,c+.03,'#fff0b8',50,.009)
    o.fin(pk,'t1')
def volcan(pk):
    o=Cosa(); peana(o,'#ffa6d4','#ea63ac'); per=[(-.6,.24),(.50,.24),(.45,.29),(.36,.42),(.28,.60),(.235,.78),(.21,.88),(-.6,.88)]
    cono=lambda p:torno(p,per,.02); o.pon(cono,(-.56,.2,-.56),(.56,.94,.56),lambda v:mez('#7a4430','#a9683f',(v[:,1]-.25)/.5),900,.032)
    def lava(p):
        a=np.arctan2(p[:,0],p[:,2]); y0=.63-.085*np.sin(a*5+.4)-.07*np.sin(a*3+1.9)-.05*np.cos(a*7); d=torno(p,per,.062); d=u(d,anillo(p,(0,.875,0),.215,.06),.06)+.03; t=(y0-p[:,1])*.7+.03; return np.sqrt(np.maximum(d,0)**2+np.maximum(t,0)**2)+np.minimum(np.maximum(d,t),0)-.03
    o.pon(lambda p:lava(p)-.012,(-.5,.3,-.5),(.5,1.0,.5),lambda v:mez('#ff7a3c','#ff4680',(v[:,1]-.42)/.4),3000,.02)
    o.pon(lambda p:elip(p,(0,.915,0),(.19,.03,.19)),(-.24,.86,-.24),(.24,.97,.24),'#ffe564',260,.02,.5)
    llama=bez((0,-.06),(-.16,.02),(-.13,.20),(0,.46),(.13,.20),(.16,.02),(0,-.06))[:-1]
    for x,z,g,k,c in [(0,-.02,0,1.05,('#ff4f5e','#ffa13c')),(-.12,.02,20,.72,('#ff4f5e','#ff8a3c')),(.12,.02,-20,.72,('#ff4f5e','#ff8a3c')),(0,.09,0,.62,('#ffb52e','#fff07a')),(.0,-.13,-8,.8,('#ff4f5e','#ff8a3c'))]:
        R=rot('z',g); P=llama*k; C=(x,.93,z); m=.5*k; o.pon(lambda p:placa(p,P,.055*k+.01,.05*k,C,R)-.008,V(x-m*.62-.02,.8,z-.1),V(x+m*.62+.02,.95+m*1.02,z+.1),lambda v,c=c,k=k:mez(c[0],c[1],(v[:,1]-.95)/(.36*k)),340,.02,.35)
    for x,y,z,r,k,k2,l in [(-.34,1.17,.02,.17,'#ff5b8f','#ffe0ec',1),(.35,1.13,.02,.15,'#19c3b1','#d8fff8',-1)]:
        o.pon(lambda p:caps(p,(x*.32,.86,z-.03),(x*.96,y,z),.024),(min(x,0)-.03,.8,-.1),(max(x,0)+.03,1.2,.1),'#ffffff',150,.016)
        o.pon(lambda p:elip(p,(x,y,z),(r,r,.065)),(x-r-.03,y-r-.03,z-.1),(x+r+.03,y+r+.03,z+.1),lambda v,k=k:np.tile(hx(k),(len(v),1)),460,.022)
        th=np.linspace(.3,2.15*2*np.pi/1.05,30); rr=.012+(r*.80)*th/th[-1]; A=np.stack([x+l*np.cos(th)*rr,y+np.sin(th)*rr,z+.062*np.sqrt(np.clip(1-(rr/r)**2,0,1))],1); o.pon(lambda p:cadena(p,A,[.0185]*30)[0],(x-r-.02,y-r-.02,z-.02),(x+r+.02,y+r+.02,z+.11),k2,620,.013)
    o.pon(lambda p:bola(p,(-.15,1.39,0),.05),(-.22,1.32,-.07),(-.08,1.46,.07),'#7a4dff',110,.018); o.pon(lambda p:bola(p,(.14,1.40,0),.055),(.07,1.32,-.08),(.21,1.47,.08),'#ffd23f',110,.018)
    # caramelo envuelto
    R=rot('z',14); C=V(-.40,.33,.36); o.pon(lambda p:bola(p,C,.115),C-.14,C+.14,lambda v:np.where((np.sin(((v-C)@rot('z',30))[:,0]*52)>.25)[:,None],hx('#d6c6ff'),hx('#7a4dff')),900,.014)
    for l in (1,-1):
        def lz(p,l=l): q=(p-C)@R; x=q[:,0]*l-.10; r=.018+np.clip(x,0,.13)*.62; a=np.arctan2(q[:,1],q[:,2]); return np.maximum(np.abs(np.hypot(q[:,1],q[:,2])-r*(1+.12*np.sin(a*7)))-.016,np.maximum(-x,x-.12))*.75
        c=C+R@V(l*.16,0,0); o.pon(lz,c-.13,c+.13,'#ff9fce',420,.014)
    for a,y,r in ((20,.36,.045),(-32,.47,.03),(48,.44,.035),(-8,.31,.03)): R0=np.interp(y,[.29,.42,.60],[.46,.375,.295]); c=(np.sin(np.radians(a))*R0,y,np.cos(np.radians(a))*R0); o.pon(lambda p:bola(p,c,r),V(*c)-r-.02,V(*c)+r+.02,'#d79a6c',80,.013)
    o.fin(pk,'t2')
def nieve(pk):
    o=Cosa(); peana(o,'#a9e2ff','#5594f5')
    def pico(x,z,h,R0,giro,n=6):
        g=np.arange(n)*2*np.pi/n+giro
        def f(p): q=p-V(x,.24,z); k=R0/h; pl=np.stack([q[:,0]*np.cos(a)+q[:,2]*np.sin(a)+q[:,1]*k*(1+.0*i) for i,a in enumerate(g)],0).max(0)-R0; return np.maximum(pl/np.hypot(1,k),-q[:,1])-.018
        return f
    for x,z,h,R0,gi,k,k2 in [(0,0,.90,.36,.35,'#5cb6f7','#c6f0ff'),(-.31,.04,.56,.21,.1,'#58aef2','#a4e2ff'),(.33,.03,.62,.20,.7,'#58aef2','#a4e2ff')]:
        f=pico(x,z,h,R0,gi); col=lambda v,f=f,k=k,k2=k2,x=x,z=z:mez(k,k2,.5+.55*np.sin(np.round((np.arctan2(v[:,2]-z,v[:,0]-x)-gi)/(np.pi/3))*2.2+.6)*.6+(v[:,1]-.4)*.35)
        o.pon(f,(x-R0*1.2-.04,.18,z-R0*1.2-.04),(x+R0*1.2+.04,.24+h+.06,z+R0*1.2+.04),col,1000,.024)
        def cap(p,f=f,x=x,z=z,h=h): a=np.arctan2(p[:,0]-x,p[:,2]-z); y0=.24+h*(.66+.07*np.sin(a*4+x*9)+.05*np.sin(a*7+1)); d=f(p)-.02; t=y0-p[:,1]; return np.sqrt(np.maximum(d+.03,0)**2+np.maximum(t*.8+.03,0)**2)+np.minimum(np.maximum(d+.03,t*.8+.03),0)-.03
        o.pon(cap,(x-R0*.8,.24+h*.3,z-R0*.8),(x+R0*.8,.24+h+.08,z+R0*.8),lambda v,h=h:mez('#dcefff','#ffffff',(v[:,1]-.24-h*.5)/(h*.2)),1000,.017)
    def monton(p):
        d=caja(p,(0,.27,.05),(.46,.04,.29),.04)
        for x,y,z,r in ((-.37,.29,.2,.12),(-.18,.31,.27,.14),(.05,.30,.29,.13),(.25,.31,.25,.14),(.40,.28,.16,.11),(-.42,.27,-.05,.1),(.43,.27,-.05,.1)): d=u(d,elip(p,(x,y,z),(r,r*.8,r)),.05)
        return d
    o.pon(monton,(-.58,.18,-.3),(.58,.48,.48),lambda v:mez('#cfe6ff','#ffffff',(v[:,1]-.24)/.1),1100,.028)
    estrellita(o,(0,1.28,0),.235,.085,tri=700,luz=-.7)
    for x,y,r in ((-.54,.99,.085),(.54,1.09,.075)):
        for i in range(3): a=i*np.pi/3+np.pi/2; d=V(np.cos(a)*r,np.sin(a)*r,0); o.pon(lambda p:caps(p,V(x,y,0)-d,V(x,y,0)+d,.021),(x-r-.04,y-r-.04,-.04),(x+r+.04,y+r+.04,.04),'#9fe2ff',150,.014,.25)
    o.fin(pk,'t3')
def luna(pk):
    o=Cosa(); peana(o,'#5a3cc8','#34208e')
    for x in (-.32,.32): o.pon(lambda p:caps(p,(x-.09,.08,.385),(x+.09,.08,.385),.018),(x-.13,.04,.35),(x+.13,.12,.42),'#4ff0ff',130,.013,.8)
    o.pon(lambda p:torno(p,[(-.5,.25),(.19,.25),(.13,.44),(.12,.52),(-.5,.52)],.015),(-.24,.22,-.24),(.24,.56,.24),lambda v:mez('#44299e','#6a4be0',(v[:,1]-.25)/.25),420,.022); o.pon(lambda p:anillo(p,(0,.35,0),.16,.026),(-.21,.3,-.21),(.21,.4,.21),'#ff5fd2',360,.018,.7)
    crat=[(-.30,1.06,.115,.065),(-.22,.73,.13,.085),(.02,.60,.13,.05),(-.36,.88,.11,.04),(-.05,.64,-.1,.05),(-.28,.98,-.13,.07)]
    def lun(p):
        d=resta(elip(p,(0,.94,0),(.43,.43,.17)),elip(p,(.21,1.04,0),(.345,.36,.6)),.05)
        for x,y,z,r in crat: d=resta(d,bola(p,(x,y,z+np.sign(z)*r*.55),r),.02)
        return d
    o.pon(lun,(-.48,.46,-.22),(.48,1.42,.22),lambda v:np.where((np.min([largo(v[:,:2]-V(x,y))/r for x,y,z,r in crat],0)<.93)[:,None],mez('#ee9030','#f6b03c',(v[:,1]-.5)/.7),mez('#ffa04a','#ffe866',(v[:,1]-.5)/.7)),2600,.021)
    # anillo de neón inclinado
    R=rot('z',20)@rot('x',5); C=V(.02,.90,0)
    def aro(p): q=(p-C)@R; return np.hypot(np.hypot(q[:,0],q[:,2]*1.0)-.60,q[:,1]*1.0)
    o.pon(lambda p:aro(p)-.034,(-.66,.5,-.68),(.70,1.3,.68),lambda v:np.tile(hx('#39dcff'),(len(v),1)),1000,.026,.75)
    E=C+R@V(.60*np.sin(.62),0,.60*np.cos(.62)); estrellita(o,tuple(E+V(0,.01,.02)),.155,.055,rot('z',-16),('#ff7fe0','#c93df0'),420,.25)
    estrellita(o,(.44,1.32,0),.09,.035,None,('#9ff8ff','#30d4f0'),200,.4); estrellita(o,(-.54,1.22,0),.08,.032,None,('#ffb0ea','#ff6fd4'),200,.4)
    for x,y,r in ((.56,.80,.036),(-.58,.94,.032),(.24,1.28,.032)): o.pon(lambda p:bola(p,(x,y,.05),r),(x-.05,y-.05,0),(x+.05,y+.05,.1),'#a98bff',70,.013,.3)
    o.fin(pk,'t4')
if __name__=='__main__':
    if not SOLO or 'cosas' in SOLO: P=Paquete(); regalo(P); P.guarda(SAL+'/cosas.bin')
    if not SOLO or 'trofeos' in SOLO:
        P=Paquete()
        for f in (selva,playa,volcan,nieve,luna): f(P); print(round(time.time()-T0,1),'s',flush=True)
        P.guarda(SAL+'/trofeos.bin')
    print(round(time.time()-T0,1),'s')
