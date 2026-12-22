from PIL import Image, ImageDraw
import sys
N=64
O=(16,20,28); D=(52,66,84); M=(84,102,122); L=(124,142,160); H=(160,176,192); W=(240,244,248); S=(188,198,210); K=(6,8,12); R=(70,14,22)
def interp(P,x):
    P=sorted(P)
    for (a,ya),(b,yb) in zip(P,P[1:]):
        if a<=x<=b: 
            t=(x-a)/(b-a); t=t*t*(3-2*t) if False else t
            return ya+(yb-ya)*t
    return None
TOP=[(8,30.5),(11,30),(16,28),(22,25.4),(30,22.6),(38,21.2),(46,21.6),(52,23.4),(56,25.6),(59,28),(61.5,30.6)]
BOT=[(8,32.6),(11,33.4),(16,35.4),(22,37.6),(30,39.6),(38,40.6),(46,39.8),(52,37.6),(56,35.4),(59,33.4),(61.5,31.2)]
MID=[(8,31.6),(16,32.4),(24,33.6),(34,34.4),(44,34),(50,32.6),(56,31.6),(61.5,31)]
im=Image.new('RGBA',(N,N),(0,0,0,0)); d=ImageDraw.Draw(im)
def P(pts,c): d.polygon(pts,fill=c)
# far-side fins and tail (behind the body)
P([(9,30),(7,25),(4,17),(2,16),(3,23),(5,31),(4,36),(2,41),(4,41),(7,37),(10,33)],D)
P([(42,21),(38,14),(36,10),(33,10),(34,15),(33,19),(31,23)],D)
P([(20,26),(17,22),(15,22),(16,27)],D); P([(25,38),(22,43),(19,43),(21,38)],D); P([(16,35),(14,39),(12,39),(13,35)],D)
px=im.load()
for x in range(8,62):
    t=interp(TOP,x+0.5); b=interp(BOT,x+0.5); m=interp(MID,x+0.5)+(0.6 if (x//2)%2 else -0.4)
    for y in range(N):
        c=y+0.5
        if t<=c<=b:
            if c<m:
                f=(c-t)/max(1e-6,m-t); px[x,y]=H if f<0.16 else L if f<0.42 else M if f<0.8 else D
            else:
                f=(c-m)/max(1e-6,b-m); px[x,y]=W if f<0.62 else S
# dorsal highlight, tail shading
for (x,y) in [(36,12),(37,14),(38,16),(39,18),(40,20)]: px[x,y]=M
for (x,y) in [(4,19),(5,22),(6,26),(5,37)]: px[x,y]=M
# pectoral fin (near side, over the body)
P([(47,37),(44,42),(41,46),(38,48),(37,47),(38,43),(40,38)],D)
for (x,y) in [(45,39),(44,41),(43,43),(42,44)]: px[x,y]=M
# gill slits
for gx in (43,45,47):
    for y in range(28,32): px[gx,y]=O
# eye, nostril
for (x,y) in [(54,27),(55,27),(54,28),(55,28)]: px[x,y]=K
px[55,27]=W; px[59,30]=O
# mouth: a dark slit under the snout with a row of teeth
mouth=[(58,33),(57,33),(56,34),(55,34),(54,34),(53,35),(52,35),(51,35),(50,36),(49,36)]
for i,(x,y) in enumerate(mouth):
    px[x,y]=K; px[x,y+1]=W if i%2==0 else R
# scars
for (x,y) in [(51,25),(52,26),(49,24),(27,26),(28,27),(29,27)]: px[x,y]=H
# outline
src=im.copy(); sp=src.load()
for y in range(N):
    for x in range(N):
        if sp[x,y][3]==0 and any(0<=x+dx<N and 0<=y+dy<N and sp[x+dx,y+dy][3] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))): px[x,y]=O+(255,)
# inner fin edges
Z=10; bg=Image.new('RGB',(N*Z+40,N*Z+40),(90,154,84)); bg.paste(im.resize((N*Z,N*Z),Image.NEAREST),(20,20),im.resize((N*Z,N*Z),Image.NEAREST))
bg.save(sys.argv[1]); im.save(sys.argv[1].replace('.png','-64.png'))
