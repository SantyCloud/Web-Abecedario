"""Ropa de Rapi: cascos, piezas de los patines, ovillo (pose bola) y estelas → 3d/ropa.bin.   python rapi_extra.py [salida] [piezas,separadas]
Cada prenda es una sola malla: el color base y hasta tres zonas nítidas (las partes que van encima)."""
import sys,time; from sdf import *
from scipy.spatial import cKDTree
ARG=sys.argv[1:]; sys.argv=sys.argv[:1]
exec(open('rapi.py').read().split('K=.05;')[0]) # las formas del cuerpo, para que todo encaje
t0=time.time(); SAL=ARG[0] if ARG else '../../../3d/ropa.bin'; QUE=ARG[1].split(',') if len(ARG)>1 else None; P=Paquete(); K=.05
def prenda(n,partes,lo,hi,paso,tri,pinta={},ao=None):
    """partes: [base, zona1, zona2, zona3]; pinta: {i: forma} colorea sobre la base sin relieve"""
    if QUE and n not in QUE: return
    f=lambda p:np.minimum.reduce([g(p) for g in partes if g]); v,N,t=malla(f,lo,hi,paso,tri); D=[g(v) if g else np.full(len(v),E_) for g in partes]; m=[]
    for i in range(1,4):
        a=np.minimum.reduce(D[:i])-D[i] if i<len(D) else np.full(len(v),-1.)
        if i in pinta: a=np.maximum(a,np.minimum(-pinta[i](v),np.minimum.reduce(D[1:]+[np.full(len(v),E_)])-D[0]+.02))
        m.append(a/K)
    P.mete(n,v,N,t,sombra(ao or f,v,N),np.stack(m+[-np.ones(len(v))],-1))
def conCabeza(*g): return lambda p:np.minimum.reduce([x(p) for x in g if x]+[cuerpo(p)])
def ejes(p,c,g): c=V(*c); g=np.radians(g); q=p-c; return np.stack([q[:,0],q[:,1]*np.cos(g)-q[:,2]*np.sin(g),q[:,1]*np.sin(g)+q[:,2]*np.cos(g)],-1) # y = arriba del sombrero, z = delante
def toro(p,c,n,R,r):
    q=p-V(*c); n=V(*n); n/=np.linalg.norm(n); h=q@n; a=largo(q-h[:,None]*n); return np.sqrt((a-R)**2+h*h)-r
def disco2(p,c,n,R,h,b): # botón redondo
    q=p-V(*c); n=V(*n); n/=np.linalg.norm(n); y=np.abs(q@n)-h; a=largo(q-(q@n)[:,None]*n)-R; w=np.stack([a,y],-1)+b; return largo(np.maximum(w,0))+np.minimum(w.max(-1),0)-b
EST=[(np.sin(i*np.pi/5)*(1 if i%2==0 else .56),np.cos(i*np.pi/5)*(1 if i%2==0 else .56)) for i in range(10)]
def pegada(p,c,n,forma,esc,giro=0): # figura plana pegada a una superficie: (x,y) en su plano
    q=p-V(*c); n=V(*n); n/=np.linalg.norm(n); a=np.cross((0,1,0),n); a/=np.linalg.norm(a); b=np.cross(n,a); x,y=q@a,q@b; g=np.radians(giro); return forma((x*np.cos(g)-y*np.sin(g))/esc,(x*np.sin(g)+y*np.cos(g))/esc)*esc,q@n
