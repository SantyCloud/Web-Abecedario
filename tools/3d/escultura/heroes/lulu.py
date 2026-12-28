# Lulú, ajolota: cara ancha con sonrisa de oreja a oreja, tres plumitas por lado (branquias), pecas, cresta y cola con aleta
HU+=['agD1','agD2','agD3','agI1','agI2','agI3']
def craneo(p):
    s=S(p); d=elip(p,(0,1.70,.0),(.40,.385,.40)); d=u(d,elip(p,(0,1.545,.06),(.500,.245,.360)),.14) # la cara se ensancha justo por debajo del casco
    d=u(d,elip(p,(0,1.490,.27),(.335,.165,.232)),.13); d=u(d,elip(s,(.17,1.72,.27),(.17,.19,.12)),.06)
    return resta(d,elip(s,(.045,1.625,.505),(.014,.010,.03)),.012)
def quijada(p): return elip(p,(0,1.40,.245),(.31,.125,.25))
cabeza0=lambda p:u(craneo(p),quijada(p),.05)
YS=lambda x:1.474+1.0*x**2; YB=lambda x:1.376+3.2*x**2 # labio de arriba y de abajo: se juntan en x = ±.21
def labios(p): # la abertura vista de frente
    x,y=np.abs(p[:,0]),p[:,1]; return inter((y-YS(x))/np.sqrt(1+(2.0*x)**2),(YB(x)-y)/np.sqrt(1+(6.4*x)**2),.02)
boca=lambda p:np.where(p[:,2]>.0,np.maximum(labios(p),-(cabeza0(p)+.17)),E_)
def dentro(p): c=cabeza0(p); return np.where(p[:,2]>.1,np.maximum(labios(p)-.010-np.clip((-c-.02)*.8,0,.05),c+.014),E_)
cabeza=lambda p:resta(cabeza0(p),boca(p),.026)
def abajo(v): x=np.abs(v[:,0]); return suave(-(v[:,1]-(YS(x)+YB(x))/2+.01),-.012,.012)*suave(v[:,2],.02,.26)*(1-suave(x,.09,.21))
def mano(p):
    s=S(p); d=elip(s,(.405,1.045,.315),(.062,.066,.070))
    for a,b in(((.375,1.08,.34),(.352,1.115,.405)),((.40,1.085,.35),(.40,1.112,.432)),((.425,1.065,.35),(.448,1.078,.430)),((.44,1.025,.335),(.487,1.018,.392))): d=u(d,caps(s,a,b,.030,.027),.022)
    return d
panza=lambda p:elip(p,(0,.98,.30),(.195,.37,.24))
RC=np.interp(np.linspace(0,1,29),[0,.25,.5,.75,1],[.215,.165,.112,.070,.035])
# ---- aleta: una cinta fina que nace en la espalda y rodea la cola, con el borde rizado ----
FI=spline([(0,1.33,-.08),(0,1.12,-.13),(0,.90,-.19),(0,.76,-.46),(0,.70,-.76),(0,.78,-1.05),(0,1.00,-1.24),(0,1.24,-1.30),(0,1.47,-1.24)],49)[:,1:]
RA=np.interp(np.linspace(0,1,49),np.linspace(0,1,9),[.09,.155,.185,.265,.285,.285,.265,.20,.03]); RB=np.interp(np.linspace(0,1,49),np.linspace(0,1,9),[.02,.02,.05,.10,.185,.235,.225,.16,.03])
def cinta(p):
    d=np.full(len(p),1e3); t=np.zeros(len(p)); w=np.zeros(len(p)); y=p[:,1:]
    for i in range(48):
        a,b=FI[i],FI[i+1]; e=b-a; L=np.linalg.norm(e); e=e/L; r=y-a; h=np.clip(r@e/L,0,1); c=r-(h*L)[:,None]*e; q0=largo(c); m=q0<d; d=np.where(m,q0,d); t=np.where(m,i+h,t); w=np.where(m,c@np.array([-e[1],e[0]]),w)
    R=np.where(w>0,np.interp(t,np.arange(49),RA),np.interp(t,np.arange(49),RB)); f=d-R-.014*np.cos(t*.98)*suave(d/np.maximum(R,.01),.4,1); return f,t,d/np.maximum(R,.01),w
def aleta(p):
    f,t,k,w=cinta(p); rizo=.034*suave(k,.35,1.05)*np.sin(t*.98); return inter(f*.8,np.abs(p[:,0]-rizo)-.019+.004*np.clip(k,0,1),.018)
