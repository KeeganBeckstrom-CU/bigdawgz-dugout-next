/* Home Run Derby 3D: the picture. Everything that moves is worked out in Blood (derby.wasm); this file
   only draws it: night lighting, shadows, uniforms, grass, crowd, glow. Plain WebGL2, no libraries. */
(function () {
  var V = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  var LIGHT = `
    const vec3 L0=vec3(-0.5966,0.6928,0.4041),L1=vec3(0.6717,0.7124,-0.2035),L2=vec3(-0.30,0.72,-0.62),L3=vec3(0.24,0.80,0.55);
    const vec3 C0=vec3(1.18,1.14,1.06),C1=vec3(0.92,0.94,1.0),C2=vec3(0.62,0.66,0.80),C3=vec3(0.40,0.40,0.44);
    uniform highp sampler2DShadow uS0,uS1;uniform mat4 uL0,uL1;uniform float uTexel;
    float sh1(sampler2DShadow s,vec4 p,float b){vec3 q=p.xyz*.5+.5;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.)return 1.;q.z-=b;float a=0.;
      for(int i=0;i<8;i++){float t=float(i)*2.399+q.x*900.;a+=texture(s,q+vec3(cos(t),sin(t),0.)*uTexel*(.6+float(i)*.28));}return a/8.;}
    vec2 shade(vec3 w,vec3 n){vec4 a=uL0*vec4(w+n*.012,1.),b=uL1*vec4(w+n*.012,1.);return vec2(sh1(uS0,a,.0016),sh1(uS1,b,.0016));}
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.25+noise(p*4.1+3.)*.125+noise(p*8.3+1.)*.0625;}
    vec3 haze(vec3 c,float d,float y){float f=1.-exp(-max(d-30.,0.)*.0016);return mix(c,vec3(.085,.075,.17)+vec3(.05,.035,.03)*exp(-y*.03),f*.8);}
  `;
  var SH = {
    player: [`
      layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aT;layout(location=3) in uvec4 aB;layout(location=4) in vec4 aW;
      uniform mat4 uVP;uniform vec4 uB[72];uniform float uFlip;out vec3 vW,vN,vR;out vec2 vT;out float vM,vA;
      void main(){vec4 p=vec4(aP.xyz/8000.,1.);vec3 n=aN.xyz;vec4 a=vec4(0),b=vec4(0),c=vec4(0);
        for(int i=0;i<4;i++){int k=int(aB[i])*3;a+=uB[k]*aW[i];b+=uB[k+1]*aW[i];c+=uB[k+2]*aW[i];}
        vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));vN=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));w.x*=uFlip;vN.x*=uFlip;
        vW=w;vR=p.xyz;vT=aT/4096.;vM=aP.w;vA=aN.w;gl_Position=uVP*vec4(w,1.);}`, LIGHT + `
      in vec3 vW,vN,vR;in vec2 vT;in float vM,vA;out vec4 o;uniform vec3 uEye,uSkin,uTeam,uGold;uniform sampler2D uJersey,uLogo;uniform float uFlip,uRecv,uBare;
      vec3 bump(vec3 n,float h){vec3 a=dFdx(vW),b=dFdy(vW),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}
      float ridge(vec2 p){float k=noise(p)*2.-1.;return 1.-abs(k);}
      void main(){int m=int(vM+.5);vec3 n=normalize(vN),e=normalize(uEye-vW);if(dot(n,e)<0.&&m!=6&&m!=7)n=normalize(n-e*dot(n,e)*1.02);
        float far=clamp(1.6-distance(uEye,vW)*.075,0.,1.);if(m==1){vec2 q=vec2(vR.x*5.+vR.z*4.+vR.y*3.,vR.y*13.-abs(vR.x)*9.);n=bump(n,(ridge(q)*.0075+ridge(q*2.3+4.)*.003)*far);}else if(m==2){vec2 q=vec2(vR.x*7.+vR.z*7.,vR.y*12.+vR.z*5.);n=bump(n,(ridge(q)*.0085*(.45+.55*smoothstep(.75,.5,vR.y)+.4*smoothstep(.85,.98,vR.y))+ridge(q*2.1)*.003)*far);}
        vec3 c=vec3(1);float g=.12,s=18.,wrap=.15;vec3 sss=vec3(0);float ax=abs(vR.x);
        if(m==0||m==5&&uBare>.5){c=uSkin*(.93+.14*fbm(vR.xy*70.));wrap=.35;sss=uSkin*vec3(.55,.18,.10)*.25;g=.22;s=22.;
          if(vR.y>1.60){float hair=smoothstep(.0,.012,vR.y-1.700-max(vR.z-.085,0.)*2.2+max(-.02-vR.z,0.)*.9)*smoothstep(.125,.10,vR.z);c=mix(c,vec3(.035,.025,.022),hair);
            float lip=smoothstep(.013,.004,length((vR-vec3(0,1.628,.158))*vec3(.42,1.6,.5)));c=mix(c,uSkin*vec3(.80,.52,.50),lip*.6);
            vec2 b=vec2(ax-.034,vR.y-1.7105-(.022-abs(ax-.036))*.16);float brow=smoothstep(.0052,.0022,abs(b.y))*smoothstep(.026,.018,abs(b.x))*step(.10,vR.z);c=mix(c,vec3(.05,.035,.03),brow*.85);}}
        else if(m==1){vec4 j=texture(uJersey,vec2(uFlip>0.?vT.x:(vT.x<.5?.5-vT.x:1.5-vT.x),1.-vT.y));j.rgb*=j.rgb;c=vec3(.70,.69,.67);
          float arm=smoothstep(.20,.24,ax)*step(vR.y,1.5);if(ax<.215)c=mix(c,j.rgb,j.a);
          float d=length(vR.xy-vec2(sign(vR.x)*.196,1.455));float t=smoothstep(.196,.199,d);c=mix(c,uTeam,t*arm);c=mix(c,uGold,arm*smoothstep(.188,.190,d)*smoothstep(.199,.197,d));
          float but=step(.045,vR.z)*smoothstep(.0035,.0025,abs(ax-.012));c=mix(c,uTeam,but*.9);
          float col=smoothstep(.108,.102,length(vec2(ax*.92,(vR.z+.005)*1.02)))*step(vR.z<0.?1.532:1.44,vR.y);c=mix(c,uTeam,col*.95);if(vR.y<1.022){c=vR.y>.985?vec3(.03,.025,.035):vec3(.68);if(vR.y>.985&&vR.z>.0&&ax<.024)c=vec3(.75,.62,.3);}
          c*=.95+.07*noise(vR.xy*900.);wrap=.22;g=.05;s=8.;}
        else if(m==2){c=vec3(.68,.68,.68);float st=smoothstep(.016,.011,abs(vT.x-.5));c=mix(c,uTeam,st);c=mix(c,vec3(.07,.06,.09),smoothstep(1.006,1.010,vR.y));c*=.95+.07*noise(vR.xy*800.);wrap=.22;g=.05;s=8.;}
        else if(m==3){c=uTeam*.85;float y=vR.y;c=mix(c,uGold,step(.30,y)*step(y,.318)+step(.335,y)*step(y,.353));c*=.9+.2*noise(vR.xy*600.);wrap=.2;g=.04;}
        else if(m==4){c=vec3(.035,.03,.045);float w=smoothstep(.012,.007,abs(vT.y-.052-.35*(vT.x-.04)))*step(-.02,vT.x)*step(vT.x,.10);c=mix(c,uGold,w);g=.35;s=40.;}
        else if(m==9){c=vec3(.75);g=.1;}
        else if(m==5){c=mix(uGold,uTeam*.8,step(.5,fract(vR.y*24.+vR.z*9.))*.0+smoothstep(.0,.01,1.105-vR.y)*0.);c*=.8+.35*fbm(vR.zy*140.);g=.18;s=20.;wrap=.2;}
        else if(m==6){c=uTeam*.72;g=1.;s=120.;if(vT.y>-5.){vec2 q=vec2((vT.x-.5)*uFlip*5.6/1.0,vT.y*1.0);vec2 k=vec2(q.x/.50+.5,1.-(q.y-.33)/.52);if(abs(k.x-.5)<.5&&abs(k.y-.5)<.5){vec4 l=texture(uLogo,k);c=mix(c,l.rgb*l.rgb,l.a);}}}
        else if(m==7){c=uTeam*.62;if(vT.y>-5.){vec2 q=vec2((vT.x-.5)*uFlip*5.6,vT.y);vec2 k=vec2(q.x/.46+.5,1.-(q.y-.36)/.44);if(abs(k.x-.5)<.5&&abs(k.y-.5)<.5){vec4 l=texture(uLogo,k);c=mix(c,l.rgb*l.rgb,l.a);}}c*=.9+.2*noise(vR.xz*800.);g=.05;}
        else if(m==8){vec2 q=vec2(ax-.0345,vR.y-1.6885);float r=length(q);c=mix(vec3(.62,.60,.58),vec3(.10,.055,.03),smoothstep(.0068,.0056,r));c=mix(c,vec3(.01),smoothstep(.0032,.0026,r));g=.9;s=160.;c*=.55+.45*smoothstep(1.699,1.692,vR.y);}
        else if(m==10){c=vec3(.36,.17,.06)*(.7+.6*fbm(vR.xy*60.));g=.25;s=16.;}
        vec2 sd=uRecv>.5?shade(vW,n):vec2(1);float ao=mix(.30,1.,vA*vA);
        vec3 d=vec3(0),sp=vec3(0);
        #define LL(D,C,S){float k=dot(n,D);d+=C*S*max((k+wrap)/(1.+wrap),0.);vec3 h=normalize(D+e);sp+=C*S*step(0.,k)*pow(max(dot(n,h),0.),s);}
        LL(L0,C0,sd.x)LL(L1,C1,sd.y)LL(L2,C2,1.)LL(L3,C3,1.)
        vec3 amb=mix(vec3(.13,.13,.08),vec3(.19,.19,.29),n.y*.5+.5);
        float fr=pow(1.-max(dot(n,e),0.),4.);
        vec3 col=c*(d*mix(.6,1.,ao)*.62+amb*ao)+sss*d*(1.-ao*.5)*.5+sp*g*ao+fr*vec3(.26,.27,.38)*ao*(.35+g);
        if(m==6||m==8){vec3 r=reflect(-e,n);float bank=smoothstep(.55,.6,r.y)*smoothstep(.72,.67,r.y)*step(.62,fract(atan(r.x,r.z)*1.27));col+=bank*vec3(1.5,1.45,1.3)*g*(.25+fr);col+=g*.10*mix(vec3(.05,.10,.03),vec3(.12,.12,.25),r.y*.5+.5);}
        o=vec4(col,1.);}`],
    shadow: [`
      layout(location=0) in vec4 aP;layout(location=3) in uvec4 aB;layout(location=4) in vec4 aW;uniform mat4 uVP;uniform vec4 uB[72];uniform float uFlip;
      void main(){vec4 p=vec4(aP.xyz/8000.,1.);vec4 a=vec4(0),b=vec4(0),c=vec4(0);for(int i=0;i<4;i++){int k=int(aB[i])*3;a+=uB[k]*aW[i];b+=uB[k+1]*aW[i];c+=uB[k+2]*aW[i];}
        gl_Position=uVP*vec4(dot(a,p)*uFlip,dot(b,p),dot(c,p),1.);}`, `void main(){}`],
    solidsh: [`layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uB[3];uniform float uFlip;void main(){vec4 p=vec4(aP,1.);gl_Position=uVP*vec4(dot(uB[0],p)*uFlip,dot(uB[1],p),dot(uB[2],p),1.);}`, `void main(){}`],
    bat: [`
      layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;uniform vec4 uB[3];uniform float uFlip;out vec3 vW,vN,vR;
      void main(){vec4 p=vec4(aP,1.);vR=aP;vW=vec3(dot(uB[0],p)*uFlip,dot(uB[1],p),dot(uB[2],p));vN=vec3(dot(uB[0].xyz,aN)*uFlip,dot(uB[1].xyz,aN),dot(uB[2].xyz,aN));gl_Position=uVP*vec4(vW,1.);}`, LIGHT + `
      in vec3 vW,vN,vR;out vec4 o;uniform vec3 uEye,uTeam,uGold;uniform float uFire,uTime;
      void main(){vec3 n=normalize(vN),e=normalize(uEye-vW);float y=vR.y;float gr=fbm(vec2(atan(vR.x,vR.z)*3.,y*3.)+fbm(vec2(y*9.,1.))*2.);
        vec3 c=mix(vec3(.50,.27,.10),vec3(.74,.47,.21),gr*1.3);c=mix(c,vec3(.03,.025,.03),step(y,.30)*step(.022,y)*.92);c=mix(c,uTeam*.8,step(.50,y)*0.+step(.575,y)*step(y,.590)+step(.40,y)*step(y,.408));c=mix(c,uGold,step(.592,y)*step(y,.598));
        vec2 s=shade(vW,n);vec3 d=C0*s.x*max(dot(n,L0),0.)+C1*s.y*max(dot(n,L1),0.)+C2*max(dot(n,L2),0.)+C3*max(dot(n,L3),0.);
        float sp=pow(max(dot(n,normalize(L0+e)),0.),60.)*s.x+pow(max(dot(n,normalize(L1+e)),0.),60.)*s.y+.6*pow(max(dot(n,normalize(L2+e)),0.),60.);
        vec3 col=c*(d*.62+vec3(.17,.17,.22))+sp*.8;
        if(uFire>.0){float f=fbm(vec2(atan(vR.x,vR.z)*2.,y*9.-uTime*5.));col+=vec3(3.2,1.0,.12)*uFire*smoothstep(.38,.75,f)*step(.35,y);}
        o=vec4(col,1.);}`],
    park: [`
      layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aT;uniform mat4 uVP;out vec3 vW,vN,vT;
      void main(){vW=aP;vN=aN;vT=aT;gl_Position=uVP*vec4(aP,1.);}`, LIGHT + `
      in vec3 vW,vN,vT;out vec4 o;uniform vec3 uEye,uTeam,uGold;uniform sampler2D uWall,uLed,uScreen,uSign;uniform float uTime,uCheer;
      void main(){int m=int(vT.z+.5);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec2 t=vT.xy;float D=distance(uEye,vW);
        float l=.34+.50*max(dot(n,normalize(vec3(-vW.x,70.,-40.-vW.z))),0.)+.16*max(n.y,0.);vec3 c=vec3(.3),em=vec3(0);float fade=exp(-D*.01);
        if(m==1){vec4 w=texture(uWall,vec2(-t.x/30.,1.-t.y));c=w.rgb*w.rgb*1.25;c*=.86+.14*smoothstep(.0,.02,abs(fract(t.x/2.44)-.5)*.98-.0);if(vW.y<1.2&&vW.z>-70.)c=mix(uTeam*.35,uGold*.8,step(.9,t.y));l*=1.12;}
        else if(m==2){float r=t.y/1.06;float f=fract(r),sx=fract(t.x/.55);c=mix(vec3(.030,.034,.05),mix(uTeam*.42,vec3(.05,.06,.14),step(.5,fract(t.x/61.)))*(.6+.6*hash(floor(vec2(t.x/.55,r)))),step(.34,f)*step(.10,sx));c=mix(c,vec3(.17,.17,.18),step(fract(t.x/9.35),.09));l*=.75;}
        else if(m==3){c=vec3(.20,.20,.22)*(.8+.4*fbm(t*1.7));}
        else if(m==4){vec3 k=texture(uLed,vec2(-t.x/46.+uTime*.035,1.-t.y)).rgb;float dots=mix(1.,.65+.7*step(.3,fract(t.x*5.))*step(.3,fract(t.y*9.)),smoothstep(60.,14.,D));em=k*k*(1.5+.9*uCheer*(.5+.5*sin(uTime*14.+t.x*.3)))*dots;c=vec3(.01);}
        else if(m==5){c=vec3(.055,.057,.075)*(.8+.4*step(.5,fract(t.x/3.)));}
        else if(m==6){vec2 q=fract(t)-.5;float b=smoothstep(.42,.25,length(q));em=vec3(1.,.97,.88)*(1.+6.*b);c=vec3(.02);}
        else if(m==7){vec2 uv=vec2(t.x,1.-t.y);vec3 k=texture(uScreen,uv).rgb;em=k*k*1.55;float g=smoothstep(190.,60.,D);em*=mix(1.,.72+.5*step(.25,fract(t.x*230.))*step(.25,fract(t.y*100.)),g*.6);c=vec3(.0);}
        else if(m==8){vec2 g=vec2(t.x/2.0,t.y/2.6);vec2 id=floor(g),q=fract(g);float on=step(.70,hash(id+floor(vW.xz*.013)*7.));float w=step(.2,q.x)*step(q.x,.8)*step(.25,q.y)*step(q.y,.75);c=vec3(.018,.020,.040);em=on*w*mix(vec3(1.,.72,.38),vec3(.65,.80,1.),step(.8,hash(id*3.1)))*.30*(.25+hash(id+3.));l=.5;}
        else if(m==9){c=vec3(.016,.055,.030)*(.7+.7*fbm(t*2.2));}
        else if(m==11){em=vec3(1.4,1.0,.12);}
        else if(m==12){c=vec3(.10,.10,.13);l*=.9;}
        else if(m==13){c=vec3(.88);l=1.;}
        else if(m==14){vec4 k=texture(uSign,vec2(t.x,1.-t.y));if(k.a<.08)discard;em=k.rgb*k.rgb*1.5*k.a;c=vec3(0);}
        else if(m==15){c=vec3(.13,.065,.05)*(.8+.4*step(.08,fract(t.y*1.1)));}
        else if(m==10){vec2 g=abs(fract(t*13.)-.5);float a=smoothstep(.40,.47,max(g.x,g.y));o=vec4(vec3(.75)*l,a*.62+.06);return;}
        o=vec4(haze(c*l*1.15+em,D,vW.y),1.);}`],
    ground: [`layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 vW;void main(){vW=vec3(aP.x*260.,0.,aP.y*260.-60.);gl_Position=uVP*vec4(vW,1.);}`, LIGHT + `
      in vec3 vW;out vec4 o;uniform vec3 uEye,uTeam,uGold;uniform sampler2D uLogo;uniform vec4 uBall;uniform vec2 uArm;
      float fence(float d){float k=clamp(abs(d)/45.,0.,1.);return 122.-21.4*k*k;}
      void main(){vec2 p=vW.xz;float D=distance(uEye,vW);float a=(-p.y+p.x)*.70711,b=(-p.y-p.x)*.70711;float aa=max(fwidth(a),fwidth(b))*1.1+.004;
        float dh=length(p),dm=length(p-vec2(0,-18.44)),r=dh,deg=degrees(atan(p.x,-p.y));
        #define IN(x,w) smoothstep(aa,-aa,(x)-(w))
        float edge=(noise(p*2.1)-.5)*.10;
        float sk=IN(dm+edge,29.)*IN(-min(a,b),1.6);float gi=IN(-min(a,b),-1.7+edge)*IN(max(a,b),25.4+edge);
        float cor=IN(length(vec2(a-27.4,b)),3.9)+IN(length(vec2(a,b-27.4)),3.9)+IN(length(vec2(a-27.4,b-27.4)),3.9);
        float path=max(IN(abs(a),1.6)*IN(-b,0.)*IN(b,29.),IN(abs(b),1.6)*IN(-a,0.)*IN(a,29.));
        float dirt=max(sk*(1.-gi*(1.-clamp(cor,0.,1.))),path);dirt=max(dirt,max(IN(dh+edge,3.96),IN(dm+edge,2.75)));
        float track=0.;if(abs(deg)<45.5)track=IN(fence(deg)-r,4.8);else{vec2 q=vec2(abs(p.x),p.y);vec2 A=vec2(71.2,-71.2),B=vec2(11.8,11.8);vec2 ab=B-A;float t=clamp(dot(q-A,ab)/dot(ab,ab),0.,1.);float ds=q.y>11.8-(11.8-q.x)*0.&&q.x<11.8?16.7-dh:length(q-A-ab*t);track=IN(ds,3.6);}
        dirt=max(dirt,track);
        // grass: mowed both ways, darker blades up close
        vec3 v=normalize(uEye-vW);float s1=step(.5,fract((p.x+p.y)/11.6)),s2=step(.5,fract((p.x-p.y)/11.6));float mow=(s1+s2)*.5;
        float fw=fwidth(p.x)+fwidth(p.y);float blade=mix(noise(p*vec2(95.,60.))*.55+noise(p*31.)*.45,.5,clamp(fw*14.,0.,1.));float patch_=fbm(p*.35);
        vec3 g=mix(vec3(.026,.068,.018),vec3(.056,.122,.032),mow*.72+.14)*(.62+.76*blade)*(.88+.24*patch_);
        float gn=mix(noise(p*70.)*.5+noise(p*23.)*.5,.5,clamp(fw*9.,0.,1.));
        vec3 dc=mix(vec3(.185,.100,.060),vec3(.285,.165,.104),gn)*(.82+.36*fbm(p*1.3));
        float rake=sin((dh*2.+fbm(p*2.)*1.2)*22.)*.5+.5;dc*=mix(1.,.93+.09*rake,IN(dh,3.9)*(1.-clamp(fw*20.,0.,1.)));
        dc=mix(dc,dc*vec3(.78,.76,.78),track);vec3 c=mix(g,dc,dirt);
        // chalk
        float cw=.05,ch=0.;float rough=.72+.45*noise(p*46.);
        float line=max(IN(abs(a),cw)*IN(-b,-1.35),IN(abs(b),cw)*IN(-a,-1.35))*IN(r,fence(45.)-.2);
        vec2 q=vec2(abs(p.x)-.99,p.y+.2);float bx=max(abs(q.x)-.61,abs(q.y)-.92);ch=max(line,IN(abs(bx),cw*.8));c=mix(c,vec3(.86),ch*clamp(rough,0.,1.)*.93);
        // the plate
        float pl=max(abs(p.x)-.216,max(-p.y-.432,p.y-.0));pl=max(pl,(abs(p.x)+p.y)*.7071-.0);float ph=IN(pl,.0),pr=IN(pl,.03);c=mix(c,vec3(.05),pr*.8);c=mix(c,vec3(.93)*(.93+.1*noise(p*30.)),ph);
        // team logo painted behind the plate
        vec2 lq=(p-vec2(0.,8.7))/vec2(3.4,-4.5);lq.y=-lq.y;if(max(abs(lq.x),abs(lq.y))<.5&&uEye.z<30.){vec4 k=texture(uLogo,lq+.5);c=mix(c,k.rgb*k.rgb*.9*(.6+.8*blade),k.a*.85);}
        vec2 s=shade(vW,vec3(0,1,0));
        float bd=1.;{vec2 k=p-uArm;float w1=exp(-dot(k-vec2(.35,-.25),k-vec2(.35,-.25))*1.6),w2=exp(-dot(k-vec2(-.4,.1),k-vec2(-.4,.1))*1.4),w3=exp(-dot(k,k)*4.);bd=1.-clamp(w1*.34+w2*.30+w3*.35,0.,.75);
          float ln=1.-.35*smoothstep(1.,.0,abs(p.x-.3)/1.4)*smoothstep(.5,.0,abs(p.y+13.8));bd*=ln;}
        float bs=uBall.w>0.?1.-.6*smoothstep(.10+uBall.y*.05,.0,length(p-uBall.xz))/(1.+uBall.y*.25):1.;
        vec3 li=C0*L0.y*s.x+C1*L1.y*s.y+C2*L2.y+C3*L3.y;
        float sheen=pow(max(dot(normalize(v+normalize(vec3(-.2,.5,-.85))),vec3(0,1,0)),0.),24.)*.10*(1.-dirt);
        vec3 col=c*(li*.60+vec3(.12,.12,.17))*bd*bs+sheen*vec3(.6,.7,.5);
        col*=.72+.28*smoothstep(150.,20.,length(p-vec2(0,-50.)));
        o=vec4(haze(col,D,0.),1.);}`],
    sky: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,.99999,1.);}`, LIGHT + `
      in vec2 vP;out vec4 o;uniform mat4 uInv;uniform vec3 uEye;uniform float uTime,uFlash;
      void main(){vec4 w=uInv*vec4(vP,1.,1.);vec3 d=normalize(w.xyz/w.w-uEye);float y=max(d.y,0.);
        vec3 c=mix(vec3(.235,.105,.150),vec3(.062,.040,.150),smoothstep(0.,.20,y));c=mix(c,vec3(.012,.013,.046),smoothstep(.12,.75,y));
        vec2 q=d.xz/(y+.12);float cl=fbm(q*1.25+uTime*.006);cl=smoothstep(.42,.80,cl)*smoothstep(.02,.22,y);c+=cl*mix(vec3(.12,.055,.095),vec3(.035,.032,.075),smoothstep(.0,.5,y));
        vec2 st=vec2(atan(d.x,-d.z)*70.,d.y*90.);vec2 id=floor(st);float h=hash(id);float sr=step(.965,h)*smoothstep(.10,.0,length(fract(st)-.5-.3*(vec2(hash(id+5.),hash(id+9.))-.5)));c+=sr*(1.-cl)*smoothstep(.12,.4,y)*(.45+.4*sin(uTime*2.+h*90.));
        vec3 md=normalize(vec3(.17,.50,-.80));float mo=dot(d,md);float disk=smoothstep(.99950,.99965,mo);c=mix(c,vec3(1.35,1.25,1.05)*(.82+.25*fbm(d.xy*60.)),disk);c+=vec3(.30,.26,.30)*pow(max(mo,0.),260.)*.35;
        c+=uFlash*vec3(.12,.07,.12)*smoothstep(.9,.0,y);o=vec4(c,1.);}`],
    fans: [`
      layout(location=0) in vec2 aP;layout(location=1) in vec4 aI;layout(location=2) in float aR;uniform mat4 uVP;uniform vec3 uEye;uniform float uTime,uCheer;uniform vec4 uSplash;out vec2 vT;out float vL,vD,vR;
      void main(){float near=exp(-dot(aI.xyz-uSplash.xyz,aI.xyz-uSplash.xyz)*.006)*exp(-uSplash.w*.8);float ex=clamp(uCheer+near*1.3,0.,1.5);
        float up=step(1.06-ex,aR);float ph=uTime*(5.5+3.*aR)+aR*40.;float hop=up*abs(sin(ph))*.30*ex+(1.-up)*sin(uTime*1.4+aR*60.)*.015;
        float c=cos(aI.w),s=sin(aI.w);vec2 q=aP*vec2(.66,1.16);q.x+=sin(uTime*(1.+aR)+aR*50.)*.03*aP.y;vec3 w=aI.xyz+vec3(c*q.x,q.y*(.92+.16*fract(aR*7.))-.12+hop,-s*q.x);
        float k=floor(fract(aR*131.7)*16.);vT=vec2((k+aP.x*.98+.5)/16.,(1.-aP.y+up)*.5);vD=distance(uEye,w);vL=.62+.38*fract(aR*17.);vR=aR;
        gl_Position=uVP*vec4(w,1.);}`, LIGHT + `
      in vec2 vT;in float vL,vD,vR;out vec4 o;uniform sampler2D uFans;uniform float uTime,uCheer;
      void main(){vec4 k=texture(uFans,vT);if(k.a<.45)discard;vec3 c=k.rgb*k.rgb*vL*.80;float fl=step(.9993-.0010*uCheer,hash(vec2(vR*991.,floor(uTime*11.))));c+=fl*vec3(5.,5.2,6.);o=vec4(haze(c,vD,8.),1.);}`],
    ball: [`layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uBall;out vec3 vN,vW;void main(){vN=aP;vW=uBall.xyz+aP*uBall.w;gl_Position=uVP*vec4(vW,1.);}`, LIGHT + `
      in vec3 vN,vW;out vec4 o;uniform float uSpin,uGoldB,uFire;uniform vec3 uEye;
      void main(){vec3 n=normalize(vN);float c=cos(uSpin),s=sin(uSpin);vec3 q=vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);float t=atan(q.z,q.x);float sm=abs(q.y-.46*sin(2.*t)*1.);float seam=smoothstep(.10,.05,sm);
        vec3 k=mix(vec3(.93,.92,.89),vec3(1.0,.62,.10),uGoldB);k=mix(k,vec3(.62,.05,.06),seam*.9);
        vec3 d=C0*max(dot(n,L0),0.)+C1*max(dot(n,L1),0.)+C2*max(dot(n,L2),0.)+C3*max(dot(n,L3),0.);vec3 e=normalize(uEye-vW);
        o=vec4(k*(d*.66+vec3(.30,.30,.36))+uGoldB*vec3(.9,.45,.04)*(.3+pow(max(dot(n,normalize(L0+e)),0.),30.)*2.)+uFire*vec3(1.6,.5,.06),1.);}`],
    trail: [`layout(location=0) in vec4 aP;layout(location=1) in float aA;uniform mat4 uVP;out float vA,vS;void main(){vA=aA;vS=aP.w;gl_Position=uVP*vec4(aP.xyz,1.);}`, `
      in float vA,vS;out vec4 o;uniform vec3 uCol;void main(){float e=1.-vS*vS;o=vec4(uCol*vA*vA*e*e,0.);}`],
    glow: [`layout(location=0) in vec2 aP;layout(location=1) in vec3 aI;uniform mat4 uVP;uniform float uAsp,uSize;out vec2 vP;void main(){vP=aP*2.;vec4 c=uVP*vec4(aI,1.);c.xy+=aP*2.*uSize*vec2(1./uAsp,1.)*uVP[0][0]*uAsp*.0+aP*2.*uSize*vec2(length(vec3(uVP[0][0],uVP[1][0],uVP[2][0])),length(vec3(uVP[0][1],uVP[1][1],uVP[2][1])));gl_Position=c;}`, `
      in vec2 vP;out vec4 o;uniform vec3 uCol;void main(){float r=length(vP);float g=exp(-r*r*5.)*.5+exp(-r*11.)*.9;g+=exp(-abs(vP.y)*70.)*exp(-abs(vP.x)*4.)*.35;g*=smoothstep(1.,.6,r);o=vec4(uCol*g,0.);}`],
    spark: [`layout(location=0) in vec3 aP;layout(location=1) in vec2 aL;uniform mat4 uVP;uniform float uPx;out vec4 vC;
      vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
      void main(){gl_Position=uVP*vec4(aP,1.);float big=aL.y>2.5?.035:.62;gl_PointSize=aL.x>0.?clamp(big*uPx/gl_Position.w,1.5,26.):0.;if(aL.x<=0.)gl_Position=vec4(2,2,2,1);
        vec3 c=aL.y>2.5?vec3(.55,.36,.2)*.5:aL.y>1.5?vec3(1.,.95,.8)*3.4:mix(hue(aL.y),vec3(1),.15)*3.6;vC=vec4(c*min(aL.x*1.4,1.)*(aL.x<.6?.55+.45*sin(aL.x*90.+aP.x*7.):1.),1.);}`, `
      in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float g=smoothstep(.5,.0,length(q));o=vec4(vC.rgb*g*g,0.);}`],
    down: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`, `
      in vec2 vP;out vec4 o;uniform sampler2D uT;uniform vec2 uPix;uniform float uCut;void main(){vec3 c=vec3(0);float w=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float k=(2.-abs(float(x)))*(2.-abs(float(y)));vec3 s=texture(uT,vP+vec2(x,y)*uPix).rgb;s=min(s,vec3(12.));if(uCut>0.){float b=max(s.r,max(s.g,s.b));s*=max(b-uCut,0.)/max(b,.001);}c+=s*k;w+=k;}o=vec4(c/w,1.);}`],
    post: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`, `
      in vec2 vP;out vec4 o;uniform sampler2D uT,uA,uB2,uC,uD;uniform float uTime,uHit,uExp;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 p=vP-.5;float ca=uHit*.006;vec3 c=vec3(texture(uT,vP+p*ca).r,texture(uT,vP).g,texture(uT,vP-p*ca).b);
        vec3 b=texture(uA,vP).rgb*.30+texture(uB2,vP).rgb*.28+texture(uC,vP).rgb*.26+texture(uD,vP).rgb*.24;c+=b*.80;
        c*=uExp*(1.-dot(p,p)*.62);c=aces(c);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.13);c=mix(c,c*c*(3.-2.*c),.22);
        float n=fract(sin(dot(vP*vec2(931.,713.)+uTime,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.018,1.);}`]
  };

  function Draw(canvas, look) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!look.keep });
    if (!gl) throw new Error('nogl');
    var P = {}, self = this, dead = false; self.gl = gl;
    function prog(k) {
      var s = SH[k], p = gl.createProgram(), a = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(function (t, i) { var h = gl.createShader(t); gl.shaderSource(h, V + s[i]); gl.compileShader(h); gl.attachShader(p, h); return h; });
      gl.linkProgram(p); P[k] = { p: p, a: a, u: {} };
    }
    Object.keys(SH).forEach(prog);
    function use(k) {
      var q = P[k];
      if (!q.ok) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + q.a.map(function (h) { return gl.getShaderInfoLog(h); }).join(' ') + gl.getProgramInfoLog(q.p)); q.ok = 1; }
      gl.useProgram(q.p); cur = q; return q;
    }
    var cur;
    function U(n) { var u = cur.u; if (!(n in u)) u[n] = gl.getUniformLocation(cur.p, n); return u[n]; }
    function f1(n, a) { gl.uniform1f(U(n), a); } function v3(n, a) { gl.uniform3f(U(n), a[0], a[1], a[2]); } function m4(n, a) { gl.uniformMatrix4fv(U(n), false, a); }
    function buf(data, t) { var b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function vao(f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }
    function at(i, n, type, stride, off, norm, div) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, !!norm, stride, off); if (div) gl.vertexAttribDivisor(i, 1); }
    var F = gl.FLOAT, quad;

    /* ---------- meshes ---------- */
    var A = look.assets, geo = {};
    geo.players = vao(function () { buf(A.verts); at(0, 4, gl.SHORT, 24, 0); at(1, 4, gl.BYTE, 24, 8, true); at(2, 2, gl.SHORT, 24, 12); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 24, 16); at(4, 4, gl.UNSIGNED_BYTE, 24, 20, true); buf(A.tris, gl.ELEMENT_ARRAY_BUFFER); });
    geo.park = vao(function () { buf(A.park); at(0, 3, F, 36, 0); at(1, 3, F, 36, 12); at(2, 3, F, 36, 24); buf(A.parkIdx, gl.ELEMENT_ARRAY_BUFFER); });
    var big = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    geo.quad = vao(function () { buf(big); at(0, 2, F, 0, 0); });
    geo.fans = vao(function () { buf(new Float32Array([-.5, 0, .5, 0, -.5, 1, .5, 1])); at(0, 2, F, 0, 0); buf(A.fans); at(1, 4, F, 20, 0, false, 1); at(2, 1, F, 20, 16, false, 1); });
    geo.glow = vao(function () { buf(new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5])); at(0, 2, F, 0, 0); buf(A.lamps); at(1, 3, F, 12, 0, false, 1); });
    (function () { // bat, turned on a lathe
      var pr = [[0, 0], [0, .024], [.012, .0255], [.022, .0145], [.05, .0122], [.10, .0122], [.28, .0130], [.36, .0155], [.42, .0190], [.49, .0245], [.55, .0285], [.64, .0325], [.72, .0335], [.80, .0335], [.830, .0318], [.843, .024], [.848, .012], [.849, 0]], n = 20, v = [], ix = [];
      pr.forEach(function (p, j) { var a = pr[Math.max(j - 1, 0)], b = pr[Math.min(j + 1, pr.length - 1)], dy = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dy, dr) || 1; for (var i = 0; i < n; i++) { var t = i / n * 6.28319, c = Math.cos(t), s = Math.sin(t); v.push(p[1] * c, p[0], p[1] * s, c * dy / l, -dr / l, s * dy / l); } });
      for (var j = 0; j < pr.length - 1; j++) for (var i = 0; i < n; i++) { var a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b + n, b, a, a + n, b + n); }
      geo.bat = vao(function () { buf(new Float32Array(v)); at(0, 3, F, 24, 0); at(1, 3, F, 24, 12); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); }); geo.batN = ix.length;
      var bv = [], bi = []; for (j = 0; j <= 16; j++) for (i = 0; i <= 24; i++) { var e = j / 16 * Math.PI, q = i / 24 * 6.28319; bv.push(Math.sin(e) * Math.cos(q), Math.cos(e), Math.sin(e) * Math.sin(q)); }
      for (j = 0; j < 16; j++) for (i = 0; i < 24; i++) { a = j * 25 + i; bi.push(a, a + 1, a + 26, a, a + 26, a + 25); }
      geo.ball = vao(function () { buf(new Float32Array(bv)); at(0, 3, F, 0, 0); buf(new Uint16Array(bi), gl.ELEMENT_ARRAY_BUFFER); }); geo.ballN = bi.length;
    })();
    var trailB, sparkB, trailD = new Float32Array(48 * 2 * 5), sparkD = new Float32Array(A.sparks / 8 * 5);
    geo.trail = vao(function () { trailB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, trailB); gl.bufferData(gl.ARRAY_BUFFER, trailD.byteLength, gl.DYNAMIC_DRAW); at(0, 4, F, 20, 0); at(1, 1, F, 20, 16); });
    geo.spark = vao(function () { sparkB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); gl.bufferData(gl.ARRAY_BUFFER, sparkD.byteLength, gl.DYNAMIC_DRAW); at(0, 3, F, 20, 0); at(1, 2, F, 20, 12); });

    /* ---------- pictures made on the spot ---------- */
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function tex(src, wrap) { var t = gl.createTexture(); t.wrap = wrap; put(t, src); return t; }
    function put(t, src) {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, t.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    var T = {}; Object.keys(look.pics).forEach(function (k) { T[k] = tex(look.pics[k], k === 'wall' || k === 'led'); });
    self.picture = function (k, src) { if (!dead) put(T[k], src); };
    function bind(n, t, i, kind) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind || gl.TEXTURE_2D, t); gl.uniform1i(U(n), i); }

    /* ---------- where it draws to ---------- */
    var hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    var SM = 1024, shadow = [0, 1].map(function () {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); return { t: t, f: f };
    });
    var W = 0, H = 0, ms, small = [], full;
    function target(w, h) {
      var t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h };
    }
    function drop(x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    self.size = function (w, h) {
      if (w === W && h === H || dead) return; W = w; H = h; canvas.width = w; canvas.height = h;
      if (ms) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); drop(full); small.forEach(drop); }
      ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; var fmt = hdr ? gl.RGBA16F : gl.RGBA8, n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)[0] || 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c);
      gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
      full = target(w, h); small = [2, 4, 8, 16].map(function (k) { return target(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); });
    };

    function inverse(m) { // 4x4
      var r = new Float32Array(16), s = [], i, a = m, b = [];
      b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4]; b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6];
      b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12]; b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14];
      var d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
      r[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d; r[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d; r[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d; r[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d;
      r[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d; r[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d; r[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d; r[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d;
      r[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d; r[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d; r[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d; r[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d;
      r[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d; r[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d; r[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d; r[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d; return r;
    }
    var nx = [0, 0, 0], turn = 0;
    /* o: the numbers Blood wrote this frame. s: how things look (colors, fire...) */
    self.frame = function (o, sparks, s) {
      if (dead || gl.isContextLost()) return;
      var vp = o.subarray(0, 16), eye = o.subarray(16, 19), time = o[19], l0 = o.subarray(20, 36), l1 = o.subarray(36, 52), flip = o[63], team = s.team, gold = s.gold, i;
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.viewport(0, 0, SM, SM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      turn++; [l0, l1].forEach(function (l, k) {
        if (s.lean && (turn + k) % 2) return; // slower phones redraw one shadow at a time
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow[k].f); gl.clear(gl.DEPTH_BUFFER_BIT);
        use('shadow'); m4('uVP', l); f1('uFlip', flip); gl.uniform4fv(U('uB'), o.subarray(64, 352)); gl.bindVertexArray(geo.players); gl.drawElements(gl.TRIANGLES, A.batter[1], gl.UNSIGNED_SHORT, A.batter[0] * 2);
        use('solidsh'); m4('uVP', l); f1('uFlip', flip); gl.uniform4fv(U('uB'), o.subarray(352, 364)); gl.bindVertexArray(geo.bat); gl.drawElements(gl.TRIANGLES, geo.batN, gl.UNSIGNED_SHORT, 0);
      });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); gl.clearColor(.02, .02, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      function lit() { m4('uVP', vp); v3('uEye', eye); v3('uTeam', team); v3('uGold', gold); f1('uTime', time); m4('uL0', l0); m4('uL1', l1); f1('uTexel', 1 / SM); bind('uS0', shadow[0].t, 6); bind('uS1', shadow[1].t, 7); }
      // the players
      use('player'); lit(); bind('uLogo', T.logo, 1); gl.bindVertexArray(geo.players);
      bind('uJersey', T.jersey, 0); f1('uFlip', flip); f1('uRecv', 1); f1('uBare', 0); v3('uSkin', s.skin); gl.uniform4fv(U('uB'), o.subarray(64, 352)); gl.drawElements(gl.TRIANGLES, A.batter[1], gl.UNSIGNED_SHORT, A.batter[0] * 2);
      bind('uJersey', T.coach, 0); f1('uFlip', 1); f1('uRecv', 0); f1('uBare', 1); v3('uSkin', s.coachSkin); gl.uniform4fv(U('uB'), o.subarray(364, 652)); gl.drawElements(gl.TRIANGLES, A.pitcher[1], gl.UNSIGNED_SHORT, A.pitcher[0] * 2);
      use('bat'); lit(); f1('uFlip', flip); f1('uFire', s.fire); gl.uniform4fv(U('uB'), o.subarray(352, 364)); gl.bindVertexArray(geo.bat); gl.drawElements(gl.TRIANGLES, geo.batN, gl.UNSIGNED_SHORT, 0);
      if (o[55] > 0) { use('ball'); lit(); gl.uniform4f(U('uBall'), o[52], o[53], o[54], o[55]); f1('uSpin', o[56]); f1('uGoldB', o[57]); f1('uFire', s.fire * s.flying); gl.bindVertexArray(geo.ball); gl.drawElements(gl.TRIANGLES, geo.ballN, gl.UNSIGNED_SHORT, 0); }
      // the park
      use('park'); lit(); f1('uCheer', o[58]); bind('uWall', T.wall, 0); bind('uLed', T.led, 1); bind('uScreen', T.screen, 2); bind('uSign', T.sign, 3); gl.bindVertexArray(geo.park);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use('ground'); lit(); bind('uLogo', T.logo, 1); gl.uniform4f(U('uBall'), o[52], o[53], o[54], s.flying ? 1 : 0); gl.uniform2f(U('uArm'), o[364 + 3] + 0, o[364 + 11]); gl.bindVertexArray(geo.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      use('fans'); lit(); f1('uCheer', o[58]); gl.uniform4f(U('uSplash'), o[59], o[60], o[61], o[62]); bind('uFans', T.fans, 0); gl.bindVertexArray(geo.fans); gl.disable(gl.BLEND); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.floor(A.fanCount * s.crowd));
      use('sky'); lit(); gl.uniformMatrix4fv(U('uInv'), false, inverse(vp)); f1('uFlash', s.flash); gl.bindVertexArray(geo.quad); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthFunc(gl.LESS);
      // things you can see through: the net comes with the park, so it goes after the sky
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); use('park'); gl.bindVertexArray(geo.park); bind('uWall', T.wall, 0); bind('uLed', T.led, 1); bind('uScreen', T.screen, 2); bind('uSign', T.sign, 3); gl.drawElements(gl.TRIANGLES, A.parkIdx.length, gl.UNSIGNED_INT, 0);
      gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      // ball trail
      var n = 0, tr = 652; for (i = 0; i < 48; i++) if (o[tr + i * 4 + 3] > 0) n = i + 1;
      if (n > 2) {
        for (i = 0; i < n; i++) {
          var a = tr + i * 4, b = tr + Math.min(i + 1, n - 1) * 4, c = tr + Math.max(i - 1, 0) * 4, dx = o[c] - o[b], dy = o[c + 1] - o[b + 1], dz = o[c + 2] - o[b + 2], ex = eye[0] - o[a], ey = eye[1] - o[a + 1], ez = eye[2] - o[a + 2];
          nx[0] = dy * ez - dz * ey; nx[1] = dz * ex - dx * ez; nx[2] = dx * ey - dy * ex; var l = Math.hypot(nx[0], nx[1], nx[2]) || 1, w = Math.max(.03, Math.hypot(ex, ey, ez) * .0021 * s.fat) * (1 - i / n * .75) / l;
          for (var k = 0; k < 2; k++) { var q = (i * 2 + k) * 5, sg = k ? 1 : -1; trailD[q] = o[a] + nx[0] * w * sg; trailD[q + 1] = o[a + 1] + nx[1] * w * sg; trailD[q + 2] = o[a + 2] + nx[2] * w * sg; trailD[q + 3] = sg; trailD[q + 4] = 1 - i / n; }
        }
        use('trail'); m4('uVP', vp); v3('uCol', s.trail); gl.bindVertexArray(geo.trail); gl.bindBuffer(gl.ARRAY_BUFFER, trailB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, trailD); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
      }
      use('glow'); m4('uVP', vp); f1('uAsp', W / H); f1('uSize', 21); gl.uniform3f(U('uCol'), .80, .78, .74); gl.bindVertexArray(geo.glow); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, A.lamps.length / 3);
      var any = 0; for (i = 0; i < sparks.length / 8; i++) { k = i * 8; q = i * 5; sparkD[q] = sparks[k]; sparkD[q + 1] = sparks[k + 1]; sparkD[q + 2] = sparks[k + 2]; sparkD[q + 3] = sparks[k + 6]; sparkD[q + 4] = sparks[k + 7]; if (sparks[k + 6] > 0) any = 1; }
      if (any) { use('spark'); m4('uVP', vp); f1('uPx', H * Math.hypot(vp[1], vp[5], vp[9]) * .5); gl.bindVertexArray(geo.spark); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkD); gl.drawArrays(gl.POINTS, 0, sparks.length / 8); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      // glow and film
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, full.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindVertexArray(geo.quad); use('down'); var src = full;
      small.forEach(function (d, j) { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bind('uT', src.t, 0); gl.uniform2f(U('uPix'), 1.2 / src.w, 1.2 / src.h); f1('uCut', j ? 0 : hdr ? .95 : .8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = d; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); use('post'); bind('uT', full.t, 0); bind('uA', small[0].t, 1); bind('uB2', small[1].t, 2); bind('uC', small[2].t, 3); bind('uD', small[3].t, 4); f1('uTime', time % 10); f1('uHit', s.hit); f1('uExp', s.exposure || 1.15); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    self.end = function () { dead = true; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  }
  window.Derby3DDraw = Draw;
})();