estrella2=lambda x,y:polig(x,y,EST)-.12
# ---- aviador: gorro de cuero con borreguito y gafas ----
gorro=lambda p,g=.045:u(craneo(p)-g,elip(p,(0,1.755,-.015),(.435,.43,.45)),.05)
def zonaA(p): s=S(p); q=np.stack([s[:,0]*0,s[:,1],s[:,2]],-1); oreja=np.where(s[:,0]>.12,caps(q,(0,1.78,-.10),(0,1.52,-.055),.17,.135),E_); return u(corte(p),oreja,.10)
cuero=lambda p:inter(gorro(p),zonaA(p),.03)
borrego=lambda p:np.sqrt((gorro(p)+.004)**2+(zonaA(p)*.9)**2)-.046
GA=(.150,2.075,.315); GN=(.20,.62,.76)
gafas=lambda p:np.minimum(toro(S(p),GA,GN,.112,.036),caps(p,(-.05,2.10,.36),(.05,2.10,.36),.026))
def correa(p): h=(p-V(0,2.05,.31))@V(0,.952,-.306); return inter(np.abs(gorro(p)-.012)-.014,np.abs(h)-.046,.012)
def barbo(p): s=S(p); return np.minimum(caps(s,(.375,1.43,-.05),(.33,1.27,-.03),.026,.022),E_)
hebilla=lambda p:caja(S(p),(.345,1.30,-.035),(.032,.036,.036),.014)
prenda('aviador',[lambda p:np.minimum(cuero(p),barbo(p)),borrego,correa,lambda p:np.minimum(gafas(p),hebilla(p))],(-.56,1.2,-.56),(.56,2.3,.6),.0125,8500,{},conCabeza(cuero,gafas))
prenda('lentes',[lambda p:elip(S(p)-V(*GA),(0,0,0),(.104,.104,.052),np.stack([np.cross((0,1,0),V(*GN)/np.linalg.norm(GN))/np.linalg.norm(np.cross((0,1,0),V(*GN)/np.linalg.norm(GN))),np.cross(V(*GN)/np.linalg.norm(GN),np.cross((0,1,0),V(*GN)/np.linalg.norm(GN))/np.linalg.norm(np.cross((0,1,0),V(*GN)/np.linalg.norm(GN)))),V(*GN)/np.linalg.norm(GN)],1))],(-.32,1.9,.2),(.32,2.25,.48),.009,900)
# ---- pirata: tricornio con galón, pañuelo y tibias ----
CP=(0,1.855,-.025); RT=lambda a:.555+.095*np.cos(3*a); HT=lambda a:.235-.045*np.cos(3*a); TUM=.30
def pol(p): q=ejes(p,CP,21); return q,np.hypot(q[:,0],q[:,2]),np.arctan2(q[:,0],q[:,2])
def ala(p):
    q,r,a=pol(p); h=q[:,1]; R=RT(a); H=HT(a); w=np.abs(r-R-TUM*np.maximum(h,0)+.05*np.exp(-np.maximum(h,0)/.05))*.82-.027; w=inter(w,np.maximum(-h-.02,h-H),.02); base=np.maximum(np.abs(h+.004)-.026,r-R+.02); return u(w,base,.05)*.9
copaP=lambda p:(lambda q:inter(elip(q,(0,.0,0),(.415,.40,.42)),-q[:,1]-.02,.02))(ejes(p,CP,21))
def galon(p): q,r,a=pol(p); H=HT(a); return (np.sqrt((r-RT(a)-TUM*H)**2+(q[:,1]-H)**2)-.040)*.85
def panuelo(p): d=inter(np.abs(craneo(p)-.022)-.016,np.maximum(corte(p)-.045,-corte(p)-.14),.015); s=p*V(-1,1,1); n=bola(s,(.33,1.655,-.345),.062); return np.minimum.reduce([d,n,hoja(s,(.33,1.655,-.35),(.46,1.40,-.50),.075,.03,(.9,.2,-.5))[0],hoja(s,(.33,1.655,-.35),(.58,1.53,-.52),.068,.03,(.7,.6,-.5))[0]])
def tibias(p):
    q=ejes(p,CP,21); s=S(q); a=np.radians(60); R=.46; h0=.115; c=V(np.sin(a)*(R+TUM*h0+.035),h0,np.cos(a)*(R+TUM*h0+.035)); tg=V(np.cos(a),0,-np.sin(a)); ar=V(np.sin(a)*TUM,1,np.cos(a)*TUM); ar/=np.linalg.norm(ar); d=np.full(len(p),E_)
    for g in(1,-1):
        A,B=c+tg*.105*g+ar*.075,c-tg*.105*g-ar*.075; d=np.minimum(d,caps(s,A,B,.021)); e=(A-B)/np.linalg.norm(A-B); n=np.cross(e,np.cross(tg,ar))
        for X in(A,B):
            for k in(1,-1): d=np.minimum(d,bola(s,X+n*k*.022,.029))
    return d
