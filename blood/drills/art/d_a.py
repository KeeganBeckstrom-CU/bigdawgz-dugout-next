"""First samples: a throw, a ground ball, a swing, a catcher's block and a band exercise."""
from lib import *
def partner(z,x=0,no=12,keys_=None,off=GO,look=None):
    """someone facing back at the player"""
    return keys(*keys_,off=off,look=look,seed=3).move(x=x,z=z,deg=180)
KN=dict(hip=(0,.44,-.02),fL=(.10,0,-.34),pL=88,tL=0,kL=(.15,-1,.6),fR=(-.13,0,.34),tR=-6,kR=(-.1,.3,1))
@clip('a10a','Band Pull-Aparts','a10')
def a10a():
    b=BOX(hip=(0,.80,0),bend=2,fL=(.13,0,0),fR=(-.13,0,0),sL='fist',sR='fist',eL=(1,-.55,-.2),eR=(-1,-.55,-.2),look=(0,0,1));o=dict(oL=((0,.05,1),(0,-1,.05)),oR=((0,.05,1),(0,-1,.05)))
    A=dict(hL=('c',.13,.20,.535),hR=('c',-.13,.20,.535),**o);Z=dict(hL=('c',.665,.19,.10),hR=('c',-.665,.19,.10),oL=((1,.05,.2),(0,-1,0)),oR=((-1,.05,.2),(0,-1,0)),bend=-1)
    ks=[K(0,b,hL=(.24,.80,.10),hR=(-.24,.80,.10)),K(1,b,**A),K(1.6,b,**A)];t=1.6
    for i in range(4):ks+=[K(t+1.1,b,**Z),K(t+1.7,b,**Z),K(t+2.9,b,**A),K(t+3.05,b,**A)];t+=3.05
    a=keys(*ks,off=FIST)
    return dict(men=[dict(a=a,hat='none',skin=2)],set='room',lines=[dict(p=[hp('L'),hp('R')],w=.0012,h=.020,rest=.30,col='#0f8a3c',up=[0,1,0],over=[spot('chest',(x,.17,z)) for x,z in((.17,.142),(.12,.170),(.06,.180),(0,.182),(-.06,.180),(-.12,.170),(-.17,.142))],fw=[spot('chest'),spot('chest',(0,0,.1))])],shots=[
      Shot(0,4.65,.85,az=22,el=6,say='Hold a light band at shoulder height, arms long.',tag='Slow'),Shot(4.65,7.7,.8,az=22,el=6,say='Pull it apart and squeeze your shoulder blades. Go slow both ways.',tag='2 sets of 12'),Shot(7.7,13.3,.9,az=158,el=8,say='Watch the shoulder blades pinch together.',tag='From behind')])
CR=BOX(hip=(0,.36,-.10),pitch=16,bend=20,fL=(.24,0,.03),fR=(-.24,0,-.02),tL=30,tR=-30,pL=14,pR=14,kL=(.8,.1,1),kR=(-.8,.1,1),hL=(.06,.52,.46),oL=((-.05,.75,.6),(0,-.4,1)),hR=(-.20,.34,.02),oR=((.2,-1,.1),(1,0,0)),eL=(1,-.5,-.2),eR=(-1,0,-.6),sL='g_open',sR='fist',look=(0,.05,1))
if __name__=='__main__':
    import sys;build(sys.argv[1:])
