/* Drill clips: the picture. Every body, ball and camera is worked out in Blood (drill.wasm); this file only draws it.
   Plain WebGL2, no libraries. Who made what: blood/drills/README.md */
(function () {
  var V = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  var LIGHT = `
    uniform highp sampler2DShadow uS;uniform mat4 uL;uniform float uTexel,uSoft;uniform vec3 uSun,uSunC,uSH[9];uniform sampler2D uPano;uniform float uSpan;uniform vec4 uBlob[24];uniform int uBlobN;
    const float PI=3.14159265;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.25+noise(p*4.1+3.)*.125+noise(p*8.3+1.)*.0625;}
    float shadow(vec3 w,vec3 n){vec4 p=uL*vec4(w+n*.014,1.);vec3 q=p.xyz*.5+.5;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.)return 1.;q.z-=.0012;float a=0.,r=hash(gl_FragCoord.xy)*6.283;
      for(int i=0;i<12;i++){float t=float(i)*2.39996+r,d=sqrt((float(i)+.5)/12.)*uSoft;a+=texture(uS,q+vec3(cos(t),sin(t),0.)*uTexel*d);}return a/12.;}
    vec3 sh(vec3 n){return max(uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y),vec3(.005));}
    vec2 around(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,.5-asin(clamp(d.y,-1.,1.))/PI);}
    vec3 open_(vec3 c){c=pow(c,vec3(2.2))*uSpan;return c*(1.+3.*smoothstep(.93,1.,max(c.r,max(c.g,c.b))/uSpan));}
    vec3 sky(vec3 d,float lod){return open_(textureLod(uPano,around(d),lod).rgb);}
    float ggx(vec3 n,vec3 e,vec3 l,float r,float f0){vec3 h=normalize(e+l);float nl=max(dot(n,l),0.),nv=max(dot(n,e),.02),nh=max(dot(n,h),0.),vh=max(dot(e,h),0.),a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.,k=(r+1.)*(r+1.)*.125;return min(a2/(PI*d*d)*(f0+(1.-f0)*pow(1.-vh,5.))*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.),14.);}
    vec3 lit(vec3 c,vec3 n,vec3 e,vec3 w,float rough,float f0,float wrap0,float ao,float env,vec3 sss){vec3 wrap=wrap0>.5?vec3(.34,.18,.12):vec3(wrap0);float s=shadow(w,n),k=dot(n,uSun);vec3 ss=wrap0>.5?pow(vec3(s),vec3(.80,1.,1.05)):vec3(s);vec3 d=uSunC*ss*max((k+wrap)/((1.+wrap)*(1.+wrap)),vec3(0.)),amb=sh(n);
      float low=clamp(w.y*1.6+.45,.45,1.);amb*=mix(1.,low,clamp(.5-n.y*.5,0.,1.)*.6);float nv=max(dot(n,e),0.),fr=f0+(max(1.-rough,f0)-f0)*pow(1.-nv,5.);vec3 r=reflect(-e,n);
      vec3 refl=sky(r,2.5+rough*6.)*fr*ao*env;return c*(d*mix(.7,1.,ao)+amb*ao)+sss*(d+amb*ao)+uSunC*s*ggx(n,e,uSun,rough,f0)*ao*env+refl;}
  `;
  var SKIN = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aR;layout(location=2) in vec4 aN;layout(location=3) in vec2 aT;layout(location=4) in uvec4 aB;layout(location=5) in vec4 aW;layout(location=6) in uvec4 aH;layout(location=7) in vec4 aK;uniform highp sampler2D uFold;uniform float uFolds;uniform mat4 uVP;uniform vec4 uB[162];uniform float uFlip;
      void hang(inout vec3 p,inout vec3 n){if(uFolds<.5||aH.w==0u)return;vec3 u=vec3(0),m=vec3(0);for(int i=0;i<3;i++){int k=int(aH[i]);ivec2 q=ivec2((k&127)*2,k>>7);u+=texelFetch(uFold,q,0).xyz*aK[i];m+=texelFetch(uFold,q+ivec2(1,0),0).xyz*aK[i];}p+=u;m=normalize(m);n=dot(m,n)<0.?-m:m;}
      
      void rig(out vec4 a,out vec4 b,out vec4 c){a=vec4(0);b=vec4(0);c=vec4(0);for(int i=0;i<4;i++){int k=int(aB[i])*3;a+=uB[k]*aW[i];b+=uB[k+1]*aW[i];c+=uB[k+2]*aW[i];}}`;
  var SHADERS = {
    player: [SKIN + `out vec3 vW,vN,vR;out vec2 vT;flat out int vM;out float vA;
      void main(){vec4 a,b,c,p=vec4(aP.xyz/16000.,1.);rig(a,b,c);vec3 n=aN.xyz;hang(p.xyz,n);vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));vN=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));w.x*=uFlip;vN.x*=uFlip;vW=w;vR=aR.xyz/8000.;vT=aT/4096.;vM=int(aP.w+.5);vA=aN.w;gl_Position=uVP*vec4(w,1.);}`, LIGHT + `
      in vec3 vW,vN,vR;in vec2 vT;flat in int vM;in float vA;out vec4 o;uniform vec3 uEye,uSkin,uTeam,uGold,uHair,uHide;uniform sampler2D uJersey,uLogo,uSkinT,uCloth,uBits;uniform float uFlip,uAway,uPaint,uHat;
      vec3 bump(vec3 n,float h){vec3 a=dFdx(vW),b=dFdy(vW),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}
      vec3 mapped(vec3 n,vec2 q){vec3 a=dFdx(vW),b=dFdy(vW);vec2 s=dFdx(vT),t=dFdy(vT);float d=s.x*t.y-s.y*t.x;if(abs(d)<1e-14)return n;vec3 T=(a*t.y-b*s.y)/d,B=(b*s.x-a*t.x)/d;T=normalize(T-n*dot(n,T));B=normalize(B-n*dot(n,B));return normalize(n*sqrt(max(1.-dot(q,q),.12))+T*q.x+B*q.y);}
      float ridge(vec2 p){float k=noise(p)*2.-1.;return 1.-abs(k);}
      void main(){int m=vM;vec3 n=normalize(vN),e=normalize(uEye-vW);if(m==6||m==7||m==15||m==16||m==17||m>17){if(gl_FrontFacing!=(uFlip>0.)&&dot(n,e)<0.)n=-n;}else if(dot(n,e)<0.)n=normalize(n-e*dot(n,e)*1.02);
        float D=distance(uEye,vW),far=clamp(1.7-D*.12,0.,1.);vec2 uv=vec2(vT.x,1.-vT.y);vec3 c=vec3(1),sss=vec3(0);float rough=.8,f0=.04,wrap=.12,cav=1.,env=1.,ax=abs(vR.x),ao=mix(.30,1.,vA*vA);
        if(m==0){if(ax>.16&&vR.y>1.2&&dot(vec2(ax,vR.y)-vec2(.186,1.44),vec2(.622,-.783))<.100)discard;vec3 k=texture(uSkinT,uv).rgb;c=k*k*uSkin;wrap=1.;env=.55;rough=.60+.12*noise(vR.xy*260.);n=bump(n,noise(vR.xy*900.+vR.z*700.)*.00013*far);
          float z=vR.z,li=z<0.?mix(1.638,1.652,clamp((z+.08)/.08,0.,1.)):z<.014?mix(1.652,1.705,z/.014):z<.062?1.722:z<.080?mix(1.715,1.698,smoothstep(.062,.070,z)):z<.092?mix(1.698,1.738,(z-.080)/.012):mix(1.738,1.785,clamp((z-.092)/.055,0.,1.));float st=noise(vec2(z*900.,vR.y*170.))*.6+noise(vec2(z*380.+7.,vR.y*90.))*.4;float scalp=smoothstep(-.010,.012,vR.y-li-(st-.5)*.016)*step(1.60,vR.y);vec2 er=vec2((vR.y-1.703)/.031,(z-.040)/.022);if(ax>.060)scalp*=smoothstep(.86,1.12,length(er)+(st-.5)*.12);c=mix(c,uHair*.8,scalp*.9);
          sss=c*vec3(.45,.10,.04)*.14;float fc=smoothstep(1.60,1.64,vR.y)*smoothstep(.05,.10,vR.z)*(1.-scalp);ao=mix(ao,1.,fc*.7);sss+=c*vec3(1.,.93,.88)*fc*.20*(1.-smoothstep(1.735,1.76,vR.y)*.5);}
        else if(m==1){vec3 k=texture(uCloth,uv).rgb;n=mapped(n,(k.xy*2.-1.)*(.35+1.25*uPaint));vec2 q=vec2(vR.x*5.+vR.z*4.+vR.y*3.,vR.y*13.-ax*9.);n=bump(n,(ridge(q)*.0034+ridge(q*2.3+4.)*.0014)*far*uPaint);cav=mix(mix(.9,.6,uPaint),1.,k.b);
          vec2 t=vec2(vR.z<.02?.75-vR.x:.25+vR.x,(vR.y-.85)/.75);vec4 j=texture(uJersey,vec2(uFlip>0.?t.x:(t.x<.5?.5-t.x:1.5-t.x),1.-t.y));j.rgb*=j.rgb;c=uTeam;float torso=smoothstep(.215,.205,ax);c=mix(c,uGold*.95,torso*smoothstep(.030,.028,abs(vR.z-.012)+max(vR.y-1.20,0.)*.22)*step(.10,ax)*step(vR.y,1.335));
          float arm=smoothstep(.205,.225,ax);if(ax<.215)c=mix(c,j.rgb,j.a);
          vec2 sl=vec2(ax,vR.y)-vec2(.186,1.44);float dn=dot(sl,normalize(vec2(.62,-.78)));c=mix(c,uGold*.95,arm*smoothstep(.108,.1095,dn));c=mix(c,vec3(.72),arm*smoothstep(.1125,.114,dn)*smoothstep(.1215,.120,dn));
          vec2 pq=vec2(-sign(vR.x)*(vR.z-.004)*uFlip,dn-.050)/.112;if(arm>.5&&dot(sl,vec2(.78,.62))>.0&&length(pq)<.5){float r=length(pq);c=mix(uGold*.95,vec3(.72),smoothstep(.45,.44,r));vec4 l=texture(uLogo,pq/.78+.5);if(r<.42)c=mix(c,l.rgb*l.rgb,l.a);}
          float pipe=step(.02,vR.z)*(smoothstep(.0045,.0035,abs(ax-.017)))*(ax<.215?1.-j.a:1.);c=mix(c,uGold*.95,pipe);
          if(vR.z>.02){vec2 b=vec2(ax,fract((vR.y-1.03)/.082)-.5);b.y*=.082;float bt=smoothstep(.0062,.0052,length(b));c=mix(c,vec3(.7,.68,.63),bt);}
          float neck=length(vec2(ax*.95,(vR.z-.015)*1.05));c=mix(c,uGold*.95,smoothstep(.104,.101,neck)*smoothstep(.092,.095,neck)*step(vR.z<.02?1.505:1.44,vR.y));
          c*=1.+.05*sin(vR.x*2600.)*sin(vR.y*2600.)*clamp(2.5-D,0.,1.);rough=.86;f0=.035;wrap=.16;}
        else if(m==2){vec3 k=texture(uCloth,uv).rgb;n=mapped(n,(k.xy*2.-1.)*(.35+1.35*uPaint));vec2 q=vec2(vR.x*7.+vR.z*7.,vR.y*12.+vR.z*5.);n=bump(n,(ridge(q)*.0038*(.5+.5*smoothstep(.75,.5,vR.y))+ridge(q*2.1)*.0014)*far*uPaint);cav=mix(mix(.9,.65,uPaint),1.,k.b);
          c=mix(vec3(.66,.66,.655),vec3(.34,.35,.365),uAway);float sw=abs(vR.z-.012+(.5-vR.y)*.028),sd=smoothstep(.0155,.0135,sw)*step(.09,ax);c=mix(c,uGold*.95,smoothstep(.0225,.0210,sw)*step(.09,ax));c=mix(c,uTeam,sd);
          c*=1.+.04*sin(vR.y*2400.)*sin((vR.x+vR.z)*2400.)*clamp(2.5-D,0.,1.);rough=.84;f0=.035;wrap=.16;}
        else if(m==13){c=vec3(.028);rough=.38;f0=.05;n=bump(n,noise(vec2(vT.x*900.,vT.y*90.))*.0006*far);if(vR.z>.05&&ax<.026){float r=max(ax-.020,abs(vR.y-1.012)-.013);if(r<0.){c=r>-.0045?vec3(.62,.60,.56):vec3(.03);f0=r>-.0045?.75:.05;rough=.25;}}if(ax>.055&&ax<.062||ax>.12&&ax<.127)c=vec3(.6);}
        else if(m==4){vec3 k=texture(uBits,uv).rgb;float l=dot(k*k,vec3(.4,.4,.2));c=mix(vec3(.018),vec3(.80),smoothstep(.05,.62,l));c=mix(c,uTeam*.8,smoothstep(.02,.07,l)*smoothstep(.22,.10,l)*.55);rough=.46;f0=.05;if(vR.y<.012)c*=.5;}
        else if(m==6||m==7){bool cap=m==7;c=uTeam*(cap?.95:.85);rough=cap?.9:.20;f0=cap?.03:.05;if(vT.y>-5.){vec2 q=vec2((vT.x-.5)*uFlip*5.6,vT.y),k=vec2(q.x/.52+.5,1.-(q.y-(cap?.36:.34))/.50);if(abs(k.x-.5)<.5&&abs(k.y-.5)<.5){vec4 l=texture(uLogo,k);c=mix(c,l.rgb*l.rgb,l.a);}}
          if(!cap){float ear=length(vec2(vR.y-1.700,vR.z-.040)*vec2(1.,1.1));if(ax>.07&&ear<.019){c=vec3(.01);env=.1;rough=.9;}rough+=.10*fbm(vR.xy*60.);if(gl_FrontFacing!=(uFlip>0.))c*=.12;}
          else {float g=fract(vT.x*6.);if(vT.y>-5.)c*=.76+.24*smoothstep(.0,.012,abs(g-.5));c*=1.+.10*sin(vR.x*1900.)*sin(vR.y*1900.+vR.z*1900.)*clamp(2.5-D,0.,1.);}}
        else if(m==8){vec3 k=texture(uBits,uv).rgb;c=k*k*.85;rough=.10;f0=.05;c*=.62+.38*smoothstep(1.722,1.708,vR.y);sss=c*.16;}
        else if(m==11){vec4 k=texture(uBits,uv);if(k.a<.42)discard;c=uHair*.7;rough=.8;}
        else if(m==14){float fr=vT.x,mk=vT.y;if(mk<.25+fr*.3||(uHat>.5&&(vR.y>1.750||fr>.40)))discard;vec2 q=vec2(atan(vR.x,vR.z-.03)*140.,vR.y*150.+vR.z*60.);float s=noise(q*vec2(1.6,.55))*.65+noise(q*3.1)*.35;if(s<fr*.72+.10)discard;c=uHair*(.45+.75*fr)*(.8+.5*noise(q*2.));rough=.72;f0=.04;env=.5;wrap=.35;ao*=.8;}
        else if(m==15||m==16){vec2 q=vR.xy*20.;c=uHide*(.78+.40*fbm(vR.xy*9.+vR.z*7.));float g=noise(vR.xy*160.+vR.z*90.);n=bump(n,(g*.0005+noise(vR.xy*46.)*.0011)*far);c*=mix(.62,1.,smoothstep(.25,.95,vA));rough=.46+.16*g;f0=.045;wrap=.14;}
        else if(m==17){c=uHide*vec3(1.5,1.45,1.3)+.05;rough=.7;}
        else if(m==18){float rib=smoothstep(.10,.0,abs(fract(vR.y*11.)-.5)-.40);c=mix(uTeam*.7,vec3(.03),step(.5,vT.x));c*=.75+.25*rib;n=bump(n,-rib*.004*far);rough=.6;f0=.04;}
        else if(m==19){c=vec3(.03);rough=.35;f0=.35;}
        else if(m==20){c=uTeam*.85;rough=.30;f0=.05;n=bump(n,noise(vR.xy*60.)*.0004*far);}
        ao*=cav;vec3 col=lit(c,n,e,vW,rough,f0,wrap,ao,env,sss);float nv=max(dot(n,e),0.);if(m==1||m==2)col+=c*sh(n)*pow(1.-nv,3.)*.16*ao;o=vec4(col,1.);}`],
    shadow: [SKIN + `void main(){vec4 a,b,c,p=vec4(aP.xyz/16000.,1.);rig(a,b,c);vec3 n=aN.xyz;hang(p.xyz,n);gl_Position=uVP*vec4(dot(a,p)*uFlip,dot(b,p),dot(c,p),1.);}`, `void main(){}`],
    propsh: [`layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uB[3];void main(){vec4 p=vec4(aP,1.);gl_Position=uVP*vec4(dot(uB[0],p),dot(uB[1],p),dot(uB[2],p),1.);}`, `void main(){}`],
    prop: [`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aX;uniform mat4 uVP;uniform vec4 uB[3];out vec3 vW,vN,vR,vC;out float vS;flat out vec2 vK;
      void main(){vec4 p=vec4(aP,1.);vR=aP;vC=aC.rgb;vS=aC.a;vK=aX.xy*255.;vW=vec3(dot(uB[0],p),dot(uB[1],p),dot(uB[2],p));vN=vec3(dot(uB[0].xyz,aN.xyz),dot(uB[1].xyz,aN.xyz),dot(uB[2].xyz,aN.xyz));gl_Position=uVP*vec4(vW,1.);}`, LIGHT + `
      in vec3 vW,vN,vR,vC;in float vS;flat in vec2 vK;out vec4 o;uniform vec3 uEye,uTeam,uGold;
      vec3 bump(vec3 n,float h){vec3 a=dFdx(vW),b=dFdy(vW),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}
      void main(){int m=int(vK.x+.5);vec3 n=normalize(vN),e=normalize(uEye-vW);if(dot(n,e)<0.)n=-n;vec3 c=vC*vC;float rough=vS,f0=.045,ao=1.,al=1.,D=distance(uEye,vW),far=clamp(1.6-D*.12,0.,1.);
        if(m==1){vec3 q=normalize(vR);float t=atan(q.z,q.x),sm=abs(q.y-.46*sin(2.*t)),st=smoothstep(.35,.0,abs(fract(t*17.)-.5))*smoothstep(.13,.05,sm)*smoothstep(.02,.05,sm);c=mix(vec3(.80,.78,.74),vec3(.55,.03,.04),clamp(smoothstep(.035,.018,sm)*.6+st,0.,1.));c*=.93+.1*noise(q.xy*40.);n=bump(n,-smoothstep(.05,.0,sm)*.0009);rough=.5;}
        else if(m==2){float y=vR.y,an=atan(vR.x,vR.z),g=fbm(vec2(vR.x*70.+fbm(vec2(y*5.,vR.z*30.))*1.6,y*2.4));c=mix(vec3(.36,.18,.07),vec3(.70,.45,.22),smoothstep(.25,.72,g));float tape=step(y,.26)*step(.022,y);c=mix(c,vec3(.02),tape);c=mix(c,uTeam,step(.52,y)*step(y,.54)+step(.36,y)*step(y,.366));c=mix(c,uGold,step(.543,y)*step(y,.548));rough=mix(.22,.85,tape);n=bump(n,tape*sin(y*900.+an)*.0004*far);}
        else if(m==3){vec3 q=normalize(vR);float sm=abs(q.y-.42*sin(2.*atan(q.z,q.x)));c=mix(vec3(.62,.80,.07),vec3(.9),smoothstep(.06,.03,sm));c*=.8+.3*noise(q.xy*90.+q.z*50.);rough=.95;}
        else if(m==4){vec3 on=abs(cross(dFdx(vR),dFdy(vR)));vec2 q=on.x>max(on.y,on.z)?vR.zy:on.y>on.z?vR.xz:vR.xy;float row=floor(q.y/.2),x=fract(q.x/.4+.5*mod(row,2.)),y=fract(q.y/.2);float mt=max(smoothstep(.022,.012,min(x,1.-x)),smoothstep(.04,.024,min(y,1.-y)));c=mix(c*(.93+.12*hash(vec2(row,floor(q.x/.4+.5*mod(row,2.))))),c*.72,mt);n=bump(n,(-mt*.004+noise(q*70.)*.0014)*far);rough=.9;ao=mix(.7,1.,smoothstep(0.,.5,vW.y));}
        else if(m==5){vec2 q=vR.xy/.045,f=fwidth(q),g=abs(fract(q)-.5),l=smoothstep(.5-.07-f,.5-.07+f*.3,g);al=max(l.x,l.y);al=mix(al,.30,smoothstep(.35,.9,max(f.x,f.y)));c=vec3(.03);rough=.9;}
        else if(m==6)c=uTeam;else if(m==7)c=uGold;
        else if(m==8){float s=sin(vR.x*900.)*sin(vR.y*900.);c*=.9+.12*s*far+.1*noise(vR.xy*60.);n=bump(n,(ridge2(vR))*0.+noise(vR.xy*28.)*.004*far);rough=.95;}
        else if(m==9){f0=.6;}
        else if(m==10){c*=.7+.5*fbm(vec2(vR.x*8.+vR.z*8.,vR.y*60.));}
        o=vec4(lit(c,n,e,vW,rough,f0,.1,ao,1.,vec3(0)),al);}`.replace('(ridge2(vR))*0.+', '')],
    world: [`layout(location=0) in vec2 aP;uniform mat4 uInv;out vec3 vF;void main(){gl_Position=vec4(aP,.999999,1.);vec4 a=uInv*vec4(aP,1.,1.);vF=a.xyz/a.w;}`, LIGHT + `
      in vec3 vF;out vec4 o;uniform vec3 uEye,uC,uTeam,uGold;uniform sampler2D uFloor,uDirtT;uniform vec4 uBox,uDirt[6],uChalk[6];uniform int uDirtN,uChalkN;uniform float uTile,uRim,uBlur,uAmbK,uDust,uHigh,uIn,uFar;uniform vec3 uInf;uniform vec4 uMark[8];uniform int uMarkN;uniform vec4 uMarkC[8];
      float grit(vec2 p){float g=1.;float fd=clamp(1.-max(fwidth(p.x),fwidth(p.y))*26.,0.,1.);float gr=noise(p*38.)*.5+noise(p*97.)*.3+noise(p*230.)*.2,gx=noise((p+vec2(.004,.003))*38.)*.5+noise((p+vec2(.004,.003))*97.)*.3+noise((p+vec2(.0025,.002))*230.)*.2;g*=1.+(gr-gx)*2.6*fd+(gr-.5)*.42*fd;vec2 pc=floor(p*42.),pf=fract(p*42.)-.5-(vec2(hash(pc),hash(pc+9.))-.5)*.6;float pb=step(.86,hash(pc+3.))*smoothstep(.24,.14,length(pf))*fd;g*=1.+pb*(.5*dot(normalize(pf+1e-4),-normalize(uSun.xz))*-1.+.12);return g*(.86+.28*fbm(p*1.7));}
      float seg(vec2 p,vec4 s){vec2 a=s.xy,b=s.zw-s.xy;return length(p-a-b*clamp(dot(p-a,b)/max(dot(b,b),1e-5),0.,1.));}
      vec3 soil(vec2 p,vec2 v,vec2 dx,vec2 dy){vec3 m=open_(textureLod(uDirtT,v,9.).rgb),g=open_(textureGrad(uDirtT,v,dx,dy).rgb);g=mix(m,g,.42)*vec3(1.03,.92,.80)*(.93+.14*fbm(p*.45));
        float R=length(p-vec2(3.,-22.)),A=atan(p.x-3.,p.y+22.),w=fwidth(R);float l=noise(vec2(R*21.,A*7.))*.6+noise(vec2(R*47.,A*13.))*.4;g*=1.+(l-.5)*.30*clamp(1.3-w*26.,0.,1.);float b=noise(vec2(R*2.1,A*3.))-.5;return g*(1.+b*.10);}
      void main(){vec3 d=normalize(vF-uEye);float t=1e5;bool floorHit=false;if(d.y<-1e-4){t=-uEye.y/d.y;floorHit=true;}
        if(uIn>.5){vec3 lo=vec3(uBox.x,0.,uBox.z),hi=vec3(uBox.y,uHigh,uBox.w),q=max((lo-uEye)/d,(hi-uEye)/d);float k=min(q.x,min(q.y,q.z));if(k<t-1e-3){t=k;floorHit=false;}}
        vec3 w=uEye+d*t,dir=uIn>.5||floorHit?normalize(w-uC):d;if(uIn<.5){float A=dot(d.xz,d.xz),B=dot(uEye.xz,d.xz),C=dot(uEye.xz,uEye.xz)-uFar*uFar,k=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-5);if(k<t){floorHit=false;t=k;w=uEye+d*k;dir=mix(normalize(w-uC),d,smoothstep(.30,.75,d.y));}}float dist=min(t,200.);
        vec3 col=sky(dir,floorHit?0.:uBlur);
        if(floorHit){vec2 p=w.xz;vec2 u=p/uTile;vec3 f=open_(textureGrad(uFloor,u,dFdx(vF.xz)*0.+vec2(fwidth(u.x)*.7,0.),vec2(0.,fwidth(u.y)*.7)).rgb);float r=max(length(p-uEye.xz)-4.,0.);if(uHigh>3.5){float fw=max(fwidth(p.x),fwidth(p.y));f*=.90+.20*fbm(p*2.3);f*=mix(1.,.45+1.10*(noise(p*mat2(.8,.6,-.6,.8)*vec2(230.,95.))*.6+noise(p*mat2(.6,-.8,.8,.6)*vec2(250.,80.)+9.)*.4),clamp(1.4-fw*190.,0.,1.));f*=mix(1.,.80+.40*noise(p*48.),clamp(1.4-fw*40.,0.,1.));}
          float near=smoothstep(uRim,uRim*.45,r);if(uIn<.5){float fr=smoothstep(1.,30.,r),fs=fwidth(p.x)/2.6;float st=smoothstep(-.12-fs*3.,.12+fs*3.,sin(p.x*3.14159/2.6+.4));f*=mix(vec3(1.),vec3(1.50,1.32,1.45),fr)*(.93+.14*st)*(.90+.20*fbm(p*.33));near=smoothstep(34.,16.,r);col*=mix(vec3(1.),vec3(.80,.86,.70),smoothstep(40.,24.,r));}col=mix(col,f,near);if(uInf.z>.5){float k=length(p-uInf.xy)-uInf.z+(fbm(p*1.1)-.45)*.5+(fbm(p*9.)-.45)*.12,a=smoothstep(.06,-.05,k);if(a>0.){vec2 v=p/8.;vec3 g=soil(p,v,vec2(fwidth(v.x)*.7,0.),vec2(0.,fwidth(v.y)*.7))*grit(p)*mix(.75,1.,smoothstep(0.,-.25,k));col=mix(col,g,a);}}
          if(uDirtN>0){float k=9.;for(int i=0;i<uDirtN;i++){vec4 s=uDirt[i];float q=s.w>-50.?seg(p,vec4(s.xy,s.z,s.w))-1.35:length(p-s.xy)-s.z;k=min(k,q);}k+=(fbm(p*3.1)-.45)*.22+(noise(p*31.)-.5)*.05;float a=smoothstep(.05,-.03,k);vec2 v=p/8.;vec3 g=soil(p,v,vec2(fwidth(v.x)*.7,0.),vec2(0.,fwidth(v.y)*.7))*(.90+.22*fbm(p*.7));g*=mix(.72,1.,smoothstep(-.0,-.12,k));g*=grit(p);col=mix(col,g,a);}
          for(int i=0;i<uChalkN;i++){float q=seg(p,uChalk[i])-.032;float a=smoothstep(.012,-.004,q+(noise(p*60.)-.5)*.012)*(.70+.3*noise(p*45.));col=mix(col,vec3(.86)*(uSunC*uSun.y+sh(vec3(0,1,0)))*.8,a);}
          float s=shadow(w,vec3(0,1,0));vec3 full=uSunC*uSun.y+sh(vec3(0,1,0));vec3 dark=sh(vec3(0,1,0));col*=mix(dark/max(full,vec3(1e-3)),vec3(1),s);
          float b=1.;for(int i=0;i<uBlobN;i++){vec2 k=p-uBlob[i].xy;float h=uBlob[i].z,z=uBlob[i].w;b*=1.-uAmbK*z*exp(-dot(k,k)/(.012+h*h*1.4+.03*z))/(1.+h*5.);}col*=b;
          for(int i=0;i<uMarkN;i++){vec4 m=uMark[i];vec2 k=p-m.xy;float q=abs(length(k)-m.z)-.022;if(m.w>0.)q=length(max(abs(mat2(cos(m.w),-sin(m.w),sin(m.w),cos(m.w))*k)-vec2(.05,m.z*.5-.05),0.))-.05;float a=smoothstep(.010,-.004,q)*uMarkC[i].a;col=mix(col,uMarkC[i].rgb,a);}
        } else if(uIn>.5){float b=1.;vec3 nn=vec3(0);for(int i=0;i<uBlobN;i++){vec3 k=w-vec3(uBlob[i].x,uBlob[i].z,uBlob[i].y);b*=1.-.35*uBlob[i].w*exp(-dot(k,k)*9.);}col*=b;}
        o=vec4(col,1.);}`],
    line: [`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;out vec3 vW,vN;void main(){vW=aP;vN=aN;gl_Position=uVP*vec4(aP,1.);}`, LIGHT + `in vec3 vW,vN;out vec4 o;uniform vec3 uEye,uCol;void main(){vec3 n=normalize(vN),e=normalize(uEye-vW);if(dot(n,e)<0.)n=-n;o=vec4(lit(uCol,n,e,vW,.55,.04,.2,1.,1.,uCol*.15),1.);}`],
    trail: [`layout(location=0) in vec4 aP;layout(location=1) in float aA;uniform mat4 uVP;out float vA,vS;void main(){vA=aA;vS=aP.w;gl_Position=uVP*vec4(aP.xyz,1.);}`, `in float vA,vS;out vec4 o;uniform vec3 uCol;void main(){float e=1.-vS*vS;float a=vA*e*.75;o=vec4(uCol*a,a);}`],
    down: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`, `in vec2 vP;out vec4 o;uniform sampler2D uT;uniform vec2 uPix;uniform float uCut;void main(){vec3 c=vec3(0);float w=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float k=(2.-abs(float(x)))*(2.-abs(float(y)));vec3 s=min(texture(uT,vP+vec2(x,y)*uPix).rgb,vec3(6.));if(uCut>0.){float b=max(s.r,max(s.g,s.b));s*=max(b-uCut,0.)/max(b,.001);}c+=s*k;w+=k;}o=vec4(c/w,1.);}`],
    shade: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`, `in vec2 vP;out vec4 o;uniform highp sampler2D uD;uniform mat4 uInv;uniform vec3 uEye;uniform float uScale,uAsp;
      vec3 at(vec2 p){float z=textureLod(uD,p,0.).r;vec4 q=uInv*vec4(p*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
      void main(){float z=textureLod(uD,vP,0.).r;if(z>.99999){o=vec4(1.);return;}vec3 p=at(vP);vec2 px=1./vec2(textureSize(uD,0));vec3 a=at(vP+vec2(px.x,0.))-p,a2=p-at(vP-vec2(px.x,0.)),b=at(vP+vec2(0.,px.y))-p,b2=p-at(vP-vec2(0.,px.y));if(dot(a2,a2)<dot(a,a))a=a2;if(dot(b2,b2)<dot(b,b))b=b2;vec3 n=normalize(cross(a,b));float D=distance(p,uEye);if(dot(n,uEye-p)<0.)n=-n;
        vec2 g=mod(gl_FragCoord.xy,4.);float r0=(g.x+g.y*4.)*.3927+mod(g.x*2.+g.y,4.)*.1,s=0.;float R=min(.17*uScale/D,.22);for(int i=0;i<14;i++){float k=(float(i)+.5+mod(g.x*3.+g.y*5.,4.)*.2)/14.8,t=k*15.7+r0;vec3 v=at(vP+vec2(cos(t)/uAsp,sin(t))*k*R)-p;float vv=dot(v,v);s+=max(dot(v,n)-.004-D*.0012,0.)/(vv+.0009)*max(1.-vv/.030,0.);}
        o=vec4(clamp(1.-s/14.*.105,.0,1.));}`],
    post: [`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`, `in vec2 vP;out vec4 o;uniform sampler2D uT,uA,uC,uO;uniform float uExp;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 p=vP-.5;vec2 q=1./vec2(textureSize(uO,0));float ao=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)ao+=texture(uO,vP+(vec2(x,y)-1.5)*q).r;ao/=16.;vec3 c=texture(uT,vP).rgb*mix(vec3(1.),vec3(ao)*mix(vec3(1.25,.95,.9),vec3(1.),ao),.9)+texture(uA,vP).rgb*.10+texture(uC,vP).rgb*.12;c*=uExp*(1.-dot(p,p)*.28);c=pow(aces(c),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.12);float n=fract(sin(dot(vP*vec2(931.,713.),vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.010,1.);}`]
  };
  function Stage(canvas, kit, keep) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!keep });
    if (!gl) throw new Error('nogl');
    var self = this, P = {}, cur, F = gl.FLOAT, dead = false; self.gl = gl;
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic'), hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    Object.keys(SHADERS).forEach(function (k) {
      var s = SHADERS[k], p = gl.createProgram(), a = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(function (t, i) { var h = gl.createShader(t); gl.shaderSource(h, V + s[i]); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); P[k] = { p: p, a: a, u: {} };
    });
    function use(k) { var q = P[k]; if (!q.ok) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + q.a.map(function (h) { return gl.getShaderInfoLog(h); }).join(' ') + gl.getProgramInfoLog(q.p)); q.ok = 1; } gl.useProgram(q.p); cur = q; }
    function U(n) { var u = cur.u; if (!(n in u)) u[n] = gl.getUniformLocation(cur.p, n); return u[n]; }
    function f1(n, a) { gl.uniform1f(U(n), a); } function i1(n, a) { gl.uniform1i(U(n), a); } function v3(n, a) { gl.uniform3f(U(n), a[0], a[1], a[2]); } function m4(n, a) { gl.uniformMatrix4fv(U(n), false, a); }
    function buf(d, t) { var b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
    function vao(f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }
    function at(i, n, t, st, off, norm) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, !!norm, st, off); }
    var body = vao(function () { buf(kit.verts); at(0, 4, gl.SHORT, 32, 0); at(1, 4, gl.SHORT, 32, 8); at(2, 4, gl.BYTE, 32, 16, true); at(3, 2, gl.SHORT, 32, 20); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 32, 24); at(5, 4, gl.UNSIGNED_BYTE, 32, 28, true); if (kit.hang) { buf(kit.hang); gl.enableVertexAttribArray(6); gl.vertexAttribIPointer(6, 4, gl.UNSIGNED_SHORT, 12, 0); at(7, 4, gl.UNSIGNED_BYTE, 12, 8, true); } buf(kit.tris, gl.ELEMENT_ARRAY_BUFFER); });
    var props = vao(function () { buf(kit.propV); at(0, 3, F, 24, 0); at(1, 4, gl.BYTE, 24, 12, true); at(2, 4, gl.UNSIGNED_BYTE, 24, 16, true); at(3, 4, gl.UNSIGNED_BYTE, 24, 20, true); buf(kit.propI, gl.ELEMENT_ARRAY_BUFFER); });
    var quad = vao(function () { buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); at(0, 2, F, 0, 0); });
    var LN = 24, LS = 8, lineD = new Float32Array((LN + 1) * LS * 6), lineB, lineV = vao(function () { lineB = buf(lineD); at(0, 3, F, 24, 0); at(1, 3, F, 24, 12); var ix = []; for (var i = 0; i < LN; i++) for (var j = 0; j < LS; j++) { var a = i * LS + j, b = i * LS + (j + 1) % LS; ix.push(a, b, a + LS, b, b + LS, a + LS); } buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); });
    var TN = 40, trD = new Float32Array(TN * 10), trB, trV = vao(function () { trB = buf(trD); at(0, 4, F, 20, 0); at(1, 1, F, 20, 16); });
    /* ---------- pictures ---------- */
    var T = {};
    self.picture = function (name, img, o) {
      o = o || {}; var t = T[name] || (T[name] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.flat || [128, 128, 128, 255]));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap === 2 ? gl.MIRRORED_REPEAT : o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrap === 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    };
    var folds = [];   /* each player's cloth: a small picture with where every cloth point went and which way it faces */
    function fold(j, d) { var t = folds[j], h = d.length / 1024; if (!t) { t = folds[j] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 256, h); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); }); } gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, h, gl.RGBA, gl.FLOAT, d); }
    function wear(m, j) { f1('uFolds', m.cloth ? 1 : 0); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, m.cloth ? folds[j] : T.none); i1('uFold', 5); }
    self.has = function (n) { return !!T[n]; };
    function bind(n, t, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t || T.none); gl.uniform1i(U(n), i); }
    self.picture('none', null, { flat: [0, 0, 0, 0] });
    /* ---------- shadow map and the frames we draw into ---------- */
    var SM = 2048, shT = gl.createTexture(), shF = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    var W = 0, H = 0, ms, full, dep, occ, small = [], fmt = hdr ? gl.RGBA16F : gl.RGBA8;
    function target(w, h) { var t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }
    function drop(t) { if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } }
    self.size = function (w, h) {
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === W && h === H) return; canvas.width = W = w; canvas.height = H = h; if (ms) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); drop(full); drop(dep); drop(occ); small.forEach(drop); }
      ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; var n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
      dep = { t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, dep.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, W, H); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); }); gl.bindFramebuffer(gl.FRAMEBUFFER, dep.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      occ = target(Math.max(2, W >> 1), Math.max(2, H >> 1)); full = target(W, H); small = [2, 8].map(function (k) { return target(Math.max(2, W >> k), Math.max(2, H >> k)); });
    };
    function invert(m) { var a = m, o = new Float32Array(16), b = [], i; b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4]; b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6]; b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12]; b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14]; var d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
      o[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d; o[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d; o[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d; o[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d; o[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d; o[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d; o[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d; o[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d; o[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d; o[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d; o[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d; o[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d; o[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d; o[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d; o[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d; o[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d; return o; }
    /* s: { set, men: [{ at, flip, parts, jersey, team, gold, skin, dark, hair, hide, away }], things: [{ at, mesh }], lines, trails, blobs, dirt, chalk, marks } ; o: what Blood wrote */
    self.frame = function (o, s) {
      if (dead || gl.isContextLost() || !W) return; var set = s.set, vp = o.subarray(0, 16), eye = o.subarray(16, 19), sun = o.subarray(20, 36);
      function light() { m4('uL', sun); f1('uTexel', 1 / SM); f1('uSoft', set.soft); v3('uSun', set.sun); v3('uSunC', set.sunC); gl.uniform3fv(U('uSH'), set.sh); f1('uSpan', set.span); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, shT); i1('uS', 7); bind('uPano', T['pano_' + set.id], 6); v3('uEye', eye); }
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      s.men.forEach(function (m, j) { if (m.cloth) fold(j, m.cloth); });
      use('shadow'); m4('uVP', sun); gl.bindVertexArray(body);
      s.men.forEach(function (m, j) { wear(m, j); f1('uFlip', m.flip); gl.uniform4fv(U('uB'), o.subarray(m.at, m.at + 648)); m.parts.forEach(function (p) { if (p.shade) gl.drawElements(gl.TRIANGLES, p.r[1], gl.UNSIGNED_SHORT, p.r[0] * 2); }); });
      use('propsh'); m4('uVP', sun); gl.bindVertexArray(props); s.things.forEach(function (t) { if (o[t.at] === 0 && o[t.at + 1] === 0 && o[t.at + 2] === 0 || t.mesh.flat || /net|lscreen/.test(t.n || '')) return; gl.uniform4fv(U('uB'), o.subarray(t.at, t.at + 12)); gl.drawElements(gl.TRIANGLES, t.mesh.r[1], gl.UNSIGNED_SHORT, t.mesh.r[0] * 2); });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      use('player'); light(); m4('uVP', vp); bind('uCloth', T.cloth, 3); bind('uBits', T.bits, 4); bind('uLogo', T.logo, 1); gl.bindVertexArray(body);
      s.men.forEach(function (m, j) { wear(m, j); bind('uJersey', T[m.jersey], 0); bind('uSkinT', m.dark ? T.skin2 : T.skin1, 2); f1('uFlip', m.flip); f1('uAway', m.away ? 1 : 0); f1('uHat', m.hat ? 1 : 0); f1('uPaint', m.cloth ? .12 : 1); v3('uSkin', m.skin); v3('uTeam', m.team); v3('uGold', m.gold); v3('uHair', m.hair); v3('uHide', m.hide); gl.uniform4fv(U('uB'), o.subarray(m.at, m.at + 648)); m.parts.forEach(function (p) { gl.drawElements(gl.TRIANGLES, p.r[1], gl.UNSIGNED_SHORT, p.r[0] * 2); }); });
      use('prop'); light(); m4('uVP', vp); v3('uTeam', s.team); v3('uGold', s.gold); gl.bindVertexArray(props);
      s.things.forEach(function (t) { if (o[t.at] === 0 && o[t.at + 1] === 0 && o[t.at + 2] === 0) return; gl.uniform4fv(U('uB'), o.subarray(t.at, t.at + 12)); var net = /net|lscreen/.test(t.n || ''); if (net) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawElements(gl.TRIANGLES, t.mesh.r[1], gl.UNSIGNED_SHORT, t.mesh.r[0] * 2); if (net) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); });
      if (s.lines.length) { use('line'); light(); m4('uVP', vp); gl.bindVertexArray(lineV); s.lines.forEach(rope); }
      use('world'); light(); m4('uInv', invert(vp)); v3('uC', set.from); v3('uTeam', s.team); v3('uGold', s.gold); bind('uFloor', T['floor_' + set.floor], 0); bind('uDirtT', T.floor_dirt, 1); gl.uniform4fv(U('uBox'), set.box); f1('uHigh', set.high || 0); f1('uIn', set.inside ? 1 : 0); f1('uTile', set.tile); v3('uInf', s.inf || [0, 0, 0]); f1('uFar', set.far || 33.6); f1('uRim', set.rim); f1('uBlur', set.blur); f1('uAmbK', set.amb);
      gl.uniform4fv(U('uBlob'), s.blobs); i1('uBlobN', s.blobs.length / 4); i1('uDirtN', s.dirt.length / 4); if (s.dirt.length) gl.uniform4fv(U('uDirt'), s.dirt); i1('uChalkN', s.chalk.length / 4); if (s.chalk.length) gl.uniform4fv(U('uChalk'), s.chalk); i1('uMarkN', s.marks.length / 4); if (s.marks.length) { gl.uniform4fv(U('uMark'), s.marks); gl.uniform4fv(U('uMarkC'), s.markC); }
      gl.depthMask(false); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (s.trails.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('trail'); m4('uVP', vp); gl.bindVertexArray(trV); s.trails.forEach(function (t) { trail(t, eye); }); gl.disable(gl.BLEND); }
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, full.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dep.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindVertexArray(quad); gl.bindFramebuffer(gl.FRAMEBUFFER, occ.f); gl.viewport(0, 0, occ.w, occ.h); use('shade'); bind('uD', dep.t, 0); m4('uInv', invert(vp)); v3('uEye', eye); f1('uAsp', W / H); f1('uScale', Math.hypot(vp[1], vp[5], vp[9]) / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      use('down'); var src = full; small.forEach(function (d, j) { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bind('uT', src.t, 0); gl.uniform2f(U('uPix'), 1.3 / src.w, 1.3 / src.h); f1('uCut', j ? 0 : .95); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = d; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); use('post'); bind('uT', full.t, 0); bind('uA', small[0].t, 1); bind('uC', small[1].t, 2); bind('uO', occ.t, 3); f1('uExp', set.exp); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    function rope(l) { // l: { pts: function(t)->[x,y,z], w, h, col }
      var i, j, k = 0, a = l.at(0), b, d = [0, 0, 1], u, v; for (i = 0; i <= LN; i++) { b = l.at(i / LN); var n = l.at(Math.min(1, i / LN + .02)), q = l.at(Math.max(0, i / LN - .02)); d = [n[0] - q[0], n[1] - q[1], n[2] - q[2]]; var m = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / m, d[1] / m, d[2] / m]; var up = l.up || (Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]); u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; m = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / m, u[1] / m, u[2] / m]; v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
        for (j = 0; j < LS; j++) { var c = Math.cos(j / LS * 6.2832), s = Math.sin(j / LS * 6.2832); lineD[k++] = b[0] + u[0] * c * l.w + v[0] * s * l.h; lineD[k++] = b[1] + u[1] * c * l.w + v[1] * s * l.h; lineD[k++] = b[2] + u[2] * c * l.w + v[2] * s * l.h; lineD[k++] = u[0] * c * l.h + v[0] * s * l.w; lineD[k++] = u[1] * c * l.h + v[1] * s * l.w; lineD[k++] = u[2] * c * l.h + v[2] * s * l.w; } }
      gl.bindBuffer(gl.ARRAY_BUFFER, lineB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineD); v3('uCol', l.col); gl.drawElements(gl.TRIANGLES, LN * LS * 6, gl.UNSIGNED_SHORT, 0);
    }
    function trail(t, eye) { var n = Math.min(TN, t.pts.length), k = 0, i; if (n < 3) return; for (i = 0; i < n; i++) { var a = t.pts[i], b = t.pts[Math.min(i + 1, n - 1)], c = t.pts[Math.max(i - 1, 0)], d = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], e = [eye[0] - a[0], eye[1] - a[1], eye[2] - a[2]], x = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], m = (t.w || .03) * (.25 + .75 * i / n) / (Math.hypot(x[0], x[1], x[2]) || 1); for (var g = -1; g < 2; g += 2) { trD[k++] = a[0] + x[0] * m * g; trD[k++] = a[1] + x[1] * m * g; trD[k++] = a[2] + x[2] * m * g; trD[k++] = g; trD[k++] = i / n; } }
      v3('uCol', t.col); gl.bindBuffer(gl.ARRAY_BUFFER, trB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, trD); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2); }
    self.end = function () { dead = true; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  }
  window.DrillStage = Stage;
})();
