"""Composes and renders the track. Every picture on the page is in here as sound.
   python compose.py out.wav      needs numpy, scipy, pillow, pyloudnorm and ffmpeg

Pitch: 24 threads to the octave, thread 28 is Sa. Sa is 127 Hz because that is the tonic that
fits the pitch of the recording of the name best, and the word lands on it as it ends.
Notes: Mohanam (S R G P D). The last section adds Ma in the bass.
Time: 84 beats a minute, everything on a grid of sixteenths."""
import sys, json, base64, os, subprocess, io
os.environ.setdefault("OPENBLAS_NUM_THREADS","1")
import numpy as np, scipy.signal as ss, scipy.io.wavfile as wavfile
HERE=os.path.dirname(os.path.abspath(__file__))
SR=44100; BPM=84; X=60/BPM/4; BAR=16*X; BARS=60
SA=127.0; rng=np.random.default_rng(1127)
LEN=int((BARS*BAR+3.2)*SR)
SCALE=[0,2,4,7,9]
deg=lambda d:12*(d//5)+SCALE[d%5]
hz=lambda st:SA*2**(st/12)
thr=lambda t:SA*2**((t-28)/24)
at=lambda bar,six=0:bar*BAR+six*X
bus={k:np.zeros((LEN,2)) for k in("dry","wet","words")}
NOTES=[]                                                 # (time, dur, semitone, layer) for the scale check

def put(b,t,s,pan=0.,gain=1.,send=None):
    i=int(round(t*SR)); 
    if i<0: s=s[-i:]; i=0
    s=s[:max(0,LEN-i)]; l,r=np.cos((pan+1)*np.pi/4)*2**.5,np.sin((pan+1)*np.pi/4)*2**.5
    st=s if s.ndim==2 else np.stack([s*l,s*r],1)
    bus[b][i:i+len(s)]+=st*gain
    if send: bus["wet"][i:i+len(s)]+=st*gain*send
def ramp(n,a,r):
    e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n-a)
    if a: e[:a]=.5-.5*np.cos(np.linspace(0,np.pi,a))
    if r: e[n-r:]*=.5+.5*np.cos(np.linspace(0,np.pi,r))
    return e
tt=lambda d:np.arange(int(d*SR))/SR