def filo(p): f,t,k,w=cinta(p); return -(f+.050)*.8 # el borde, más claro
# ---- branquias: tallo con flecos gorditos ----
AG=[((.355,1.725,-.10),(.70,2.035,-.20),(-.20,.45,1.),.040),((.415,1.60,-.07),(.845,1.665,-.19),(.25,-.05,1.),.040),((.385,1.475,-.03),(.745,1.285,-.12),(.25,.25,1.),.036)]
def rama(s,a,b,n,cur):
    a,b,n=V(*a),V(*b),V(*n); e=b-a; L=np.linalg.norm(e); e/=L; n-=e*(n@e); n/=np.linalg.norm(n); w=np.cross(n,e); w*=np.sign(w[1]) or 1; r=s-a; q3=np.stack([r@e,r@w-cur*np.sin(np.pi*np.clip(r@e/L,0,1)),(r@n)*1.25],-1)
    ta=caps(q3,(0,0,0),(L*.93,0,0),.052,.030); d=np.full(len(s),E_)
    for i,x in enumerate(np.linspace(.27,.86,4)):
        l=.155*(1-.52*x); g=np.radians(58-16*x)
        for k in(1,-1): d=np.minimum(d,caps(q3,(L*x-.02,k*.015,0),(L*x-.02+l*np.cos(g),k*(.015+l*np.sin(g)),-.012),.031,.026-.004*x))
    d=np.minimum(d,caps(q3,(L*.93,0,0),(L*1.10,0,-.01),.034,.024)); return ta,d
def branquias(p):
    s=S(p); R=[rama(s,*g) for g in AG]; return np.minimum.reduce([u(a,b,.028) for a,b in R])
def tallos(p): s=S(p); return np.minimum.reduce([np.maximum(a-.010,a-b+.006) for a,b in [rama(s,*g) for g in AG]])
def dedonde(v):
    s=S(v); D={}; m=v[:,0]>=0
    for i,g in enumerate(AG): x=np.minimum(*rama(s,*g)); D[f'agD{i+1}']=np.where(m,x,E_); D[f'agI{i+1}']=np.where(m,E_,x)
    f,t,k,w=cinta(v); al=aleta(v); te=(t-16)/48*28*1.55; D.update(tramoscola(np.clip(te,3.3,28),al)); D['pecho']=al+.05*np.maximum(t-9,0); D['cadera']=al+.05*np.maximum(np.abs(t-15)-4,0); return D
velo=lambda p:np.minimum(aleta(p),branquias(p))
# ---- mallas ----
manchas=lambda p:np.minimum.reduce([bola(S(p),(x,y,z),r) for x,y,z,r in((.17,.93,-.30,.045),(.12,.86,-.50,.055),(.13,.70,-.66,.040),(.09,.80,-.80,.045),(.075,.72,-.96,.034),(.22,1.02,-.16,.040),(.145,1.14,-.22,.034))])
piel([lambda v:np.minimum(np.maximum(panza(v),v[:,1]-1.36),E_),manchas,dentro],lambda v:elip(S(v),(.350,1.565,.26),(.110,.080,.11)))
malla2('velo',branquias,(-1.02,1.10,-.42),(1.02,2.22,.10),.0118,6200,[lambda v:np.minimum(tallos(v),np.where(aleta(v)<.02,E_,E_)),lambda v:np.where(branquias(v)<aleta(v),E_,filo(v))],dedonde,ao=lambda p:np.minimum(velo(p),todo(p)),mas=[(aleta,(-.08,.38,-1.64),(.08,1.60,.06),.0085,4600)])
rigida('lengua',lambda p:np.maximum(elip(p,(0,1.357,.365),(.112,.055,.118),rot('x',-10)),cabeza0(p)+.020),(-.2,1.25,.1),(.2,1.46,.6),.010,700)
botones('pecas',cabeza,[(.275,1.607,.36,.019),(.335,1.592,.32,.017),(.322,1.642,.33,.015)],alto=.22)
linea=[pega(cabeza,x,YS(x)+.25*max(x-.22,0)**1.0,.46) for x in np.linspace(.188,.292,9)]; hilos('boquita',[([l*V(k,1,1) for l in linea],[.0105,.0100,.0085,.0045]) for k in(1,-1)])
v,N,t=malla(lambda p:elip(p,(0,0,0),(.5,.5,.5)),(-.6,)*3,(.6,)*3,.05,900) # (el ovillo, abajo)
def ovillo(p):
    r=np.hypot(p[:,1],p[:,2]); a=np.arctan2(p[:,1],p[:,2]); d=elip(p,(0,0,0),(.57,.74,.74)); R=.93+.030*np.cos(a*13); ri=.045*suave(r,.76,.95)*np.sin(a*13); f=inter((r-R)*.9,np.abs(p[:,0]-ri)-.034,.03); return u(d,f,.05)-.026*suave(-espira(p),-.022,.030)
def espira(p):
    r=np.hypot(p[:,1],p[:,2]); a=np.arctan2(p[:,1],p[:,2]); g=(r/.27-a/(2*np.pi))%1; return np.maximum((np.abs(g-.5)-.17)*.25,np.maximum(r-.66,.05-r))
rigida('ovillo',ovillo,(-.64,-1.02,-1.02),(.64,1.02,1.02),.017,5200,[espira,None or (lambda v:np.full(len(v),1.)),lambda v:.035-np.maximum(np.hypot(v[:,1],v[:,2])-.745,-.2)])
guarda('lulu')
