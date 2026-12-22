# New concept: the great white bursting out of the sea up close (front half only), head big enough for real teeth.
# Run: python3 -I -B scripts/_sharkbig.py out.png  (writes the 64px sprite to /tmp/sharkbig-64.png and the game file to /tmp/sharkpx-json/big.json)
import sys, os, importlib.util, json, base64
from PIL import Image
OUT=sys.argv[1]; sys.argv=[sys.argv[0],'/tmp/_x9.png']; os.environ.pop('MIX',None)
spec=importlib.util.spec_from_file_location('px9',os.path.join(os.path.dirname(os.path.abspath(__file__)),'_sharkpx9.py')); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
N=m.N
PAL={'F':(40,92,140),'f':(132,180,212),'Y':(240,196,60),'g':(170,112,24),'W':m.W,'S':m.S,'K':m.K,'R':m.R,'o':m.O,'H':m.H,'L':m.L,'M':m.M,'D':m.D}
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
def hv(rows):
    h=list(HEAD)+['.'*21]*4
    for k,v in rows.items(): h[k-14]=v
    return [(y,42,'.'*22) for y in range(10,40)]+[(14+j,42,r) for j,r in enumerate(h)]
CLOSED={28:"WWKWWWWWWWWWWWS......",29:"WWWWWWWWWWWWS........",30:"WWWWWWWWWWS..........",31:"SSWWWWSSS............",32:"SSSSSS...............",33:"SSS..................",34:"....................."}
MOUTHS=[('1  Jaws ajar',{}),
 ('2  Closed',CLOSED),
 ('3  Closed, teeth showing',{**CLOSED,28:"WWKWKWKWKWKWKWS......"}),
 ('4  Open wide',{29:"WKKKKKKKKKKKKK.......",30:"WKKKRRRRRRKKK........",31:"WKKRRRRRRKKK.........",32:"WWKKKKKKKKK..........",33:"WWWKWKWKWKW..........",34:"WWWWWWWWWW...........",35:"SSWWWWWSS............",36:"SSSSSS...............",37:"SS..................."}),
 ('5  Fish in its jaws',{28:"WWKWKWKWKWgggggg...Y.",29:"WWKKRRRRKYYYYYYYYgYY.",30:"WWWKWKWKWKYYYYYYY.YY.",31:"WWWWWWWWWWWKWWWWW..Y."}),
 ('6  Fish by the tail',{28:"WWKWKWKWKWKWKYK......",29:"WWKKRRRRRRRKgYg......",30:"WWWKWKWKWKWKgYYg.....",31:"WWWWWWWWWWWWgYYYg....",32:"SSWWWWWWSSS.gYYYg....",33:"SSSSSSS.....gYYYg....",34:"SSS.........gYKYg....",35:".............gYg.....",36:"..............g......"})]
DORSAL=None
def make():
    im=m.new(); m.Shark([(6,68),(9,54),(17,41),(29,31),(44,25),(61,24)],1.45).draw(im,'none',rear=False,dorsal=DORSAL); px=im.load()
    for y,x0,row in PATCH:
        for i,ch in enumerate(row):
            if ch==' ' or not (0<=x0+i<N): continue
            px[x0+i,y]=(0,0,0,0) if ch=='.' else PAL[ch]+(255,)
    for y in range(55,N):
        for x in range(N): px[x,y]=(0,0,0,0)
    m.water(im,55,1,62,7,[(4,9,-3),(10,15,-3),(17,10,0),(24,7,2),(36,6,-2),(44,12,2),(51,8,3),(58,5,3)]); m.outline(im); return im
