"""Más ropa: casco con lazo, corona de flores, casco de unicornio, patines y estela de corazones → 3d/ropa2.bin.   python ropa2.py [salida] [piezas,separadas]
Usa las formas de rapi.py y las ayudas de rapi_extra.py. El motor la descarga solo cuando alguien lleva (o mira) una de estas prendas."""
import sys; ORD=sys.argv[1:]; exec(open('rapi_extra.py').read().split('# ---- aviador')[0])
SAL=ORD[0] if ORD else '../../../3d/ropa2.bin'
def tinte(n,**z): # pinta por encima lo que digan las funciones (>0 dentro): x, y, z = zonas 1, 2 y 3
    if n not in GUARDA: return
    v,N,t,s,m=GUARDA[n]
    for k,f in z.items(): i='xyz'.index(k); m[:,i]=np.maximum(m[:,i],f(v)/K)
GUARDA={}
class Espera(Paquete): # guarda las mallas hasta el final para poder teñirlas
    def mete(s,n,v,N,t,ao,m): GUARDA[n]=(v,N,t,ao,m)
P=Espera()
uno=lambda *a:(lambda v:v/np.linalg.norm(v))(V(*a))
def inflada(d2,z,G,B): a=np.maximum(d2+B,0)/B; return (np.sqrt(a*a+(z/G)**2)-1)*min(B,np.min(G))*.85 # forma plana hinchada: G medio grosor, B ancho del borde redondo
CORA=[(16*np.sin(a)**3/17*.86,(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a)+2.4)/17*.86) for a in np.linspace(0,2*np.pi,45)[:-1]]
cora=lambda x,y:polig(x,y,CORA)-.14 # corazón regordete de radio 1
fuera=lambda p:elip(p,*FC)
def punto(az,c,k=1.): # punto del casco en el giro az (0 = delante) a distancia c del borde, y su normal
    a=np.radians(az); lo,hi=-.6,1.5; f=lambda e:V(0,1.765,-.015)+k*V(.462*np.cos(e)*np.sin(a),.452*np.sin(e),.485*np.cos(e)*np.cos(a))
    for _ in range(40): m=(lo+hi)/2; lo,hi=(m,hi) if -corte(f(m)[None])[0]<c else (lo,m)
    q=f(lo); n=(q-V(0,1.765,-.015))/V(.462,.452,.485)**2; return q,n/np.linalg.norm(n)
def marco(n,giro=0): x=np.cross((0,1,0),n); x/=np.linalg.norm(x); y=np.cross(n,x); g=np.radians(giro); return np.stack([x*np.cos(g)+y*np.sin(g),y*np.cos(g)-x*np.sin(g),n],1) # columnas: derecha, arriba, afuera
# ---- lazo ----
LC=V(0,2.292,.115); LR=marco(uno(0,.24,1)); LOB=spline([(.02,.050),(.13,.125),(.27,.205),(.385,.215),(.445,.135),(.452,.0),(.435,-.105),(.365,-.165),(.25,-.140),(.12,-.085),(.02,-.050)],33)
def lobulo(p):
    q=S((p-LC)@LR); d2=polig(q[:,0],q[:,1],LOB); r=np.hypot(q[:,0],q[:,1]); a=np.arctan2(q[:,1],q[:,0]); z=q[:,2]+.32*q[:,0]**2
    pl=sum(np.exp(-((a-g)/.085)**2) for g in(.33,-.02,-.30))*np.clip((r-.05)/.05,0,1)*np.clip((.31-r)/.14,0,1); return inflada(d2,z,.105-.030*pl,.10),d2
