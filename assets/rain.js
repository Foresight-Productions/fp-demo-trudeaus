/* Rain on lettering. Every drop is worked out from the clock, so nothing is stored and the whole storm can stop, slow down or run back. */
window.rain=(cv,keep)=>{const g=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:!!keep});if(!g)return null;
const H=`#version 300 es
precision highp float;precision highp int;uniform vec4 R;/* width, height, pixels per css pixel, tilt */uniform vec4 T;/* clock, how hard it rains, how wet, sky */uniform vec4 E;/* eave top, eave right end, lip height, letter size */
uint hh(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float h1(int a,int b){return float(hh(uint(a)*1973u+uint(b)*9277u+71u)>>8)/16777215.;}
`;
const sh=(t,s)=>{const h=g.createShader(t);g.shaderSource(h,H+s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h)||'shader');return h};
const mk=(v,f)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.bindAttribLocation(p,0,'a');g.bindAttribLocation(p,1,'d');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link '+g.getProgramInfoLog(p));return p};
let P;try{P={
/* storm, letters, the lip and the water that runs off its end */
scene:mk(`in vec2 a;out vec2 q;void main(){q=vec2(a.x*.5+.5,.5-a.y*.5)*R.xy;gl_Position=vec4(a,0.,1.);}`,`uniform sampler2D W,N;in vec2 q;out vec4 o;
float n(vec2 p){return texture(N,p/64.).r;}float n2(vec2 p){return texture(N,p/64.).g;}
float m(vec2 p,float l){return textureLod(W,p/R.xy,l).r;}
vec3 sky(float y){vec3 a=mix(vec3(.300,.345,.395),vec3(.66,.70,.735),T.w),b=mix(vec3(.052,.070,.094),vec3(.34,.385,.43),T.w);return mix(a,b,smoothstep(0.,1.,y));}
void main(){float px=R.z,wet=T.z;vec2 p=q/px;float y=q.y/R.y;
 float big=n(vec2(p.x*.80+p.y*.60,p.y*.80-p.x*.60)*.0062+3.)*.62+n2(vec2(p.x*.42-p.y*.91,p.y*.42+p.x*.91)*.0125)*.38;
 vec3 c=sky(clamp(y*1.25+(big-.5)*.5,0.,1.));
 float fall=n2(vec2(p.x*.9-p.y*R.w*.9,p.y*.030-T.x*9.))*n(vec2(p.x*.35-p.y*R.w*.35,p.y*.018-T.x*5.));c+=vec3(.105,.115,.125)*smoothstep(.16,.62,fall)*T.y*(1.-.4*T.w);
 float M=m(q,0.);
 /* the letters: pale painted metal, a rounded edge, wet */
 if(M>.004){vec3 face=vec3(.862,.884,.898);
  /* water sliding down flat paint: thin clear threads, nothing raised */
  float a0=n(vec2(p.x*.34,p.y*.014-T.x*1.1)),a1=n2(vec2(p.x*.21+9.,p.y*.02-T.x*1.7)),th0=smoothstep(.60,.72,a0)*smoothstep(.42,.60,a1)*wet;
  face=mix(face,vec3(.985),th0*.6);face*=1.-.07*smoothstep(.56,.62,a0)*(1.-smoothstep(.62,.70,a0))*wet;
  c=mix(c,face,smoothstep(.35,.65,M));}
 /* a skin of water standing on every top edge, dragged along to the right */
 float th=(1.2+2.6*n(vec2(p.x*.42-T.x*13.,p.y*.02))+1.8*n2(vec2(p.x*1.7-T.x*26.,2.)))*wet*px;
 float below=max(m(q+vec2(0.,th),0.),step(E.x,q.y+th)*step(q.x,E.y)),film=below*(1.-smoothstep(.3,.7,M))*step(q.y,E.x);
 if(film>.01){float r=n(vec2(p.x*1.3-T.x*20.,8.));c=mix(c,mix(vec3(.62,.70,.76),vec3(1.),smoothstep(.45,.75,r)),film*.92);}
 /* the lip */
 if(q.y>=E.x&&q.x<=E.y){float v=(q.y-E.x)/E.z;if(v<1.){vec3 red=vec3(.545,.105,.085);c=red;}else c=vec3(.945,.905,.845);}
 /* over the end */
 float sx=(q.x-E.y)/px,sy=(q.y-E.x)/px;if(sx>-1.&&sy>-3.&&wet>.02){float g0=max(sy,0.),vel=sqrt(g0+6.),wd=(5.+13.*wet)*(1.-.35*smoothstep(0.,260.,g0)),bow=6.*(1.-exp(-g0/26.))*wet;
  float cx=bow+wd*.42+(n(vec2(1.,vel*.55-T.x*4.))-.5)*7.;float s1=n(vec2(sx*.75+4.,vel*1.5-T.x*13.)),s2=n2(vec2(sx*2.1,vel*2.6-T.x*21.)),br=smoothstep(120.,520.,g0);
  float d=abs(sx-cx)/(wd*.5),w0=smoothstep(1.,.72,d+(s1-.5)*(.5+.9*br)),hole=smoothstep(.36+.16*br,.30+.12*br,s2)*(.35+.65*br);w0*=(1.-hole)*smoothstep(.04,.3,wet);
  vec3 wc=mix(vec3(.17,.215,.255),vec3(.93,.965,.98),smoothstep(.40,.74,s1*.55+s2*.45+.10*(1.-d)));c=mix(c,wc,clamp(w0,0.,1.)*.93);}
 o=vec4(c+(h1(int(q.x),int(q.y))-.5)*.010,1.);}`),
/* streaks, near and far */
fall:mk(`in vec2 a;uniform sampler2D O;uniform vec4 Q;/* count, 0 far 1 near, first id, shutter */out vec3 v;out vec2 s;
void main(){int i=gl_InstanceID+int(Q.z);float nr=Q.y,px=R.z,dep=nr>.5?mix(.75,1.15,h1(i,1)):mix(.25,.6,h1(i,1)),per=nr>.5?mix(.8,1.5,h1(i,2)):mix(.5,1.,h1(i,2)),ph=T.x/per+h1(i,3),k=floor(ph),f=ph-k;int c=int(k);
 float x=h1(i,c+11)*(R.x*1.25)-R.x*.02,top=-90.*px,sp=mix(1500.,2100.,h1(i,4))*dep*px,y=top+f*per*sp*.72,len=mix(30.,96.,h1(i,5)*h1(i,5))*dep*px*mix(.16,1.,Q.w);
 vec2 oc=nr>.5?texelFetch(O,ivec2(clamp(int((x)/(R.x*1.25)*1024.),0,1023),0),0).rg:vec2(E.x,0.);float stop=nr>.5?oc.x:(x-E.x*R.w<E.y?E.x:R.y+200.);
 float y0=min(y-len,stop),y1=min(y,stop);float on=step(h1(i,6),T.y)*step(.5,y1-y0);
 float w=(nr>.5?1.15:.8)*mix(1.5,1.,Q.w)*px*mix(.8,1.35,h1(i,7));vec2 p=vec2(x-mix(y0,y1,a.y*.5+.5)*R.w+a.x*w,mix(y0,y1,a.y*.5+.5));s=vec2(a.x,a.y*.5+.5);v=vec3(dep,nr,0.);gl_Position=on<.5?vec4(2.,2.,0.,1.):vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);}`,`uniform sampler2D W;in vec3 v;in vec2 s;out vec4 o;void main(){float e=(1.-s.x*s.x)*smoothstep(0.,.55,s.y)*smoothstep(1.,.96,s.y);vec2 q=gl_FragCoord.xy/R.xy;if(v.y<.5)e*=1.-smoothstep(.2,.6,textureLod(W,vec2(q.x,1.-q.y),0.).r);float a=e*mix(.20,.62,v.y)*v.x;o=vec4(vec3(.86,.915,.95)*a,a);}`),
/* where it lands: a small crown of spray */
spray:mk(`in vec2 a;uniform sampler2D O;out vec3 v;
void main(){int j=gl_InstanceID%9,i=gl_InstanceID/9;float px=R.z,dep=mix(.75,1.15,h1(i,1)),per=mix(.8,1.5,h1(i,2)),ph=T.x/per+h1(i,3),sp=mix(1500.,2100.,h1(i,4))*dep*px,top=-90.*px;
 float k=floor(ph);int c=int(k);float x=h1(i,c+11)*(R.x*1.25)-R.x*.02;float st=texelFetch(O,ivec2(clamp(int((x)/(R.x*1.25)*1024.),0,1023),0),0).r;
 float th=(st-top)/(sp*.72),t=(ph-k)*per-th;
 if(t<0.||st>R.y){k-=1.;c=int(k);x=h1(i,c+11)*(R.x*1.25)-R.x*.02;st=texelFetch(O,ivec2(clamp(int((x)/(R.x*1.25)*1024.),0,1023),0),0).r;th=(st-top)/(sp*.72);t=(ph-k)*per-th;}
 int z=i*31+c*7;float an=(h1(z,j)-.5)*2.5,ve=mix(40.,155.,h1(z,j+20))*mix(.75,1.25,dep)*(j<3?.55:1.);vec2 d=vec2(sin(an)+.16,-cos(an)*1.05)*ve*px;float G=620.*px,life=mix(.16,.46,h1(z,j+40));
 vec2 p=vec2(x-st*R.w,st-1.5*px)+d*t+vec2(0.,.5*G*t*t),vv=d+vec2(0.,G*t);float on=step(h1(i,6),T.y)*step(0.,t)*step(t,life)*step(st,R.y)*step(0.,1.-smoothstep(E.x-px,E.x+px,p.y)*step(p.x,E.y)-.5);
 float r=px*mix(.7,1.9,h1(z,j+60)*h1(z,j+61))*(1.-.45*t/life);vec2 u=normalize(vv),w=vec2(-u.y,u.x);p+=u*a.y*(r+length(vv)*.0075)+w*a.x*r;
 v=vec3(a,1.-t/life*.55);gl_Position=on<.5?vec4(2.,2.,0.,1.):vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);}`,`in vec3 v;out vec4 o;void main(){float d=dot(v.xy,v.xy);float a=smoothstep(1.,.45,d)*v.z*.92;vec3 c=mix(vec3(.60,.69,.76),vec3(1.),smoothstep(.9,.0,length(v.xy-vec2(-.2,-.3))));o=vec4(c*a,a);}`),
/* drops that gather under a letter, let go, and land on the next thing down */
hang:mk(`in vec2 a;in vec4 d;out vec3 v;
void main(){float px=R.z,per=mix(1.5,4.4,d.w),ph=T.x/per+d.w*7.3,f=fract(ph),grow=.62,mx=px*mix(2.1,4.2,fract(d.w*13.7)),r=mx*smoothstep(0.,grow,f)*(.35+.65*T.z),t=max(0.,f-grow)*per,y=d.y+r*.75+.5*1500.*px*t*t;float on=step(y+r,d.z)*step(.04,T.z)*step(d.w,.25+.75*T.z);
 float st=1.+min(1.6,t*3.6)+.30*step(f,grow)*f;vec2 p=vec2(d.x,y)+a*vec2(r/sqrt(st),r*st);v=vec3(a,1.);gl_Position=on<.5?vec4(2.,2.,0.,1.):vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);}`,`in vec3 v;out vec4 o;void main(){float d=length(v.xy);float a=smoothstep(1.,.80,d);vec3 c=mix(vec3(.20,.255,.30),vec3(.94,.97,.985),smoothstep(-.45,.75,v.y));c+=smoothstep(.34,.1,length(v.xy-vec2(-.32,-.36)))*.8;c=mix(c,vec3(.10,.14,.18),smoothstep(.72,1.,d)*.45);o=vec4(min(c,1.)*a,a);}`)}}catch(x){console.info('still rain',x.message);return null}
