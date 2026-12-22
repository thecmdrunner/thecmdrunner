"""One cloud, seven pictures (and one more from above).
1. balance: every picture must hold the same mass in each row, so the shortfall goes to the edges of the cloud as haze.
2. MART: per-row tomographic solve for a non-negative density on a 256 x 288 x 256 grid, started from a cloudy prior.
3. sample the density into grains with fixed sizes, stratified along a serpentine path.
4. refine: move the grains (Adam) so their own eight projections match, for the full set and for the phone's prefix.
Usage: python solve.py [balance|mart|grains|all]"""
import sys,time,json,numpy as np, numba as nb
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, gaussian_filter1d, zoom
from concurrent.futures import ThreadPoolExecutor
NX,NY=288,324; HH=NY/NX                       # radius 1, half height 1.125
STEP=np.pi/7; K=7
N=420_000; NP=170_000                          # all grains, and the prefix that must work alone
DMAX=2.7
ORDER=["june","slides","govt","112","mirz","cop","video"]
GAIN=dict(june=.80,slides=1.0,govt=1.0,mirz=.70,cop=.68,video=1.0); GAIN["112"]=1.0
ENV_P=4.5
def envelope(ny): y=(np.arange(ny)+.5)/ny*2-1; return (1-np.abs(y)**ENV_P)**(1/ENV_P)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

def balance():
    """Turn the pictures into optical depth, with one shared mass per row and a weight for how much each pixel matters."""
    z=np.load("targets.npz"); w=512; h=w*NY//NX; env=envelope(h)[:,None]; u=np.abs((np.arange(w)+.5)/w*2-1)[None]/np.maximum(env,1e-3)
    fit=lambda a,s:np.asarray(Image.fromarray(a).resize(s,Image.BOX)); D=[];WT=[]
    for n,p,q in zip(ORDER,z["P"],z["W"]):
        d=np.minimum(-np.log(np.clip(fit(p,(w,h)),.02,1))*GAIN[n],DMAX)*(1-ss(.90,1.0,u))*ss(-.01,.075,np.minimum(np.linspace(0,1,h),1-np.linspace(0,1,h)))[:,None]; D.append(d); WT.append(np.maximum(fit(q,(w,h)),ss(.93,1.,u)))
    D=np.array(D); y=np.linspace(0,1,h); m=(.68+.26*ss(.1,.9,y))*env[:,0]*ss(-.01,.075,np.minimum(y,1-y))
    r=np.hypot(*np.meshgrid((np.arange(w)+.5)/w*2-1,(np.arange(w)+.5)/w*2-1)); tm=fit(z["top"],(w,w))
    near=gaussian_filter(np.asarray(Image.fromarray((tm*255).astype("uint8")).filter(ImageFilter.MaxFilter(17)),float)/255,4)
    top=(.42+2.3*tm)*(1-ss(.93,1,r)); tw=.03+.70*near
    np.savez_compressed("balanced.npz",T=D.astype("float32"),W=np.array(WT,"float32"),m=m.astype("float32"),top=top.astype("float32"),topw=tw.astype("float32"))
    print("row mass / shared row mass, 5th..95th pct:",*(f"{n} {np.percentile(D[k].sum(1)[20:-20]/w/m[20:-20],5):.2f}-{np.percentile(D[k].sum(1)[20:-20]/w/m[20:-20],95):.2f}" for k,n in enumerate(ORDER)))
    sheet([np.exp(-t) for t in D]+[np.exp(-top)],"balanced.png")

