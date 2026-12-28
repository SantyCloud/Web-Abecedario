"""Squishies que solo salen en inglés, 1: manzana (a), iglú (i), nido (n), limón (l), fantasma (g) y corazón (h). La letra es la inglesa y el archivo, en-<letra>.
   python squishies_en1.py en-a en-i      esculpe esos y deja ../../../3d/squishies/en-<letra>.bin      (sin ids: los seis; receta y medidas, en squishies.py y LEEME.md)"""
from squishies import *; import squishies; from skimage.measure import find_contours; HECHOS=squishies.HECHOS={}
HOJA=svg('M-4 4C0 -20 24 -34 56 -28C52 -2 26 16 -4 4Z')
def trozos(X,Y,ve): return [np.stack([X[g],Y[g]],-1) for g in np.split(np.arange(len(X)),np.where(np.diff(ve.astype(int)))[0]+1) if len(g)>6 and ve[g[0]]] # los tramos de una raya que se ven
def redondel(x,y,r,n=10): return [(x+r*np.cos(a),y+r*np.sin(a)) for a in np.arange(n)/n*2*np.pi]
@de('en-a')
def manzana():
    S=Squishy('en-a','#ff7d83','#ee4f66',tri=2800).mas(menos(junta(mole(100,112,0,81,69,62,2.35,-.15),par_(E(80,168,2,25,20,32)),k=30),E(100,38,6,25,17,90),34),k=.1) # hoyito arriba que se ve de frente
    S.pieza('#8a5140',tubo([[98,66,8,0],[99,46,7,2],[105,30,7.5,4],[112,19,8.5,5]]),tri=260)
    S.pieza('#8fdf7c',inflada(pon2(HOJA,112,46,1.06,-2),lambda x,y:6+(x-112)*.12,10,13),g='#5cc46c',tri=420)
    return S.zona('#ffc0c0',une(el(42,80,8.5,14,30),el(33,105,5.5,7)),g='#ffa9ae').cara(100,112,1.08,rosa='#ff3d6c')
@de('en-i')
def iglu():
    D=corte(mole(100,166,0,87,120,66,2.3),lambda p:p[:,1]-184,12); S=Squishy('en-i','#eaf7ff','#a9d6fb',tri=2100).mas(D,k=.1)
    P=svg('M56 204V170C56 144 75 129 100 129C125 129 144 144 144 170V204Z'); H=svg('M74 176V174C74 157 85 147 100 147C115 147 126 157 126 174V176C126 179 124 181 121 181H79C76 181 74 179 74 176Z')
    y=np.linspace(38,184,100); w=87*np.maximum(1-(np.abs(y-166)/120)**2.3,0)**(1/2.3); x=np.linspace(12,188,120); F=(71,104,134,162); L=[]; al=lambda f,x:f+4-(x-100)**2*.0011
    libre=lambda x,y:np.minimum(el(100,104,66,25)(x,y),P(x,y))>3 # la cara y el túnel, lisos
    for f in F: Y=al(f,x); L+=trozos(x,Y,libre(x,Y)&(np.abs(x-100)<np.interp(Y,y,w)-3))
    for a,b,A in((47,F[0],(0,)),(F[0],F[1],(-.62,.62)),(F[1],F[2],(-.9,.9)),(F[2],F[3],(-.72,.72)),(F[3],190,(-.86,.86))): # juntas a lo alto, alternadas
        for t in A: X=100+w*np.sin(t*np.pi/2); L+=trozos(X,y,libre(X,y)&(y>al(a,X))&(y<al(b,X)))
    S.cinta('#8cc2f0',*L,ancho=4.2)
    S.pieza('#ffffff',menos(corte(inflada(P,46,28,15),lambda p:p[:,1]-187,8),extrude(H,67),5),g='#d5ebff',tri=560).zona('#5f7fc4',H,g='#3f5899',en=-1,z=40)
    return S.pieza('#ffffff',par_(tubo([[100+84*np.cos(a),180+q,r,8+56*np.sin(a)] for a,q,r in((-.5,0,7),(-.1,-1,10),(.35,1,9),(.75,-1,10.5),(1.1,1,8))])),g='#dcefff',tri=440).cara(100,103,.95)