const buf=(l,n,d)=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,n,g.FLOAT,false,0,0);return b};
const tri=g.createVertexArray(),qd=g.createVertexArray();g.bindVertexArray(tri);buf(0,2,new Float32Array([-1,-1,3,-1,-1,3]));g.bindVertexArray(qd);buf(0,2,new Float32Array([-1,-1,1,-1,-1,1,1,1]));const db=buf(1,4,new Float32Array(4));g.vertexAttribDivisor(1,1);
const tex=(u,w,f)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t);for(const [k,v] of [[g.TEXTURE_WRAP_S,w],[g.TEXTURE_WRAP_T,w],[g.TEXTURE_MAG_FILTER,f?g.NEAREST:g.LINEAR],[g.TEXTURE_MIN_FILTER,f?g.NEAREST:g.LINEAR_MIPMAP_LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v)};
{const S=256,L=64,sd={v:23},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,A=[0,1].map(()=>Float32Array.from({length:L*L},r)),d=new Uint8Array(S*S*4),f=t=>t*t*t*(t*(t*6-15)+10);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const X=x/4,Y=y/4,i=X|0,j=Y|0,u=f(X-i),v=f(Y-j);A.forEach((a,c)=>{const q=(p,s)=>a[(s%L)*L+p%L];d[(y*S+x)*4+c]=255*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v)})}
tex(0,g.REPEAT);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,S,S,0,g.RGBA,g.UNSIGNED_BYTE,d);g.generateMipmap(g.TEXTURE_2D)}
tex(1,g.CLAMP_TO_EDGE);tex(2,g.CLAMP_TO_EDGE,1);
const loc={};for(const k in P){g.useProgram(P[k]);const U=n=>g.getUniformLocation(P[k],n);g.uniform1i(U('N'),0);g.uniform1i(U('W'),1);g.uniform1i(U('O'),2);loc[k]={R:U('R'),T:U('T'),E:U('E'),Q:U('Q')}}
let nh=0,near=0,far=0,E=[0,0,1,1],tilt=.075;
return{size(w,h,d,eave,right,lip,letter,paint){cv.width=Math.round(w*d);cv.height=Math.round(h*d);const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.scale(d,d);paint(x);
 g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
 const W=c.width,HH=c.height,D=x.getImageData(0,0,W,HH).data,at=(X,Y)=>X>=0&&X<W&&Y>=0&&Y<HH&&D[(Y*W+X)*4]>120;E=[eave*d,right*d,lip*d,letter*d];
 /* the first thing each falling line of rain meets */
 const O=new Float32Array(1024*4);for(let i=0;i<1024;i++){const X=(i+.5)/1024*W*1.25;let y=0;for(;y<HH;y++){const sx=Math.round(X-y*tilt);if(at(sx,y)||y>=E[0]&&sx<=E[1])break}O[i*4]=y>=HH?HH+400:y}
 g.activeTexture(g.TEXTURE2);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,1024,1,0,g.RGBA,g.FLOAT,O);
 /* undersides */
 const L=[];let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let X=4*d;X<W;X+=(5+r()*17)*d){const c0=X|0;for(let y=1;y<E[0]-2;y++)if(at(c0,y-1)&&!at(c0,y)){let z=y+1;while(z<E[0]&&!at(c0,z))z++;if(z-y>9*d&&r()<.62&&Math.abs((at(c0-3,y-2)?0:9)+(at(c0+3,y-2)?0:9))<9)L.push(X,y,z,r())}}
 nh=L.length/4;g.bindBuffer(g.ARRAY_BUFFER,db);g.bufferData(g.ARRAY_BUFFER,new Float32Array(L),g.STATIC_DRAW);near=Math.round(Math.min(420,w*.20+80));far=Math.round(Math.min(900,w*.45+120));g.viewport(0,0,cv.width,cv.height)},
draw(t,hard,wet,clear,sp=1){clear*=.36;const S=(k,q)=>{g.useProgram(P[k]);const l=loc[k];g.uniform4f(l.R,cv.width,cv.height,cv.width/cv.clientWidth||1,tilt);g.uniform4f(l.T,t,hard,wet,clear);g.uniform4f(l.E,...E);q&&g.uniform4f(l.Q,...q)};
 g.disable(g.BLEND);g.bindVertexArray(tri);S('scene');g.drawArrays(g.TRIANGLES,0,3);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(qd);const I=n=>g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n);
 if(hard>.01){S('fall',[far,0,5000,sp]);I(far);S('fall',[near,1,0,sp]);I(near);S('spray');I(near*9)}if(nh&&wet>.04){S('hang');I(nh)}}}};
