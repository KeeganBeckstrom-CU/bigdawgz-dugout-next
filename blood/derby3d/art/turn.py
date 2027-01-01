"""Writes turn.blood: the hitter turning away from a pitch that is coming at him. Front shoulder in, back to the pitcher, chin down,
barrel dropped. Run it from blood/derby3d/art: python3 turn.py   (add: sheet out.png to look at it)"""
import sys,os
HERE_=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE_+'/../../diamond3d/art',HERE_+'/../../steal3d/art']
from glove import *
OFF=np.array([-.80,0,.12]);SPIN=R.from_euler('y',180,degrees=True)
d=np.array([-.25,-.88,-.30]);d/=np.linalg.norm(d);kn=np.array([-.10,.84,-.40])
q,r=solve(spec(yaw=-152,twist=-14,hip=(.03,.80,-.02),pitch=14,bend=30,fL=(-.02,.076,.30),fR=(.04,.076,-.30),tL=-118,tR=-112,kL=(-1,0,-.4),kR=(-1,0,-.5),hL=kn+d*.05,hR=kn+d*.15,eL=(-.9,-.6,.2),eR=(.9,-.6,-.1),look=(-.34,-.62,-.75)))
x=np.cross(d,[0,0,1]);x/=np.linalg.norm(x);m=np.c_[x,d,np.cross(x,d)]
P=(SPIN*R.from_quat(q)).as_quat(),SPIN.apply(r)+OFF,SPIN.apply(kn)+OFF,(SPIN*R.from_matrix(m)).as_quat();n=lambda a:', '.join(f'{v:.4f}' for v in a)
with open(HERE_+'/../turn.blood','w') as o:
    o.write('/// The hitter turning his back to a pitch that is coming at him. Hips, hands on the bat, then 25 turns (the last is the bat). Written by art/turn.py.\nnamespace derby3d\n\n')
    o.write('const AWAY_TURN: [f32; 100] = [\n'+''.join('    '+n(t)+',\n' for t in np.vstack([P[0],P[3]]))+']\n')
    o.write(f'''
pub fn away_pose() -> Pose {{
    let turns: Vec<Q4> = []
    for b in 0..25 {{
        let k = b * 4
        turns.push(Q4 {{ x: AWAY_TURN[k], y: AWAY_TURN[k + 1], z: AWAY_TURN[k + 2], w: AWAY_TURN[k + 3] }})
    }}
    Pose {{ root: v3({n(P[1])}), bat: v3({n(P[2])}), turn: turns }}
}}
''')
if 'sheet' in sys.argv:sheet([shot(P[0],P[1]-OFF,'batter',eye=e,at=(0,.8,0),w=260,h=300) for e in((.8,1.5,3.4),(0,1.3,-3.4),(3.4,1.2,0),(-3.4,1.2,0))],4,sys.argv[-1])
