"""Poses for fielding a ball, throwing on the run, tagging up and coaching third, on top of steal3d/art/poses.py.
Facing +z, left is +x (the glove hand), meters. `python3 glove.py sheet out.png` draws them."""
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../steal3d/art'))
from poses import *
G={}
def gt(n,**k):G[n]=[solve(spec(**k))]
WIDE=dict(fL=(.42,.076,.14),fR=(-.42,.076,-.04),tL=18,tR=-22,kL=(.35,0,1),kR=(-.35,0,1))
# feet wide, seat down, glove out in front of the eyes on the dirt, bare hand above it
LOW=dict(hip=(0,.50,-.22),pitch=36,bend=36,hL=(.05,.13,.62),hR=(-.03,.30,.56),eL=(1,.1,-.2),eR=(-1,.1,-.2),look=(0,-.62,.8),**WIDE)
gt('g_low',**LOW)
gt('g_mid',**{**LOW,'hip':(0,.66,-.14),'pitch':22,'bend':22,'hL':(.06,.66,.62),'hR':(-.05,.66,.54),'look':(0,-.3,1)})
# to the glove side: lead foot across, arm long and low
gt('g_fore',hip=(.26,.52,-.05),yaw=18,pitch=34,bend=30,side=-8,fL=(.74,.076,.22),fR=(-.42,.10,-.26),pR=35,tL=40,tR=-10,kL=(.6,0,1),kR=(-.1,0,1),hL=(.92,.15,.52),hR=(-.05,.55,.42),eL=(.7,.2,-.4),eR=(-1,0,-.2),look=(.55,-.6,.7))
# backhand: throwing-side foot planted, glove turned over beside it
gt('g_back',hip=(-.26,.52,-.05),yaw=-34,pitch=34,bend=30,twist=-14,fL=(.30,.10,-.18),fR=(-.70,.076,.20),pL=35,tL=-20,tR=-50,kL=(.1,0,1),kR=(-.6,0,1),hL=(-.78,.17,.56),hR=(-.52,.62,.10),eL=(.5,.8,.4),eR=(-1,0,-.6),look=(-.55,-.6,.7))
gt('g_high',hip=(0,.90,0),pitch=-4,bend=-6,fL=(.20,.076,.12),fR=(-.20,.076,-.12),tL=8,tR=-20,hL=(.10,1.76,.34),hR=(-.03,1.68,.26),eL=(.8,-.5,.4),eR=(-.8,-.5,.4),look=(0,.55,1))
gt('g_stretch',hip=(0,.60,.12),pitch=22,bend=18,fL=(.12,.076,.92),fR=(-.10,.09,-.42),pR=40,tL=0,tR=-50,kL=(.1,.3,1),kR=(-.3,-.2,1),hL=(.14,.98,.98),hR=(-.38,.80,.16),eL=(.7,-.6,0),eR=(-1,-.2,-.4),look=(0,.05,1))
def dive(s):
    """flat out to one side: s = 1 toward the glove, -1 across the body"""
    a=dict(hip=(0,.60,-.05),pitch=24,bend=20,fL=(.36,.076,.05),fR=(-.36,.076,0),kL=(.35,0,1),kR=(-.35,0,1),hL=(.30,.45,.45),hR=(-.25,.5,.4),look=(s*.4,-.3,1))
    def far(x,y,r,h):
        u=dict(hip=(s*x,y,-.02),yaw=s*62,roll=0,pitch=r,bend=2,kL=(.2,-.6,.4),kR=(-.2,-.6,.4),pL=60,pR=60,look=(s*.9,-.02,.55))
        fx=x-.74;u['fL']=(s*fx,h,.13*s-.10);u['fR']=(s*(fx+.05),h+.06,-.13*s-.12)
        g=(s*(x+.98),.13 if y<.3 else .42,.24);b=(s*(x+.74),.10 if y<.3 else .35,-.12)
        u['hL'],u['hR']=g,b;u['eL']=(.2,.5,-.4*s);u['eR']=(.2,.5,-.4*s);u['tL']=u['tR']=s*70;return u
    return clip([(0,spec(**a)),(.14,spec(**far(.42,.46,62,.20))),(.30,spec(**far(.92,.19,82,.10))),(.62,spec(**far(1.02,.17,83,.09)))])
G['g_dive_l']=dive(1);G['g_dive_r']=dive(-1)
# a short underhand toss: glove away, hand comes up to the target
TS=dict(hip=(0,.62,0),pitch=20,bend=18,fL=(.22,.076,.34),fR=(-.24,.076,-.12),tL=0,tR=-30,kL=(.1,0,1),kR=(-.2,0,1),eL=(1,-.3,-.2),eR=(-.8,.2,-1),look=(0,-.05,1))
G['g_flip']=clip([(0,spec(**{**TS,'hL':(.05,.55,.50),'hR':(-.06,.52,.44)})),(.12,spec(**{**TS,'hL':(.26,.74,.42),'hR':(-.24,.50,-.06)})),(.26,spec(**{**TS,'hip':(0,.68,.14),'hL':(.34,.80,.28),'hR':(-.12,.88,.62)})),(.5,spec(**{**TS,'hip':(0,.72,.18),'hL':(.34,.80,.28),'hR':(-.08,1.15,.60)}))])
# ---------- the runner ----------
gt('r_tag',hip=(0,.72,.02),pitch=24,bend=20,fL=(.12,.10,-.42),fR=(-.12,.076,.26),pL=28,tL=0,tR=-4,kL=(.1,0,1),kR=(-.1,0,1),hL=(.24,.80,.40),hR=(-.26,.78,-.14),eL=(.7,-.5,-.6),eR=(-.6,-.2,-1),look=(.75,.30,1))
gt('r_half',hip=(0,.72,-.08),pitch=20,bend=18,fL=(.40,.076,.02),fR=(-.40,.076,.02),tL=20,tR=-26,kL=(.35,0,1),kR=(-.35,0,1),hL=(.34,.72,.30),hR=(-.34,.72,.30),look=(0,.15,1))
# ---------- the third-base coach ----------
ch=lambda n,**k:gt(n,**{**C0,**rest,**k})
ch('c_stop',hL=(.26,1.92,.34),hR=(-.26,1.92,.34),eL=(1,-.3,.2),eR=(-1,-.3,.2),bend=0)
ch('c_down',hip=(0,.66,-.06),bend=34,pitch=16,hL=(.36,.42,.58),hR=(-.36,.42,.58),eL=(1,.2,0),eR=(-1,.2,0),look=(0,-.05,1))
wave=[]
for i in range(9):
    a=2*np.pi*i/8;wave.append((i*.0667,spec(**{**C0,**rest,'hR':(-.27,1.0,.20),'hL':(.36+.10*np.cos(a),1.42+.50*np.cos(a),.12+.48*np.sin(a)),'eL':(1,-.2,-.6),'side':-6,'look':(.02,0,1)})))
G['c_wave']=clip(wave)
if __name__=='__main__' and 'sheet' in sys.argv:
    I=[]
    for n,c in G.items():
        for i in sorted({0,len(c)//3,2*len(c)//3,len(c)-1} if len(c)>1 else {0}):
            q,r=c[i]
            for e in((1.6,1.3,3.4),(-3.6,1.2,.6)):I.append(shot(q,r,'pitcher' if n[0]=='g' else 'batter',eye=e,at=(0,.85,.1),w=170,h=230,tall=2.3))
    sheet(I,14,sys.argv[-1]);print([(n,len(c)) for n,c in G.items()])