BLADE=[(43,21.6),(39.4,13),(37,7.6),(35,7),(35.4,11),(34.2,16),(31.6,23)]
HOOK=[(43,21.6),(38.6,13),(35,8.4),(32,7.6),(33.6,11),(33.6,16),(31.6,23)]
TORN=[(43,21.6),(39.4,13),(37,7.6),(35,7),(35.4,9.6),(34,10.4),(35.2,12.6),(33.6,14),(34.6,16.4),(32.8,18.4),(33.8,20.6),(31.6,23)]
FANG={28:"WWKWKWKWKWKWKWK......",29:"WWKWKWKWKWKWKK.......",30:"WWKKRRRRRRRKK........",31:"WWWKWKWKWKWK.........",32:"WWWWWWWWWWW..........",33:"SSWWWWWSSS...........",34:"SSSSSS...............",35:"SS..................."}
WIDE={28:"WWKWKWKWKWKWKWK......",29:"WKKWKWKWKWKWKK.......",30:"WKKKKKKKKKKKK........",31:"WKKRRRRRRKKK.........",32:"WWKKRRRRKKK..........",33:"WWWKWKWKWKW..........",34:"WWWWWWWWWW...........",35:"SSWWWWWSS............",36:"SSSSSS...............",37:"SS..................."}
SCAR={17:"LLLHLLLLHHHH.........",18:"LLLLHLLLLLLHHH.......",19:"LLLLLHLLLLLLLHHH.....",22:"MMMMMMMMMMMMHMMMLLH..",23:"MMMMMMMMMMMMMHMoMLLH."}
if os.environ.get('SHEET')=='2': MOUTHS=[
 ('1  Tall blade fin, fangs',BLADE,FANG),
 ('2  Hooked fin, snarling gums',HOOK,{27:"WWKRRRRRRRRRRRRK.....",**FANG}),
 ('3  Torn fin, jaws wide',TORN,WIDE),
 ('4  Torn fin, scars, blood',TORN,{**FANG,**SCAR,28:"WWKWRWKWRWKWRWK......",31:"WWWRWKWRWKWK.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSSS...........",34:"SSSSR................"}),
 ('5  Tall blade fin, wide and bloody',BLADE,{**WIDE,28:"WWKWRWKWRWKWKWK......",33:"WWWRWKWRWKW..........",34:"WWWWRWWWWW...........",35:"SSWWRWWSS............",36:"SSSSR................"}),
 ('6  Hooked fin, scars, fangs',HOOK,{**FANG,**SCAR})]
