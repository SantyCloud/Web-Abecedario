# Capi, capibara: cabezota de hocico cuadrado y blandito, orejitas redondas, flequillo despeinado, dientecillos, rabito de pompón y su mandarina en equilibrio
HU+=['orejaD','orejaI','flequi']
def cara(p):
    s=S(p); d=elip(p,(0,1.70,.0),(.40,.385,.40)); d=u(d,elip(p,(0,1.545,.03),(.478,.245,.355)),.13); return u(d,elip(s,(.17,1.73,.27),(.17,.20,.12)),.06)
morro=lambda p:caja(p,(0,1.512,.350),(.262,.150,.312),.132,rot('x',-4)) # el hocico: una caja muy redondeada
craneo=lambda p:u(cara(p),morro(p),.10)
quijada=lambda p:u(caja(p,(0,1.372,.325),(.190,.078,.245),.074),elip(S(p),(.13,1.39,.10),(.19,.15,.22)),.10)
cabeza0=lambda p:u(craneo(p),quijada(p),.030)
YS=lambda x:1.400+1.5*x**2; YB=lambda x:1.352+4.4*x**2 # labio de arriba y de abajo: se juntan en x = ±.13
def labios(p): x,y=np.abs(p[:,0]),p[:,1]; return inter((y-YS(x))/np.sqrt(1+(3.*x)**2),(YB(x)-y)/np.sqrt(1+(8.8*x)**2),.016)
boca=lambda p:np.where(p[:,2]>.0,np.maximum(labios(p),-(cabeza0(p)+.17)),E_)
def dentro(p): c=cabeza0(p); return np.where(p[:,2]>.1,np.maximum(labios(p)-.008-np.clip((-c-.02)*.9,0,.3),c+.012),E_)
cabeza=lambda p:resta(cabeza0(p),boca(p),.022)
def abajo(v): x=np.abs(v[:,0]); xx=np.minimum(x,.16); h=.045*suave(-cabeza0(v),.05,.13); return suave(-(v[:,1]-(YS(xx)+YB(xx))/2+.006),-.010-h,.012+h+.13*suave(x,.10,.19))*suave(v[:,2],.02,.30) # h: al fondo de la boca, el cambio es más suave
# ---- cuerpo de barrilete ----
def torso(p):
    d=elip(p,(0,1.005,.040),(.308,.315,.285)); d=u(d,elip(p,(0,.865,-.040),(.302,.240,.295)),.14); return u(d,caps(p,(0,1.18,.02),(0,1.42,.02),.17,.18),.12)
panza=lambda p:elip(p,(0,.965,.375),(.238,.36,.265))
def mano(p):
    s=S(p); d=elip(s,(.405,1.045,.318),(.074,.074,.078))
    for a in((.358,1.078,.372),(.394,1.096,.386),(.428,1.082,.384),(.452,1.048,.366)): d=u(d,elip(s,a,(.029,.031,.035)),.014)
    return d
def cola(p): d=elip(p,(0,.915,-.345),(.092,.092,.085)); d=u(d,caps(p,(0,.95,-.38),(0,1.00,-.44),.050,.018),.03); return d,6.4*suave(-p[:,2],.29,.36)
def calcetin(v): # manitas más oscuras
    s=S(v); e=V(*MU)-V(*CO); e/=np.linalg.norm(e); return np.where(np.minimum(ante(v),mano(v))<.05,.4*(.150-(s-V(*CO))@e),E_)
