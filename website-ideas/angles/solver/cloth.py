"""The June 2027 picture: a sheet dropped over something, simulated and lit. Writes cloth.npy (0 dark .. 1 light, NaN outside)."""
import numpy as np, numba as nb
from scipy.ndimage import gaussian_filter
N=220; L=6.0; rest=L/(N-1)

@nb.njit
def sd(x,y,z):
    # plinth (rounded box) with an undisclosed form leaning on it
    qx=abs(x)-.50; qy=abs(y+1.0)-.95; qz=abs(z)-.42
    a=(max(qx,0)**2+max(qy,0)**2+max(qz,0)**2)**.5+min(max(qx,qy,qz),0.)-.10
    c,s=np.cos(.62),np.sin(.62); X=c*x-s*z; Z=s*x+c*z; Y=y-.42
    c,s=np.cos(.30),np.sin(.30); u=c*X+s*Y; v=-s*X+c*Y
    qx=abs(u)-.30; qy=abs(v)-.50; qz=abs(Z)-.26
    b=(max(qx,0)**2+max(qy,0)**2+max(qz,0)**2)**.5+min(max(qx,qy,qz),0.)-.05
    return min(a,b)

@nb.njit
def grad(x,y,z):
    e=1e-3; g0=sd(x+e,y,z)-sd(x-e,y,z); g1=sd(x,y+e,z)-sd(x,y-e,z); g2=sd(x,y,z+e)-sd(x,y,z-e)
    l=(g0*g0+g1*g1+g2*g2)**.5+1e-12
    return g0/l,g1/l,g2/l

@nb.njit(fastmath=True)
def sim(p,q,steps):
    n=p.shape[0]
    off=np.array([[1,0],[0,1],[1,1],[1,-1],[2,0],[0,2]])
    stiff=np.array([1.,1.,.35,.35,.10,.10])
    for s in range(steps):
        damp=.985 if s<steps*.7 else .95
        for i in range(n):
            for j in range(n):
                for k in range(3):
                    v=(p[i,j,k]-q[i,j,k])*damp; q[i,j,k]=p[i,j,k]
                    p[i,j,k]+=v-(0.00010 if k==1 else 0)
        for it in range(14):
            for o in range(6):
                di,dj=off[o]; r=rest*(di*di+dj*dj)**.5
                for i in range(n-di):
                    for j in range(max(0,-dj),n-max(dj,0)):
                        a=p[i,j]; b=p[i+di,j+dj]
                        dx=b[0]-a[0]; dy=b[1]-a[1]; dz=b[2]-a[2]; l=(dx*dx+dy*dy+dz*dz)**.5+1e-9
                        f=.5*stiff[o]*(l-r)/l
                        a[0]+=dx*f;a[1]+=dy*f;a[2]+=dz*f;b[0]-=dx*f;b[1]-=dy*f;b[2]-=dz*f
        for i in range(n):
            for j in range(n):
                x,y,z=p[i,j]; d=sd(x,y,z)-.02
                if d<0:
                    g=grad(x,y,z); p[i,j,0]-=d*g[0];p[i,j,1]-=d*g[1];p[i,j,2]-=d*g[2]
                    for k in range(3): q[i,j,k]=p[i,j,k]-(p[i,j,k]-q[i,j,k])*.03
                if p[i,j,1]<-2.0:
                    p[i,j,1]=-2.0; q[i,j,0]=p[i,j,0]; q[i,j,2]=p[i,j,2]

@nb.njit
def raster(V,Nm,F,W,H,sc,cx,cy):
    Z=np.full((H,W),-1e9); O=np.zeros((H,W,3))
    for t in range(F.shape[0]):
        a,b,c=F[t]
        ax,ay=V[a,0]*sc+cx,cy-V[a,1]*sc; bx,by=V[b,0]*sc+cx,cy-V[b,1]*sc; dx,dy=V[c,0]*sc+cx,cy-V[c,1]*sc
        ar=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax)
        if abs(ar)<1e-9: continue
        for y in range(max(0,int(min(ay,by,dy))),min(H,int(max(ay,by,dy))+2)):
            for x in range(max(0,int(min(ax,bx,dx))),min(W,int(max(ax,bx,dx))+2)):
                w1=((x-ax)*(dy-ay)-(y-ay)*(dx-ax))/ar; w2=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/ar; w0=1-w1-w2
                if w0<-1e-6 or w1<-1e-6 or w2<-1e-6: continue
                z=w0*V[a,2]+w1*V[b,2]+w2*V[c,2]
                if z>Z[y,x]:
                    Z[y,x]=z
                    for k in range(3): O[y,x,k]=w0*Nm[a,k]+w1*Nm[b,k]+w2*Nm[c,k]
    return Z,O

if __name__=="__main__":
    g=np.linspace(-L/2,L/2,N); X,Zz=np.meshgrid(g,g,indexing="ij")
    c,s=np.cos(.5),np.sin(.5)
    rng=np.random.default_rng(3)
    p=np.stack([c*X-s*Zz,np.full_like(X,1.25)+gaussian_filter(rng.normal(size=X.shape),6)*.5,s*X+c*Zz],-1)
    q=p.copy(); sim(p,q,3000)
    du=np.gradient(p,axis=0); dv=np.gradient(p,axis=1); n=np.cross(dv,du); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    idx=np.arange(N*N).reshape(N,N); a,b,cc,d=idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[:-1,1:].ravel(),idx[1:,1:].ravel()
    F=np.concatenate([np.stack([a,b,cc],1),np.stack([b,d,cc],1)])
    V=p.reshape(-1,3); th=.0
    # camera slightly above
    e=.14; R=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]]); V2=V@R.T; n2=n.reshape(-1,3)@R.T
    W,H=960,1080; Z,O=raster(V2,n2,F,W,H,318.,480.,470.)
    hit=Z>-1e8; O/=np.linalg.norm(O,axis=-1,keepdims=True)+1e-9; O[O[...,2]<0]*=-1
    l=np.array([-.62,.55,.56]); l/=np.linalg.norm(l); dif=np.clip(O@l,0,1)
    rim=np.clip(O@np.array([.9,.1,.42]),0,1)
    Zf=np.where(hit,Z,np.nanmin(Z[hit]))
    ao=np.ones((H,W))
    for r,k in((6,5.),(16,3.0),(40,1.3)): ao*=np.exp(-k*np.clip(gaussian_filter(Zf,r)-Zf,0,None))
    img=(.10+.95*dif+.16*rim)*ao
    img=np.where(hit,img,np.nan); np.save("cloth.npy",img)
    from PIL import Image
    Image.fromarray((np.clip(np.nan_to_num(img,nan=1),0,1)*255).astype("uint8")).save("cloth.png")