prenda('pirata',[lambda p:u(ala(p),copaP(p),.06),galon,panuelo,tibias],(-.86,1.3,-.8),(.8,2.42,.86),.0135,9500,{},conCabeza(ala,copaP))
# ---- vikingo ----
arco0=lambda p:np.sqrt((elip(p,*FC)+.004)**2+(np.maximum(np.abs(corte(p)*.8+.03)-.022,0))**2)-.040
def cresta(p): return inter(np.abs(elip(p,*FC)-.004)-.022,np.maximum(np.abs(p[:,0])-.052,corte(p)),.014)
CU=spline([(.40,1.90,-.03),(.56,1.95,-.03),(.675,2.09,-.02),(.69,2.26,.0),(.63,2.41,.02)],21); RU=np.interp(np.linspace(0,1,21),[0,.3,.7,1],[.098,.088,.055,.012])
cuerno=lambda p:cadena(S(p),CU,RU)[0]
def vaina(p): return u(toro(S(p),(.475,1.918,-.03),(.93,.36,0),.088,.028),inter(caps(S(p),(.36,1.88,-.03),(.50,1.925,-.03),.118,.100),E_*-np.ones(len(p)),.01),.03)
def clavos(p):
    s=S(p); d=np.full(len(p),E_)
    for g in np.radians([12,46,80,114,148]):
        n=V(np.sin(g),0,np.cos(g)); y=1.80+.03+np.tan(np.radians(21))*n[2]*.46; e=np.sqrt(max(.05,1-((y-1.765)/.452)**2)); c=V(n[0]*.462*e,y,-.015+n[2]*.485*e); m=(c-V(0,1.765,-.015))/V(.462,.452,.485)**2; m/=np.linalg.norm(m); d=np.minimum(d,elip(s,c+m*.036,(.024,.024,.024)))
    return d
prenda('vikingo',[casco,lambda p:np.minimum.reduce([arco0(p),cresta(p),vaina(p)]),lambda p:np.minimum(cuerno(p),clavos(p))],(-.8,1.4,-.62),(.8,2.46,.62),.0135,9500,{},conCabeza(casco,arco0))
# ---- mago ----
CG=(0,1.835,-.02); CO_=spline([(0,-.02,0),(0,.17,0),(0,.36,-.035),(0,.53,-.12),(0,.625,-.27),(0,.60,-.44),(0,.49,-.555)],25); RCO=np.interp(np.linspace(0,1,25),[0,.17,.34,.5,.68,.85,1],[.425,.335,.225,.150,.104,.068,.044])
def cono(p): q=ejes(p,CG,21); return inter(cadena(q,CO_,RCO)[0],-.035-q[:,1],.02)
def alaM(p):
    q=ejes(p,CG,21); a=np.arctan2(q[:,0],q[:,2]); r=np.hypot(q[:,0],q[:,2]); R=.655+.03*np.cos(2*a); h=q[:,1]+.02+.30*np.maximum(r-.42,0)**1.4*(.55-.45*np.cos(2*a))-.10*np.maximum(r-.42,0)*np.cos(a); return inter(np.abs(h)-.026,np.maximum(r-R,.30-r),.03)*.85
