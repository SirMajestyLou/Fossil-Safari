# Nine hand-pixelled great white poses on a 64px grid (proposal sheet). Flat colours, no blending.
from PIL import Image, ImageDraw, ImageFont
import math, sys
N=64
O=(16,20,28); D=(52,66,84); M=(84,102,122); L=(124,142,160); H=(160,176,192); W=(240,244,248); S=(188,198,210); K=(6,8,12); R=(70,14,22)
SEA=[(22,70,116),(40,104,156),(84,150,200)]; FOAM=(236,246,252)
def lerp(P,x):
    if x<=P[0][0]: return P[0][1]
    for (a,ya),(b,yb) in zip(P,P[1:]):
        if x<=b: return ya+(yb-ya)*(x-a)/(b-a)
    return P[-1][1]
TOP=[(8,30.5),(11,30),(16,28),(22,25.4),(30,22.6),(38,21.2),(46,21.6),(52,23.4),(56,25.6),(59,28),(61.5,30.6)]
BOT=[(8,32.6),(11,33.4),(16,35.4),(22,37.6),(30,39.6),(38,40.6),(46,39.8),(52,37.6),(56,35.4),(59,33.4),(61.5,31.2)]
MID=[(8,31.6),(16,32.4),(24,33.6),(34,34.4),(44,34),(50,32.6),(56,31.6),(61.5,31)]
X0,X1=8.0,61.5
yc=lambda x:(lerp(TOP,x)+lerp(BOT,x))/2
hw=lambda x:(lerp(BOT,x)-lerp(TOP,x))/2
def smooth(P,n=240):
    # Catmull-Rom through the control points, resampled evenly by arc length
    Q=[P[0]]+list(P)+[P[-1]]; out=[]
    for i in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[i-1],Q[i],Q[i+1],Q[i+2]
        for k in range(24):
            t=k/24; out.append(tuple(0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t**3) for j in (0,1)))
    out.append(P[-1]); d=[0]
    for a,b in zip(out,out[1:]): d.append(d[-1]+math.dist(a,b))
    res=[]; j=0
    for i in range(n+1):
        s=d[-1]*i/n
        while j<len(d)-2 and d[j+1]<s: j+=1
        f=(s-d[j])/max(1e-9,d[j+1]-d[j]); res.append((out[j][0]+(out[j+1][0]-out[j][0])*f,out[j][1]+(out[j+1][1]-out[j][1])*f))
    return res,d[-1]
