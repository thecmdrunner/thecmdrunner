"""The same analysis the page runs (analysis.js), in numpy, for checking the track offline."""
import os; os.environ.setdefault("OPENBLAS_NUM_THREADS","1")
import numpy as np
from scipy.signal import firwin, resample_poly
SR=44100; DEC=4; SRD=SR//DEC; HOP=128; N=4096
SA=127.0; BOTTOM=SA/2*2**(-4/24); THREADS=137          # 24 threads to the octave
FREQ=BOTTOM*2**(np.arange(THREADS)/24)
def kernels():
    K=[]
    for f in FREQ:
        L=int(min(4/(f*(2**(1/24)-1)),0.30)*SRD)//2*2
        w=np.zeros(N); w[N//2-L//2:N//2+L//2]=np.hanning(L+1)[:L]/(L/2)
        k=np.fft.fft(w*np.exp(2j*np.pi*f*(np.arange(N)-N//2)/SRD))
        a=int(np.floor((f-10/(L/SRD)/2)*N/SRD)); b=int(np.ceil((f+10/(L/SRD)/2)*N/SRD))
        a=max(a,1); K.append((a,np.conj(k[a:b+1])/N))
    return K
KER=kernels()
def analyse(x,t0=0,t1=None):
    """x: (n,2). returns magnitude (cols, THREADS); column i is centred on sample i*HOP*DEC"""
    if x.ndim==1: x=np.stack([x,x],1)
    y=resample_poly(x,1,DEC,axis=0,window=firwin(129,.9/DEC)); y=np.pad(y,((N//2,N),(0,0)))
    c0=int(t0*SRD/HOP); c1=int((t1 if t1 else len(x)/SR)*SRD/HOP); out=np.zeros((c1-c0,THREADS))
    for s in range(c0,c1,512):
        idx=np.arange(s,min(s+512,c1))[:,None]*HOP+np.arange(N)
        idx=np.minimum(idx,len(y)-1)
        FL=np.fft.fft(y[idx,0],axis=1); FR=np.fft.fft(y[idx,1],axis=1)
        for i,(a,k) in enumerate(KER):
            out[s-c0:s-c0+len(idx),i]=np.sqrt((np.abs(FL[:,a:a+len(k)]@k)**2+np.abs(FR[:,a:a+len(k)]@k)**2)/2)
    return out
FULL=-32.5; RANGE=30.0; TILT=4.5; CURVE=1.4
def thickness(mag):
    db=20*np.log10(mag+1e-9)+TILT*np.log2(FREQ/1000)
    return np.clip((db-FULL)/RANGE+1,0,1)**CURVE
