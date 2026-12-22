"""The eight target pictures as transmittance maps T (1 = bare wall, 0 = solid dust). Writes targets.npz, labels.npz and sheet.png."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
W,H=640,720
Y,X=np.mgrid[0:H,0:W].astype(float); U=(X-W/2+.5)/(W/2); V=(H/2-Y-.5)/(W/2)   # U,V in units of the cloud radius
font=lambda s:ImageFont.truetype("Archivo-Black.ttf",s)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def arr(im): return np.asarray(im,float)/255
def mask(draw,S=3):
    im=Image.new("L",(W*S,H*S),0); draw(ImageDraw.Draw(im),S); return arr(im.resize((W,H),Image.LANCZOS))
def rr(d,S,box,r,**k): d.rounded_rectangle([v*S for v in box],r*S,**k)
def crop(path,box,out,blur=0):
    im=Image.open(path).convert("RGB") if isinstance(path,str) else path
    if im.mode=="RGBA": im=im.convert("RGB")
    im=im.resize(out,Image.BICUBIC,box=box)
    if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
    return im
def lum(im): a=arr(im.convert("RGB")); return a@np.array([.35,.5,.15])
def place(a,x,y,fill):
    o=np.full((H,W),float(fill)); h,w=a.shape
    x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H); o[y0:y1,x0:x1]=a[y0-y:y1-y,x0-x:x1-x]; return o
def curve(a,pts): xs,ys=zip(*pts); return np.interp(a,xs,ys)
def fbm(seed,scale,oct=5,stretch=(1,1)):
    r=np.random.default_rng(seed); o=np.zeros((H,W)); 
    for k in range(oct):
        s=scale/2**k; n=gaussian_filter(r.normal(size=(H,W)),(s*stretch[0],s*stretch[1]),mode="wrap"); o+=n/n.std()/1.7**k
    return o/o.std()

LAB={}; NAMES={}; WT={}
def care(name,m,near=7,far=.16):
    """1 on the subject and a rim around it, falling to `far` where the solver may leave spare dust."""
    big=np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.MaxFilter(2*near+1)),float)/255
    WT[name]=far+(1-far)*np.clip(np.maximum(gaussian_filter(big,near*.4),.75*gaussian_filter(big,17)),0,1)
def lab(name,entries):
    m=np.zeros((H,W),np.uint8); NAMES[name]=[]
    for i,(txt,mk) in enumerate(entries): m[mk]=i+1; NAMES[name].append(txt)
    LAB[name]=m

def june():
    a=np.load("cloth.npy"); a=np.asarray(Image.fromarray(np.nan_to_num(a,nan=-9).astype("float32")).resize((W,H),Image.BOX)); hit=a>-1
    m=gaussian_filter(hit.astype(float),.7)
    t=curve(np.clip(a,0,1.15),[(0,.05),(.12,.09),(.35,.24),(.6,.50),(.85,.80),(1.05,.97),(1.15,.97)])
    bg=.80-.26*np.exp(-((U-.05)**2/.42+(V-.05)**2/.75))          # a darker wall makes the white sheet read
    care("june",hit*1.)
    lab("june",[("the sheet",hit),("a fold in the sheet",hit&(t<.33)),("the lit edge of the sheet",hit&(t>.72))])
    return bg*(1-m)+t*m

def slides():
    n=8; out=np.full((H,W),.62); L=[]; body=np.zeros((H,W)); th=np.radians(-11)
    rot=lambda x,y:(np.cos(th)*x-np.sin(th)*y,np.sin(th)*x+np.cos(th)*y)
    def card(cx,cy,w,h,r=0):
        def d_(d,S):
            pts=[]
            for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
                for a in range(0,91,15):
                    q=np.radians(a0+a); pts.append(tuple(S*v for v in np.add((cx,cy),rot(sx*(w/2-r)+r*np.cos(q),sy*(h/2-r)+r*np.sin(q)))))
            d.polygon(pts,fill=255)
        return mask(d_)
    tones=[.93,.34,.60,.22,.50,.16,.40,.12]
    for i in range(n-1,-1,-1):
        s=1-.028*i; w,h=430*s,290*s; cx,cy=W/2-22+i*9.0,H/2+96-i*37.0; m=card(cx,cy,w,h,10); e=m-card(cx,cy,w-5,h-5,8)
        sh=np.roll(gaussian_filter(m,10),(8,0),(0,1)); out*=1-.5*sh*(1-m); body=np.maximum(body,m)
        out=out*(1-m)+tones[i]*m; out=out*(1-e)+(.03 if i==0 or tones[i]>.3 else .55)*e
        L.append(("one of the slides at the back" if i else "the front slide",m>.5))
    dx,dy=rot(-88,0); dx+=cx; dy+=cy; r=108
    ang=np.degrees(np.arctan2(X-dx,-(Y-dy)))%360
    g=np.interp(ang,[0,95,150,214.8,215,360],[.86,.36,.10,.02,.86,.86]); R=np.hypot(X-dx,Y-dy); dm=np.clip(r-R+.5,0,1); out=out*(1-dm)+g*dm
    ed=np.clip(1.6-abs(R-r),0,1); out=out*(1-ed*.7); bars=np.zeros((H,W))
    for y,w,h in((-66,112,24),(-20,138,11),(6,124,11),(32,134,11),(58,84,11)):
        bx,by=rot(50+w/2,y); bars=np.maximum(bars,card(cx+bx,cy+by,w,h,2))
    out=out*(1-bars*.95); care("slides",body)
    L+=[("the SlidesGPT disc",R<r),("the dark wedge of the SlidesGPT disc",(R<r)&(g<.25)),("a line of text on a slide",bars>.5)]
    lab("slides",L); return out

def govt():
    a=.285; m=np.clip((a-abs(U))*W/2+.5,0,1); care("govt",m,12)
    lab("govt",[("the black",m>.5)]); return .72*(1-m)+.03*m

def n112():
    im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im); f=ImageFont.truetype("/usr/share/fonts/truetype/lato/Lato-Black.ttf",330)
    adv=[150,150,0]; x=W/2-(sum(adv)+178)/2-14; cut=[]
    for ch,a in zip("112",adv): cut.append(x); d.text((x,H/2+118),ch,font=f,fill=255,anchor="ls"); x+=a
    # the feet of the ones go: a plain stem keeps the dust even from row to row
    for c in cut[:2]:
        bb=d.textbbox((c,H/2+118),"1",font=f,anchor="ls"); foot=H/2+118-44; col=np.asarray(im)[int(foot-30)]; run=np.nonzero(col[int(bb[0]):int(bb[2])]>128)[0]+int(bb[0])
        d.rectangle([bb[0]-4,foot,run[0]-1,H/2+122],fill=0); d.rectangle([run[-1]+1,foot,bb[2]+4,H/2+122],fill=0)
    m=arr(im); R=np.hypot(U,V); n=10; r0,r1=.26,1.04; k=(R-r0)/(r1-r0)*n
    ring=np.where((k>0)&(k<n),.5-.5*np.cos(2*np.pi*k),0)**1.25
    halo=gaussian_filter(np.asarray(im.filter(ImageFilter.MaxFilter(25)),float)/255,4)
    # the numerals are bare wall in a dark surround: that keeps the dust even from row to row
    D=(.06+2.35*ring*1.05)*(1-halo)+2.05*halo; D=D*(1-m)+.05*m
    row=D.sum(1)/W; mid=np.median(row[abs(V[:,0])<.28]); lam=np.where(abs(V[:,0])<.95,mid/np.maximum(row,.2),1); lam=gaussian_filter(np.clip(lam,.6,1.4),(3,)); D=np.where(m>.5,D,D*lam[:,None])
    t=np.exp(-D); care("112",np.maximum(m,ss(1.02,.86,R)),4)
    lab("112",[("a ring, one for each of the ten languages",ring>.35),("the first 1 of 112",(m>.5)&(X<cut[1]+20)),("the second 1 of 112",(m>.5)&(X>=cut[1]+20)&(X<cut[2]+6)),("the 2 of 112",(m>.5)&(X>=cut[2]+6))])
    return t

def mirz():
    src=Image.open("mirzapur-s3.jpg").convert("RGB"); s=5.05; cx,top=378.5,2.0      # Guddu, inside the scan brackets
    w,h=W/s,H/s; box=(cx-w/2,top,cx+w/2,top+h); a=lum(crop(src,box,(W,H),1.2))
    a=a+.9*(a-gaussian_filter(a,7))
    px=lambda x,y:((214+x/3-box[0])*s,(y/3-box[1])*s)          # from the 3x crop used to trace
    poly=[(408,62),(424,38),(455,22),(490,18),(525,24),(552,44),(562,72),(566,118),(580,122),(580,150),(572,176),(566,186),(566,205),(590,228),(618,248),(634,290),(650,360),(690,440),(330,440),(385,330),(404,300),(412,262),(440,246),(444,232),(430,214),(418,186),(404,176),(397,150),(398,132),(408,128)]
    m=mask(lambda d,S:d.polygon([(p*S,q*S) for p,q in (px(*v) for v in poly)],fill=255)); m=gaussian_filter(m,1.6)
    f=curve(np.clip(a,0,1),[(0,.03),(.07,.07),(.16,.20),(.30,.44),(.45,.68),(.62,.90),(1,.99)])
    low=ss(px(0,300)[1],px(0,352)[1],Y); f=f*(1-low)+(.10+.05*fbm(21,9))*low; f=np.clip(f,.02,1)
    fi=lum(crop(src,(2,120,150,287),(W,H),2.0)); fi=fi+.6*(fi-gaussian_filter(fi,12))
    fire=curve(np.clip(fi,0,1),[(0,.30),(.15,.42),(.35,.66),(.6,.92),(1,1)])
    n=fbm(5,46,5,(2.3,1)); warp=map_coordinates(n,[Y+30*fbm(8,60,3),X+22*fbm(9,50,3)],order=1,mode="wrap")
    t=np.clip(.76+.17*warp,.30,1.)*(.55+.45*fire/.9)
    t=np.clip(t+.18*np.exp(-(U**2/.35+(V-.15)**2/.6)),0,1)
    emb=np.zeros((H,W)); r=np.random.default_rng(4)
    out=t*(1-m)+f*m
    br=np.zeros((H,W)); x0,y0=px(374,18); x1,y1=px(598,240); le=52; th=5
    for (x,y,sx,sy) in((x0,y0,1,1),(x1,y0,-1,1),(x0,y1,1,-1),(x1,y1,-1,-1)):
        br=np.maximum(br,mask(lambda d,S:(d.rectangle([min(x,x+sx*le)*S,min(y,y+sy*th)*S,max(x,x+sx*le)*S,max(y,y+sy*th)*S],fill=255),d.rectangle([min(x,x+sx*th)*S,min(y,y+sy*le)*S,max(x,x+sx*th)*S,max(y,y+sy*le)*S],fill=255))))
    out=out*(1-br*(1-m)*.95)
    care('mirz',np.maximum(m*(1-ss(px(0,290)[1],px(0,370)[1],Y)),br))
    P=lambda x,y,a,b:((X-px(x,y)[0])/(a*s/3))**2+((Y-px(x,y)[1])/(b*s/3))**2<1
    lab("mirz",[("smoke",m<.5),("the scan brackets around Guddu",(br>.5)&(m<.5)),("Guddu\u2019s face",(m>.5)&(Y<px(0,235)[1])),("Guddu\u2019s collar and coat",(m>.5)&(Y>=px(0,235)[1])),("Guddu\u2019s hair",(m>.5)&(Y<px(0,78)[1])&(f<.4)),("Guddu\u2019s moustache",P(478,212,44,16)),("Guddu\u2019s left eye",P(518,142,24,13)),("Guddu\u2019s right eye",P(449,144,24,13))])
    return out

def cop():
    s=2.02; cx=360.; box=(cx-W/s/2,3.,cx+W/s/2,3+H/s); src=Image.open("copverse.jpg").convert("RGB")
    a=lum(crop(src,box,(W,H),.5)); a=a+.7*(a-gaussian_filter(a,5))
    mk=arr(crop(Image.open("copverse-mask.png").convert("RGB"),tuple(2*v for v in box),(W,H)).convert("L"))
    px=lambda x,y:((180+(x-966)/2.76-box[0])*s,(y/2.76-box[1])*s)
    # keep only the middle officer: the neighbours' shoulders go
    keep=mask(lambda d,S:d.polygon([(p*S,q*S) for p,q in (px(*v) for v in [(1180,0),(1700,0),(1700,560),(1960,690),(2050,1040),(960,1040),(960,760),(1060,712),(1180,650)])],fill=255))
    m=gaussian_filter(np.clip(mk*1.2-.1,0,1)*keep,1.0)
    f=curve(np.clip(a,0,1),[(0,.03),(.06,.05),(.12,.12),(.20,.25),(.32,.46),(.46,.70),(.62,.90),(1,1)])
    bg=lum(crop(src,box,(W,H),7)); bg=.93-.55*np.clip(bg-.12,0,.4)+.02*fbm(2,40)
    P=lambda x,y,a,b:((X-px(x,y)[0])/(a*s/2.76))**2+((Y-px(x,y)[1])/(b*s/2.76))**2<1
    care('cop',m)
    face=(m>.5)&(Y<px(0,590)[1])
    lab("cop",[("the smoke behind him",m<.5),("the uniform shirt",m>=.5),("the officer\u2019s face",face),("the officer\u2019s hair",face&(f<.22)&(Y<px(0,270)[1])),("the right lens of the sunglasses",P(1390,322,64,54)),("the left lens of the sunglasses",P(1535,322,60,50)),("the medal ribbons",P(1712,900,135,46)),("the badge",P(1192,832,48,62)),("the name plate",P(1212,930,78,38))])
    return bg*(1-m)+f*m

def video():
    U0,V0=U,V; th=np.radians(9)
    def inner(U,V):
        # a play button cut from an edit timeline; the playhead sits where the story is
        ax,bx=-.50,.66; h=.80
        tri=lambda pad:np.clip(np.minimum((U-ax-pad),((bx-U)*h/(bx-ax)-abs(V))/np.hypot(1,h/(bx-ax))-pad)*W/2+.5,0,1)
        T=tri(0); r=np.random.default_rng(12); n=9; rows=np.linspace(h,-h,n+1); clip=np.zeros((H,W)); tone=np.zeros((H,W)); tones=[.05,.30,.12,.46,.05,.2,.38,.08,.26]
        for i in range(n):
            top,bot=rows[i]-.013,rows[i+1]+.013; x=ax; j=0
            while x<bx:
                w=r.uniform(.16,.46); 
                if bx-(x+w)<.12: w=bx-x+.1
                m=np.clip(np.minimum(np.minimum(U-x-.007,x+w-.007-U),np.minimum(top-V,V-bot))*W/2+.5,0,1)
                tn=tones[(i*4+j*3)%9]
                wav=0
                if i in(2,6): wav=.32*(abs(V-(top+bot)/2)>(.012+.055*abs(np.sin(U*61+i)*np.sin(U*23+1.3*i))))
                clip=np.maximum(clip,m); tone=np.where(m>.5,np.clip(tn+wav,0,.7),tone); x+=w; j+=1
        # a light button in a dark cloud: the clips are nearly bare wall, the cuts between them are dust
        t=.30*(1-T)+T*(.12*(1-clip)+clip*(.97-tone*.95)); rim=np.clip(tri(-.03),0,1)*(1-T); t=t*(1-rim)+.08*rim
        phx=.02; line=lambda w:np.maximum(np.clip((w-abs(U-phx))*W/2+.5,0,1)*(abs(V)<.90),np.clip((.034+w-np.hypot(U-phx,V-.90))*W/2+.5,0,1)); ph=line(.012); head=ph; pale=line(.034)
        t=t*(1-pale)+.95*pale; t=t*(1-ph*.98)
        care("video",np.maximum(np.maximum(T,rim),pale))
        lab("video",[("the empty side of the play button",T<.5),("a clip on the timeline",T*clip>.5),("the playhead",np.maximum(ph,head)>.5)])
        return t
    return inner(np.cos(th)*U0+np.sin(th)*V0,-np.sin(th)*U0+np.cos(th)*V0)

TOP_STEPS=5.5                                                    # stand here, then look down: the words are upright
def top():
    im=Image.new("L",(W*2,W*2),0); d=ImageDraw.Draw(im); f=font(212); t="told you."
    b=d.textbbox((0,0),t,font=f,anchor="ls"); d.text((W-(b[0]+b[2])/2,W-(b[1]+b[3])/2),t,font=f,fill=255,anchor="ls")
    m=im.rotate(TOP_STEPS*180/7,Image.BICUBIC).resize((W,W),Image.LANCZOS); m=arr(m)[::-1]   # rows run away from the viewer: the page walks round the other way (z is flipped)
    LAB["top"]=((m>.5)*1).astype(np.uint8); NAMES["top"]=["a letter you can only read from above"]
    return m,None

ORDER=["june","slides","govt","112","mirz","cop","video"]
if __name__=="__main__":
    P=[june(),slides(),govt(),n112(),mirz(),cop(),video()]
    P=[np.clip(p,.02,1) for p in P]; tm,_=top()
    np.savez_compressed("targets.npz",W=np.array([WT[n] for n in ORDER],"float32"),P=np.array(P,"float32"),top=tm.astype("float32"))
    np.savez_compressed("labels.npz",**{k:v for k,v in LAB.items()}); import json; json.dump(NAMES,open("labels.json","w"),ensure_ascii=False,indent=1)
    sh=np.ones((H*2+20,W*4+60)); 
    for i,p in enumerate(P+[1-np.pad(tm,((40,40),(0,0)))]): sh[(i//4)*(H+20):(i//4)*(H+20)+H,(i%4)*(W+20):(i%4)*(W+20)+W]=p
    Image.fromarray((sh*255).astype("uint8")).resize((1310,730),3).save("sheet.png")