nudo=lambda p:(lambda q:inflada(np.maximum(np.abs(q[:,0])-.070,np.abs(q[:,1])-.088)-.012,q[:,2]-.028,.105,.075))((p-LC)@LR)
CI=marco(uno(0,.62,1)); COLAS=[(.0,.02),(.080,.02),(.250,-.225),(.160,-.195),(.110,-.280)]
def colas(p): q=S((p-V(0,2.215,.18))@CI); return np.where(p[:,2]>.05,inter(np.abs(fuera(p)-.016)-.027,polig(q[:,0],q[:,1],COLAS)-.012,.030),E_)
prenda('lazo',[lambda p:lobulo(p)[0],nudo,colas],(-.56,1.98,-.12),(.56,2.56,.56),.0092,5200,{},lambda p:np.minimum.reduce([casco(p),lobulo(p)[0],nudo(p),colas(p)]))
tinte('lazo',x=lambda v:np.where(lobulo(v)[0]<.010,lobulo(v)[1]+.028,-1))
# ---- flores ----
FL=[(-25,.135,.150,0,6),(17,.120,.125,1,40),(50,.115,.140,2,10),(84,.105,.120,0,30),(116,.105,.135,1,0),(148,.105,.120,2,20),(180,.105,.135,0,0),(-62,.110,.128,1,15),(-96,.105,.138,2,33),(-130,.105,.122,0,5),(-157,.10,.110,1,25)] # giro, altura, radio, color, vuelta
def flor(p,az,c,r,g,petalos=True):
    o,n=punto(az,c); o=o+n*.028; R=marco(n,g); q=(p-o)@R; 
    if not petalos: return elip(q,(0,0,.030),(r*.30,r*.30,r*.24))
    d=np.full(len(p),E_)
    for i in range(5):
        a=i*2*np.pi/5; x=q[:,0]*np.cos(a)+q[:,1]*np.sin(a); y=-q[:,0]*np.sin(a)+q[:,1]*np.cos(a); s=np.stack([x-r*.56,y,q[:,2]-.10*r-.9*np.maximum(x,0)**2/r+.42*r*np.exp(-(y/(.10*r))**2)*.16],-1); d=u(d,elip(s,(0,0,0),(r*.47,r*.435,r*.23)),r*.04)
    return d
hojas=[]
for az,c,g in((-44,.17,38),(-4,.215,-15),(34,.175,-50),(68,.17,25),(101,.17,-30),(133,.17,30),(165,.17,-20),(-79,.17,-30),(-113,.17,30),(-144,.17,-25)): o,n=punto(az,c-.05); R=marco(n,g); hojas.append((o,o+R[:,1]*.155+n*.045,n))
def verde(p):
    a=np.sqrt((fuera(p)-.006)**2+((corte(p)+.105)*.9)**2)-.030; d=a
    for o,b,n in hojas: d=np.minimum(d,hoja(p,o,b,.052,.022,n)[0])
    return d
todasF=lambda p:np.minimum.reduce([flor(p,a,c,r,g) for a,c,r,_,g in FL])
prenda('hojas',[verde],(-.66,1.55,-.66),(.66,2.36,.66),.0115,3000,{},lambda p:np.minimum.reduce([casco(p),verde(p),todasF(p)]))
petalos=lambda k:(lambda p:np.minimum.reduce([flor(p,a,c,r,g) for a,c,r,j,g in FL if j==k]))
prenda('flores',[petalos(0),petalos(1),petalos(2),lambda p:np.minimum.reduce([flor(p,a,c,r,g,False) for a,c,r,_,g in FL])],(-.72,1.55,-.72),(.72,2.38,.72),.011,7000,{},lambda p:np.minimum(casco(p),todasF(p)))
# ---- unicornio ----
OA,OB=V(.235,2.085,.03),V(.375,2.43,.045)
oreja=lambda p:hoja(S(p),OA,OB,.095,.052,(-.25,.15,1))
def rosita(p): d,t,x=oreja(p); return np.minimum(np.minimum(.055-np.abs(x)*.095,(t-.16)*.3),(.86-t)*.3)
HA,HD=V(0,2.150,.265),uno(0,.88,.48); HL=.47; HX=V(1,0,0); HY=np.cross(HD,HX)
def cuerno2(p):
    q=p-HA; h=q@HD; x,y=q@HX,q@HY; r=np.hypot(x,y); a=np.arctan2(y,x); t=np.clip(h/HL,0,1); R=.098*(1-t)**.86+.012; f=(a/(2*np.pi)+h/.118)%1; R=R*(1+.17*(np.sqrt(np.sin(np.pi*f)**2+.02)-.62)); return np.maximum(inter((r-R)*.80,h-HL,.02),-h-.05)
prenda('unicornio',[lambda p:oreja(p)[0],None,cuerno2],(-.44,2.02,-.08),(.44,2.62,.56),.0056,3400,{},lambda p:np.minimum.reduce([casco(p),oreja(p)[0],cuerno2(p)]))
tinte('unicornio',x=lambda v:np.where((np.abs(v[:,0])>.15)&(grad(lambda p:oreja(p)[0],v)[:,2]>.1),rosita(v),-1))
CC=V(0,1.765,-.015)
def eje(t,x,l): # punto sobre el casco: t = 0 delante, 90 arriba, 180 nuca; x = hacia el lado (radianes); l = altura sobre el casco
    t=np.radians(t); n=V(np.sin(x),np.sin(t)*np.cos(x),np.cos(t)*np.cos(x)); q=n*V(.462,.452,.485); m=n/V(.462,.452,.485); return CC+q+m/np.linalg.norm(m)*l
