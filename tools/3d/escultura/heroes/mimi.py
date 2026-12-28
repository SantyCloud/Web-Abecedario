# Mimi, gatita unicornio: orejas, cuernito en espiral, crin y cola de helado pastel, bigotes finos y boquita de gato
HU+=['orejaD','orejaI','cuerno','crin1','crin2','mecD','mecI']
def cara(p):
    s=S(p); d=elip(p,(0,1.70,.0),(.40,.385,.40)); d=u(d,elip(p,(0,1.555,.07),(.462,.232,.345)),.13); d=u(d,elip(s,(.17,1.73,.27),(.17,.20,.12)),.06); d=u(d,elip(s,(.190,1.592,.292),(.165,.082,.152)),.05) # el moflete sube y abraza el ojo por abajo
    d=u(d,caps(s,(.36,1.535,.06),(.555,1.505,-.02),.090,.022),.08); return u(d,caps(s,(.33,1.455,.06),(.475,1.395,.0),.080,.020),.06) # mofletes con mechoncitos
morro=lambda p:elip(S(p),(.074,1.512,.372),(.108,.080,.110))
craneo=lambda p:u(cara(p),morro(p),.035)
quijada=lambda p:elip(p,(0,1.408,.285),(.150,.092,.145))
cabeza0=lambda p:u(craneo(p),quijada(p),.05)
labios=lambda p:inter((np.hypot(p[:,0]/.098,(p[:,1]-1.452)/.082)-1)*.080,p[:,1]-1.468,.02)
boca=lambda p:np.where(p[:,2]>.0,np.maximum(labios(p),-(cabeza0(p)+.15)),E_)
def dentro(p): c=cabeza0(p); return np.where(p[:,2]>.1,np.maximum(np.maximum(labios(p)-.010-np.clip((-c-.02)*.8,0,.05),c+.014),-morro(p)+.004),E_)
cabeza=lambda p:u(resta(u(cara(p),quijada(p),.05),boca(p),.020),morro(p),.026)
def abajo(v): x=np.abs(v[:,0]); return suave(-(v[:,1]-1.437-1.2*x**2),-.012,.014)*suave(v[:,2],.08,.26)*(1-suave(x,.10,.22))*suave(morro(v),.0,.012)
def mano(p):
    s=S(p); d=elip(s,(.405,1.045,.320),(.076,.076,.082))
    for a in((.362,1.072,.372),(.405,1.092,.382),(.446,1.066,.372)): d=u(d,elip(s,a,(.034,.034,.036)),.016)
    return d
RC=np.interp(np.linspace(0,1,29),[0,.2,.5,.8,1],[.135,.095,.075,.06,.03])
panza=lambda p:elip(p,(0,.99,.30),(.190,.37,.24))
# ---- orejas ----
OB=V(.262,2.00,-.03); OU=V(.44,1,-.06); OU/=np.linalg.norm(OU); ON=V(.30,.0,1.); ON-=OU*(ON@OU); ON/=np.linalg.norm(ON); OW=np.cross(OU,ON)
TRI=[(-.150,-.07),(.0,.345),(.150,-.07)]
TR2=[(-.082,-.04),(.0,.235),(.082,-.04)]
def orej(p): s=S(p)-OB; x,y,z=s@OW,s@OU,s@ON; return x,y,z,polig(x,y,TRI)-.055
def oreja(p): x,y,z,f=orej(p); h=z+.35*x*x*2; hueco=elip(np.stack([x,y,h],-1),(0,.10,.092),(.140,.225,.080)); return resta(inter(f*.9,np.abs(h)-.070+.125*np.clip(y,0,.36),.045),hueco,.03)
interior=lambda p:(lambda x,y,z,f:np.maximum(polig(x,y,TR2)-.028,-(z+.7*x*x)-.02))(*orej(p))
# ---- mechones de helado: cada uno, un color ----
def mechon(pts,rs,n=17): L=spline(pts,n); r=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(rs)),rs); return lambda p:cadena(p,L,r)[0]
E=lambda l:[(-a,b,c) for a,b,c in l]
A1=[(.17,1.76,-.30),(.27,1.56,-.42),(.29,1.33,-.40),(.22,1.17,-.36),(.29,1.04,-.42)]; RA1=[.10,.135,.115,.070,.012]
A2=[(.33,1.74,-.17),(.435,1.58,-.23),(.455,1.40,-.20),(.385,1.275,-.17),(.46,1.17,-.20)]; RA2=[.07,.095,.082,.050,.010]
CRIN=[('crin',0,mechon([(0,1.78,-.34),(.03,1.56,-.52),(-.02,1.30,-.55),(.02,1.08,-.45),(-.05,.92,-.52)],[.13,.175,.150,.095,.014])),('crin',1,mechon(A1,RA1)),('crin',2,mechon(E(A1),RA1)),('mecD',2,mechon(A2,RA2)),('mecI',1,mechon(E(A2),RA2)),
      ('crin',3,mechon([(.07,1.80,-.36),(.13,1.64,-.545),(.12,1.42,-.60),(.07,1.27,-.57),(.12,1.17,-.62)],[.07,.085,.070,.045,.010])),('cabeza',0,mechon([(-.045,1.995,.375),(-.020,1.930,.445),(.020,1.880,.470),(.062,1.878,.470)],[.045,.044,.028,.007],11))]
