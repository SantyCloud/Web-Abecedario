# Draki, dragoncito azul: morrito redondo con colmillos, cuernitos, orejas de abanico, alitas con dos articulaciones, cresta de la nuca a la cola y cola con punta de pica
HU+=['orejaD','orejaI','cuernoD','cuernoI','alaD','alaD2','alaI','alaI2']
def cara(p):
    s=S(p); d=elip(p,(0,1.70,.0),(.40,.385,.40)); d=u(d,elip(p,(0,1.550,.03),(.468,.235,.350)),.13); return u(d,elip(s,(.17,1.73,.27),(.17,.20,.12)),.06)
morro=lambda p:u(elip(p,(0,1.522,.345),(.280,.148,.295)),elip(S(p),(.098,1.618,.545),(.074,.054,.074)),.06)
craneo=lambda p:u(cara(p),morro(p),.11)
quijada=lambda p:elip(p,(0,1.388,.290),(.238,.108,.272))
cabeza0=lambda p:u(craneo(p),quijada(p),.085)
YS=lambda x:1.442+.95*x**2; YB=lambda x:1.360+3.0*x**2 # labio de arriba y de abajo: se juntan en x = ±.2
def labios(p): x,y=np.abs(p[:,0]),p[:,1]; return inter((y-YS(x))/np.sqrt(1+(1.9*x)**2),(YB(x)-y)/np.sqrt(1+(6.*x)**2),.02)
boca=lambda p:np.where(p[:,2]>.0,np.maximum(labios(p),.455-1.9*p[:,0]**2-p[:,2]),E_)
def dentro(p): c=cabeza0(p); return np.where(p[:,2]>.1,np.maximum(labios(p)-.010-np.clip((-c-.02)*.9,0,.3),np.minimum(c+.014,p[:,2]-.505+1.9*p[:,0]**2)),E_)
cabeza=lambda p:resta(cabeza0(p),boca(p),.024)
YM=lambda x:(YS(x)+YB(x))/2
def abajo(v): x=np.abs(v[:,0]); xx=np.minimum(x,.21); h=.045*suave(-cabeza0(v),.05,.13); return suave(-(v[:,1]-YM(xx)+.008),-.011-h,.012+h+.10*suave(x,.15,.25))*suave(v[:,2],.02,.28) # h: al fondo de la boca, el cambio es más suave
def mano(p):
    s=S(p); d=elip(s,(.405,1.045,.32),(.070,.072,.072))
    for a,b in(((.372,1.08,.35),(.350,1.102,.415)),((.413,1.078,.36),(.418,1.095,.435)),((.440,1.035,.35),(.475,1.035,.415))): d=u(d,caps(s,a,b,.036,.032),.03)
    return d
def garras(p):
    s=S(p); d=np.full(len(p),E_)
    for a,b in(((.350,1.102,.422),(.341,1.108,.474)),((.418,1.096,.442),(.421,1.098,.496)),((.476,1.036,.421),(.494,1.030,.470))): d=np.minimum(d,caps(s,a,b,.024,.007))
    return d
def torso(p): d=elip(p,(0,1.02,.03),(.262,.305,.245)); d=u(d,elip(p,(0,.87,-.06),(.268,.230,.265)),.14); return u(d,caps(p,(0,1.18,.02),(0,1.42,.02),.155,.17),.12)
panza=lambda p:elip(p,(0,.99,.32),(.198,.37,.24))
surcos=lambda p:-.0075*np.exp(-np.clip(panza(p)+.012,0,1)/.012)*(np.cos((p[:,1]-.3*p[:,0]**2*4)*2*np.pi/.25)**2-.5)
RC=np.interp(np.linspace(0,1,29),[0,.25,.5,.75,1],[.215,.170,.118,.078,.046])
# ---- abanicos: varillas con una telilla entre ellas (alas y orejas) ----
def abanico(q,brazo,varas,cola,telon,tela,rv): # q = (fuera, arriba, grueso). brazo: puntos del hueso; varas: puntas que salen del último; cola: vuelta al cuerpo; telon: cuánto se comen las ondas del borde
    x,y,z=q[:,0],q[:,1],q[:,2]; W=brazo[-1]; P_=[*brazo,*varas,cola]; d=polig(x,y,P_)-.012; L=[*varas,cola]
    for a,b in zip(L[:-1],L[1:]): # cada onda: un mordisco redondo entre dos puntas
        a,b=V(*a),V(*b); m=(a+b)/2; e=np.linalg.norm(b-a); n=V((b-a)[1],-(b-a)[0])/e; n*=np.sign(n@(m-V(*W))); h=e*telon; R=(e*e/4+h*h)/(2*h); c=m+n*(R-h); d=np.maximum(d,R-np.hypot(x-c[0],y-c[1]))
    t=inter(d,np.abs(z)-tela,.014); v=np.full(len(q),E_)
    for a,b in zip(brazo[:-1],brazo[1:]): v=np.minimum(v,caps(q,(*a,0),(*b,0),rv[0],rv[1]))
    for a in varas: v=np.minimum(v,caps(q,(*W,0),(*a,0),rv[1]*.92,rv[2]))
    return t,v
