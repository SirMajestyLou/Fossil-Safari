# Nine great white heads drawn from a blank grid (rows of characters = pixels) on the leaping body.
# Run: python3 -I scripts/_sharkheads2.py out.png   (also writes /tmp/sharkhead2-<n>.png, the full 64px sprites)
import sys, os, importlib.util
from PIL import Image, ImageDraw, ImageFont
os.environ.pop('MIX',None); OUT=sys.argv[1]; sys.argv=[sys.argv[0],'/tmp/_x9.png']
spec=importlib.util.spec_from_file_location('px9',os.path.join(os.path.dirname(os.path.abspath(__file__)),'_sharkpx9.py')); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
N=m.N; X0=44; Y0=15
PAL={'W':m.W,'S':m.S,'K':m.K,'R':m.R,'o':m.O,'H':m.H,'L':m.L,'M':m.M,'D':m.D,'G':(226,170,40),'g':(150,100,20)}
A=["HHHHHH............",
   "LLLLLLHHH.........",
   "LLLLLLLLLHH.......",
   "LLLLLLLLLLLHH.....",
   "MMMMMMMKKLLLLHH...",
   "MMMMMMMKKMMMLLLH..",
   "MMMMMMMMMMMMMMLLH.",
   "DDDDDDDDDDDMMMoMLH",
   "DDDDDDDDDDDDDDDMM.",
   "WWWWDDDDDDDDDSS...",
   "WWWWWWWWWWWWS.....",
   "WWKKKKKKKKKKK.....",
   "WWKWWWWWWWWS......",
   "WWWWWWWWWS........",
   "SSSSSSSS..........",
   "SSS...............",
   "..................",
   "..................",
   ".................."]
B=A[:6]+["MMMMMMMMMMMMMLLH..","DDDDDDDDDDDMMoMH..","DDDDDDDDDDDDDDM...","WWWWDDDDDDDDDS....","WWWWWWWWWWWWS.....","WWKKKKKKKKKK......"]+A[12:]
C=["HHHHHH............",
   "LLLLLLHHH....HHH..",
   "LLLLLLLLLHHHHLLLH.",
   "LLLLLLLLLLLLLLLMLH",
   "MMMMMMMKKLLMMMoMM.",
   "MMMMMMMKKMMMMDDD..",
   "MMMMMMMMMMDDDWW...",
   "DDDDDDDDDDWWWW....",
   "DDDDDDDDKWKWKW....",
   "WWWWDDKKKKKKK.....",
   "WWWWWKKRRRKK......",
   "WWWWWKKRRKK.......",
   "WWWWWWKWKWK.......",
   "WWWWWWWWWWS.......",
   "SWWWWWWWSS........",
   "SSSSSSS...........",
   "SSS...............",
   "..................",
   ".................."]
P=A[:4]+["MMMMMMMKKLLLH.....","MMMMMMMKKMMMLLHH..","MMMMMMMMMMMMMMLLHH","DDDDDDDDDDDMMMoMM.","DDDDDDDDDDDDDSS...","WWWWDDDDDDDSS.....","WWWWWWWWWWWS......"]+A[11:]
def ov(base,rows):
    b=list(base)
    for k,v in rows.items(): b[k-Y0]=v
    return b
HEADS=[('1  Closed, hard frown',A),
 ('2  Closed, teeth over the lip',ov(A,{27:"WWWKWKWKWKWS......"})),
 ('3  Jaws ajar',ov(A,{26:"WWKWKWKWKWKWK.....",27:"WWKKRRRRKKKK......",28:"WWWKWKWKWKW.......",29:"SWWWWWWWWSS.......",30:"SSSSSSSS..........",31:"SSS..............."})),
 ('4  Jaws wide',ov(A,{26:"WWKWKWKWKWKWK.....",27:"WKKKKKKKKKKK......",28:"WKKRRRRRKKK.......",29:"WWKKRRRKKK........",30:"WWWKWKWKWK........",31:"SWWWWWWWWS........",32:"SSSSSSSSS.........",33:"..SSSS............"})),
 ('5  Attack: snout up, jaw out',C),
 ('6  Blunt heavy snout, scars',ov(B,{27:"WWSWSWSWSWS.......",17:"LLLHLLLLLHH.......",18:"LLLLHLLLLLLHH.....",20:"MMMMMMMKKMHMLLLH..",21:"MMMMMMMMMMMHMLLH.."})),
 ('7  Ajar, blood on the teeth',ov(A,{26:"WWKWRWKWRWKWK.....",27:"WWKKRRRRRRKK......",28:"WWWRWRWKWRW.......",29:"SWWWRWWWWSS.......",30:"SSSSSSSS..........",31:"SSS..............."})),
 ('8  Clenched grin',ov(A,{25:"WWKKKKKKKKKKK.....",26:"WWKWKWKWKWKWK.....",27:"WWWKWKWKWKWK......",28:"WWWWKKKKKKK.......",29:"SWWWWWWWWS........",30:"SSSSSSS...........",31:"SS................"})),
 ('9  Long pointed snout, ajar',ov(P,{26:"WWKWKWKWKWKW......",27:"WWKKKKKKKKK.......",28:"WWWWWWWWWS........",29:"SSSSSSSS..........",30:"SSS..............."}))]
