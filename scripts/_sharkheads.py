# Nine head options for the leaping great white (same body, hand-set head pixels). Run: python3 -I scripts/_sharkheads.py out.png
import sys, os, importlib.util
from PIL import Image, ImageDraw, ImageFont
os.environ.pop('MIX',None)
sys.argv=[sys.argv[0],'/tmp/_x9.png']+sys.argv[1:]
spec=importlib.util.spec_from_file_location('px9',os.path.join(os.path.dirname(os.path.abspath(__file__)),'_sharkpx9.py')); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
N=m.N
LINE=[(24,50,'KKK'),(25,48,'KK'),(26,46,'KK'),(27,44,'KK'),(28,43,'K')]
TIPS=[(24,50,'KKK'),(25,48,'KKSWS'),(26,46,'KKSWS'),(27,44,'KKSWS'),(28,43,'KSWS')]
PART=[(24,47,'KKKKKKK'),(25,46,'KWKWKWKW'),(26,46,'KRRKK...'),(27,45,'KWKW..')]
ROAR=[(23,47,'KKKKKKKK'),(24,46,'KWKWKWKWK'),(25,45,'KKKKKKKK..'),(26,45,'KRRRKK...'),(27,44,'KKRRK..'),(28,44,'WKWKW.'),(29,43,'WWWWW'),(30,42,'SSSSS'),(31,42,'SS')]
HEADS=[('1  Closed, plain line',LINE),
 ('2  Closed, tooth tips',TIPS),
 ('3  Black eye, frown',[(24,51,'KK'),(25,49,'KK'),(26,48,'K'),(27,47,'K'),(18,48,'KK'),(19,48,'KK')]),
 ('4  Jaws parted',PART),
 ('5  Full roar',ROAR),
 ('6  Long pointed snout',LINE+[(21,57,'LL'),(22,58,'MM'),(23,58,'WS'),(24,56,'SS')]),
 ('7  Blood on the teeth',[(24,50,'KKK'),(25,48,'KKRWR'),(26,46,'KKRWR'),(27,44,'KKRWR'),(28,43,'KRWR')]),
 ('8  Eye rolled back, biting',PART+[(18,48,'WW'),(19,48,'WW'),(17,48,'oo'),(18,47,'o'),(19,47,'o'),(20,48,'oo'),(18,50,'o'),(19,50,'o')]),
 ('9  Overbite fangs',[(24,49,'KKKK'),(25,47,'KKWKWK'),(26,45,'KKWKWW'),(27,44,'KWKWW'),(28,43,'KWW')])]
def make(patch):
    m.MIXJAW=patch; im=m.p10(); m.outline(im); return im
if __name__=='__main__':
    Z=11; x0,y0,x1,y1=33,11,62,35; PAD=8; LAB=28; W_=(x1-x0)*Z; H_=(y1-y0)*Z; cw=W_+PAD*2; ch=H_+PAD*2+LAB
    sheet=Image.new('RGB',(cw*3+PAD,ch*3+PAD),(28,23,16)); dd=ImageDraw.Draw(sheet)
    try: F=ImageFont.load_default(size=18)
    except Exception: F=ImageFont.load_default()
    for i,(name,patch) in enumerate(HEADS):
        im=make(patch); X=PAD+(i%3)*cw; Y=PAD+(i//3)*ch; px=im.load()
        dd.rectangle([X,Y,X+cw-PAD,Y+ch-PAD],fill=(90,154,84))
        for yy in range(y0,y1):
            for xx in range(x0,x1):
                c=px[xx,yy]
                if c[3]: dd.rectangle([X+PAD//2+(xx-x0)*Z,Y+PAD//2+(yy-y0)*Z,X+PAD//2+(xx-x0+1)*Z-1,Y+PAD//2+(yy-y0+1)*Z-1],fill=c[:3])
        dd.text((X+10,Y+ch-PAD-LAB+2),name,fill=(10,24,8),font=F); im.save('/tmp/sharkhead-%d.png'%(i+1))
    sheet.save(sys.argv[2])