def cinta(p): q=ejes(p,CG,21); return inter(np.abs(cadena(q,CO_,RCO)[0]-.004)-.022,np.abs(q[:,1]-.075-.0*q[:,2])-.042,.014)
def estrellas(p):
    c=cono(p); d=np.full(len(p),E_)
    for x,y,z,e,g in((.72,2.115,.42,.088,8),(-.72,2.115,.42,.088,-8),(.95,2.16,-.42,.062,-14),(-.95,2.16,-.42,.062,14),(.95,2.325,.10,.046,12),(-.95,2.325,.10,.046,-12)): f,h=pegada(p,(0,y,-.19 if y>2.2 else -.05),(x,.45,z),estrella2,e,g); d=np.minimum(d,np.where(h>0,inter(np.abs(c-.002)-.02,f,.014),E_))
    return d
prenda('mago',[cono,cinta,alaM],(-.74,1.5,-.80),(.74,2.5,.76),.013,7000,{},conCabeza(cono,alaM))
prenda('magoE',[estrellas],(-.42,1.96,-.45),(.42,2.45,.36),.0065,1700)
# ---- corona ----
CR=(0,1.875,-.02); N7=7
def polR(p): q=ejes(p,CR,19); return q,np.hypot(q[:,0],q[:,2]),np.arctan2(q[:,0],q[:,2])
tri=lambda a:np.abs(((a*N7/(2*np.pi))%1)*2-1) # 1 en las puntas
def corona(p):
    q,r,a=polR(p); H=.135+.235*tri(a)**1.15; w=inter(np.abs(r-.385-.20*np.maximum(q[:,1],0))-.024,np.maximum(-q[:,1],(q[:,1]-H)*.55),.022); aro=lambda h,k:np.sqrt((r-.385-.2*h)**2+(q[:,1]-h)**2)-k; return np.minimum.reduce([w,aro(.012,.042),aro(.118,.026)])*.9
def puntas(p,L):
    q=ejes(p,CR,19); d=np.full(len(p),E_)
    for i in L: a=2*np.pi*i/N7; h=.375; R=.385+.2*h; d=np.minimum(d,bola(q,(np.sin(a)*R,h+.01,np.cos(a)*R),.046))
    return d
def gemas(p,L,k):
    q=ejes(p,CR,19); d=np.full(len(p),E_)
    for g in L: a=np.radians(g); c=V(np.sin(a)*.418,.066,np.cos(a)*.418); d=np.minimum(d,bola(q,c,k))
    return d
cojin=lambda p:elip(p,(0,1.90,-.02),(.375,.27,.375))
prenda('rey',[corona,lambda p:np.minimum.reduce([puntas(p,(1,6)),gemas(p,(0,),.056),cojin(p)]),lambda p:np.minimum(puntas(p,(0,3,4)),gemas(p,(52,-52,154,-154),.036)),lambda p:np.minimum(puntas(p,(2,5)),gemas(p,(103,-103),.036))],(-.6,1.55,-.62),(.6,2.46,.62),.012,9500,{},conCabeza(corona))
# ---- astronauta ----
FA=((0,1.755,-.015),(.440,.432,.462)); capa=lambda p:resta(inter(elip(p,*FA),corte(p),.03),elip(p,(0,1.70,0),(.40,.385,.40)),.01); ribA=lambda p:np.sqrt((elip(p,*FA)+.006)**2+(corte(p)*.8-.004)**2)-.034
OR=(.425,1.655,-.04)
def cascos(p): s=S(p); return np.minimum(disco2(s,OR,(1,.05,0),.125,.045,.03),E_)
def micro(p): s=p*V(-1,1,1); return cadena(s,spline([(.445,1.60,-.02),(.462,1.46,.10),(.43,1.40,.28),(.365,1.405,.42)],14),np.full(14,.020))[0]
prenda('astro',[lambda p:np.minimum(capa(p),ribA(p)),lambda p:np.minimum(cascos(p),micro(p)),lambda p:disco2(S(p),(.475,1.657,-.04),(1,.05,0),.075,.018,.012),lambda p:bola(p*V(-1,1,1),(.365,1.405,.43),.048)],(-.56,1.3,-.56),(.56,2.24,.56),.012,7500,{1:lambda p:np.abs(-corte(p)-.215)-.055},conCabeza(capa))
CA=(0,1.155,.10)
def aro(p): q=ejes(p,CA,-9); r=np.hypot(q[:,0],q[:,2]); return np.sqrt((r-.435)**2+(q[:,1]*.72)**2)-.052
def botones(p):
    q=ejes(p,CA,-9); d=np.full(len(p),E_)
    for g in(-62,-20,20,62): a=np.radians(g); d=np.minimum(d,bola(q,(np.sin(a)*.485,.0,np.cos(a)*.485),.034))
    return d