AJ={26:"WWKWKWKWKWKWK.....",27:"WWKKRRRRKKKK......",28:"WWWKWKWKWKW.......",29:"SWWWWWWWWSS.......",30:"SSSSSSSS..........",31:"SSS..............."}
BL={26:"WWKWRWKWRWKWK.....",27:"WWKKRRRRRRKK......",28:"WWWRWRWKWRW.......",29:"SWWWRWWWWSS.......",30:"SSSSSSSS..........",31:"SSS..............."}
if os.environ.get('ROUND')=='3': HEADS=[
 ('1  Jaws ajar (your pick 3)',ov(A,AJ)),
 ('2  Blood on the teeth (your 7)',ov(A,BL)),
 ('3  Ajar, a little wider',ov(A,{26:AJ[26],27:"WWKKKKKKKKKK......",28:"WWKKRRRRRKK.......",29:"WWWKWKWKWK........",30:"SWWWWWWWWS........",31:"SSSSSSSS.........."})),
 ('4  Ajar, longer teeth',ov(A,{26:AJ[26],27:"WWKWKWKWKWKK......",28:"WWKKRRRRRKK.......",29:"WWWKWKWKWK........",30:"SWWWWWWWWS........",31:"SSSSSSS..........."})),
 ('5  Ajar, a touch of blood',ov(A,{**AJ,26:"WWKWKWRWKWKWK.....",28:"WWWKWRWKWKW......."})),
 ('6  Blood dripping off the jaw',ov(A,{**BL,29:"SWWWRWWRWSS.......",30:"SSSSRSSR..........",31:"SSS.R..R..........",32:"....R............."})),
 ('7  Ajar, battle scars',ov(A,{**AJ,17:"LLLHLLLLLHH.......",18:"LLLLHLLLLLLHH.....",21:"MMMMMMMMMMHMMMLLH.",22:"DDDDDDDDDDDHMMoMLH"})),
 ('8  Ajar, hard brow, glint in the eye',ov(A,{**AJ,18:"LLLLLLDDDDLHH.....",19:"MMMMMMMKWLLLLHH..."})),
 ('9  Ajar, mouth cut further back',ov(A,{**AJ,26:"WKKWKWKWKWKWK.....",27:"WKKKRRRRKKKK......",28:"WWKWKWKWKWK......."}))]
CURVE={25:"WWWWWWWWWWKKK.....",26:"WWWWWWWKKKWKW.....",27:"WWWWKKKWKWKKK.....",28:"WWWKWKWKRRKW......",29:"SWWKKKKWKWK.......",30:"SSWWWWWWWW........",31:"SSSSSSSSS........."}
if os.environ.get('ROUND')=='4': HEADS=[('Curved jaw',ov(A,CURVE))]
def make(rows):
    m.MIXJAW=[]; im=m.p10(); px=im.load()
    for y in range(11,35):
        for x in range(X0,N): px[x,y]=(0,0,0,0)
    for j,row in enumerate(rows):
        for i,ch in enumerate(row):
            if ch!='.' and X0+i<N: px[X0+i,Y0+j]=PAL[ch]+(255,)
    m.outline(im); return im
if __name__=='__main__':
    Z=11; x0,y0,x1,y1=33,11,63,36; PAD=8; LAB=28; W_=(x1-x0)*Z; H_=(y1-y0)*Z; cw=W_+PAD*2; ch=H_+PAD*2+LAB
    sheet=Image.new('RGB',(cw*3+PAD,ch*3+PAD),(28,23,16)); dd=ImageDraw.Draw(sheet)
    try: F=ImageFont.load_default(size=18)
    except Exception: F=ImageFont.load_default()
    for i,(name,rows) in enumerate(HEADS):
        im=make(rows); X=PAD+(i%3)*cw; Y=PAD+(i//3)*ch; px=im.load()
        dd.rectangle([X,Y,X+cw-PAD,Y+ch-PAD],fill=(90,154,84))
        for yy in range(y0,y1):
            for xx in range(x0,x1):
                c=px[xx,yy]
                if c[3]: dd.rectangle([X+PAD//2+(xx-x0)*Z,Y+PAD//2+(yy-y0)*Z,X+PAD//2+(xx-x0+1)*Z-1,Y+PAD//2+(yy-y0+1)*Z-1],fill=c[:3])
        dd.text((X+10,Y+ch-PAD-LAB+2),name,fill=(10,24,8),font=F); im.save('/tmp/sharkhead2-%d.png'%(i+1))
    if len(HEADS)==1:
        Zb=10; b=Image.new('RGB',(N*Zb+40,N*Zb+40),(90,154,84)); g=im.resize((N*Zb,N*Zb),Image.NEAREST); b.paste(g,(20,20),g); b.save(OUT); sys.exit(0)
    sheet.save(OUT)