def ejesde(O,U,Nn): U=V(*U)/np.linalg.norm(U); n=V(*Nn); n-=U*(n@U); n/=np.linalg.norm(n); return V(*O),U,np.cross(n,U),n
AO,AU,AV,AN=ejesde((.080,1.215,-.185),(.96,.16,-.23),(.24,.0,1.)) # raíz del ala, hacia fuera, hacia arriba, de frente
MUN=(.310,.255); VAR=[(.835,.375),(.845,.035),(.560,-.215)]
def enala(p): r=S(p)-AO; a,b,c=r@AU,r@AV,r@AN; return np.stack([a,b,c+.30*np.maximum(a,0)**2-.10*b*b],-1)
def ala2(p): return abanico(enala(p),[(-.02,.0),MUN],VAR,(.02,-.190),.13,.017,(.058,.052,.021))
EO_,EU_,EV_,EN_=ejesde((.385,1.640,-.090),(.86,.26,-.42),(.30,.05,1.))
VOR=[(.205,.225),(.290,.060),(.205,-.085)]
def enoreja(p): r=S(p)-EO_; a,b,c=r@EU_,r@EV_,r@EN_; return np.stack([a,b,c-.55*np.maximum(a,0)**2],-1)
def oreja2(p): return abanico(enoreja(p),[(-.05,.0),(.015,.0)],VOR,(-.04,-.050),.10,.016,(.056,.044,.021))
# ---- cresta: placas redondeadas de la nuca a la cola ----
def normal(i): a,b=COLA[max(i-1,0)],COLA[min(i+1,28)]; e=(b-a)/np.linalg.norm(b-a); return V(0,-e[2],e[1])*(1 if -e[2]>0 or i>18 else -1)
PLA=[((0,1.495,-.385),(0,-.05,-1.),.155,.105,'cabeza',0),((0,1.285,-.150),(0,.35,-.94),.150,.095,'pecho',0),((0,1.115,-.195),(0,.30,-.95),.165,.105,'pecho',0),((0,.945,-.285),(0,.50,-.87),.165,.105,'cadera',0)]
for i,h in((7,.150),(11,.135),(15,.120),(19,.100),(23,.080)): n=normal(i); PLA.append((tuple(COLA[i]+n*RC[i]*.86),tuple(n),h,h*.66,'cola',i))
def placa(p,c,n,h,w):
    c,n=V(*c),V(*n)/np.linalg.norm(n); e=V(0,-n[2],n[1]); r=p-c; a,b=r@e,r@n; a=a*(1 if e[1]<0 else -1); f=polig(a,b,[(-w*.9,-.05),(-w*.70,h*.10),(w*.38,h*.94),(w*.52,h*.90),(w*.85,-.05)])-.028; return inter(f*.92,np.abs(p[:,0])-.043+.026*np.clip(b/h,0,1),.040)
placas=lambda p:[placa(p,*g[:4]) for g in PLA]
# ---- punta de la cola ----
PB=V(*COLA[27]); PE=V(0,1.,.06); PE/=np.linalg.norm(PE)
def pica(p): r=p-PB; h=r@PE; q=r-h[:,None]*PE; rr=np.sqrt((q[:,0]*1.25)**2+q[:,2]**2); return (polig(rr,h,[(-.01,.292),(.030,.232),(.106,.092),(.098,.060),(.040,.075),(-.01,.075)])-.034)*.85
velo=lambda p:np.minimum.reduce([*ala2(p),*oreja2(p),*placas(p),pica(p)])
def dedonde(v):
    D={}; m=v[:,0]>=0; al=np.minimum(*ala2(v)); q=enala(v); f=(q[:,0]-MUN[0])*.75+(MUN[1]-q[:,1])*-.10; o=np.minimum(*oreja2(v))
    for l,k in(('D',m),('I',~m)): D['ala'+l]=np.where(k,al+.16*np.maximum(f,0),E_); D['ala'+l+'2']=np.where(k,al+.16*np.maximum(.07-f,0),E_); D['oreja'+l]=np.where(k,o,E_)
    for d,(_,_,_,_,h,i) in zip(placas(v),PLA):
        for k,x in(tramoscola(np.full(len(v),float(i)),d) if h=='cola' else {h:d}).items(): D[k]=np.minimum(D.get(k,E_),x)
    D['cola4']=np.minimum(D['cola4'],pica(v)); return D
def de(k): # qué pieza es cada vértice: 0 telilla, 1 varilla (cada una es una malla aparte: los bordes salen perfectos)
    def g(v): a,b=ala2(v); c,d=oreja2(v); r=np.minimum.reduce([*placas(v),pica(v)]); D=np.abs(np.stack([a,b,c,d,r])).argmin(0); return np.where((D==k)|(D==k+2),-1.,1.)
    return g
