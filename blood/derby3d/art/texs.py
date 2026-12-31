from rast import *;import os
MD='assets/makehuman-data/'
os.makedirs('out',exist_ok=True)
o=lambda p,s:Image.open(MD+p).convert('RGBA').resize((s,s) if np.isscalar(s) else s,Image.LANCZOS)
b=Image.new('RGBA',(1024,512),(0,0,0,0));b.paste(o('clothes/shoes06/shoes06_diffuse.png',512),(0,0));b.paste(o('eyes/materials/brownlight_eye.png',256),(512,0));b.paste(o('eyelashes/eyelashes02/eyelashes02.png',256),(768,0));b.paste(o('eyebrows/eyebrow010/eyebrow010.png',(512,256)),(512,256));b.save('out/bits.png');b.save('out/bits.webp',quality=86)
for k,f in(('skin1','young_lightskinned_male_diffuse2'),('skin2','young_darkskinned_male_diffuse')):
    i=Image.open(MD+'skins/textures/'+f+'.png').convert('RGB').resize((1024,1024),Image.LANCZOS);i.save('out/'+k+'.webp',quality=84);a=np.asarray(i)/255.;print(k,(a[600:640,30:60]**2.2).mean((0,1)),(a[160:330,820:900]**2.2).mean((0,1)))
n=np.asarray(Image.open(MD+'clothes/male_casualsuit06/male_casualsuit06_normal.png').convert('RGB').resize((2048,2048)));a=np.asarray(Image.open(MD+'clothes/male_casualsuit06/male_casualsuit06_ao.png').convert('L').resize((2048,2048)))
Image.fromarray(np.dstack([n[...,0],n[...,1],a])).save('out/cloth.webp',quality=88)
os.system('ls -la out')