elif os.environ.get('SHEET')=='3':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    NICK=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,12.4),(34,13.6),(35,15.4),(34.2,17.5),(31.4,23)]
    B4={**FANG,28:"WWKWRWKWRWKWRWK......",31:"WWWRWKWRWKWK.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSSS...........",34:"SSSSR................"}
    MOUTHS=[('1  Your pick, smaller fin',FIN,{**B4,**SCAR}),
     ('2  Same, one nick in the fin',NICK,{**B4,**SCAR}),
     ('3  More blood, two drips',FIN,{**B4,**SCAR,28:"WWKWRWRWRWRWRWK......",30:"WWKRRRRRRRRRK........",31:"WWWRWRWRWRWK.........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}),
     ('4  Less blood, one streak',FIN,{**FANG,28:"WWKWKWRWKWKWKWK......",31:"WWWKWRWKWKWK.........",32:"WWWWWRWWWWW..........",33:"SSWWWRWSSS..........."}),
     ('5  Fangs and scars, no blood',FIN,{**FANG,**SCAR}),
     ('6  Wider gape, blood, scars',NICK,{**WIDE,**SCAR,28:"WWKWRWKWRWKWRWK......",33:"WWWRWKWRWKW..........",34:"WWWWRWWWRW...........",35:"SSWWRWWSS............",36:"SSSSR................"})]
elif os.environ.get('SHEET')=='4':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    T3={**FANG,**SCAR,28:"WWKWRWRWRWRWRWK......",30:"WWKRRRRRRRRRK........",31:"WWWRWRWRWRWK.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}
    MOUTHS=[('1  Number 3 as it was',FIN,T3),
     ('2  Shorter drips, one falling drop',FIN,{**T3,34:"SSSSR................",35:"SS...................",36:"....R................"}),
     ('3  Smoother jaw underneath',FIN,{**T3,33:"SWWWRWWWRS...........",34:"SSSSRSSSR............",35:"SSS.R................"}),
     ('4  Hard brow, glint in the eye',FIN,{**T3,19:"LLLLLHLDDDDDLHHH.....",20:"MMMMMMMMMKWLLLLHH...."}),
     ('5  Uneven fangs, some longer',FIN,{**T3,29:"WWKWKKKWKKKWKK......."}),
     ('6  Red gums, blood on the chin',FIN,{**T3,27:"WWKRRRRRRRRRRRRK.....",32:"WWWWRRWWRWW..........",33:"SSWWRRWSRS..........."})]
elif os.environ.get('SHEET')=='5':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    T3={**FANG,**SCAR,28:"WWKWRWRWRWRWRWK......",30:"WWKRRRRRRRRRK........",31:"WWWRWRWRWRWK.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}
    U5={**T3,29:"WWKWKKKWKKKWKK......."}
    MOUTHS=[('A  Uneven fangs (your first pick)',FIN,U5),
     ('B  Blend: uneven fangs + red gums + chin blood',FIN,{**U5,27:"WWKRRRRRRRRRRRRK.....",32:"WWWWRRWWRWW..........",33:"SSWWRRWSRS..........."})]
elif os.environ.get('SHEET')=='6':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    T3={**FANG,**SCAR,28:"WWKWRWRWRWRWRWK......",30:"WWKRRRRRRRRRK........",31:"WWWRWRWRWRWK.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}
    U5={**T3,29:"WWKWKKKWKKKWKK......."}
    SM={**FANG,**SCAR,27:"WWWWKKKKKKKKKKKK.....",28:"WWWWKWRWRWRWRWK......",29:"WWWWKWKKKWKKKK.......",30:"WWWWKRRRRRRRK........",31:"WWWWWRWRWRWK.........",32:"WWWWWWRWWRW..........",33:"SSWWWWRSSR...........",34:"SSSS..R..R...........",35:"SS....R.............."}
    MOUTHS=[('A  Mouth as it was',FIN,U5),
     ('B  Mouth a little smaller',FIN,SM),
     ('C  Smaller, with red gums',FIN,{**SM,27:"WWWWKRRRRRRRRRRK....."})]
elif os.environ.get('SHEET')=='7':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    # the final: uneven fangs, blood, scars; no black frame (slate lip line, dark red inside)
    FINAL={**FANG,**SCAR,27:"WWDDDDDDDDDDDDDD.....",28:"WWRWRWRWRWRWRWR......",29:"WWRWRRRWRRRWRR.......",30:"WWRRRRRRRRRRR........",31:"WWWRWRWRWRWR.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}
    MOUTHS=[('Final',FIN,FINAL)]
elif os.environ.get('SHEET')=='8':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    FINAL={**FANG,**SCAR,27:"WWDDDDDDDDDDDDDD.....",28:"WWRWRWRWRWRWRWR......",29:"WWRWRRRWRRRWRR.......",30:"WWRRRRRRRRRRR........",31:"WWWRWRWRWRWR.........",32:"WWWWRWWWRWW..........",33:"SSWWRWWSRS...........",34:"SSSSR...R............",35:"SS..R................"}
    CB={**CLOSED,**SCAR,27:"WWoooooooooooooo.....",28:"WWoWRWWWRWWWWWS......",29:"WWWWRWWWRWWWS........",30:"WWWWRWWWWWS..........",31:"SSWWRWSSS............",32:"SSSSRS...............",33:"SSS.R................",34:"....R................"}
    MOUTHS=[('A  Open, fangs and blood',FIN,FINAL),
     ('B  Closed, blood drips',FIN,CB),
     ('C  Closed, teeth showing, blood',FIN,{**CB,28:"WWoWRWoWRWoWoWS......"})]
elif os.environ.get('SHEET')=='9':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    CC={**CLOSED,**SCAR,27:"WWoooooooooooooo.....",28:"WWoWRWoWRWoWoWS......",29:"WWWWRWWWRWWWS........",30:"WWWWRWWWWWS..........",31:"SSWWRWSSS............",32:"SSSSRS...............",33:"SSS.R................",34:"....R................"}
    MOUTHS=[('1  C as it was',FIN,CC),
     ('2  Two rows of locked teeth',FIN,{**CC,29:"WWWoRoWoRoWoS........"}),
     ('3  One long drip',FIN,{**CC,28:"WWoWRWoWoWoWoWS......",29:"WWWWRWWWWWWWS........"}),
     ('4  Three drips, blood on the chin',FIN,{**CC,28:"WWoWRWoWRWoWRWS......",29:"WWWWRWWWRWWWR........",30:"WWWWRRWWRWS..........",31:"SSWWRRSSR............"}),
     ('5  Soft slate lip line',FIN,{**CC,27:"WWDDDDDDDDDDDDDD.....",28:"WWDWRWDWRWDWDWS......"}),
     ('6  Lip curled, slight snarl',FIN,{**CC,26:"WWooWWWWWWWWWWWWS....",27:"WWWWoooooooooooo.....",28:"WWWWRWoWRWoWoWS......"})]
elif os.environ.get('SHEET')=='10':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    # closed mouth set down inside the white jaw, clear of the grey and white body edge
    LOW={**SCAR,27:"WWWWWWWWWWWWWWWS.....",28:"WWWWooooooooooo......",29:"WWWWoWRWoWRWoWS......",30:"WWWWWWRWWWRWS........",31:"WWWWWWRWWWWS.........",32:"SSWWWWRWSSS..........",33:"SSSSSSRS.............",34:"SSSS..R..............",35:"......R.............."}
    MOUTHS=[('Mouth moved down into the jaw',FIN,LOW)]
elif os.environ.get('SHEET')=='11':
    FIN=[(42.6,21.6),(38.8,14.4),(36.8,10),(34.6,9.6),(35.2,13),(34.2,17.5),(31.4,23)]
    # THE ONE (user, 2026-12-22): closed mouth low in the white jaw, teeth showing, three blood drips, blood on the chin, scars
    ONE={**SCAR,27:"WWWWWWWWWWWWWWWS.....",28:"WWWWooooooooooo......",29:"WWWWoWRWoWRWoWR......",30:"WWWWWWRWWWRWS.R......",31:"WWWWWWRRWWRS.........",32:"SSWWWWRRSSR..........",33:"SSSSSSRS.............",34:"SSSS..R..............",35:"......R.............."}
    MOUTHS=[('Final',FIN,ONE)]
else: MOUTHS=[(a,None,b) for a,b in MOUTHS]
if __name__=='__main__' and os.environ.get('SHEET'):
    from PIL import ImageDraw, ImageFont
    Z=6; PAD=8; LAB=28; cw=N*Z+PAD*2; ch=N*Z+PAD*2+LAB
    if len(MOUTHS)<=3: Z=9; cw=N*Z+PAD*2; ch=N*Z+PAD*2+LAB
    COLS=len(MOUTHS) if len(MOUTHS)<=3 else 3; RW=(len(MOUTHS)+COLS-1)//COLS
    sheet=Image.new('RGB',(cw*COLS+PAD,ch*RW+PAD),(28,23,16)); dd=ImageDraw.Draw(sheet); F=ImageFont.load_default(size=18)
    for i,(name,DORSAL,rows) in enumerate(MOUTHS):
        PATCH=hv(rows); im=make(); im.save('/tmp/sharkbig-m%d.png'%(i+1)); X=PAD+(i%COLS)*cw; Y=PAD+(i//COLS)*ch
        dd.rectangle([X,Y,X+cw-PAD,Y+ch-PAD],fill=(90,154,84)); big=im.resize((N*Z,N*Z),Image.NEAREST); sheet.paste(big,(X+PAD//2,Y+PAD//2),big); dd.text((X+10,Y+ch-PAD-LAB+2),name,fill=(10,24,8),font=F)
    if len(MOUTHS)==1:
        b=Image.new('RGB',(680,680),(90,154,84)); g=im.resize((640,640),Image.NEAREST); b.paste(g,(20,20),g); b.save(OUT)
        q=im.copy(); qp=q.load(); sea=set(m.SEA)|{m.FOAM}
        for yy in range(N):
            for xx in range(N):
                r,g2,b2,al=qp[xx,yy]
                if al and (r,g2,b2) in sea: qp[xx,yy]=(r,g2,b2,254)
        json.dump({'n':N,'data':base64.b64encode(q.tobytes()).decode()},open(os.environ.get('JSON','/tmp/shark-final.json'),'w')); sys.exit(0)
    sheet.save(OUT); sys.exit(0)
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
