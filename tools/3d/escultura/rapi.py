import numpy as np,sys,time; from sdf import *
t0=time.time(); PASO=float(sys.argv[1]) if len(sys.argv)>1 else .014
S=lambda p:np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1)
E_=9.
RAYO=[(.28,1),(-.52,-.12),(-.06,-.12),(-.3,-1),(.54,.2),(.08,.2)]
# ---- cabeza ----
def craneo(p):
    s=S(p); d=elip(p,(0,1.70,.0),(.40,.385,.40)); d=u(d,elip(s,(.17,1.50,.12),(.25,.215,.27)),.14)
    h=u(elip(p,(0,1.548,.40),(.262,.158,.36),rot('x',3)),elip(s,(.075,1.585,.655),(.115,.072,.115)),.10); d=u(d,h,.17)
    d=u(d,elip(s,(.17,1.73,.27),(.17,.20,.12)),.06) # cuencas
    return resta(d,elip(s,(.075,1.632,.755),(.021,.015,.04)),.02)
def boca(p): # volumen de la sonrisa: sube hacia las mejillas
    y=p[:,1]-.78*np.maximum(np.abs(p[:,0])-.05,0)**1.5-.16*np.clip(.55-p[:,2],0,1)**1.6
    q=np.stack([p[:,0],y,p[:,2]],-1); return elip(q,(0,1.372,.50),(.33,.078,.47),rot('x',3))*.8
def quijada(p): return u(elip(p,(0,1.335,.33),(.225,.12,.37),rot('x',-3)),elip(S(p),(.13,1.38,.10),(.17,.15,.22)),.10)
def cabeza0(p): return u(craneo(p),quijada(p),.05)
def cabeza(p): return resta(cabeza0(p),boca(p),.022)
# ---- cuerpo ----
def torso(p):
    d=elip(p,(0,1.03,.02),(.245,.30,.225)); d=u(d,elip(p,(0,.87,-.07),(.255,.225,.255)),.14); return u(d,caps(p,(0,1.18,.02),(0,1.42,.02),.15,.17),.12)
panza=lambda p:elip(p,(0,1.0,.30),(.185,.36,.24))
COLA=spline([(0,.86,-.18),(0,.76,-.48),(0,.70,-.78),(0,.78,-1.07),(0,1.02,-1.24),(0,1.26,-1.27)],29); RC=np.interp(np.linspace(0,1,29),[0,.25,.5,.75,1],[.215,.165,.115,.078,.05])
def cola(p): return cadena(p,COLA,RC)
def muslo(p): s=S(p); return u(elip(s,(.185,.83,-.02),(.145,.195,.18),rot('x',-12)),caps(s,(.2,.72,.05),(.2,.62,.05),.105,.092),.08)
def pierna(p): s=S(p); return caps(s,(.2,.64,.05),(.2,.42,.0),.092,.08)
HO,CO,MU=(.205,1.19,.03),(.36,1.03,.06),(.40,1.04,.27)
def brazo(p): return caps(S(p),HO,CO,.088,.075)
def ante(p): return caps(S(p),CO,MU,.075,.064)
def mano(p):
    s=S(p); d=elip(s,(.405,1.045,.32),(.066,.07,.07))
    for a,b in(((.375,1.08,.35),(.35,1.10,.42)),((.415,1.075,.36),(.42,1.09,.44)),((.44,1.03,.35),(.475,1.03,.42))): d=u(d,caps(s,a,b,.034,.029),.03)
    return d
def garras(p):
    s=S(p); d=np.full(len(p),E_)
    for a,b in(((.35,1.10,.425),(.338,1.095,.485)),((.42,1.09,.445),(.425,1.08,.508)),((.475,1.03,.425),(.495,1.01,.485))): d=np.minimum(d,caps(s,a,b,.026,.007))
    return d
surcos=lambda p:-.006*np.exp(-np.clip(panza(p)+.012,0,1)/.012)*(np.cos((p[:,1]-.3*p[:,0]**2*4)*2*np.pi/.23)**2-.5)
def cuerpo(p):
    d=u(torso(p),cola(p)[0],.12); d=u(d,muslo(p),.06); d=u(d,pierna(p),.05); d=u(d,brazo(p),.05); d=u(d,ante(p),.03); d=u(d,mano(p),.03); d=d+surcos(p)
    d=u(d,cabeza(p),.05); return np.minimum(d,garras(p))