def nariz(v): x,y=v[:,0],v[:,1]; return np.where(v[:,2]>.42,(np.sqrt((np.abs(x)/.182)**4+(np.abs(y-1.640)/.108)**4)**.5-1)*.10,E_) # la trufa: un parche redondeado que sube por encima del hocico
# ---- orejitas ----
OB=V(.318,1.955,-.06); OU=V(.76,.70,-.06); OU/=np.linalg.norm(OU); ON=V(.12,.0,1.); ON-=OU*(ON@OU); ON/=np.linalg.norm(ON); OW=np.cross(OU,ON)
def orej(p): s=S(p)-OB; return s@OW,s@OU,s@ON
def oreja(p): x,y,z=orej(p); q=np.stack([x,y,z+.9*x*x],-1); d=elip(q,(0,.125,0),(.122,.128,.058)); d=u(d,caps(q,(0,-.03,0),(0,.08,0),.085,.095)*1.,.03); return resta(np.maximum(d,np.abs(q[:,2])-.062),elip(q,(0,.135,.066),(.076,.080,.048)),.024)
interior=lambda p:(lambda x,y,z:np.maximum(np.hypot(x/.080,(y-.135)/.084)*.08-.08,-z-.0))(*orej(p))
# ---- pelo: flequillo y greñas de la nuca ----
def mechon(pts,rs,n=15): L=spline(pts,n); r=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(rs)),rs); return lambda p:cadena(p,L,r)[0]
FLE=[mechon([(-.050,2.010,.375),(-.045,1.950,.462),(-.010,1.890,.498),(.052,1.862,.500)],[.050,.052,.036,.007]),mechon([(.045,2.015,.375),(.070,1.965,.455),(.112,1.930,.480),(.165,1.925,.470)],[.044,.044,.028,.006]),mechon([(-.120,2.010,.360),(-.135,1.955,.440),(-.115,1.905,.475),(-.070,1.880,.488)],[.040,.040,.026,.006])]
GRE=[mechon([(x,y,z),(x*1.12,y-.10,z-.075),(x*1.18,y-.20,z-.060),(x*1.35,y-.265,z-.115)],[.085,.092,.058,.010]) for x,y,z in((0,1.66,-.345),(.150,1.67,-.315),(-.150,1.67,-.315),(.275,1.69,-.235),(-.275,1.69,-.235))]
flequillo=lambda p:np.minimum.reduce([u(FLE[0](p),FLE[1](p),.012),FLE[2](p)])
grenas=lambda p:np.minimum.reduce([f(p) for f in GRE])
velo=lambda p:np.minimum.reduce([oreja(p),flequillo(p),grenas(p)])
def dedonde(v): o=oreja(v); return {'orejaD':np.where(v[:,0]>=0,o,E_),'orejaI':np.where(v[:,0]<0,o,E_),'flequi':flequillo(v),'cabeza':grenas(v)}
def soloreja(g): return lambda v:np.where(oreja(v)<np.minimum(flequillo(v),grenas(v)),g(v),E_)
# ---- mallas ----
cuerpos=lambda v:{'cadera':np.minimum(elip(v,(0,.865,-.040),(.302,.240,.295)),np.where(v[:,2]<-.34,E_,cola(v)[0])),'pecho':u(elip(v,(0,1.10,.040),(.303,.245,.280)),caps(v,(0,1.2,.02),(0,1.36,.02),.17),.1)}
piel([lambda v:np.maximum(panza(v),v[:,1]-1.34),lambda v:np.minimum(nariz(v),calcetin(v)),dentro],lambda v:elip(S(v),(.360,1.545,.24),(.105,.080,.12)),mas=cuerpos)
malla2('velo',velo,(-.62,1.30,-.62),(.62,2.24,.56),.0105,7400,[soloreja(lambda v:np.full(len(v),-1.)),soloreja(interior)],dedonde,ao=lambda p:np.minimum(velo(p),todo(p)))
rigida('paletas',lambda p:caja(S(p),(.0300,1.394,.628),(.0275,.034,.017),.014,rot('x',-6)),(-.09,1.34,.58),(.09,1.45,.68),.0045,420)
rigida('lengua',lambda p:np.maximum(elip(p,(0,1.335,.505),(.088,.040,.120)),cabeza0(p)+.016),(-.12,1.26,.34),(.12,1.40,.66),.008,420)
rigida('narices',lambda p:elip(S(p)-V(*pega(cabeza0,.088,1.592,.72))-V(0,0,-.004),(0,0,0),(.034,.021,.014),rot('z',22)@rot('x',-14)),(-.14,1.55,.56),(.14,1.63,.70),.0045,480)
F_=[pega(cabeza,0,y,.70) for y in np.linspace(1.535,YS(0)+.012,7)]; C_=[pega(cabeza,x,YS(x)+.35*max(x-.125,0),.66) for x in np.linspace(.112,.196,8)]
hilos('boquita',[(F_,[.0085,.0085])]+[([l*V(k,1,1) for l in C_],[.0100,.0095,.0080,.0040]) for k in(1,-1)])
# ---- la mandarina ----
MB=V(0,2.215,-.030)
def fruta(p): q=p-MB-V(0,.130,0); a=np.arctan2(q[:,0],q[:,2]); r=np.hypot(q[:,0],q[:,2]); d=elip(q,(0,0,0),(.158,.134,.158))-.0012*np.cos(a*9)*suave(r,.02,.12); return resta(d,elip(q,(0,.150,0),(.050,.030,.050)),.03)
def rabillo(p): q=p-MB-V(0,.130,0); return caps(q,(0,.105,0),(.008,.158,-.004),.017,.014)
def hojita(p): q=p-MB; d,t,x=hoja(q,(.005,.262,.0),(.225,.335,.045),.070,.020,(-.35,1.,.1)); return resta(d,np.abs(x)*.07-.0035+.02*np.maximum(t-.9,0),.004)
def fruton(p): return np.minimum.reduce([fruta(p),rabillo(p),hojita(p)])
rigida('mandarina',fruton,(-.19,2.19,-.22),(.27,2.60,.17),.0072,2400,[lambda v:hojita(v)-np.minimum(fruta(v),rabillo(v)),lambda v:rabillo(v)-np.minimum(fruta(v),hojita(v))],k=.012)
# ---- hecho bola, con las orejitas y la mandarina asomando ----
def espira(p):
    r=np.hypot(p[:,1],p[:,2]); a=np.arctan2(p[:,1],p[:,2]); g=(r/.27-a/(2*np.pi))%1; return np.maximum((np.abs(g-.5)-.17)*.25,np.maximum(r-.66,.05-r))
gajo=lambda p:elip(p,(0,.915,.02),(.190,.165,.190))
rabo=lambda p:hoja(p,(.0,1.05,.02),(.20,1.13,.16),.075,.026,(-.3,1.,-.3))[0]
bolita=lambda p:elip(p,(0,0,0),(.62,.78,.78))
def orejas2(p): s=S(p); return resta(elip(s,(.30,.70,.36),(.130,.130,.070),rot('x',-28)),elip(s,(.30,.722,.425),(.082,.082,.055),rot('x',-28)),.02)
def ovillo(p): return np.minimum.reduce([u(bolita(p),orejas2(p),.03)-.026*suave(-espira(p),-.022,.030),gajo(p),rabo(p)])
rigida('ovillo',ovillo,(-.68,-.84,-.84),(.68,1.22,.84),.016,5600,[espira,lambda v:gajo(v)-np.minimum(bolita(v),rabo(v)),lambda v:rabo(v)-np.minimum(gajo(v),bolita(v))])
guarda('capi')