class Shark:
    def __init__(s,spine,scale=None):
        s.C,ln=smooth(spine); s.k=(scale or ln/(X1-X0)); s.n=len(s.C)-1
    def frame(s,x):
        t=(x-X0)/(X1-X0); i=max(0,min(s.n-1,int(t*s.n))); a=s.C[max(0,i-3)]; b=s.C[min(s.n,i+3)]
        l=math.dist(a,b) or 1; tx,ty=(b[0]-a[0])/l,(b[1]-a[1])/l
        tt=max(0,min(1,t)); f=tt*s.n; i=min(s.n-1,int(f)); c=(s.C[i][0]+(s.C[i+1][0]-s.C[i][0])*(f-i),s.C[i][1]+(s.C[i+1][1]-s.C[i][1])*(f-i))
        over=(x-X0 if t<0 else x-X1 if t>1 else 0)*s.k
        return (c[0]+tx*over,c[1]+ty*over),(tx,ty),(-ty,tx)
    def pt(s,x,y):
        c,t,n=s.frame(x); v=(y-yc(max(X0,min(X1,x))))*s.k; return (c[0]+n[0]*v,c[1]+n[1]*v)
    def poly(s,d,P,c): d.polygon([s.pt(*p) for p in P],fill=c)
    def dots(s,px,P,c):
        for p in P:
            q=s.pt(*p); x,y=int(q[0]),int(q[1])
            if 0<=x<N and 0<=y<N: px[x,y]=c+(255,)
    def draw(s,im,jaw='teeth',rear=True,dorsal=None):
        d=ImageDraw.Draw(im); px=im.load()
        if rear: s.poly(d,[(9,30),(7,25),(4,17),(2,16),(3,23),(5,31),(4,36),(2,41),(4,41),(7,37),(10,33)],D)
        s.poly(d,dorsal or [(42,21.6),(38,14),(36,10),(33,10),(34,15),(33,19),(31,23)],D)
        if rear: s.poly(d,[(20,26.4),(17,22),(15,22),(16,27.6)],D); s.poly(d,[(25,38),(22,43),(19,43),(21,38)],D); s.poly(d,[(16,35),(14,39),(12,39),(13,35)],D)
        if jaw=='open2':
            s.poly(d,[(49.4,35.2),(57.4,37.4),(56.6,39.6),(52,39.4),(48.2,37.8)],W); s.poly(d,[(48.2,37.8),(52,39.4),(56.6,39.6),(56.9,38.8),(52,38.4),(48.6,37)],S)
        if jaw=='open':
            s.poly(d,[(57.5,34),(49,35.6),(47,40.6),(51,42),(56,40)],W); s.poly(d,[(49,39.6),(47,40.6),(51,42),(56,40),(55.4,39.2)],S)
        # body: every pixel takes the band of its nearest spine sample
        for y in range(N):
            for x in range(N):
                bd=1e9; bi=0
                for i in range(0,s.n+1,2):
                    c=s.C[i]; q=(c[0]-x-0.5)**2+(c[1]-y-0.5)**2
                    if q<bd: bd,bi=q,i
                a=s.C[max(0,bi-3)]; b=s.C[min(s.n,bi+3)]; l=math.dist(a,b) or 1; nx,ny=-(b[1]-a[1])/l,(b[0]-a[0])/l
                c=s.C[bi]; off=((x+0.5-c[0])*nx+(y+0.5-c[1])*ny)/s.k; al=((x+0.5-c[0])*ny-(y+0.5-c[1])*nx)/s.k
                lx=X0+(X1-X0)*bi/s.n+al
                if lx<X0-0.2 or lx>X1+0.3: continue
                h=hw(max(X0,min(X1,lx)))
                if abs(off)>h: continue
                m=lerp(MID,lx)-yc(lx)+(0.5 if int(lx/2)%2 else -0.3)
                if off<m:
                    f=(off+h)/max(1e-6,m+h); col=H if f<0.16 else L if f<0.42 else M if f<0.8 else D
                else:
                    f=(off-m)/max(1e-6,h-m); col=W if f<0.62 else S
                px[x,y]=col+(255,)
        if not dorsal: s.dots(px,[(36.6,12.5),(37.5,14.5),(38.5,16.5),(39.5,18.5)],M)
        else:
            e=dorsal; s.dots(px,[(e[0][0]+(e[2][0]-e[0][0])*t-1.2,e[0][1]+(e[2][1]-e[0][1])*t+0.6) for t in (0.2,0.35,0.5,0.65,0.8)],M)
        if rear: s.dots(px,[(4.5,19.5),(5.5,22.5),(6.5,26.5),(5.5,37.5)],M)
        s.poly(d,[(47,37),(44,42),(41,46),(38,48),(37,47),(38,43),(40,38)],D); s.dots(px,[(45.5,39.5),(44.5,41.5),(43.5,43.5)],M)
        for gx in (43.5,45.5,47.5): d.line([s.pt(gx,28.3),s.pt(gx,31.6)],fill=O,width=1)
        e=s.pt(55,28); ex,ey=int(e[0]-0.5),int(e[1]-0.5)
        for dx in (0,1):
            for dy in (0,1):
                if 0<=ex+dx<N and 0<=ey+dy<N: px[ex+dx,ey+dy]=K+(255,)
        if 0<=ex+1<N and 0<=ey<N: px[ex+1,ey]=W+(255,)
        s.dots(px,[(59.5,30.5)],O); s.dots(px,[(51.5,25.5),(52.5,26.5),(27.5,26.5),(28.5,27.5),(29.5,27.5)],H)
        if jaw=='open2':
            s.poly(d,[(58.6,33.3),(49.2,35.2),(53,36.4),(57.4,37.5)],K)
            for i in range(5): s.dots(px,[(57.6-i*1.9,34.3+i*0.4)],W)
            for i in range(4): s.dots(px,[(56.2-i*1.9,36.9-i*0.5)],W)
        elif jaw=='none': pass
        elif jaw=='shut': d.line([s.pt(58,33.6),s.pt(54,34.6),s.pt(50,36.2)],fill=K,width=1)
        elif jaw=='teeth':
            d.line([s.pt(58.4,33.5),s.pt(54,34.5),s.pt(49.4,36.3)],fill=K,width=1)
            for i in range(9): s.dots(px,[(57.6-i,34.6+i*0.3)],W if i%2==0 else R)
        else:
            s.poly(d,[(58.4,33.2),(49,35.2),(49.4,39.4),(55.6,39)],K); s.poly(d,[(55,35.6),(50.4,36.6),(50.6,38.6),(54.6,38.2)],R)
            for i in range(5): s.dots(px,[(57.2-i*1.9,34.4+i*0.42),(57.2-i*1.9,35.4+i*0.42)],W)
            for i in range(4): s.dots(px,[(55-i*1.7,38.6+i*0.12)],W)