def sheet(ims,name,cell=(320,360)):
    s=np.ones((cell[1]*2+10,cell[0]*4+30))
    for i,a in enumerate(ims):
        h=cell[1] if a.shape[0]!=a.shape[1] else cell[0]
        b=np.asarray(Image.fromarray(a.astype("float32")).resize((cell[0],h),Image.BOX)); y=(i//4)*(cell[1]+10)+(cell[1]-h)//2; x=(i%4)*(cell[0]+10); s[y:y+h,x:x+cell[0]]=b
    Image.fromarray((np.clip(s,0,1)*255).astype("uint8")).save(name)

# --- density: voxels are (inside-disc cell, row), so every loop runs along rows and vectorises ----------------
q_=(np.arange(NX)+.5)/NX*2-1; IA,IB=np.nonzero(np.hypot(q_[:,None],q_[None])<.999); CX,CZ=q_[IA],q_[IB]
def lookup(th): p=((CX*np.cos(th)+CZ*np.sin(th))+1)*.5*NX-.5; i=np.clip(np.floor(p),0,NX-2).astype(np.int32); return i,(p-i).clip(0,1).astype(np.float32)
@nb.njit(fastmath=True,nogil=True)
def project(f,i,q,o):
    o[:]=0; R=f.shape[1]
    for v in range(f.shape[0]):
        a=o[i[v]]; b=o[i[v]+1]; t=q[v]; g=f[v]
        for j in range(R): a[j]+=g[j]*(1-t); b[j]+=g[j]*t
@nb.njit(fastmath=True,nogil=True)
def correct(f,i,q,r):
    R=f.shape[1]
    for v in range(f.shape[0]):
        a=r[i[v]]; b=r[i[v]+1]; t=q[v]; g=f[v]
        for j in range(R): g[j]*=a[j]*(1-t)+b[j]*t

def prior():
    r=np.random.default_rng(11); f=np.zeros((NY,NX,NX),"float32")
    for sc,a in((44,1.),(20,.75),(9,.55),(4,.35)):
        g=r.normal(size=tuple(int(np.ceil(v/sc*2))+4 for v in f.shape)).astype("float32"); g=zoom(g,[v/(q-3) for v,q in zip(f.shape,g.shape)],order=1)[:NY,:NX,:NX]
        g=1-np.abs(g)*1.3 if sc in(20,9) else g; f+=a*(g-g.mean())/g.std()
    f/=f.std(); y=envelope(NY)[:,None,None]; q=(np.arange(NX)+.5)/NX*2-1; rad=np.hypot(q[:,None],q[None])[None]/y
    return (np.exp(.75*f)*(1/np.sqrt(np.maximum(1-(rad*.95)**2,.06)))*(rad<1)).astype("float32")

def mart(iters=110,chunk=24,threads=10):
    b=np.load("balanced.npz"); low=lambda t,s:np.asarray(Image.fromarray(t).resize(s,Image.BOX)).astype("float32")
    T=np.array([low(t,(NX,NY)).T for t in b["T"]]); W=np.array([low(t,(NX,NY)).T for t in b["W"]]); T=np.ascontiguousarray(T); W=np.ascontiguousarray(W)
    m=np.interp(np.linspace(0,1,NY),np.linspace(0,1,len(b["m"])),b["m"]).astype("float32")*NX
    top=low(b["top"],(NX,NX)).T[IA,IB]; tw=low(b["topw"],(NX,NX)).T[IA,IB]             # indexed x,z
    f=prior()[:,IA,IB]; print("prior ready",flush=True); F=[np.ascontiguousarray(f[j:j+chunk].T) for j in range(0,NY,chunk)]; J=[slice(j,min(NY,j+chunk)) for j in range(0,NY,chunk)]
    A=[lookup(k*STEP) for k in range(K)]; t0=time.time(); pool=ThreadPoolExecutor(threads)
    def step(c,lam,order,last):
        g=F[c]; j=J[c]; o=np.zeros((NX,g.shape[1]),"float32"); e=np.zeros((K,2)); g*=((m[j]/np.maximum(g.sum(0),1e-9))**(1 if last<0 else .5))[None]
        for k in order:
            project(g,*A[k],o); w=W[k][:,j]; t=T[k][:,j]; e[k]=np.sum((np.exp(-o)-np.exp(-t))**2*w),w.sum()
            correct(g,*A[k],((t+.02)/(o+.02))**(lam*w))
        return e,g.sum(1)
    qs=None
    for it in range(iters):
        lam=1. if it<iters*.4 else .6 if it<iters*.7 else .3; order=np.random.default_rng(it).permutation(K)
        R=list(pool.map(lambda c:step(c,lam,order,it-1),range(len(F)))); E=sum(r[0] for r in R); q=sum(r[1] for r in R)
        kt=np.sum(q*tw)/np.sum(top*tw); terr=np.corrcoef(q[tw>.4],top[tw>.4])[0,1]; r=((top*kt/(q+1e-2)).clip(.3,3)**(lam*tw)).astype("float32")[:,None]
        for g in F: g*=r
        if it%15==14 or it==0: print(it,"weighted rmse in T",*(f"{v:.3f}" for v in np.sqrt(E[:,0]/E[:,1])),f" top corr {terr:.3f}  {time.time()-t0:.0f}s",flush=True)
    f=np.concatenate(F,1); np.save("density.npy",f)
    def look(th): i,q=lookup(th); o=np.zeros((NX,NY),"float32"); project(f,i,q,o); return np.exp(-o.T)
    t=np.zeros((NX,NX)); t[IB,IA]=f.sum(1)/kt
    sheet([look(k*STEP) for k in range(K)]+[np.exp(-t)],"mart.png"); sheet([look(a*STEP) for a in (.5,1.5,2.5,3.5,4.5,5.5,6.5,.1)],"between.png")

if __name__=="__main__":
    what=sys.argv[1] if len(sys.argv)>1 else "all"
    if what in("balance","all"): balance()
    if what in("mart","all"): mart()
    if what in("grains","all"): import grains; grains.run()
