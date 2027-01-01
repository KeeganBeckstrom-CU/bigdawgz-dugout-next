"""Writes bunt.blood: the hitter squared around to bunt, for a low pitch and a high one. Posed with the same skeleton tools as the
other games, so run it from blood/derby3d/art: python3 bunt.py   (add: sheet out.png to look at it)"""
import sys,os
HERE_=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE_+'/../../diamond3d/art',HERE_+'/../../steal3d/art']
from glove import *
OFF=np.array([-.80,0,.12]);SPIN=R.from_euler('y',180,degrees=True);SWEET=.69
def square(y):
    """Feet to the pitcher, knees bent more for a low pitch, barrel over the plate in front and above the hands. y: the height of the barrel."""
    d=np.array([-.985,.15,.07]);d/=np.linalg.norm(d);s=np.array([-.80,y,.55]);kn=s-d*SWEET;k=np.clip((y-.55)/.55,0,1)
    q,r=solve(spec(hip=(.02,.53+.25*k,-.12+.03*k),pitch=24-12*k,bend=26-14*k,fL=(.25,.076,.10),fR=(-.23,.076,-.16),tL=14,tR=-22,kL=(.3,0,1),kR=(-.25,0,1),hL=kn+d*.05,hR=kn+d*.40-[0,.02,.05],eL=(.9,-.5,-.2),eR=(-.7,-.8,-.2),look=(-.06,-.12+.1*k,1)))
    x=np.cross(d,[0,0,1]);x/=np.linalg.norm(x);m=np.c_[x,d,np.cross(x,d)]
    return (SPIN*R.from_quat(q)).as_quat(),SPIN.apply(r)+OFF,SPIN.apply(kn)+OFF,(SPIN*R.from_matrix(m)).as_quat()
P=[square(y) for y in(.58,1.14)];n=lambda a:', '.join(f'{v:.4f}' for v in a)
with open(HERE_+'/../bunt.blood','w') as o:
    o.write('/// The hitter squared to bunt: low pitch, then high pitch. Hips, hands on the bat, then 25 turns (the last is the bat). Written by art/bunt.py.\nnamespace derby3d\n\n')
    o.write('const BUNT_AT: [f32; 12] = ['+n(np.concatenate([np.r_[p[1],p[2]] for p in P]))+']\n')
    o.write('const BUNT_TURN: [f32; 200] = [\n'+''.join('    '+n(r)+',\n' for p in P for r in np.vstack([p[0],p[3]]))+']\n')
    o.write('''
/// `high` is 0 for a low pitch and 1 for a high one.
pub fn bunt_pose(high: f32) -> Pose {
    let h = clamp(high, 0.0, 1.0)
    let turns: Vec<Q4> = []
    for b in 0..25 {
        let k = b * 4
        let p = Q4 { x: BUNT_TURN[k], y: BUNT_TURN[k + 1], z: BUNT_TURN[k + 2], w: BUNT_TURN[k + 3] }
        let q = Q4 { x: BUNT_TURN[k + 100], y: BUNT_TURN[k + 101], z: BUNT_TURN[k + 102], w: BUNT_TURN[k + 103] }
        turns.push(blend(p, q, h))
    }
    Pose {
        root: mix(v3(BUNT_AT[0], BUNT_AT[1], BUNT_AT[2]), v3(BUNT_AT[6], BUNT_AT[7], BUNT_AT[8]), h),
        bat: mix(v3(BUNT_AT[3], BUNT_AT[4], BUNT_AT[5]), v3(BUNT_AT[9], BUNT_AT[10], BUNT_AT[11]), h), turn: turns,
    }
}
''')
if 'sheet' in sys.argv:sheet([shot(p[0],p[1]-OFF,'batter',eye=e,at=(0,.8,0),w=260,h=300) for p in P for e in((1.6,1.3,-3.4),(-3.4,1.2,-.6),(0,1.5,3.4))],3,sys.argv[-1])
