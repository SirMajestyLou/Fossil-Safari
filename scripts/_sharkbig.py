# New concept: the great white bursting out of the sea up close (front half only), head big enough for real teeth.
# Run: python3 -I -B scripts/_sharkbig.py out.png  (writes the 64px sprite to /tmp/sharkbig-64.png and the game file to /tmp/sharkpx-json/big.json)
import sys, os, importlib.util, json, base64
from PIL import Image
OUT=sys.argv[1]; sys.argv=[sys.argv[0],'/tmp/_x9.png']; os.environ.pop('MIX',None)
spec=importlib.util.spec_from_file_location('px9',os.path.join(os.path.dirname(os.path.abspath(__file__)),'_sharkpx9.py')); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
N=m.N
PAL={'W':m.W,'S':m.S,'K':m.K,'R':m.R,'o':m.O,'H':m.H,'L':m.L,'M':m.M,'D':m.D}
HEAD=["HHHH.................",
 "HHHHHHH..............",
 "LLLLLHHHHH...........",
 "LLLLLLLLHHHH.........",
 "LLLLLLLLLLLHHH.......",
 "LLLLLLLLLLLLLHHH.....",
 "MMMMMMMMMKKLLLLHH....",
 "MMMMMMMMMKKMMMLLLH...",
 "MMMMMMMMMMMMMMMMLLH..",
 "MMMMMMMMMMMMMMMoMLLH.",
 "DDDDDDDDDDDDDMMMMMLH.",
 "WWWDDDDDDDDDDDDDDSS..",
 "WWWWWWWWWWWWWWWWS....",
 "WWKKKKKKKKKKKKKK.....",
 "WWKWKWKWKWKWKWK......",
 "WWKKRRRRRRRKKK.......",
 "WWWKWKWKWKWKW........",
 "WWWWWWWWWWWW.........",
 "SSWWWWWWSSS..........",
 "SSSSSSS..............",
 "SSS.................."]
PATCH=[(y,42,'.'*22) for y in range(10,38)]+[(14+j,42,r) for j,r in enumerate(HEAD)]
def make():
    im=m.new(); m.Shark([(6,68),(9,54),(17,41),(29,31),(44,25),(61,24)],1.45).draw(im,'none',rear=False); px=im.load()
    for y,x0,row in PATCH:
        for i,ch in enumerate(row):
            if ch==' ' or not (0<=x0+i<N): continue
            px[x0+i,y]=(0,0,0,0) if ch=='.' else PAL[ch]+(255,)
    for y in range(55,N):
        for x in range(N): px[x,y]=(0,0,0,0)
    m.water(im,55,1,62,7,[(4,9,-3),(10,15,-3),(17,10,0),(24,7,2),(36,6,-2),(44,12,2),(51,8,3),(58,5,3)]); m.outline(im); return im
if __name__=='__main__':
    im=make(); im.save('/tmp/sharkbig-64.png'); Z=10; b=Image.new('RGB',(N*Z+40,N*Z+40),(90,154,84)); g=im.resize((N*Z,N*Z),Image.NEAREST); b.paste(g,(20,20),g); b.save(OUT)
    q=im.copy(); qp=q.load(); sea=set(m.SEA)|{m.FOAM}
    for yy in range(N):
        for xx in range(N):
            r,g2,b2,al=qp[xx,yy]
            if al and (r,g2,b2) in sea: qp[xx,yy]=(r,g2,b2,254)
    os.makedirs('/tmp/sharkpx-json',exist_ok=True); json.dump({'n':N,'data':base64.b64encode(q.tobytes()).decode()},open('/tmp/sharkpx-json/big.json','w'))
    if os.environ.get('DUMP'):
        C={v:k for k,v in PAL.items()}; px=im.load()
        print('   '+''.join(str(x%10) for x in range(34,64)))
        for y in range(10,42): print('%2d '%y+''.join('.' if px[x,y][3]==0 else C.get(px[x,y][:3],'?') for x in range(34,64)))
