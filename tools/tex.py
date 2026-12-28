import base64,os,io
from PIL import Image,ImageOps,ImageStat
Image.MAX_IMAGE_PIXELS=None
os.makedirs('dist/assets',exist_ok=True);os.makedirs('dist/photos',exist_ok=True)
def out(i,im,q=80):
    b=io.BytesIO();im.convert('RGB').save(b,'WEBP',quality=q);open(f'dist/assets/{i}.js','w').write(f'ROOM_ASSET("{i}","{base64.b64encode(b.getvalue()).decode()}")');print(i,len(b.getvalue())//1024,'KB')
W="herringbone_parquet laminate_floor_02 oak_wood_planks plank_flooring_04 wood_floor marble_01".split()
WL="white_stucco beige_wall_001 clay_plaster concrete_wall_008".split()
F="rough_linen curly_teddy_natural velour_velvet ribbed_corduroy knitted_fleece fabric_leather_01 hessian_230 polar_fleece waffle_pique_cotton cotton_jersey".split()
V="white_oak_veneer smoked_walnut_veneer".split()
def grey(im):
    g=ImageOps.grayscale(im);m=ImageStat.Stat(g).mean[0];return g.point(lambda v:max(0,min(255,int(205+(v-m)*1.25))))
for i in ([a for a in __import__('sys').argv[1:]] or W+WL+F+V):
    d=Image.open(f'raw/tex/{i}_Diffuse.jpg');s=1024 if i in W else 1024 if i in F else 512
    if i in F or i in WL: d=grey(d)
    out(i+'.d',d.resize((s,s),3),80 if i in W else 72)
    out(i+'.n',Image.open(f'raw/tex/{i}_nor_gl.jpg').resize((1024,1024) if i in F else (512,512),3),80)
    if i in W+V: out(i+'.r',ImageOps.grayscale(Image.open(f'raw/tex/{i}_Rough.jpg')).resize((512,512),3),70)
    if i in W: 
        c=Image.open(f'raw/tex/{i}_Diffuse.jpg').convert('RGB').resize((512,512)).crop((0,0,220,220));c.save(f'dist/photos/{i}.webp',quality=80)
    if i in F: d.resize((512,512)).crop((0,0,160,160)).convert('RGB').save(f'dist/photos/{i}.webp',quality=70)
for i in ('87088','64818','65920','24645','8987','16568','56905','8980'):
    a=Image.open(f'raw/art/{i}.jpg');a.thumbnail((640,640));out('art_'+i,a,82)
