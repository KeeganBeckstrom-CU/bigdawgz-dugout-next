"""Packs every pose for Gold Glove and Run the Bases into diamond3d/moves.bin and writes clips.blood.
python3 bake.py <folder with 09_01.bvh from the CMU motion capture database>"""
import sys,gzip,struct,os;from glove import *;from run import *;import body;from moves import M as MOVES,REL
run,speed,secs=stride(sys.argv[1]+'/09_01.bvh',24)
KEEP='c_idle c_idle2 c_clap1 c_clap2 p_set p_sign f_ready f_ready2 f_hold f_catch f_tag f_stand k_crouch k_ready k_scoop k_tag k_block r_slide r_dive'.split()
A={k:S[k] for k in KEEP};A.update(G);A['run']=run+[run[0]]
fr=np.arange(92,280,2);foot=np.mean([fk(R.from_quat(PQ[f]).as_matrix(),PP[f])[BI('footR')] for f in range(92,140)],0)
A['pitch']=[(PQ[f]/np.linalg.norm(PQ[f],axis=-1)[:,None],PP[f]-[foot[0],0,foot[2]+.10]) for f in fr]
A['m_home']=MOVES['m_home'];A['m_jump']=MOVES['m_jump'];A['m_snap']=MOVES['m_snap'];A['m_spin']=MOVES['m_spin']
# the recorded swing: two frames of waiting, then load to follow-through at 60 a second
raw=body.raw;at=64+300;sp=np.frombuffer(raw,'<f4',3*F*6,at).reshape(3,F,6);at+=3*F*24+K*12;sq=np.frombuffer(raw,'<i2',3*F*100,at).reshape(3,F,25,4)/32000.
B=[20,64]+list(range(96,F,2));A['bat']=[(sq[1,f,:24],sp[1,f,:3]) for f in B];bats=[np.r_[sp[1,f,3:],sq[1,f,24]] for f in B];hit=B.index(CT)-2 if CT in B else 0
end=sp[1,F-1,:3]
# squared to bunt: feet to the pitcher, knees bent, barrel out over the plate and higher than the hands. Two frames alike.
def square():
    kn,ba_=np.array([-.02,.74,.46]),np.array([-.76,.84,.52]);d=(ba_-kn)/np.linalg.norm(ba_-kn)   # the hands, then the end of the barrel
    q,r=solve(spec(hip=(.02,.66,-.10),pitch=16,bend=20,fL=(.24,.076,.10),fR=(-.22,.076,-.16),tL=14,tR=-22,kL=(.25,0,1),kR=(-.2,0,1),hL=kn+d*.05,hR=kn+d*.40-[0,.02,.05],eL=(.9,-.5,-.2),eR=(-.7,-.8,-.2),look=(-.06,-.06,1)))
    spin=R.from_euler('y',180,degrees=True);off=np.array([-.80,0,.12])
    y=d;x=np.cross(y,[0,0,1]);x/=np.linalg.norm(x);m=np.c_[x,y,np.cross(x,y)]
    return ((spin*R.from_quat(q)).as_quat(),spin.apply(r)+off),np.r_[spin.apply(kn+d*BATGRIP)+off,(spin*R.from_matrix(m)).as_quat()]
BATGRIP=-.03;b_,w_=square();A['bunt']=[b_,b_];bats+=[w_,w_]
names=list(A);roots=[];qs=[];lines=[];n=0
for k in names:
    last=None
    for q,r in A[k]:
        q=np.asarray(q)
        if last is not None:q=q*np.where((q*last).sum(-1)<0,-1,1)[:,None]
        last=q;roots.append(r);qs.append(q)
    lines.append((k.upper(),n,len(A[k])));n+=len(A[k])
qi=np.round(np.array(qs)*32000).astype('<i2');ro=np.array(roots,'<f4');ba=np.array(bats,'<f4')
raw_=struct.pack('<8I',0x44494d33,n,len(bats),0,0,0,0,0)+ro.tobytes()+ba.tobytes()+qi.tobytes()
g=gzip.compress(raw_,9,mtime=0);os.makedirs(SITE+'diamond3d',exist_ok=True);open(SITE+'diamond3d/moves.bin','wb').write(g)
with open(HERE+'/../../diamond3d/clips.blood','w') as o:
    o.write('/// Where each pose starts in moves.bin and how many frames it has. Written by art/bake.py.\nnamespace diamond3d\n\n')
    for k,s,c in lines:o.write(f'pub const {k}: u64 = {s}\n'+(f'pub const {k}_N: u64 = {c}\n' if c>1 else ''))
    o.write(f'pub const M_JUMP_REL: f32 = {REL["m_jump"]:.3f}\npub const M_SNAP_REL: f32 = {REL["m_snap"]:.3f}\npub const M_SPIN_REL: f32 = {REL["m_spin"]:.3f}\n')
    o.write(f'pub const M_HOME_REL: f32 = {REL["m_home"] if "m_home" in REL else REL["home"]:.3f}\n/// The swing starts at BAT + 2, 60 frames a second; bat meets ball this many frames in.\npub const SWING_HIT: u64 = {hit}\n/// Where the hitter\'s hips are when the swing is done.\npub const BOX_X: f32 = {end[0]:.3f}\npub const BOX_Z: f32 = {end[2]:.3f}\n')
    o.write(f'pub const POSES: u64 = {n}\n/// How far one running stride carries, in meters.\npub const STRIDE: f32 = {speed*secs:.3f}\n')
if 'sheet' in sys.argv:sheet([shot(*[b_[0],b_[1]-[-.8,0,.12]],'batter',eye=e,at=(0,.8,0),w=260,h=300) for e in((1.6,1.3,-3.4),(-3.4,1.2,-.6),(0,1.4,-3.4),(0,1.5,3.4))],4,sys.argv[-1])
print(n,'frames',len(raw_),len(g),hit,end)
