import json,numpy as np,time,os,sys; from sdf import *; from fontTools.ttLib import TTFont; from PIL import Image,ImageDraw,ImageFont; from scipy.ndimage import distance_transform_edt as edt,map_coordinates,gaussian_filter
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=sys.argv[1] if len(sys.argv)>1 else AQUI+'/../../../3d'; T0=time.time(); P=Paquete(); TR=json.load(open(AQUI+'/trazos.json')); PAL=None
# las 54 letras con el grosor de los trazos del juego. 1 unidad = 100 del trazo; el 0,0 queda en el centro de la caja de mayúsculas.
# aire: con ese grosor la cola de la «e» tocaba la barra y la punta de la «s», el lomo, y se leían cerradas. Puntos que se quitan al empezar y al acabar, y grosor (letraEn, en mesa.js, lo sabe)
AIRE={'e':(0,3,.094),'s':(3,0,.094)}
for c,d in TR.items():
    q0,q1,r=AIRE.get(c,(0,0,.108)); cx=d['w']/2; pts=[(np.array(t)-V(cx,50))*V(1,-1)/100 for t in [x[q0:len(x)-q1] for x in d['t']]]; A=np.concatenate([t[:-1] for t in pts]); B=np.concatenate([t[1:] for t in pts])
    def f(p):
        q=p[:,:2]; D=np.full(len(p),9.)
        for a,b in zip(A,B):
            pa=q-a; ba=b-a; h=np.clip(pa@ba/max(ba@ba,1e-9),0,1); D=np.minimum(D,((pa-h[:,None]*ba)**2).sum(1))
        D=np.sqrt(D); return ((D**2.5+(np.abs(p[:,2])*.95)**2.5)**(1/2.5)-r)*.92
    lo=np.minimum(A.min(0),B.min(0))-.14; hi=np.maximum(A.max(0),B.max(0))+.14
    v,N,t=malla(f,(*lo,-.15),(*hi,.15),.022,900); P.mete('l_'+c,v,N,t,sombra(f,v,N,.7))
P.guarda(SAL+'/abc.bin'); print(round(time.time()-T0,1),'s')