def rot(P,a,cx=34.5,cy=31.5,dx=0,dy=0): return [(cx+(x-cx)*math.cos(a)-(y-cy)*math.sin(a)+dx,cy+(x-cx)*math.sin(a)+(y-cy)*math.cos(a)+dy) for x,y in P]
LEVEL=[(8,31.5),(22,31.5),(36,31.5),(50,31.5),(61.5,31)]
def outline(im):
    src=im.copy(); sp=src.load(); px=im.load()
    for y in range(N):
        for x in range(N):
            if sp[x,y][3]==0 and any(0<=x+dx<N and 0<=y+dy<N and sp[x+dx,y+dy][3] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))): px[x,y]=O+(255,)
def new(): return Image.new('RGBA',(N,N),(0,0,0,0))
def water(im,y0,x0=1,x1=62,h=5,spray=()):
    px=im.load()
    for x in range(x0,x1+1):
        w=y0+(1 if (x//3)%2 else 0)
        for y in range(w,min(N-1,y0+h)): px[x,y]=(FOAM if y==w else SEA[2] if y<w+2 else SEA[1] if y<y0+h-1 else SEA[0])+(255,)
    for bx,hh,lean in spray:
        for i in range(hh):
            wd=max(0,(hh-i)//3); cx=bx+round(lean*i/hh)
            for x in range(cx-wd,cx+wd+1):
                if 0<=x<N and 0<=y0-i<N: px[x,y0-i]=(FOAM if (i+x)%4 else SEA[2])+(255,)
def fish(im,x,y,flip=False):
    px=im.load(); G=(226,170,40); G2=(150,100,20)
    for dx,dy,c in [(0,0,G),(1,0,G),(2,0,G),(1,-1,G),(1,1,G2),(-1,-1,G2),(-1,1,G2),(-1,0,G),(2,-0,K)]:
        xx=x+(-dx if flip else dx)
        if 0<=xx<N and 0<=y+dy<N: px[xx,y+dy]=c+(255,)
def p1(): im=new(); Shark([(4,33),(20,32),(36,31.5),(50,31.5),(61,31)]).draw(im,'teeth'); return im
def p2(): im=new(); Shark(rot(LEVEL,-0.6,dy=4)).draw(im,'open'); return im
def p3(): im=new(); Shark(rot(LEVEL,0.62)).draw(im,'shut'); return im
def p4(): im=new(); Shark([(5,46),(13,36),(26,28),(40,31),(51,39),(60,35)],1.0).draw(im,'teeth'); return im
def p5():
    im=new(); Shark([(30,84),(31,60),(33,36),(36,20),(39,7)],1.12).draw(im,'open'); px=im.load()
    for y in range(55,N):
        for x in range(N): px[x,y]=(0,0,0,0)
    water(im,55,1,62,7,[(22,13,-4),(14,8,-4),(28,6,-1),(42,7,2),(48,14,4),(56,8,5)]); return im
def p6():
    im=new(); Shark([(4,40),(12,30),(24,23),(38,21),(50,26),(58,35)],1.0).draw(im,'teeth'); water(im,56,1,62,6,[(58,6,2),(52,4,-1)]); return im
def p7():
    # head-on, set by hand
    im=new(); d=ImageDraw.Draw(im); px=im.load()
    d.polygon([(29,18),(31,4),(33,4),(36,18)],fill=D); d.polygon([(18,36),(4,46),(2,50),(8,50),(20,43)],fill=D); d.polygon([(46,36),(60,46),(62,50),(56,50),(44,43)],fill=D)
    for y in range(N):
        for x in range(N):
            u=(x+0.5-32.5)/15.5; v=(y+0.5-32)/15
            if u*u+v*v<=1:
                px[x,y]=((H if v<-0.72 else L if v<-0.4 else M if v<0.0 else D) if v<0.12+0.1*abs(u) else (W if v<0.7 else S))+(255,)
    for x in range(28,38): px[x,26]=L+(255,)
    for sx in (-1,1):
        ex=32+sx*11+(0 if sx>0 else -1)
        for dx in (0,1):
            for dy in (0,1): px[ex+dx,27+dy]=K+(255,)
        px[ex+1,27]=W+(255,); px[32+sx*2+(0 if sx>0 else -1),30]=O+(255,)
        for i in range(3): d.line([(32.5+sx*(13.5-i*0.2),33+i*2),(32.5+sx*(12.6-i*0.4),34+i*2)],fill=O)
    d.polygon([(23,37),(42,37),(40,42),(36,44),(29,44),(25,42)],fill=K); d.polygon([(27,40),(38,40),(36,42),(29,42)],fill=R)
    for x in range(24,42,2): px[x,37]=W+(255,); px[x,38]=W+(255,)
    for x in range(27,39,2): px[x,43]=W+(255,)
    return im
def p8(): im=new(); Shark([(4,26),(18,29),(34,31),(48,33),(60,37)],1.0).draw(im,'open'); return im
def p9():
    im=new(); Shark([(10,12),(22,13),(36,20),(45,32),(46,46),(40,57)],1.0).draw(im,'shut'); return im
MIXJAW=[(24,51,'KK'),(25,49,'KKKWK'),(26,47,'KKKWK'),(27,45,'KKKWK'),(28,43,'KKKWK'),(29,42,'KKW'),(27,41,'K'),(28,41,'KK'),  # snarl: dark jaw line with bared tooth tips, corner pulled back
  (17,47,'ooo'),(18,50,'o'),(16,44,'H'),(19,52,'HH'),(20,51,'H'),(22,45,'H'),(21,46,'H')]  # hard brow over the eye, scars on the snout
def p10():
    # the mix: bursting from the splash like the breach, body arcing forward like the leap, jaws open
    im=new(); Shark([(7,64),(12,50),(21,37),(33,27),(46,22),(58,23)],1.06).draw(im,'none',rear=False); px=im.load()
    # jaws set pixel by pixel: dark gape under the snout, one row of teeth above and below, slim lower jaw
    PAL={'W':W,'S':S,'K':K,'R':R,'o':O,'H':H,'L':L,'M':M,'D':D}
    for y,x0,row in MIXJAW:
        for i,ch in enumerate(row): px[x0+i,y]=(0,0,0,0) if ch=='.' else PAL[ch]+(255,)
    for y in range(56,N):
        for x in range(N): px[x,y]=(0,0,0,0)
    water(im,56,1,62,6,[(6,10,-3),(13,14,-2),(20,9,2),(27,6,3),(33,4,2),(1,6,-1)]); return im
NAMES=['1  Cruise, teeth showing','2  Rising strike','3  Dive','4  S-turn','5  Breach','6  Leap','7  Head-on','8  Open jaws','9  Hook turn']
Z=5; PAD=8; LAB=28; cw=N*Z+PAD*2; ch=N*Z+PAD*2+LAB
sheet=Image.new('RGB',(cw*3+PAD,ch*3+PAD),(28,23,16)); dd=ImageDraw.Draw(sheet)
try: F=ImageFont.load_default(size=18)
except Exception: F=ImageFont.load_default()
import os
for i,fn in enumerate([p1,p2,p3,p4,p5,p6,p7,p8,p9]+([p10] if os.environ.get('MIX') else [])):
    if i==9:
        im=fn(); outline(im); im.save('/tmp/sharkpx-10.png'); Zb=10; b=Image.new('RGB',(N*Zb+40,N*Zb+40),(90,154,84)); g=im.resize((N*Zb,N*Zb),Image.NEAREST); b.paste(g,(20,20),g); b.save('/tmp/shark-mix.png')
        import json, base64
        q=im.copy(); qp=q.load(); sea=set(SEA)|{FOAM}
        for yy in range(N):
            for xx in range(N):
                r,g2,b2,al=qp[xx,yy]
                if al and (r,g2,b2) in sea: qp[xx,yy]=(r,g2,b2,254)
        json.dump({'n':N,'data':base64.b64encode(q.tobytes()).decode()},open('/tmp/sharkpx-json/10.json','w')); break
    im=fn(); outline(im); X=PAD+(i%3)*cw; Y=PAD+(i//3)*ch
    dd.rectangle([X,Y,X+cw-PAD,Y+ch-PAD],fill=(90,154,84)); big=im.resize((N*Z,N*Z),Image.NEAREST); sheet.paste(big,(X+PAD//2,Y+PAD//2),big)
    dd.text((X+10,Y+ch-PAD-LAB+2),NAMES[i],fill=(10,24,8),font=F); im.save('/tmp/sharkpx-%d.png'%(i+1))
    # game export: water and spray are scenery (alpha 254), so rare colours leave them alone
    import json, base64, os
    q=im.copy(); qp=q.load(); sea=set(SEA)|{FOAM}
    for yy in range(N):
        for xx in range(N):
            r,g,b,al=qp[xx,yy]
            if al and (r,g,b) in sea: qp[xx,yy]=(r,g,b,254)
    os.makedirs('/tmp/sharkpx-json',exist_ok=True); json.dump({'n':N,'data':base64.b64encode(q.tobytes()).decode()},open('/tmp/sharkpx-json/%d.json'%(i+1),'w'))
sheet.save(sys.argv[1])