# ---- casco ----
PC,NC=V(0,1.80,.0),V(0,np.cos(np.radians(21)),-np.sin(np.radians(21))) # corte inclinado: alto delante, bajo detrás
corte=lambda p:-((p-PC)@NC)
FC=((0,1.765,-.015),(.462,.452,.485))
def bolt(p,esc=.135,giro=-10):
    q=(p-V(0,1.77,0))@rot('x',-47); g=np.radians(giro); x,y=q[:,0],q[:,1]; x,y=x*np.cos(g)-y*np.sin(g),x*np.sin(g)+y*np.cos(g); return np.where(q[:,2]>0,polig(x/esc,y/esc,RAYO)*esc,E_)
def casco(p): return resta(inter(elip(p,*FC),corte(p),.03),elip(p,(0,1.70,0),(.40,.385,.40)),.01)
def ribete(p): f=elip(p,*FC)+.008; return np.sqrt(f*f+(corte(p)*.8-.004)**2)-.034
def rayo(p): return inter(np.abs(elip(p,*FC)-.004)-.018,bolt(p)+.004,.014)-.004
# ---- plumas ----
def hoja(p,a,b,ancho,grueso,lado):
    a,b=V(*a),V(*b); ex=b-a; L=np.linalg.norm(ex); ex/=L; n=V(*lado); n-=ex*(n@ex); n/=np.linalg.norm(n); w=np.cross(n,ex); q=p-a; t=q@ex/L; x=q@w; z=q@n+.10*L*(np.clip(t,0,1)-.5)**2
    pr=np.sin(np.pi*np.clip(t,.0,1)**.72)**.8*.93+.07; r=np.sqrt((x/np.maximum(ancho*pr,.004))**2+(z/np.maximum(grueso*pr+.008,.004))**2); d=(r-1)*np.minimum(ancho,grueso)*.8*pr
    return u(np.maximum(d,np.maximum(-t,t-1)*L*.6),E_*np.ones(len(p)),.001), t, x/ancho
PLU=[((.09,1.97,-.34),(.27,2.27,-.86),.125),((.14,1.74,-.38),(.42,1.86,-1.02),.14),((.15,1.52,-.33),(.38,1.42,-.86),.12)]
def plumas(p):
    s=S(p); return np.minimum.reduce([hoja(s,a,b,w,.046,(1,.25,.2))[0] for a,b,w in PLU])
PUN=[((0,1.22,-1.27),(0,1.62,-1.36),.085),((.02,1.22,-1.27),(.24,1.52,-1.24),.078)]
def punta(p): s=S(p); return np.minimum.reduce([hoja(s,a,b,w,.034,(0,.15,1))[0] for a,b,w in PUN])
COD=[((.38,1.03,.03),(.50,.99,-.17),.05),((.375,1.0,.03),(.47,.86,-.13),.045)]
def codo(p): s=S(p); return np.minimum.reduce([hoja(s,a,b,w,.022,(.3,.6,0))[0] for a,b,w in COD])
# ---- dentadura y lengua ----
def dientes(p):
    c=cabeza0(p); b=boca(p); arriba=boca(p+V(0,.046,0)); banda=inter(inter(c+.012,-(c+.085),.014),inter(b,-arriba,.014),.014); banda=inter(banda,.12-p[:,2],.014) # tira blanca bajo el labio, de cantos redondos
    s=S(p); col=caps(s,(.160,1.42,.62),(.157,1.372,.632),.024,.007); return u(np.maximum(banda,-(p[:,1]-1.33)),col,.012)-.006
