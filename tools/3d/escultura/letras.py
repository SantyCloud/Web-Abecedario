import json,numpy as np,time,os,sys; from sdf import *; from fontTools.ttLib import TTFont; from PIL import Image,ImageDraw,ImageFont; from scipy.ndimage import distance_transform_edt as edt,map_coordinates,gaussian_filter
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=sys.argv[1] if len(sys.argv)>1 else AQUI+'/../../../3d'; T0=time.time(); P=Paquete(); TR=json.load(open(AQUI+'/trazos.json')); PAL=None
# IDIOMA=en python letras.py → 3d/letras-en.bin: el mismo rótulo con el lema inglés (igual que en J.textos) y sus letras que vuelan (J.vuelan)
EN=os.environ.get('IDIOMA')=='en'; VUELAN,LEMA,ARCHIVO=('ABCDMZ','and the Lost Letters','letras-en') if EN else ('ABCÑMZ','y las letras perdidas','letras')
# letras de caramelo: los mismos trazos con los que el niño aprende a escribir, hechos tubo gordo. Alto = 1
for c in VUELAN:
    d=TR[c];
    cx=d['w']/2; pts=[(np.array(t)-V(cx,50))*V(1,-1)/100 for t in d['t']]; A=np.concatenate([t[:-1] for t in pts]); B=np.concatenate([t[1:] for t in pts]); r=.135
    def f(p):
        q=p[:,:2]; D=np.full(len(p),9.)
        for a,b in zip(A,B):
            pa=q-a; ba=b-a; h=np.clip(pa@ba/max(ba@ba,1e-9),0,1); D=np.minimum(D,((pa-h[:,None]*ba)**2).sum(1))
        D=np.sqrt(D); return ((D**2.6+(np.abs(p[:,2])*.95)**2.6)**(1/2.6)-r)*.92
    lo=np.minimum(A.min(0),B.min(0))-.17; hi=np.maximum(A.max(0),B.max(0))+.17
    v,N,t=malla(f,(*lo,-.18),(*hi,.18),.026,1500); P.mete('l_'+c,v,N,t,sombra(f,v,N,.8))
# rótulos con la letra del juego
F=TTFont(AQUI+'/../../../fonts/lilita-one-latin-400-normal.woff2'); F.flavor=None; F.save('/tmp/lilita.ttf')
def texto(s,px,kern=0):
    f=ImageFont.truetype('/tmp/lilita.ttf',px); x=[];X=0
    for ch in s: x.append(X); X+=f.getlength(ch)+kern*px
    im=Image.new('L',(int(X)+px,int(px*1.8)),0); g=ImageDraw.Draw(im)
    for ch,a in zip(s,x): g.text((a+px//2,px*.3),ch,fill=255,font=f)
    m=np.asarray(im)>127; D=gaussian_filter(edt(~m)-edt(m),1.2)/px; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]; cy=(ys[0]+ys[-1])/2; cx=(xs[0]+xs[-1])/2
    return (lambda q:map_coordinates(D,[cy-q[:,1]*px,cx+q[:,0]*px],order=1,mode='nearest')),(xs[-1]-xs[0])/px/2,(ys[-1]-ys[0])/px/2
def relieve(d2,z,h,r,cup=0,m=.12): 
    H=h+cup*np.sqrt(np.clip(1-(1-np.clip(-d2/m,0,1))**2,0,1)); q=np.stack([d2+r,np.abs(z)-H+r],-1); return largo(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
D,w,h=texto('RAPI',420,.015); f=lambda p:relieve(D(p),p[:,2],.11,.05,.05); g=lambda p:relieve(D(p)-.075,p[:,2]+.12,.17,.05)
# el fondo morado baja un poco, como la sombra del dibujo
g2=lambda p:np.minimum(g(p),g(p+V(0,.055,0)))
v,N,t=malla(f,(-w-.08,-h-.08,-.22),(w+.08,h+.08,.22),.018,9000); P.mete('rapi',v,N,t,sombra(lambda p:np.minimum(f(p),g2(p)),v,N,.45),an=round(w*2,3),al=round(h*2,3))
v,N,t=malla(g2,(-w-.16,-h-.22,-.36),(w+.16,h+.16,.12),.024,5000); P.mete('rapi_f',v,N,t,sombra(g2,v,N,.4))
D3,w3,h3=texto(LEMA,200,.012); f3=lambda p:relieve(D3(p),p[:,2],.05,.022)
v,N,t=malla(f3,(-w3-.06,-h3-.06,-.08),(w3+.06,h3+.06,.08),.022,13000); P.mete('lema',v,N,t,None,an=round(w3*2,3),al=round(h3*2,3))
# botón de jugar
tri=[(-.30,.42),(-.30,-.42),(.46,0)]; f4=lambda p:relieve(polig(p[:,0],p[:,1],tri)-.10,p[:,2],.10,.07,.04)
v,N,t=malla(f4,(-.5,-.6,-.2),(.66,.6,.2),.03,1100); P.mete('tri',v,N,t)
P.guarda(f'{SAL}/{ARCHIVO}.bin'); print(round(time.time()-T0,1),'s')