prenda('aro',[aro,botones],(-.56,1.0,-.45),(.56,1.35,.66),.011,2600,{2:lambda p:np.abs(ejes(p,CA,-9)[:,1]+.055)-.022})
# ---- patines: cuchilla de hielo, cohete, ojo de buey y zigzag ----
HO_=spline([(0,.036,-.265),(0,.036,.02),(0,.036,.24),(0,.060,.345),(0,.130,.385),(0,.185,.355)],25)
cuch=lambda p:cadena(p*V(1,1,1)+0,HO_,np.interp(np.linspace(0,1,25),[0,.7,1],[.030,.030,.018]))[0]
def hojaH(p): q=p*V(1,1,1); c=caja(q,(0,.072,-.0),(.020,.052,.262),.018); return u(c,cuch(p),.03)
postes=lambda p:np.minimum(u(caja(p,(0,.138,-.11),(.036,.045,.05),.018),caja(p,(0,.178,.06),(.07,.024,.27),.02),.03),caja(p,(0,.138,.20),(.036,.045,.05),.018))
prenda('cuchilla',[hojaH,postes],(-.1,-.01,-.31),(.1,.23,.43),.0085,1900)
CZ=[(0,.345,-.40),(0,.345,-.33),(0,.345,-.24),(0,.34,-.13),(0,.335,.0)]
tanque=lambda p:cadena(p,CZ[1:],[.082,.100,.105,.06])[0]
tobera=lambda p:np.minimum(caps(p,(0,.345,-.335),(0,.345,-.40),.060,.082)-.0,toro(p,(0,.345,-.335),(0,0,1),.082,.020))
def aletas(p): s=S(p); return np.minimum(hoja(s,(.06,.36,-.24),(.215,.42,-.42),.075,.020,(.35,-.9,.0))[0],hoja(p,(0,.41,-.22),(0,.565,-.41),.075,.020,(1,0,0))[0])
prenda('cohete',[tanque,lambda p:np.maximum(tobera(p),-.435-p[:,2]),aletas],(-.28,.2,-.47),(.28,.62,.1),.0095,2200)
prenda('buey',[lambda p:toro(p,(.108,.325,.035),(1,.12,0),.047,.016),lambda p:elip(p,(.104,.325,.035),(.020,.046,.046))],(.05,.24,-.05),(.16,.41,.12),.006,700)
ZZ=[(-.13,.300),(-.045,.300),(.0,.375),(.05,.300),(.26,.292)]
def zigzag(p): q=np.stack([p[:,0]*0,p[:,1],p[:,2]],-1); l=np.minimum.reduce([caps(q,(0,a[1],a[0]),(0,b[1],b[0]),.0125) for a,b in zip(ZZ,ZZ[1:])]); return np.where(np.abs(p[:,0])>.03,inter(np.abs(bota0(p)-.002)-.013,l,.008),E_)
prenda('zigzag',[zigzag],(-.16,.24,-.19),(.16,.42,.31),.0055,1500)
# ---- ovillo: Rapi rodando ----
TH=np.linspace(.5,2*np.pi*2.05,150); ES=np.stack([np.cos(TH)*(.05+.043*TH),np.sin(TH)*(.05+.043*TH)],-1); AR=cKDTree(ES)
RO=.74
ovi=lambda p:elip(p,(0,0,0),(.56,RO,RO))
esp=lambda p:AR.query(np.stack([p[:,2],p[:,1]],-1))[0]
def ovillo0(p): d=ovi(p); return u(d,inter(d-.045,esp(p)-.075,.04),.03)
def pluO(p):
    s=S(p); d=np.full(len(p),E_)
    for g in(70,102,134,166,198):
        a=np.radians(g); c,k=np.cos(a),np.sin(a); f=lambda r,da:(r*np.cos(a+da),r*np.sin(a+da))
        z0,y0=f(.62,0); z1,y1=f(1.02,.20); d=np.minimum(d,hoja(s,(.10,y0,z0),(.17,y1,z1),.125,.045,(1,.0,.0))[0])
    return d