def lengua(p): return np.maximum(u(elip(p,(0,1.315,.42),(.155,.05,.27),rot('x',-6)),elip(p,(0,1.33,.60),(.12,.05,.10)),.05),cabeza0(p)+.03)
# ---- patín (uno, centrado en el tobillo derecho x=0) ----
def bota0(p):
    d=elip(p,(0,.315,.02),(.115,.125,.17)); d=u(d,elip(p,(0,.285,.17),(.118,.098,.165)),.08); d=u(d,caps(p,(0,.36,-.03),(0,.45,-.015),.104,.108),.06); d=np.maximum(d,-(p[:,1]-.205)); d=u(d,np.maximum(d,.0)*0+caja(p,(0,.215,.075),(.112,.022,.255),.02),.012)
    return d
bota=bota0
rayob=lambda p:np.where(np.abs(p[:,0])>.05,polig((p[:,2]-.05)/.092,(p[:,1]-.33)/.092,RAYO)*.092,E_)
def rayobota(p): return np.where(p[:,0]>.03,inter(np.abs(bota0(p)-.002)-.014,rayob(p)+.003,.01)-.003,E_)
def puno(p): q=p-V(0,.475,-.015); r=np.sqrt(q[:,0]**2+q[:,2]**2); return np.sqrt((r-.092)**2+(q[:,1]*.85)**2)-.042
def chasis(p):
    d=caja(p,(0,.178,.06),(.07,.024,.27),.02); 
    for z in(-.10,.215): d=u(d,caja(p,(0,.135,z),(.045,.05,.04),.015),.03); d=u(d,caps(p,(-.075,.10,z),(.075,.10,z),.018),.01)
    return u(d,caps(p,(0,.17,.31),(0,.12,.345),.045,.05),.04)
def rueda(p): r=np.sqrt(p[:,1]**2+p[:,2]**2); w=np.stack([r-.092,np.abs(p[:,0])-.034],-1)+.022; return largo(np.maximum(w,0))+np.minimum(w.max(-1),0)-.022+.012*np.exp(-((r-.045)/.012)**2)

K=.05; q=lambda d,k=K:d/k
P=Paquete(); QUE=sys.argv[2].split(',') if len(sys.argv)>2 else None; hay=lambda n:not QUE or n in QUE
todo=lambda p:np.minimum.reduce([cuerpo(p),casco(p),plumas(p),punta(p)])
HU=['cadera','pecho','cabeza','mandibula','brazoD','anteD','manoD','brazoI','anteI','manoI','musloD','piernaD','musloI','piernaI','cola1','cola2','cola3','cola4']
def pesos(v):
    D={'cadera':elip(v,(0,.86,-.07),(.25,.2,.25)),'pecho':u(elip(v,(0,1.1,.02),(.245,.24,.225)),caps(v,(0,1.2,.02),(0,1.36,.02),.15),.1),'cabeza':craneo(v),'mandibula':quijada(v)+.0}
    d,t=cola(v); D['cadera']=np.minimum(D['cadera'],np.where(t<3,d,E_))
    for i in range(4): D[f'cola{i+1}']=d+.05*np.maximum(np.abs(t-(6.4+i*6.2))-3.1,0)
    s=v[:,0]>=0
    for l,m in(('D',s),('I',~s)):
        x=lambda f:np.where(m,f(v),E_); D['brazo'+l]=x(brazo);D['ante'+l]=x(ante);D['mano'+l]=np.minimum(x(mano),x(garras));D['muslo'+l]=x(muslo);D['pierna'+l]=x(pierna)
    W=np.stack([np.exp(-np.clip(D[h],0,2)/(.022 if h[:4] in('braz','ante','mano') else .035)) for h in HU],-1)
    # la mandíbula solo manda por debajo de la boca y delante
    fm=np.clip((.09-boca(v+V(0,.0,0)))/.09,0,1); mj=HU.index('mandibula'); abajo=np.clip((1.395+.78*np.maximum(np.abs(v[:,0])-.05,0)**1.5+.16*np.clip(.55-v[:,2],0,1)**1.6-v[:,1])/.03,0,1)*np.clip((v[:,2]-.02)/.2,0,1); W[:,mj]*=abajo; W[:,2]*=1-.97*abajo*(D['mandibula']<.03)
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); w=np.round(w*255); w[:,0]+=255-w.sum(1); return o,w
if hay('cuerpo'):
    v,N,t=malla(cuerpo,(-.62,.36,-1.42),(.62,2.16,.9),PASO,26000); ga=garras(v)
    ax=np.abs(v[:,0]); linea=v[:,1]-(1.40+.55*np.maximum(ax-.08,0)-1.1*np.maximum(.20-v[:,2],0)**1.4+.05*np.clip(v[:,2]-.3,0,.5))
    crema=np.minimum.reduce([np.maximum(panza(v),v[:,1]-1.40),np.maximum(linea*.85,cabeza0(v)*2-.035),ga-.004])
    d,tc=cola(v); n=len(COLA)-1; fr=np.abs((tc/n*4.3+.02)%1-.5); verde=np.maximum((fr-.235)*.17,d-.03); verde=np.maximum(verde,(.235-tc/n)*1.0)
    adentro=boca(v)-.014; mejilla=elip(S(v),(.40,1.575,.20),(.11,.075,.10))
    m=np.stack([-q(crema),-q(verde),-q(adentro),-mejilla/.09],-1); h,w=pesos(v); P.mete('cuerpo',v,N,t,sombra(todo,v,N),m,h,w)
