"""Measure the finished track against its score.  python measure.py track.wav (needs the .notes.json beside it)"""
import sys,json,os
import analysis as A, numpy as np, scipy.signal as ss, scipy.io.wavfile as wf, pyloudnorm as pl
sr,x=wf.read(sys.argv[1]); x=x/32768; m=pl.Meter(sr); BAR=240/84; NAMES="hello june slides rest 112 mirzapur copverse pipeline machines write ps".split(); EDGE=[0,10,14,20,22,29,34,39,43,50,57.4,60]
print("integrated LUFS %.1f   true peak %.1f dBTP"%(m.integrated_loudness(x),20*np.log10(np.abs(ss.resample_poly(x,4,1,axis=0)).max())))
def bands(y):
    f,p=ss.welch(y.mean(1),sr,nperseg=8192); return f,p
def level(f,p,a,b): return 10*np.log10(p[(f>=a)&(f<b)].sum()+1e-15)
f,p=bands(x); tot=level(f,p,40,16000)
O=[45,90,180,355,710,1400,2800,5600]
print("octaves, dB of total:"," ".join("%d:%.0f"%(a*1.4,level(f,p,a,b)-tot) for a,b in zip(O,O[1:])))
print("harsh band 2-5 kHz against total: %.1f dB "%(level(f,p,2000,5000)-tot))
for n,a,b in zip(NAMES,EDGE,EDGE[1:]):
    y=x[int(a*BAR*sr):int(b*BAR*sr)]; f,p=bands(y); t=level(f,p,40,16000)
    env=np.abs(ss.hilbert(y.mean(1)))[::441]; rms=20*np.log10(np.sqrt((y**2).mean())+1e-9); 
    print("%-9s LUFS %6.1f  crest %4.1f dB  low<180 %4.0f  180-1k %4.0f  1-2k %4.0f  2-5k %4.0f"%(n,m.integrated_loudness(y),20*np.log10(np.abs(y).max()+1e-9)-rms,level(f,p,40,180)-t,level(f,p,180,1000)-t,level(f,p,1000,2000)-t,level(f,p,2000,5000)-t))
# every written pitch is in the scale of its section
N=json.load(open(os.path.splitext(sys.argv[1])[0]+".notes.json")); bad=[n for n in N if min(abs((n[2]-s+6)%12-6) for s in ((0,2,4,7,9)+((5,) if n[0]>49.9*BAR else ())))>.01]; print(len(N),"notes,",len(bad),"outside the scale",bad[:4])
# and the peaks that come out of the speakers below the words are too, once the vowels, drums and glides are set aside
M=A.analyse(x); db=20*np.log10(M+1e-9); hit=tot2=0
for c in range(0,len(M),8):
    t=c*A.HOP*4/sr/BAR
    if t<2.5 or 20<=t<22.1 or 34<=t<38 or 29<=t<33: continue
    r=db[c]; top=r[24:100].max()
    for k in range(26,99):
        if r[k]>top-15 and r[k]>=r[k-1] and r[k]>r[k+1]:
            st=((k-28)/2)%12; ok=min(abs((st-s+6)%12-6) for s in ((0,2,4,7,9)+((5,) if t>49.9 else ()) ))<=.5; hit+=ok; tot2+=1
print("measured peaks within a quarter tone of the scale: %.1f%% of %d (chance would be about 62%%)"%(100*hit/tot2,tot2))
# pulse: does the onset envelope repeat at the written tempo?
fl=np.maximum(0,np.diff(db[:,:],axis=0)).sum(1); fl-=fl.mean(); ac=ss.correlate(fl,fl,"full")[len(fl)-1:]; R=A.SR/4/A.HOP
for nm,b in (("sixteenth",.25),("eighth",.5),("beat",1),("bar",4),("off grid, 1.37 beats",1.37)): k=int(round(b*60/84*R)); print("  onset autocorrelation at one %s: %.2f"%(nm,ac[k-1:k+2].max()/ac[0]))