@de('en-n')
def nido():
    B=corte(mole(100,112,0,79,75,62,2.2),lambda p:94-p[:,1],8); S=Squishy('en-n','#e2b673','#bd8648',tri=1500).mas(B,k=.1)
    a=np.linspace(-.6,np.pi+.6,50); L=[[],[]]
    for c,g,f in(('#fbe3ac','#efca8c',0),('#dda75c','#c48e4a',np.pi)): S.pieza(c,tubo([[100+(75+6*np.cos(t*6+f))*np.cos(t),97+5*np.sin(t)+6*np.sin(t*6+f),9.6,-4+58*np.sin(t)] for t in a],n=1),g=g,tri=800) # borde: dos cordones de paja retorcidos
    for i,y in enumerate(np.arange(113,184,8.6)): # hileras de paja que dan la vuelta, con cortes salteados; la cara queda lisa
        X=np.linspace(16,184,141); Y=y+5-(X-100)**2*.0011+1.3*np.sin(X*.09+i*2.1); L[i%2]+=trozos(X,Y,(el(100,132,62,35)(X,Y)>3)&(np.abs(X-100)<79*np.maximum(1-(np.abs(Y-112)/75)**2.2,0)**(1/2.2)-5)&(np.abs((X+i*29)%67-33)>3.6))
    S.cinta('#f7dca0',*L[0],ancho=4.4).cinta('#a06a35',*L[1],ancho=4.4)
    S.pieza('#97e2f4',E(62,74,2,23,29,21,-15,'z'),E(138,74,2,23,29,21,15,'z'),E(100,62,8,26,36,24),g='#5fbbe0',tri=600,k=6,brillo=.35).pegatina('#4aa3d6',*[redondel(*q) for q in((88,46,3.6),(108,38,3),(114,58,4),(94,66,3),(50,62,3.4),(62,54,2.8),(146,56,3.2),(153,70,3.4),(136,70,2.8))],sobre=-1)
    return S.cara(100,130,1.0,mofletes=(.50,-.12,.12,.8))
@de('en-l')
def limon():
    S=Squishy('en-l','#fff08a','#ffd63f',tri=2800).mas(E(100,112,0,76,62,58,-18,'z'),k=16).mas(tubo([[160,92,22,0],[179,86,11,0]]),tubo([[40,132,22,0],[21,138,11,0]]),k=16)
    S.pieza('#8fdf7c',inflada(pon2(HOJA,166,72,1.05,-112),6,10,13),g='#5cc46c',tri=420)
    S.pegatina('#ffe14d',*[redondel(*q) for q in((78,62,3.6),(98,60,3),(116,74,3.6),(146,78,3),(166,104,3.4),(132,60,2.6))]).pegatina('#ffc21f',*[redondel(*q) for q in((52,150,3.6),(76,164,3),(104,166,3.8),(134,156,3),(152,138,3.4),(38,134,2.8))])
    return S.zona('#fffbd6',el(58,84,6,12,48)).cara(98,110,1.05,'abierta')
@de('en-g')
def fantasma():
    f=junta(E(100,80,0,65,68,57),tubo([[100,86,62,0],[100,130,64,0],[100,180,70,0]],aplasta=.86),k=14); S=Squishy('en-g','#fdfaff','#c9b8ff',tri=2900)
    S.mas(corte(f,lambda p:p[:,1]-171-15*np.abs(np.cos(np.pi*(p[:,0]-46)/36))**.7,10),k=.1) # la sábana acaba en cuatro ondas
    return S.mas(par_(tubo([[48,126,20,16],[26,117,17,26],[17,99,14.5,30]])),k=16).cara(100,82,1.05,'o',mofletes=(.52,-.12,.125,.8))
@de('en-h')
def corazon():
    G=svg('M100 182C93 182 86 177 78 169L32 122C6 94 10 54 40 38C63 27 88 35 100 58C112 35 137 27 160 38C190 54 194 94 168 122L122 169C114 177 107 182 100 182Z')
    S=Squishy('en-h','#ffa3c8','#ff5c96',tri=2900).mas(inflada(G,0,44,46),k=.1); a=np.arange(0,201.)
    c=find_contours(G(*np.meshgrid(a,a,indexing='ij')),-13)[0][:-1]; c=np.roll(c,-np.argmin(np.abs(c[:,0]-100)+c[:,1]*.1),0); c=c if c[9,0]>100 else np.roll(c[::-1],1,0); c=c[:np.argmax(c[20:,0]<100)+20]; s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; n=15
    L=[np.stack([np.interp(t,s,c[:,i]) for i in(0,1)],-1) for t in s[-1]*(np.arange(n)[:,None]+V(.25,.5,.75))/n] # pespunte de cojín, a 13 del borde: media costura y su espejo
    return S.cinta('#ffe3ef',*L,*[espejo(l) for l in L],ancho=4).cara(100,98,1.06,mofletes=(.49,-.125,.115,.8),rosa='#ff3d78')
if __name__=='__main__':
    for i in sys.argv[1:] or list(HECHOS): HECHOS[i]().guarda()