prenda('ovillo',[ovillo0,None,pluO],(-.64,-1.06,-1.06),(.64,1.06,1.06),.018,7000,{1:lambda p:esp(p)-.062})
# ---- estelas y adornos ----
NU=[((-.02,.10,0),.27),((-.27,.0,.02),.20),((.25,.02,-.02),.22),((.06,-.10,.10),.20),((-.12,-.09,-.08),.19),((.13,.20,.02),.20)]
def nube(p):
    d=np.full(len(p),E_)
    for c,r in NU: d=u(d,bola(p,c,r),.06)
    return u(d,elip(p,(0,-.06,0),(.36,.14,.22)),.06)
prenda('nube',[nube],(-.5,-.33,-.34),(.52,.46,.36),.03,800)
def estre(p,e=.42): f=polig(p[:,0]/e,p[:,1]/e,EST)*e-.05; g=.135*np.sqrt(np.clip(1-((p[:,0]**2+p[:,1]**2)/.36),.02,1)); return inter(f*.9,np.abs(p[:,2])-g,.10)*.85
prenda('estrella',[estre],(-.56,-.52,-.2),(.56,.56,.2),.024,900)
FU=spline([(0,-.18,0),(0,.02,0),(.03,.24,0),(.075,.46,0),(.0,.72,0)],21); RF=np.interp(np.linspace(0,1,21),[0,.22,.5,.75,1],[.27,.305,.215,.10,.012]); LA=spline([(-.10,-.05,0),(-.25,.13,0),(-.285,.40,0)],11)
def fuego(p,e=1.,gz=1.9): q=np.stack([p[:,0]/e,(p[:,1]+.40)/e-.40,p[:,2]/e*gz],-1); return u(cadena(q,FU,RF)[0],cadena(q,LA,np.linspace(.17,.012,11))[0],.05)*e*.7
plana=lambda e:lambda p:fuego(p*V(1,1,0),e)
prenda('fuego',[fuego],(-.5,-.55,-.34),(.42,.82,.34),.018,1500,{1:plana(.72),2:plana(.42)})
def iris(p): r=np.hypot(p[:,0],p[:,1]); q=np.stack([r-.385,p[:,2]],-1); w=np.abs(q)-np.array([.185,.068])+.06; return np.maximum(largo(np.maximum(w,0))+np.minimum(w.max(-1),0)-.06-.024*np.cos((r-.385)/.123*np.pi)**2,-p[:,1]-.04)*.9
def nub2(p):
    s=S(p); d=np.full(len(p),E_)
    for c,r in(((.38,.0,.02),.135),((.26,-.05,.05),.10),((.52,-.04,.03),.105)): d=u(d,bola(s,c,r),.05)
    return d
prenda('arco',[iris,None,None,nub2],(-.68,-.2,-.16),(.68,.62,.22),.014,3400,{1:lambda p:np.hypot(p[:,0],p[:,1])-.447,2:lambda p:np.hypot(p[:,0],p[:,1])-.324})
prenda('zeta',[lambda p:np.minimum.reduce([caps(p,(-.3,.36,0),(.3,.36,0),.11),caps(p,(.3,.36,0),(-.3,-.36,0),.11),caps(p,(-.3,-.36,0),(.3,-.36,0),.11)])],(-.45,-.5,-.14),(.45,.5,.14),.045,320)
P.guarda(SAL); print(round(time.time()-t0,1),'s')
