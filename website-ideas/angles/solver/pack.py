"""Write what the page needs besides the grains: meta.json, labels.bin (what is drawn where), drawn.png (the pictures as designed, for the in-page check) and places.js."""
import json,numpy as np
from PIL import Image
import grains as G
from solve import K,NY,NX,N,NP,ORDER
b=np.load("balanced.npz"); L=np.load("labels.npz"); names=json.load(open("labels.json")); p,w=G.read()
json.dump(dict(count=N,firstCount=NP,depth=round(float(b["m"].mean()),5)),open("../assets/meta.json","w"))
LW,LH=80,90; tiles=[]
for k in range(8):
    a=L[(ORDER+["top"])[k]]; s=640//LW; a=a[s//2::s,s//2::s]; 
    if k==7: a=np.pad(a[::-1],((0,LH-LW),(0,0)))
    tiles.append(a.astype("uint8"))
np.concatenate([t.ravel() for t in tiles]).tofile("../assets/labels.bin")
w_,h_=160,180; out=np.zeros((h_,w_*8,3),"uint8"); up=lambda a,s:np.asarray(Image.fromarray(a.astype("float32")).resize(s,Image.BOX))
for k in range(8):
    H=h_ if k<7 else w_
    if k<7: t,c=up(b["T"][k],(w_,h_)),up(b["W"][k],(w_,h_))>.5
    else:
        t,c=up(b["top"],(w_,w_)),up(b["topw"],(w_,w_))>.4; o=np.zeros((w_,w_)); x,y=G.coords(p,7,w_,h_); G.splat(x,y,w,o,N); o*=b["m"].mean()*w_*h_/w.sum(); t=(t*(o*c).sum()/(t*c).sum())[::-1]; c=c[::-1]
    out[:H,k*w_:(k+1)*w_,0]=np.clip(np.exp(-t)*255,0,255); out[:H,k*w_:(k+1)*w_,1]=c*255
Image.fromarray(out).save("../assets/drawn.png",optimize=True)
# a grain with a good story: a telling part of every picture
lab=np.zeros((8,NP),int)
for k in range(8):
    x,y=G.coords(p[:,:NP],k,640,720); a=L[(ORDER+["top"])[k]]; lab[k]=a[np.clip(np.round(y).astype(int),0,a.shape[0]-1),np.clip(np.round(x).astype(int),0,639)]
nm=[names[n] for n in ORDER+["top"]]; good={0:{"a fold in the sheet":2,"the lit edge of the sheet":1},1:{"the dark wedge of the SlidesGPT disc":3,"a line of text on a slide":3},2:{"the black":3},3:{"the first 1 of 112":3,"the second 1 of 112":3,"the 2 of 112":3},4:{"Guddu\u2019s moustache":6,"Guddu\u2019s left eye":7,"Guddu\u2019s right eye":7,"Guddu\u2019s hair":2},5:{"the left lens of the sunglasses":6,"the right lens of the sunglasses":6,"the officer\u2019s hair":2,"the medal ribbons":3},6:{"the playhead":4,"a clip on the timeline":2},7:{"a letter you can only read from above":3}}
sc=np.zeros(NP)
for k in range(8):
    v=np.array([0]+[good[k].get(t,-3) for t in nm[k]],float); v[0]=-3; sc+=v[lab[k]]
i=int(np.argmax(sc+w[:NP]*.5)); print("picked grain",i,"score",sc[i],[nm[k][lab[k][i]-1] for k in range(8)])
PL=[["hello",-.5],["june",0],["macbook",.5],["slidesgpt",1],["workstation",1.5],["government",2],["pi",2.5],["112",3],["hetzner",3.5],["mirzapur",4],["iphone",4.5],["copverse",5],["ipad",5.5],["video",6],["write",6.5]]
open("../places.js","w").write("// Written by solver/pack.py\n"+"\n".join(f"export const {k} = {json.dumps(v,ensure_ascii=False)};" for k,v in dict(PLACES=PL,JOBS=nm,SHORT=["June 2027","SlidesGPT","Sovereign AI","Police 112","Mirzapur","Copverse","Video pipeline","From above"],PICK=i).items())+"\n")
