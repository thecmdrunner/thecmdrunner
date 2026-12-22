"""Turn the density into grains, then move the grains until their own eight projections match. Ships ../assets/grains-a.bin (works alone, for phones) and grains-b.bin."""
import sys,time,json,numpy as np, numba as nb
from PIL import Image
from scipy.ndimage import gaussian_filter
from concurrent.futures import ThreadPoolExecutor
import solve
from solve import K,STEP,NX,NY,HH,IA,IB,N,NP,ORDER
GW,GH=512,576; pool=ThreadPoolExecutor(8)

@nb.njit(nogil=True,fastmath=True)
def splat(px,py,w,o,n):
    o[:]=0; H,W=o.shape
    for i in range(n):
        x=px[i]; y=py[i]; a=int(np.floor(x)); b=int(np.floor(y))
        if a<0 or b<0 or a>=W-1 or b>=H-1: continue
        u=x-a; v=y-b; g=w[i]
        o[b,a]+=g*(1-u)*(1-v); o[b,a+1]+=g*u*(1-v); o[b+1,a]+=g*(1-u)*v; o[b+1,a+1]+=g*u*v
@nb.njit(nogil=True,fastmath=True)
def pull(px,py,w,g,gx,gy,n,s):
    H,W=g.shape
    for i in range(n):
        x=px[i]; y=py[i]; a=int(np.floor(x)); b=int(np.floor(y))
        if a<0 or b<0 or a>=W-1 or b>=H-1: continue
        u=x-a; v=y-b; q=w[i]*s; A=g[b,a];B=g[b,a+1];C=g[b+1,a];D=g[b+1,a+1]
        gx[i]+=q*((B-A)*(1-v)+(D-C)*v); gy[i]+=q*((C-A)*(1-u)+(D-B)*u)

def coords(p,k,gw=GW,gh=GH):
    """k<7: from the side at that angle. k=7: from straight above, x to the right and z down the picture."""
    if k<K: c,s=np.cos(k*STEP),np.sin(k*STEP); return ((p[0]*c+p[2]*s)+1)*.5*gw-.5,(p[1]+1)*.5*gh-.5
    return (p[0]+1)*.5*gw-.5,(p[2]+1)*.5*gw-.5
def load():
    """What the solved density really casts. Aiming the grains at the drawn pictures instead piles them up along edges the density cannot reach."""
    b=np.load("balanced.npz"); up=lambda a,s:np.asarray(Image.fromarray(a.astype("float32")).resize(s,Image.BICUBIC)); f=np.load("density.npy"); T=[];W=[]
    for k in range(K):
        i,q=solve.lookup(k*STEP); o=np.zeros((NX,NY),"float32"); solve.project(f,i,q,o); c=np.clip(up(b["W"][k],(GW,GH)),0,1)
        g=np.maximum(up(o.T,(GW,GH)),0); T.append(c*g+(1-c)*gaussian_filter(g,2.)); W.append(.35+.65*c)
    t=np.zeros((NX,NX)); t[IB,IA]=f.sum(1); c=np.clip(b["topw"]*1.55,0,1)
    T.append(np.maximum(up(t,(GW,GW)),0)); W.append(.35+.65*c)
    return f,T,W
def sample(f,n,rng,w):
    """Walk the cloud along a serpentine and drop each grain when its own weight in dust has gone by."""
    m=np.zeros((NY,NX,NX),"float32"); m[:,IA,IB]=f.T; m[:,1::2]=m[:,1::2,::-1]; m[1::2]=m[1::2,::-1]; c=np.cumsum(m.ravel(),dtype="float64")
    at=(np.cumsum(w)-w*rng.random(n))/w.sum()*c[-1]; v=np.searchsorted(c,at).clip(0,c.size-1); j,a,b=np.unravel_index(v,m.shape)
    a=np.where(j%2==1,NX-1-a,a); b=np.where(a%2==1,NX-1-b,b); r=rng.random((3,n))
    return np.stack([(a+r[0])/NX*2-1,(j+r[1])/NY*2-1,(b+r[2])/NX*2-1]).astype("float64")
def weights(n,rng):
    u=rng.random(n); return np.where(u<.86,rng.uniform(.55,1.15,n),np.where(u<.98,rng.uniform(1.3,2.4,n),rng.uniform(3,5.5,n))).astype("float64")