# ---- cuernitos ----
CU=spline([(.190,2.015,.045),(.250,2.170,.020),(.292,2.300,-.040),(.285,2.415,-.130)],17); RU=np.interp(np.linspace(0,1,17),[0,.35,.75,1],[.084,.075,.048,.020])
def cuernos(p): d,t=cadena(S(p),CU,RU); return d+.0045*np.exp(-(((t/2.7+.1)%1-.5)/.10)**2)
anillos=lambda p:(lambda t:(np.abs((t/2.7+.1)%1-.5)-.13)*.12)(cadena(S(p),CU,RU)[1])
# ---- mallas ----
manchas=lambda p:np.minimum.reduce([elip(S(p),(x,y,z),(r,r,r)) for x,y,z,r in((.215,1.02,-.16,.052),(.135,1.13,-.20,.040),(.205,.86,-.26,.046),(.125,.86,-.46,.056),(.150,.73,-.62,.044),(.100,.80,-.80,.044),(.085,.74,-1.00,.032),(.320,.80,.02,.050),(.300,.70,-.08,.034),(.300,1.17,-.02,.036))])
crema=lambda v:np.minimum.reduce([np.maximum(panza(v),v[:,1]-1.36),np.maximum(quijada(v)-.016,v[:,1]-YM(np.minimum(np.abs(v[:,0]),.23))),garras(v)-.004])
piel([crema,manchas,dentro],lambda v:elip(S(v),(.350,1.560,.25),(.105,.078,.12)))
parte=lambda f,k:lambda p:f(p)[k]
ALA=((-1.02,.80,-.56),(1.02,1.92,-.04)); ORE=((-.82,1.40,-.40),(.82,2.02,.06))
malla2('velo',parte(ala2,0),*ALA,.0095,2000,[de(1),de(0)],dedonde,ao=lambda p:np.minimum(velo(p),todo(p)),k=.5,mas=[(parte(ala2,1),*ALA,.0095,2700),(parte(oreja2,0),*ORE,.0085,1000),(parte(oreja2,1),*ORE,.0085,1300),(lambda p:np.minimum.reduce([*placas(p),pica(p)]),(-.17,.55,-1.52),(.17,1.66,-.12),.0095,3600)])
for l,x in(('D',1),('I',-1)): rigida('cuerno'+l,(lambda x:lambda p:np.where(p[:,0]*x>0,cuernos(p),E_))(x),(min(.08*x,.40*x),1.95,-.22),(max(.08*x,.40*x),2.48,.16),.0058,1500,[anillos],k=.02)
rigida('narices',lambda p:elip(S(p)-V(*pega(cabeza0,.103,1.630,.70))-V(0,-.001,-.004),(0,0,0),(.021,.015,.012),rot('z',-22)@rot('x',-28)),(-.15,1.58,.50),(.15,1.68,.68),.0042,420)
FZ=pega(cabeza0,.112,1.452,.7)[2]-.022
rigida('dientes',lambda p:caps(S(p),(.112,1.462,FZ),(.108,1.408,FZ+.006),.021,.007),(-.15,1.38,FZ-.05),(.15,1.50,FZ+.05),.0045,360)
rigida('lengua',lambda p:np.maximum(elip(p,(0,1.342,.415),(.112,.050,.140),rot('x',-8)),cabeza0(p)+.020),(-.2,1.25,.1),(.2,1.46,.66),.009,640)
linea=[pega(cabeza,x,YS(x)+.30*max(x-.205,0),.50) for x in np.linspace(.180,.272,9)]; hilos('boquita',[([l*V(k,1,1) for l in linea],[.0110,.0105,.0085,.0045]) for k in(1,-1)])
botones('pecas',cabeza,[(.300,1.632,.34,.017),(.345,1.618,.30,.014),(.330,1.660,.31,.013)],alto=.20)
# ---- hecho bola, con la cresta alrededor ----
def espira(p):
    r=np.hypot(p[:,1],p[:,2]); a=np.arctan2(p[:,1],p[:,2]); g=(r/.27-a/(2*np.pi))%1; return np.maximum((np.abs(g-.5)-.17)*.25,np.maximum(r-.66,.05-r))
bolita=lambda p:elip(p,(0,0,0),(.58,.74,.74))
def pinchos(p):
    m=nada(p)
    for g in np.arange(8)*32.+40: a=np.radians(g); n=V(0,np.sin(a),np.cos(a)); e=V(0,n[2],-n[1]); r=p-n*.70; x,y=r@e,r@n; m=np.minimum(m,inter((polig(x,y,[(-.145,-.05),(-.115,.03),(.05,.235),(.09,.215),(.135,-.05)])-.022)*.92,np.abs(p[:,0])-.052+.02*np.clip(y/.23,0,1),.028))
    return m
ovillo=lambda p:np.minimum(bolita(p)-.026*suave(-espira(p),-.022,.030),pinchos(p))
rigida('ovillo',ovillo,(-.64,-1.02,-1.02),(.64,1.02,1.02),.016,5200,[espira,lambda v:np.full(len(v),1.),lambda v:pinchos(v)-bolita(v)])
guarda('draki')