def simple(n,f,lo,hi,paso,tri,m=None,ao=None):
    if hay(n): v,N,t=malla(f,lo,hi,paso,tri); P.mete(n,v,N,t,sombra(ao or f,v,N),None if m is None else np.stack([-q(k(v)) for k in m]+[-np.ones(len(v))]*(4-len(m)),-1))
simple('casco',casco,(-.55,1.4,-.56),(.55,2.28,.56),PASO*.8,6500,None,lambda p:np.minimum(casco(p),cuerpo(p)))
simple('ribete',ribete,(-.55,1.4,-.6),(.55,2.15,.6),PASO*.6,3600)
simple('rayo',rayo,(-.2,1.85,.1),(.2,2.28,.5),PASO*.3,1500)
simple('rayobota',rayobota,(.03,.2,-.1),(.18,.46,.2),PASO*.25,900)
def raya(L): # la vena clara del centro de cada pluma
    def f(v):
        R=[hoja(S(v),a,b,w,.046,n) for a,b,w,n in L]; D=np.stack([r[0] for r in R]); k=D.argmin(0); t=np.stack([r[1] for r in R])[k,np.arange(len(v))]; x=np.stack([r[2] for r in R])[k,np.arange(len(v))]
        return (np.abs(x)-.40*np.sin(np.pi*np.clip(t*1.06-.10,0,1))**.8+.03)*.12
    return f
simple('plumas',plumas,(-.6,1.25,-1.15),(.6,2.42,-.2),PASO*.7,6200,[raya([(a,b,w,(1,.25,.2)) for a,b,w in PLU])],todo)
simple('punta',punta,(-.4,1.1,-1.5),(.4,1.72,-1.1),PASO*.6,2600,[raya([(a,b,w,(0,.15,1)) for a,b,w in PUN])])
simple('codo',lambda p:np.where(p[:,0]>0,codo(p),E_),(.3,.78,-.25),(.6,1.1,.1),PASO*.5,1000)
if hay('dientes'): v,N,t=malla(dientes,(-.36,1.28,.08),(.36,1.62,.92),PASO*.45,3600); P.mete('dientes',v,N,t,np.full(len(v),.92))
simple('lengua',lengua,(-.25,1.2,.1),(.25,1.45,.85),PASO*.7,900)
simple('bota',bota,(-.18,.16,-.24),(.18,.54,.4),PASO*.6,4200,[lambda v:np.abs(v[:,1]-.215)-.021],lambda p:np.minimum(bota(p),puno(p)))
simple('puno',puno,(-.18,.4,-.2),(.18,.55,.17),PASO*.7,1000)
simple('chasis',chasis,(-.14,.04,-.26),(.14,.23,.44),PASO*.55,2000)
simple('rueda',rueda,(-.06,-.12,-.12),(.06,.12,.12),PASO*.45,1100,[lambda v:np.sqrt(v[:,1]**2+v[:,2]**2)-.045,lambda v:np.sqrt(v[:,1]**2+v[:,2]**2)-.02])
P.guarda('out/rapi.bin'); print(round(time.time()-t0,1),'s')