# ---------- breath: one narrow band of noise per thread, louder where the picture is dark
PIC={k:np.frombuffer(base64.b64decode(v["data"]),np.uint8).reshape(v["rows"],v["cols"])/255 for k,v in json.load(open(HERE+"/letters.json")).items()}
def breath(pic,t,dur,low,amp=1.,slant=.0018,pan=0.,width=.25,tint=True,jit=8.):
    rows,cols=pic.shape; lead=.06; n=int((dur+2*lead+rows*slant)*SR); time=np.arange(n)/SR-lead
    out=np.zeros((n,2)); step=64; tc=time[::step]
    for r in range(rows):
        k=low+r; f=thr(k)
        env=np.interp(tc-r*slant,(np.arange(cols)+.5)*dur/cols,pic[r],0,0)
        sig=max(.007,.010*(1000/f))*SR/step
        env=np.exp(-.5*(np.arange(-12,13)/sig)**2)@np.lib.stride_tricks.sliding_window_view(np.pad(env,12),25).T/(sig*2.5066)
        if env.max()<.01: continue
        ou=ss.lfilter([.18],[1,-.94],rng.normal(size=len(tc))); ou*=jit*(f/1500)/ou.std()
        ph=2*np.pi*np.cumsum(f+np.interp(time,tc,ou))/SR+rng.uniform(0,6.283)
        g=(f/1000)**-.75*(1.15 if tint and (k-28)%2==0 and ((k-28)//2)%12 in SCALE else .95)
        s=np.sin(ph)*np.interp(time,tc,env)*g; p=pan+rng.uniform(-width,width)
        out[:,0]+=s*np.cos((p+1)*np.pi/4)*2**.5; out[:,1]+=s*np.sin((p+1)*np.pi/4)*2**.5
    put("words",t-lead,out,0,amp*.0200,.05)
LOW,HIGH=102,120
CUES=[]
def word(text,bar,six,lane,amp=1.,pan=0.):
    p=PIC[text]; dur=p.shape[1]/16*X; t=at(bar,six)
    for o,a,d,l in CUES: assert l!=lane or t>=a+d-.02 or t+dur<=a+.02,f"{text} runs into {o}"
    breath(p,at(bar,six),dur,lane,amp,pan=pan); CUES.append((text,round(at(bar,six),3),round(dur,3),lane))

# ---------- instruments
def tone(st,dur,partials,atk=.005,rel=.08,vib=0,vr=5.2,detune=0,log=None,t=0,top=1e5):
    n=tt(dur+rel); f=hz(st)*2**(detune/1200); v=np.zeros(len(n))
    ph=2*np.pi*f*n+(vib*np.sin(2*np.pi*vr*n+rng.uniform(0,6))*np.clip(n/.5,0,1) if vib else 0)
    for h,a,dec in partials:
        if f*h>4500: continue
        v+=a/(1+(f*h/top)**8 if h>1 else 1)*np.sin(h*ph+rng.uniform(0,6.283))*(np.exp(-n/dec) if dec else 1)
    if log: NOTES.append((t,dur,st,log))
    return v*ramp(len(n),atk,rel)
def pluck(t,st,amp=1.,pan=0.,dark=1.,send=.30,dur=1.2):   # partials stop at 1 kHz: above that is where the words are
    k=(hz(st)/254)**-.45
    p=[(1,1,.42*k),(2,.30*dark,.30*k),(3,.13*dark,.2*k),(4,.05*dark,.12*k),(6.0,.03*dark,.05)]
    put("dry",t,tone(st,dur,p,.004,.3,log="pluck",t=t,top=1050),pan,amp*.085*(hz(st)/500)**-.35,send)
def bass(t,st,dur,amp=1.):
    put("dry",t,tone(st,dur,[(1,1,3.2),(2,.42,1.6),(3,.16,.8),(4,.05,.5)],.03,.35,log="bass",t=t),0,amp*.115,.05)
def drum(t,amp=1.,st=-12,d=.22,drop=.55):
    n=tt(.6); f=hz(st)*(1+drop*np.exp(-n/.022)); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-n/d)*ramp(len(n),.002,.1)
    put("dry",t,s,0,amp*.17,.04)
def tick(t,amp=1.,low=118,rows=16,d=.03,pan=0.):
    n=tt(.12); sos=ss.butter(2,[thr(low),thr(low+rows)],"band",fs=SR,output="sos")
    put("dry",t,ss.sosfilt(sos,rng.normal(size=len(n)))*np.exp(-n/d)*ramp(len(n),.002,.02),pan,amp*.030,.12)
def tanpura(t,st,amp=1.,pan=0.,dur=3.4,top=1000):
    n=tt(dur); f=hz(st)*2**(rng.normal(0,1.2)/1200); v=np.zeros(len(n)); c=2.2+9*np.exp(-n/.75)   # the buzz sweeps down the harmonics
    for h in range(1,33):
        if f*h>top*1.6: break
        e=h**-1.05*np.exp(-n/(2.6/(1+.10*h)))+.26*np.exp(-.5*((np.log2(h)-np.log2(c))/.28)**2)*np.exp(-n/1.5)*h**-.35
        v+=e*np.sin(2*np.pi*f*h*n+rng.uniform(0,6.28))/(1+(f*h/top)**4)
    NOTES.append((t,dur,st,"drone")); put("dry",t,v*ramp(len(n),.012,.7),pan,amp*.050,.25)

# ---------- the voice, and a choir made from its vowel
sr,V=wavfile.read(io.BytesIO(subprocess.run(["ffmpeg","-v","error","-i",HERE+"/name-pronounce.mp3","-ar",str(SR),"-ac","1","-f","wav","-"],capture_output=True).stdout)); V=V/32768
def envelope(t):
    i=int(t*SR); f=V[i:i+2048]*np.hanning(2048); L=np.log(np.abs(np.fft.rfft(f,8192))+1e-5); c=np.fft.irfft(L); c[70:-70]=0
    e=np.fft.rfft(c).real; return np.fft.rfftfreq(8192,1/SR),np.exp(e-e.max())
EF,EV=envelope(1.462); EV=EV/np.interp(700,EF,EV)
def choir(t,sts,dur,amp=1.,atk=.9,rel=1.4,top=1000,send=.6,spread=.6):
    for i,st in enumerate(sts):
        NOTES.append((t,dur,st,"choir"))
        for v in range(3):
            n=tt(dur+rel); f=hz(st)*2**(rng.normal(0,3.5)/1200)
            ph=2*np.pi*np.cumsum(f*(1+.0022*np.sin(2*np.pi*(4.6+rng.uniform(0,.9))*n+rng.uniform(0,6))+.0012*np.interp(n,np.arange(0,dur+rel+.2,.13),rng.normal(size=len(np.arange(0,dur+rel+.2,.13))))))/SR
            s=np.zeros(len(n))
            for h in range(1,20):
                g=np.interp(f*h,EF,EV)*(f*h/500)**-.35/(1+(f*h/top)**6)
                if f*h>3500 or g<.004: continue
                s+=g*np.sin(h*ph+rng.uniform(0,6.28))
            put("dry",t+rng.uniform(0,.03),s*ramp(len(n),atk,rel),(v-1)*spread,amp*.0062/len(sts)**.5,send)

# ---------- pictures made of notes
def held(d,t,dur,amp=1.,pan=0.,rel=.05,send=.12):      # a reed: one row of a picture
    st=deg(d); put("dry",t,tone(st,dur,[(1,1,0),(2,.05,0)],.012,rel,log="row",t=t),pan,amp*.028*(hz(st)/1000)**-.75,send)
def glide(t,dur,curve,amp=1.,pan=0.,partials=((1,1.),(2,.06)),send=.2,atk=.05,rel=.12,vib=0.):
    n=tt(dur+rel); st=curve(np.clip(n/dur,0,1)); st=st+vib*np.sin(2*np.pi*5.4*n)*np.clip(n/.4,0,1)
    ph=2*np.pi*np.cumsum(hz(st))/SR; f=hz(st); s=sum(a*np.sin(h*ph)*(f*h<4000) for h,a in partials)*(f/1000)**-.75
    put("dry",t,s*ramp(len(n),atk,rel),pan,amp*.028,send)
def rows_from(pic,t,dur,low,d0,d1,amp=1.,slant=.0018):  # play a picture on the notes of the scale
    R,C=pic.shape
    for d in range(d0,d1+1):
        r=28+2*deg(d)-low
        if not 0<=r<R: continue
        on=pic[max(0,r-1):r+2].mean(0)>.5; e=np.flatnonzero(np.diff(np.r_[0,on.astype(int),0]))
        for a,b in e.reshape(-1,2): held(d,t+a*dur/C+r*slant,max(.05,(b-a)*dur/C),amp,rng.uniform(-.4,.4))
def drawing(sixteenths,rows=49,k=6):                     # a blank picture, drawn with PIL, y up, in sixteenths and threads
    from PIL import Image,ImageDraw
    im=Image.new("L",(int(sixteenths*16)*k,rows*k)); g=ImageDraw.Draw(im)
    class D:
        P=staticmethod(lambda x,y:(x*16*k,(rows-y)*k))
        def box(q,x0,y0,x1,y1,v=255): a=q.P(x0,y1); b=q.P(x1,y0); g.rectangle([*a,*b],fill=v)
        def slide(q,x,y,w,h,lw=.55,lh=3): q.box(x,y,x+w,y+h); q.box(x+lw,y+lh,x+w-lw,y+h-lh,0)
        def line(q,pts,w): g.line([q.P(*p) for p in pts],fill=255,width=int(w*k),joint="curve")
        def disc(q,x,y,rx,ry,v=255): a=q.P(x-rx,y+ry); b=q.P(x+rx,y-ry); g.ellipse([*a,*b],fill=v)
        def wedge(q,x,y,rx,ry,a0,a1,v=0): a=q.P(x-rx,y+ry); b=q.P(x+rx,y-ry); g.pieslice([*a,*b],a0,a1,fill=v)
        def pic(q): return np.asarray(im.resize((im.width//k,rows),Image.BOX),float)[::-1]/255
    return D()
def perform(pic,t,low=52,fill=.52,notes=.68):             # a picture as breath, with the notes of the scale inside it
    dur=pic.shape[1]/16*X; breath(pic,t,dur,low,fill,jit=3.5)
    rows_from(pic,t,dur,low,5,15,notes)

E_=lambda b,s=0:at(b,s)
MOTIF=[(0,3,7-1),(3,5,8),(8,4,7),(12,2,6),(14,10,5)]     # lifts, then falls home, as the voice does: R' P' G' R' S'
def motif(t,shift=0,amp=1.,stretch=1.,f=pluck,**k):
    for s,l,d in MOTIF: f(t+s*X*stretch,deg(d+shift),amp,**k)

def score():
    S5,S0=12,0
    # ---- hello
    v=ss.sosfilt(ss.butter(3,[90,3000],"band",fs=SR,output="sos"),V[:int(1.78*SR)])*ramp(int(1.78*SR),.01,.06)
    put("dry",.149,v,0,.95,.10)
    t0=at(0,12); p=PIC["NAME"]; dur=24*X
    breath(p,t0,dur,52,.86,jit=3.); rows_from(p,t0,dur,52,5,15,.95)
    word("Hi, I’m",0,12,LOW)
    for b in range(1,10):                                                  # the ground
        a=1. if b>1 else .55
        for s,st,pn in((0,-5,-.3),(4,0,.2),(8,0,-.1),(12,-12,.1)): tanpura(at(b,s),st,a*(.85 if st else .8),pn)
    choir(at(1),[0,7,12],BAR*2.4,.8)
    bass(at(2,8),-12,BAR*1.4,.9); bass(at(4),-3,BAR*1.8,.9); bass(at(6),-5,BAR*1.8,.9); bass(at(8),-12,BAR*2,1)
    word("software",2,12,HIGH,pan=-.1); word("in production",3,0,LOW,pan=.1)
    word("bare metal",4,12,HIGH)
    word("beyond $4M",6,0,HIGH,pan=-.1); word("and 50K MAU",6,4,LOW,pan=.1)
    word("in Bengaluru",8,4,LOW)
    motif(at(3,0),0,.9); motif(at(5,0),0,.8,pan=.2)
    for s,d in((0,3),(4,5),(6,8),(10,7),(12,6)): pluck(at(4,s),deg(d),.6,-.2)
    for i,(s,d) in enumerate(((0,5),(3,6),(6,8),(9,10),(12,8),(16,11),(19,10),(22,8),(25,7),(28,6))): pluck(at(6,s),deg(d),.75,(-1)**i*.25)
    choir(at(4),[-3,4,7,12],BAR*1.7,.9); choir(at(6),[-5,2,7,14],BAR*1.7,.9); choir(at(8),[0,4,7,16],BAR*1.8,.9)
    for i,(s,d) in enumerate(((0,8),(4,7),(8,5),(20,3),(24,5))): pluck(at(8,s),deg(d),.7,(-1)**i*.2)
    # ---- June 2027: the page adds the climbing line itself, because it depends on the day
    word("June 2027",10,2,HIGH)
    for b in range(10,14):
        for s,st,pn in((0,-5,-.3),(4,0,.2),(8,0,-.1),(12,-12,.1)): tanpura(at(b,s),st,.7 if b<13 else .4,pn)
    choir(at(10),[-5,2,9],BAR*1.9,.7,top=380); choir(at(12),[-3,4,9],BAR*1.4,.7,top=380)
    bass(at(10),-17,BAR*1.9,.8); bass(at(12),-15,BAR*1.5,.8)
    # ---- SlidesGPT: a slide is a chord, a chart is a tune
    for b,st in((14,-12),(15,-3-12+12),(16,-5),(17,-12),(18,-3),(19,-5)):
        bass(at(b),st if st>-13 else st+12,BAR*.95,1)
        for s in(0,10): drum(at(b,s),.8 if s else 1)
        for s in(4,12): tick(at(b,s),.8,60,30,.05)
        choir(at(b),[0,7] if st<-10 else [st+12,st+19] if st<-4 else [st+12,4],BAR*.9,.35,.2,.6,420)
    word("SlidesGPT",14,0,LOW); word("5M+ users",16,0,LOW); word("10M+ decks",18,0,LOW)
    d=drawing(15); d.slide(0,0,14.4,49); d.box(2,29,11,35); d.box(2,17,7.5,21); perform(d.pic(),at(14)); motif(at(14,2),-3,.7,.75)
    d=drawing(15); d.slide(0,0,14.4,49)                                     # bars are stabs
    for i,h in enumerate((13,20,17,31)): d.box(2+i*2.8,9,3.9+i*2.8,9+h); pluck(at(15,2+i*2.8),deg((7,9,8,12)[i]),1.,(i-1.5)*.25)
    perform(d.pic(),at(15))
    d=drawing(15); d.slide(0,0,14.4,49); line=[(1.6,11),(4,17),(6,14),(8.4,26),(10,24),(12.6,38)]; d.line(line,3.6); perform(d.pic(),at(16))
    for x,y in line: pluck(at(16,x),deg(int(np.argmin([abs(24+0*i+2*deg(i)-24-(y+24)) for i in range(16)]))),.9,(x-7)*.06)
    d=drawing(15); d.slide(0,0,14.4,49); d.disc(7.2,24.5,4.3,17); d.wedge(7.2,24.5,4.3,17,-92,-20); perform(d.pic(),at(17))
    for i,q in enumerate((9,11,12,14)): pluck(at(17,2+i*2.6),deg(q),.85,(i-1.5)*.2)
    d=drawing(31)                                                           # and then they pile up
    for i in range(9): d.slide(i*2.35,i*2.6,9.5,28,.5,2.6); pluck(at(18,i*2.35),deg(5+i),.95,(-1)**i*.3); pluck(at(18,i*2.35+1.2),deg(7+i),.5,(-1)**i*-.3)
    d.box(20.3,29,26.8,33); d.box(20.3,37,25,40); perform(d.pic(),at(18)); motif(at(19,8),0,.7,.7)
    # ---- 20 and 21: nothing. Sovereign AI for the Indian Government.
    # ---- Namma 112: the same answer, ten voices
    word("112",22,0,HIGH); word("10 languages",22,0,LOW)
    for s in(0,8): drum(at(22,s),.5); drum(at(23,s),.5)
    bass(at(22),-12,BAR*1.9,.8)
    for s,q in((8,8),(11,10),(24,8),(27,10)): pluck(at(22,s),deg(q),.9)
    names=["বাংলা","ગુજરાતી","ଓଡ଼ିଆ","মণিপুরী","कश्मीरी","नेपाली","অসমীয়া","Español","Français","العربية"]
    P=[ [(1,1,0),(2,.08,0)],[(1,1,0),(3,.4,0)],[(1,1,.5),(2,.6,.35),(4,.3,.25)],[(1,.8,.35),(2,.5,.3),(3,.4,.2)],[(1,.7,0),(2,.55,0),(3,.4,0),(4,.2,0)],
        [(1,.6,0),(2,.8,0)],[(1,.35,0),(2,.3,0),(3,.7,0)],[(1,1,.2),(2,.4,.12),(3,.2,.08)],[(1,.8,0),(2,.3,0),(3,.25,0)],[(1,.6,.8),(4,.5,.6)] ]
    atk=[.05,.03,.004,.004,.07,.03,.03,.003,.04,.004]; vib=[.02,.01,0,0,.05,0,.01,0,.04,0]
    roots=[-12,-12,-3,-3,-5,-5,-10,-10,-5,-12]
    for i,nm in enumerate(names):
        t=at(24,i*8); CUES.append((nm,round(t,3),round(8*X,3),LOW)); breath(PIC[nm],t+.02,7.6*X,102,.85,slant=.001)
        for (s,l,d) in((0,1.4,6),(1.5,2.2,8),(4,1.8,7),(6,1.8,5)):
            put("dry",t+s*X,tone(deg(d),l*X,P[i],atk[i],.09,vib[i],log="voice",t=t+s*X),(-1)**i*.35,.060,.3)
        r=roots[i]; bass(t,r,8*X,.85); drum(t,.55); choir(t,[r+12,r+19],7*X,.35,.3,.6,500)
    # ---- Mirzapur: three frames of film
    film()
    # ---- Copverse: one line alone, then the others join it
    word("Copverse",34,2,HIGH); word("sole engineer",35,6,HIGH); word("20K users",37,4,HIGH); word("Smarties Gold",37,3,LOW)
    tune=[(0,5),(3,6),(6,8),(12,7),(15,8),(18,10),(26,8),(29,7),(32,6),(38,5),(41,6),(44,8),(50,10),(54,11),(60,10),(64,8),(70,8)]
    ts=np.array([a for a,_ in tune],float)
    def path(off):
        ys=np.array([deg(d+off) for _,d in tune],float)
        def f(u):
            x=u*70; i=np.clip(np.searchsorted(ts,x,"right")-1,0,len(ts)-2); g=np.clip((x-ts[i+1]+1.6)/1.6,0,1); g=g*g*(3-2*g)
            return ys[i]*(1-g)+ys[i+1]*g
        return f
    solo=((1,1.),(2,.30),(3,.10))
    glide(at(34,2),70*X,path(0),1.12,0,solo,.4,vib=.13,rel=.6)
    for s,d in tune: NOTES.append((at(34,2+s),X*2,deg(d),"solo"))
    for off,b,pn,am in((2,36,-.4,.8),(-2,36.5,.4,.8),(4,37,.55,.62),(-3,37,-.55,.62)):
        t=at(b); u0=(t-at(34,2))/(70*X); f=path(off); glide(t,70*X*(1-u0),lambda u,f=f,u0=u0:f(u0+u*(1-u0)),am,pn,((1,1.),(2,.1)),.4,.5,.6,vib=.1)
    for b,r in((36,-3),(37,-5),(38,-12)): bass(at(b),r,BAR*.95,.9); [drum(at(b,s),.6) for s in(0,10)]; [tick(at(b,s),.5,60,30,.05) for s in(4,12)]
    choir(at(37),[7,14,16],BAR*.9,.6,.4); choir(at(38),[0,12,16],BAR*.9,.7,.3)
    # ---- the video pipeline: four tracks of clips, twice, exactly the same
    word("pipeline",39,1,HIGH); word("Remotion",40,2,HIGH); word("acquired",41,5,HIGH); word("for $50K",41,9,LOW)
    clips=[(13,(28,34,30)),(11,(16,18,14,20,18)),(8,(88,)),(5,(94,))]
    for rep in range(2):
        for d,ws in clips:
            q=0
            for i,w in enumerate(ws):
                t=at(39+rep*2)+q/100*2*BAR; dur=(w-3)/100*2*BAR; q+=w+1
                for k in((0,1) if d>8 else (0,1,2)): held(d+k,t,dur,.62 if d>8 else .5,(-.3 if d>8 else .3))
                breath(np.ones((5,8)),t,dur,28+2*deg(d),.35); pluck(t,deg(d),.9,-.2); pluck(t+X,deg(d+1),.5,.2)
        for b in range(2):
            B=39+rep*2+b; bass(at(B),-12 if b==0 else -5,BAR*.95,.9)
            for s in range(16): 
                if s%4==0: drum(at(B,s),.75 if s else .95)
                if s%2: tick(at(B,s),.35,56,34,.02,(-1)**(s//2)*.3)
    # ---- machines
    machines()
    # ---- write to me: a chord with room left in it
    for b,ch,ba in((50,[-7,5,9,12],-7),(51.5,[-5,2,7,14],-5),(53,[-3,4,7,12],-3),(54.5,[-7,5,9,16],-7),(56,[0,7,12,16],-12)):
        choir(at(b),ch,BAR*1.45,1.15,.7,1.6,800); bass(at(b),ba,BAR*1.45,.9)
    for b in(50,51,52,53,54,55,56):
        for s,st in((0,0),(8,0)): tanpura(at(b,s),st,.45,rng.uniform(-.3,.3),2.6,700)
    word("hey@pranava.dev",53,2,HIGH); word("@thecmdrunner",55,2,HIGH); word("GitHub",55,2,LOW); word("LinkedIn",55,16,LOW)
    motif(at(53,0),0,.8); motif(at(55,0),0,.7,pan=.2)
    for i,(s,d) in enumerate(((0,3),(6,5),(12,6),(18,5),(26,3),(30,2))): pluck(at(50,s),deg(d),.55,(-1)**i*.3)
    motif(at(56,4),0,.55,1.3,pan=0)
    # ---- p.s.
    choir(at(57,8),[0,7,12],BAR*.8,.7,.5,.12,600)                           # the drone trips, once
    choir(at(58,7),[0,7,12],BAR*1.3,.7,.03,2.2,600); bass(at(58,7),-12,BAR*1.2,.7)
    word("Prod is fine,",57,8,HIGH); word("trust me.",58,8,LOW)
    for i,d in enumerate((5,8,10)): pluck(at(59,6)+i*.05,deg(d),.6,(i-1)*.3)

def film():
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    im=Image.open(HERE+"/mirzapur-s3.jpg").convert("L")
    word("Mirzapur S3",29,0,HIGH); word("300K+ users",30,8,HIGH); word("$500K+",31,2,LOW); word("Grand EMVIE",32,5,HIGH); word("Award 2025",32,8,LOW)
    faces=[(264,32,332,108),(342,14,410,90),(430,30,498,106)]
    for i,box in enumerate(faces):
        f=np.asarray(im.crop(box).resize((40,54),Image.LANCZOS),float); f=f-.75*gaussian_filter(f,8); lo,hi=np.percentile(f,[4,97]); g=np.clip((f-lo)/(hi-lo),0,1)
        pic=(1-g)**1.15; pic=pic[::-1]
        breath(pic,at(30+i),14.4*X,46,.62,slant=0,tint=False,jit=2.5)
    for b in range(29,34):
        for s in range(0,16,2):                                               # sprocket holes, above and below
            drum(at(b,s),(1. if s in(0,6,10) else .42),-12 if s in(0,6,10) else 0,.12,.3)
            tick(at(b,s),.55,104,8,.045,(-1)**(s//2)*.35)
    for b,r in((29,-3),(30,-3),(31,-8+12-12),(32,-10),(33,-3)): bass(at(b),r,BAR*.95,1.05)
    for b,ds in((29,(2,4,5)),(33,(4,7,9))):
        for i,d in enumerate(ds): pluck(at(b)+i*.03,deg(d),.9,(i-1)*.3)
    choir(at(33),[-3,4,9,12],BAR*.9,.9,.15,1.)

def machines():
    word("MacBook Pro",43,0,HIGH); word("Workstation",44,12,HIGH); word("12 cores",45,0,LOW); word("Raspberry Pi",46,8,HIGH); word("Hetzner",48,2,HIGH); word("8 vCPU",48,4,LOW); word("iPhone",49,3,HIGH); word("iPad",49,6,LOW)
    riff=[8,10,11,10,13,11,10,8]
    for s in range(28):                                                       # the laptop, until the lid shuts
        fade=1 if s<22 else 1-(s-21)/8
        pluck(at(43,s),deg(riff[s%8]+(1 if (s//8)%2 else 0)),.62*fade,-.25,.9*fade,.2,.6)
    for b in range(43,50):
        for s in(0,8): drum(at(b,s),.8)
        for s in(4,12): tick(at(b,s),.6,58,30,.05)
        if b>=44:
            for s in range(0,16,4): bass(at(b,s),(-12,-12,-5,-3,-12,-5,-12)[b-43],3.4*X,.6 if s else .85)
    for b in(45,46,47,48,49):                                                 # twelve cores
        for d in range(12): held(3+d,at(b,8)+d*.012,2.2*X,.55 if b==45 else .32,(d-6)*.08); pluck(at(b,8)+d*.012,deg(3+d),.16,(d-6)*.08,.5)
    for i,n in enumerate((3,1,4,1,5,9,2,6,5,3,5,8,9,7,9,3,2,3,8,4,6,2,6,4,3,3,8,3,2,7)): # pi, one digit to a note
        pluck(at(47,i*1.5),deg(3+n),.6,.3,.7,.25,.6)
    d=drawing(28)                                                             # eight in the rack, one of them mine
    for r in range(8):
        for q in range(14):
            if r==4: d.box(0 if q==0 else q*2-.4,r*6.2+.6,q*2+2,r*6.2+5.2)
            elif rng.random()>.22: d.box(q*2,r*6.2+1.8,q*2+1.5,r*6.2+3.6,170)
    perform(d.pic(),at(48,2),52,.5,.6)
    for s,d in((3,12),(4.5,14),(8,12),(9.5,14)): pluck(at(49,s),deg(d),.6,.4,.5)

def master():
    n=int(2.6*SR); t=np.arange(n)/SR; ir=np.zeros((n,2))
    for c in(0,1):
        w=rng.normal(size=n); lo=ss.sosfilt(ss.butter(2,[140,900],"band",fs=SR,output="sos"),w)*np.exp(-t/.62); hi=ss.sosfilt(ss.butter(2,[900,3000],"band",fs=SR,output="sos"),w)*np.exp(-t/.16)*.4
        ir[:,c]=lo+hi
    ir/=np.sqrt((ir**2).sum(0)); pre=int(.022*SR)
    wet=np.stack([ss.fftconvolve(bus["wet"][:,c],ir[:,c])[:LEN] for c in(0,1)],1); wet=np.vstack([np.zeros((pre,2)),wet[:-pre]])
    x=bus["dry"]+bus["words"]+wet*.42
    g=np.ones(LEN); a,b=int(at(20)*SR),int(at(22)*SR); f=int(.03*SR); g[a:b]=0; g[a-f:a]=np.linspace(1,0,f)      # the rest really is a rest
    x*=g[:,None]
    i=int(at(58,5.2)*SR); j=int(at(58,7)*SR); h=np.ones(LEN); h[i:j]=0; h[i-f:i]=np.linspace(1,0,f); x=(x-bus["words"])*h[:,None]+bus["words"]
    x+=np.stack([ss.lfilter([.05],[1,-.95],rng.normal(size=LEN)) for _ in(0,1)],1)*2.6e-3       # a noise floor, so the rest has a grain
    x=ss.sosfiltfilt(ss.butter(2,38,"high",fs=SR,output="sos"),x,axis=0)
    e=int(2.6*SR); x[-e:]*=(.5+.5*np.cos(np.linspace(0,np.pi,e)))[:,None]
    import pyloudnorm as pl
    global GAIN; GAIN=10**((TARGET-pl.Meter(SR).integrated_loudness(x))/20); x*=GAIN
    up=ss.resample_poly(x,4,1,axis=0); pk=np.abs(up).max(1).reshape(-1,4).max(1)[:LEN]; c=10**(-2/20)                # look-ahead limiter on the true peak
    need=np.minimum(1,c/np.maximum(pk,1e-9)); w=int(.004*SR); from_=ss.medfilt(need,1)
    m=-np.lib.stride_tricks.sliding_window_view(np.pad(-need,(w,w),constant_values=-1),2*w+1).max(1); k=np.hanning(2*w+1); m=np.convolve(np.pad(m,w,mode="edge"),k/k.sum(),"valid")
    return x*m[:,None],m.min()
TARGET=-17.
if __name__=="__main__":
    score(); x,m=master(); print("limiter took at most %.1f dB"%(20*np.log10(m)))
    wavfile.write(sys.argv[1],SR,(np.clip(x,-1,1)*32767).astype(np.int16))
    json.dump(NOTES,open(os.path.splitext(sys.argv[1])[0]+".notes.json","w"))
    json.dump({"gain":round(GAIN,5),"seconds":round(LEN/SR,4),"bar":BAR,"six":X,"cues":CUES},open(HERE+"/../score.json","w"),ensure_ascii=False)
    enc=["ffmpeg","-v","error","-y","-i",sys.argv[1]]; out=HERE+"/../"
    subprocess.run(enc+["-codec:a","libmp3lame","-b:a","160k",out+"heard.mp3"],check=True)
    subprocess.run(enc+["-t","13","-codec:a","libmp3lame","-b:a","160k",out+"opening.mp3"],check=True)