def run(iters=60):
    f,T,W=load(); rng=np.random.default_rng(1); wa,wb=weights(NP,rng),weights(N-NP,rng); w=np.concatenate([wa,wb]); share=wa.sum()/w.sum()
    w*=T[0].sum()/w.sum(); p=np.concatenate([sample(f,NP,rng,wa),sample(f,N-NP,rng,wb)],1)
    T[K]=T[K]*T[0].sum()/T[K].sum()
    sets=[(N,1.,1.),(NP,1/share,.35)]; E=[np.exp(-.9*t)+.12 for t in T]
    m1=np.zeros_like(p); m2=np.zeros_like(p); t0=time.time(); buf=[np.zeros((GH if k<K else GW,GW)) for k in range(K+1)]
    def view(k,sg):
        x,y=coords(p,k); gx=np.zeros(N); gy=np.zeros(N); L=[]
        for n,sc,imp in sets:
            o=buf[k]; splat(x,y,w,o,n); e=(o*sc-T[k])*E[k]*W[k]; g=0
            for s,a in sg: es=gaussian_filter(e,s,truncate=3); g=g+a*gaussian_filter(es,s,truncate=3)
            L.append(np.sqrt(np.mean(es**2))); pull(x,y,w,g*E[k]*W[k],gx,gy,n,sc*imp)
        return gx,gy,L
    for it in range(iters):
        sg=((3.,1.),(1.1,1.))
        R=list(pool.map(lambda k:view(k,sg),range(K+1))); G=np.zeros_like(p)
        for k,(gx,gy,_) in enumerate(R):
            if k<K: G[0]+=gx*np.cos(k*STEP); G[2]+=gx*np.sin(k*STEP); G[1]+=gy/HH*1.0
            else: G[0]+=gx; G[2]+=gy
        m1=.85*m1+.15*G; m2=.97*m2+.03*G*G; lr=.22*(1-.8*it/iters)*2/GW
        st=lr*m1/(1-.85**(it+1))/np.sqrt(m2/(1-.97**(it+1))+1e-12); st[1]/=HH; p-=st
        r=np.hypot(p[0],p[2]); o=r>.995; p[0][o]*=.995/r[o]; p[2][o]*=.995/r[o]; np.clip(p[1],-.998,.998,out=p[1])
        if it%10==0 or it==iters-1: print(it,"fine error, all grains",*(f"{r[2][0]:.4f}" for r in R)," prefix",*(f"{r[2][1]:.4f}" for r in R),f" {time.time()-t0:.0f}s",flush=True)
    ship(p,w)

def ship(p,w):
    q=np.round((p+1)*.5*65535).clip(0,65535).astype("<u2"); u=np.round(w/w.max()*65535).astype("<u2"); a=np.stack([q[0],q[1],q[2],u],1)
    a[:NP].tofile("../assets/grains-a.bin"); a[NP:].tofile("../assets/grains-b.bin")
def read():
    a=np.concatenate([np.fromfile(f"../assets/grains-{s}.bin","<u2").reshape(-1,4) for s in "ab"]); return (a[:,:3].T/65535.)*2-1,a[:,3]/65535.
def shot(p,w,n,th,gw=640,gh=720,s=.62,scale=1.):
    x=((p[0]*np.cos(th)+p[2]*np.sin(th))+1)*.5*gw-.5; y=(p[1]+1)*.5*gh-.5; o=np.zeros((gh,gw)); splat(x[:n],y[:n],w[:n],o,n); return gaussian_filter(o*scale,s)
def measure():
    """Compare what the shipped files project to with the pictures as designed. Tone = exp(-dust). Nothing here comes from the solver's own state."""
    p,w=read(); b=np.load("balanced.npz"); up=lambda a,s:np.asarray(Image.fromarray(a.astype("float32")).resize(s,Image.BOX)); S=(320,360); out={}; mass=b["m"].mean()
    ims={}
    for tag,n in(("all",N),("phone",NP)):
        rows=[]; ims[tag]=[]
        for k in range(K+1):
            x,y=coords(p,k,*S); o=np.zeros((S[1] if k<K else S[0],S[0])); splat(x,y,w,o,n)
            o=gaussian_filter(o,.6)
            if k<K: o*=mass*S[0]*S[1]/w[:n].sum(); t,c=up(b["T"][k],S),up(b["W"][k],S)
            else: t,c=up(b["top"],(S[0],S[0])),(up(b["topw"],(S[0],S[0]))>.4)*1.; o*=np.sum(t*c)/np.sum(o*c)
            A,B=np.exp(-o),gaussian_filter(np.exp(-t),.6); ims[tag].append(A); m=c>.5
            rows.append(dict(name=(ORDER+["above"])[k],r_subject=round(float(np.corrcoef(A[m],B[m])[0,1]),4),psnr_subject=round(float(-10*np.log10(np.mean((A[m]-B[m])**2))),2),r_frame=round(float(np.corrcoef(A.ravel(),B.ravel())[0,1]),4),subject_share=round(float(m.mean()),3)))
        out[tag]=rows; print(tag); [print("  ",r) for r in rows]
        # control: a degree away, and halfway to the next picture
        c=[]
        for d in (1,3,STEP/2*180/np.pi):
            v=[]
            for k in range(K):
                th=k*STEP+np.radians(d); x=((p[0]*np.cos(th)+p[2]*np.sin(th))+1)*.5*S[0]-.5; y=(p[1]+1)*.5*S[1]-.5; o=np.zeros((S[1],S[0])); splat(x,y,w,o,n); m=up(b["W"][k],S)>.5
                v.append(np.corrcoef(np.exp(-gaussian_filter(o,.6)*mass*S[0]*S[1]/w[:n].sum())[m],np.exp(-up(b["T"][k],S))[m])[0,1])
            c.append(dict(degrees_off=round(d,1),r_subject=[round(float(q),3) for q in v]))
        out[tag+"_off"]=c; [print("  ",q) for q in c]
    json.dump(out,open("match.json","w"),indent=1); solve.sheet(ims["all"],"match-all.png"); solve.sheet(ims["phone"],"match-phone.png")
    big=[np.exp(-shot(p,w,N,a*STEP,scale=mass*640*720/w.sum(),s=.5)) for a in (4,5)]; Image.fromarray((np.clip(np.concatenate(big,1),0,1)*255).astype("uint8")).save("big.png")
    solve.sheet([np.exp(-shot(p,w,N,a*STEP,320,360,scale=mass*320*360/w.sum())) for a in (.5,1.5,2.5,3.5,4.5,5.5,6.5,.12)],"match-between.png")
if __name__=="__main__":
    (measure if sys.argv[1:]==["measure"] else run)()