def crin(p): return np.minimum.reduce([f(p) for _,_,f in CRIN])
# ---- cola: cuatro sabores enroscados ----
FI=spline([(0,.76,-.48),(0,.70,-.74),(0,.76,-1.02),(0,.98,-1.22),(0,1.24,-1.28),(0,1.47,-1.20),(0,1.60,-1.06)],37)[:,1:]; RF=np.interp(np.linspace(0,1,37),[0,.12,.35,.62,.82,.95,1],[.060,.105,.170,.205,.150,.055,.012])
def algodon(p):
    d=np.full(len(p),1e3); t=np.zeros(len(p)); w=np.zeros(len(p)); y=p[:,1:]
    for i in range(36):
        a,b=FI[i],FI[i+1]; e=b-a; L=np.linalg.norm(e); e=e/L; r=y-a; h=np.clip(r@e/L,0,1); c=r-(h*L)[:,None]*e; w0=c@np.array([-e[1],e[0]]); q0=np.sqrt((c*c).sum(-1)+p[:,0]**2); m=q0<d; d=np.where(m,q0,d); t=np.where(m,i+h,t); w=np.where(m,w0,w)
    f=(np.arctan2(p[:,0],w)-t/36*2*np.pi*1.15)%(2*np.pi); R=np.interp(t,np.arange(37),RF); return (d-R*(.80+.25*np.sqrt(np.sin(2*f)**2+.012)))*.75,t,f,R
def velo(p): return np.minimum.reduce([oreja(p),crin(p),algodon(p)[0]])
def sabor(k): # zona k: el color k de cada mechón y de cada vuelta de la cola
    def g(v):
        c=[f(v) for _,_,f in CRIN]; si=np.minimum.reduce([x for x,(_,q,_) in zip(c,CRIN) if q==k]); no=np.minimum.reduce([x for x,(_,q,_) in zip(c,CRIN) if q!=k]); a,t,f,R=algodon(v); o=oreja(v)
        z=(np.abs((f-(k+.5)*np.pi/2+np.pi)%(2*np.pi)-np.pi)-np.pi/4)*np.maximum(R,.03); r=(si-no)*.5; r=np.where(a<np.minimum(np.minimum(si,no),o),z,r); return np.where(o<np.minimum(np.minimum(si,no),a),interior(v) if k==1 else 1.,r)
    return g
def dedonde(v):
    D={h:np.full(len(v),E_) for h in('crin1','crin2','mecD','mecI','cabeza','orejaD','orejaI')}; o=oreja(v); D['orejaD']=np.where(v[:,0]>=0,o,E_); D['orejaI']=np.where(v[:,0]<0,o,E_)
    for h,_,f in CRIN:
        x=f(v)
        if h=='crin': D['crin1']=np.minimum(D['crin1'],x+.10*np.maximum(1.42-v[:,1],0)); D['crin2']=np.minimum(D['crin2'],x+.10*np.maximum(v[:,1]-1.24,0))
        else: D[h]=np.minimum(D[h],x)
    a,t,_,_=algodon(v); D.update(tramoscola(np.clip(6.3+t/36*24,6.3,27),a)); return D