PLANO=.25
def estira(p): q=p-CC; return p+q/largo(q)[:,None]*(np.clip(fuera(p),-.1,.2)*PLANO)[:,None] # el pelo, aplastado contra el casco
def mechon(*pasos,r=.085): # pasos (t, x, altura) desde la raíz a la punta; dos hebras que se juntan
    c=estira(spline([eje(*q) for q in pasos],24)); d=np.gradient(c,axis=0); lado=np.cross(d,c-CC); lado/=largo(lado)[:,None]; g=np.linspace(0,1,24)
    R=r*np.interp(g,[0,.12,.35,.65,.86,1],[.62,.92,1,.80,.48,.20]); return [(c+lado*(R*.48*k)[:,None],R*(.74 if k>0 else .66)) for k in(1,-1)]
def lomo(t,l,k=1.,s=1.): return mechon((t-7,-.06*l,.0),(t+3,.08*l,.080*k),(t+16,.32*l,.080*k),(t+30,.58*l*s,.058),(t+40,.82*l*s,.055),(t+36,1.02*l*s,.085),(t+26,1.0*l*s,.110),r=.118*k)
MECH=[[lomo(84,1),lomo(128,-1,1.05),lomo(176,1,.95,.9),mechon((78,-.03,.01),(63,-.16,.070),(48,-.13,.066),(37,.0,.058),(33,.15,.058),(39,.25,.075),r=.100)],
      [lomo(97,-1,1.05),lomo(140,1,1.05),mechon((82,.06,.01),(66,.27,.070),(50,.37,.066),(39,.52,.058),(37,.68,.066),(45,.76,.090),r=.100)],
      [lomo(112,1,1.05),lomo(156,-1),mechon((84,-.06,.01),(66,-.33,.070),(50,-.43,.066),(39,-.56,.058),(37,-.71,.066),(45,-.79,.090),r=.100)]]
def crin(i):
    def f(p):
        q=estira(p); d=np.full(len(p),E_)
        for m in MECH[i]: a,b=[cadena(q,c,r)[0] for c,r in m]; d=np.minimum(d,u(a,b,.045))
        return d*.8
    return f
prenda('crin',[crin(0),crin(1),crin(2)],(-.66,1.34,-.84),(.66,2.46,.70),.0115,7000,{},lambda p:np.minimum(casco(p),np.minimum.reduce([crin(i)(p) for i in range(3)])))
# ---- patines de corazones ----
PT=(0,.352,.262); PN=(0,.80,.60)
def corabota(p):
    lado=np.where(np.abs(p[:,0])>.03,cora((p[:,2]-.055)/.074,(p[:,1]-.335)/.074)*.074,E_); f,h=pegada(p,PT,PN,cora,.043); return inter(np.abs(bota0(p)-.004)-.018,np.minimum(lado,np.where(h>-.04,f,E_)),.016)
prenda('corabota',[corabota],(-.17,.22,-.08),(.17,.46,.40),.0055,2000,{},lambda p:np.minimum(bota(p),corabota(p)))
def ruedac(p):
    r=np.hypot(p[:,1],p[:,2]); w=np.stack([r-.094,np.abs(p[:,0])-.034],-1)+.024; g=largo(np.maximum(w,0))+np.minimum(w.max(-1),0)-.024; return u(g,inter(np.abs(np.abs(p[:,0])-.030)-.013,r-.060,.01),.006)
coraje=lambda p:np.where(p[:,0]>0,inter(np.abs(p[:,0]-.036)-.017,cora(p[:,2]/.036,p[:,1]/.036)*.036,.010),E_)
prenda('ruedac',[lambda p:np.where(np.hypot(p[:,1],p[:,2])>.064,ruedac(p),np.maximum(ruedac(p),.0004)),lambda p:np.maximum(ruedac(p),np.hypot(p[:,1],p[:,2])-.064),coraje],(-.06,-.12,-.12),(.07,.12,.12),.006,1300)
# ---- estela ----
def corazon(p): d=cora(p[:,0]/.46,(p[:,1])/.46)*.46; return inflada(d,p[:,2],.20,.30)
prenda('corazon',[corazon],(-.6,-.6,-.26),(.6,.6,.26),.022,1000)
P=Paquete(); [P.mete(n,v,N,t,s,m) for n,(v,N,t,s,m) in GUARDA.items()]; P.guarda(SAL); print(round(time.time()-t0,1),'s')