# ---- cuerno en espiral ----
CA,CB=V(0,2.15,.090),V(0,2.56,.175); CE=(CB-CA)/np.linalg.norm(CB-CA); CN=np.cross((1.,0,0),CE)
def giro(p): r=p-CA; h=r@CE; return r,h,np.arctan2(r[:,0],r@CN),largo(r-h[:,None]*CE)
def cuerno(p): r,h,a,d=giro(p); R=np.interp(h,[-.05,.0,.39,.42],[.078,.074,.012,.0]); return inter((d-R*(.90+.16*np.abs(np.cos((a+h*42)/2))))*.7,h-.415,.01)
veta=lambda p:(lambda r,h,a,d:(np.abs(((a+h*42)/(2*np.pi)+.5)%1-.5)-.15)*.10)(*giro(p))
def calcetin(v): s=S(v); e=V(*MU)-V(*CO); e/=np.linalg.norm(e); return np.where(np.minimum(ante(v),mano(v))<.05,.4*(.135-(s-V(*CO))@e),E_)
# ---- mallas ----
piel([lambda v:np.minimum(np.maximum(panza(v),v[:,1]-1.40),np.maximum(u(morro(v)-.020,quijada(v)+.004,.08),.05-v[:,2])),calcetin,dentro],lambda v:elip(S(v),(.330,1.550,.29),(.105,.072,.11)))
malla2('velo',velo,(-.62,.45,-1.55),(.62,2.45,.56),.0125,10200,[sabor(1),sabor(2),sabor(3)],dedonde,ao=lambda p:np.minimum(velo(p),todo(p)))
rigida('cuerno',cuerno,(-.1,2.08,-.02),(.1,2.60,.26),.0065,1500,[veta],k=.03)
rigida('dientes',lambda p:caps(S(p),(.054,1.458,.420),(.052,1.424,.427),.015,.005),(-.09,1.39,.38),(.09,1.49,.46),.0045,260)
rigida('lengua',lambda p:np.maximum(elip(p,(0,1.375,.325),(.082,.045,.105)),cabeza0(p)+.018),(-.1,1.3,.2),(.1,1.44,.45),.008,420)
def hoci(p): x,y=p[:,0],p[:,1]-1.578; return u(elip(p,(0,1.584,.474),(.046,.026,.026)),elip(p,(0,1.566,.476),(.020,.024,.022)),.03)
rigida('nariz',hoci,(-.07,1.52,.42),(.07,1.63,.53),.005,420)
M_=[(0,1.550),(.004,1.505),(.018,1.470),(.050,1.440),(.090,1.434),(.128,1.452),(.152,1.486)]
linea=[pega(cabeza,x,y,.49) for x,y in spline([(a,b,0) for a,b in M_],19)[:,:2]]; hilos('boquita',[(linea,[.0085,.0085,.0085,.007]),([l*V(-1,1,1) for l in linea],[.0085,.0085,.0085,.007])])
B_=[[(.135,1.535,.445),(.27,1.560,.475),(.43,1.560,.45)],[(.135,1.505,.445),(.27,1.500,.475),(.42,1.472,.45)]]
hilos('bigotes',[(spline([(sx*a,b,c) for a,b,c in l],9),[.0075,.0065,.0025]) for l in B_ for sx in(1,-1)],6)
def rizos(p,L=(0,1,2,3,4)):
    s=S(p); m=nada(p)
    for i,g in enumerate((58,92,126,160,194)):
        if i not in L: continue
        a=np.radians(g); f=lambda r,da:(r*np.sin(a+da),r*np.cos(a+da)); (y0,z0),(y1,z1),(y2,z2)=f(.62,0),f(.88,.10),f(.98,.36); k=u(caps(s,(.10,y0,z0),(.15,y1,z1),.16,.125),caps(s,(.15,y1,z1),(.17,y2,z2),.125,.03),.03); m=np.minimum(m,k)
    return m
def ovillo(p): d=elip(p,(0,0,0),(.57,.74,.74)); m=rizos(p); return np.minimum(d-.026*suave(-espira(p),-.022,.030),m)
def espira(p):
    r=np.hypot(p[:,1],p[:,2]); a=np.arctan2(p[:,1],p[:,2]); g=(r/.27-a/(2*np.pi))%1; return np.maximum((np.abs(g-.5)-.17)*.25,np.maximum(r-.66,.05-r))
rigida('ovillo',ovillo,(-.64,-1.06,-1.06),(.64,1.06,1.06),.017,6200,[espira]+[(lambda L,Q:lambda v:np.maximum(rizos(v,L)-rizos(v,Q),.034-elip(v,(0,0,0),(.57,.74,.74))))(L,Q) for L,Q in(((0,3),(1,2,4)),((1,4),(0,2,3)))])
guarda('mimi')
