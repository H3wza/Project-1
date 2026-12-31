// The three small programs that run on the graphics card: the light behind everything, the glass bubbles, and the liquid glass of the panels.

const NOISE = /* glsl */ `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;

export const FULL = /* glsl */ `varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/** A matt wall of wide, slanted planes with round hollows in it. `plain` turns it into one soft light for the intro. */
export const BACK = /* glsl */ `
uniform vec3 ground,glow,warm,act; uniform float t,aspect,dark,plain; varying vec2 u; ${NOISE}
float fold(vec2 p,vec2 n,float o){float d=dot(p,n)-o; return smoothstep(-.004,.004,d)*exp(-max(d,0.)*3.4);}
float hollow(vec2 p,vec2 c,vec2 r,float a){vec2 q=p-c; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float in_=smoothstep(1.015,.985,length(q/r)); return in_*smoothstep(.5,1.12,length((q-vec2(-.16,-.34)*r)/r));}
void main(){
  vec2 p=(u-.5)*vec2(aspect,1.); float air=noise(vec3(p*.9,t*.04));
  vec3 c=mix(ground,glow,clamp(.42+.5*air+.35*p.y,0.,1.));
  vec2 n=normalize(vec2(.545,-.839)); float s=.5*fold(p,n,.13+.01*sin(t*.1))+.42*fold(p,n,.4)+.3*fold(p,normalize(vec2(-.35,-.94)),.33);
  s=max(s,.92*hollow(p,vec2(.045*aspect,.2),vec2(.17,.105),-.25)); s=max(s,.6*hollow(p,vec2(.12*aspect,-.5),vec2(.3,.26),.4));
  s=max(s,.72*smoothstep(.17,.03,length((p-vec2(.4*aspect,-.13))*vec2(.8,1.1))));
  vec3 rich=c*(1.-mix(.42,.72,dark)*s); rich=mix(rich,warm,.5*smoothstep(.55,0.,length((p-vec2(.36*aspect,-.42))*vec2(.75,1.))));
  vec3 calm=mix(glow,ground,smoothstep(0.,1.05,length(p*vec2(.62,1.)-vec2(0.,.1)))); calm=mix(calm,warm,.5*smoothstep(-.2,.9,p.x/aspect+.3*air+.2-p.y*.5));
  gl_FragColor=vec4(mix(rich,calm,plain),1.);
}`;

/** Copies one picture onto another. */
export const COPY = /* glsl */ `uniform sampler2D from; varying vec2 u; void main(){gl_FragColor=texture2D(from,u);}`;

/** A bubble that breathes. \`wob\` is how much, and \`pull\` leans it the way it is moving. */
export const ORB_V = /* glsl */ `
uniform float t,seed,wob,far; uniform vec3 pull; varying vec3 n,v; varying vec4 clip; ${NOISE}
float bump(vec3 d){return wob*(noise(d*1.25+vec3(0.,t*.35,seed))+.35*noise(d*2.6+vec3(seed,0.,t*.5)));}
vec3 put(vec3 d0){vec3 ax=vec3(.915,.39,.1); float q=dot(d0,ax); vec3 d=ax*q*(1.+far*1.05)+(d0-ax*q)*(1.-far*.42*(1.-.75*q*q)); d.y+=far*.16*sin(q*3.); float s=dot(d,normalize(pull+vec3(1e-4)))*length(pull); return d*(1.+bump(d0))+pull*(.5*s*s-.12);}
void main(){
  vec3 d=normalize(position), a=normalize(abs(d.y)<.95?cross(d,vec3(0,1,0)):cross(d,vec3(1,0,0))), b=cross(d,a); float e=.03;
  vec3 p=put(d), q=normalize(cross(put(normalize(d+a*e))-p,put(normalize(d+b*e))-p)); if(dot(q,d)<0.)q=-q;
  vec4 m=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*q); v=normalize(-m.xyz); clip=projectionMatrix*m; gl_Position=clip;
}`;
export const ORB_F = /* glsl */ `
uniform sampler2D from; uniform vec3 glow,warm,act; uniform float dark,fade,clear; uniform vec2 size; uniform float r; varying vec3 n,v; varying vec4 clip;
float box(vec3 d,vec3 at,vec3 right,vec3 up,vec2 half_,float soft){float k=dot(d,at);vec2 q=abs(vec2(dot(d,right),dot(d,up))/max(k,1e-3))-half_;return k<0.?0.:smoothstep(soft,-soft,max(q.x,q.y));}
void main(){
  vec3 N=normalize(n),V=normalize(v); float c=clamp(dot(N,V),0.,1.),f=1.-c; vec2 uv=clip.xy/clip.w*.5+.5;
  // Light bends more and more towards the edge, and each colour a little differently.
  float lens=.16*pow(f,1.4)+.62*pow(f,5.); vec2 off=-N.xy*lens*r/size; 
  vec3 back=vec3(texture2D(from,uv+off*.93).r,texture2D(from,uv+off).g,texture2D(from,uv+off*1.08).b);
  vec3 R=reflect(-V,N);
  float win=box(R,normalize(vec3(-.6,.74,.18)),normalize(vec3(.78,.63,0.)),normalize(vec3(-.11,.14,-.98)),vec2(.44,.24),.09), strip=box(R,normalize(vec3(.93,-.2,.2)),normalize(vec3(-.21,0.,.98)),vec3(0.,1.,0.),vec2(.07,.55),.07);
  float sky=smoothstep(-.6,1.,R.y), rim=pow(f,3.2);
  vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.25+N.y*.18));
  vec3 lit=mix(warm,glow,sky)*mix(1.,1.5,dark);
  vec3 col=back*mix(vec3(1.),mix(vec3(1.),act,.22),rim*(1.-dark));
  col=mix(col,lit,rim*mix(.5,.4,dark)); float ring=smoothstep(.62,.8,f)*smoothstep(1.,.86,f)*(.72+.28*sin(atan(N.y,N.x)*2.+1.2)); col*=1.-ring*mix(.5,.86,dark); col+=film*pow(f,2.2)*(1.-pow(f,7.))*mix(.09,.13,dark);
  col*=1.-mix(.34,.0,dark)*smoothstep(.72,.98,f)*(.55-.45*N.y);
  col+=vec3(1.)*(win*mix(.8,.5,dark)+strip*mix(.4,.22,dark))*(1.-.55*c*clear);
  col=mix(col,col*mix(vec3(1.),act*1.6+.25,.5)+act*.05,smoothstep(.25,1.,f)*(1.-dark)*.55); col+=act*pow(f,2.)*.16*dark; col+=mix(glow,act,.35)*pow(max(dot(N,normalize(vec3(.35,-.8,.35))),0.),6.)*mix(.1,.3,dark);
  gl_FragColor=vec4(col,fade*smoothstep(0.,sqrt(3.4/max(r,4.)),c)); // a soft edge, about one and a half pixels wide
}`;

/** The long band behind the objects: eight points that it runs through, in pixels from the middle of the screen. */
export const RIBBON_V = /* glsl */ `
uniform vec2 pts[8]; uniform float wide,t,shade; varying vec2 k,way;
vec2 cat(vec2 a,vec2 b,vec2 c,vec2 d,float x){return .5*(2.*b+(c-a)*x+(2.*a-5.*b+4.*c-d)*x*x+(3.*b-a-3.*c+d)*x*x*x);}
vec2 mid(float a){float s=clamp(a,0.,.9999)*5.; int i=int(floor(s)); vec2 q=vec2(0.); for(int j=0;j<5;j++)if(j==i)q=cat(pts[j],pts[j+1],pts[j+2],pts[j+3],s-float(j)); return q+vec2(0.,sin(a*6.+t*.35)*wide*.12);}
void main(){vec2 c=mid(uv.x),d=normalize(mid(uv.x+.004)-mid(uv.x-.004)); way=vec2(-d.y,d.x); k=uv; float w=wide*(1.+.16*sin(uv.x*8.+t*.2))*(1.+shade*.35); vec2 p=c+way*(uv.y-.5)*2.*w+shade*vec2(.12,-.42)*wide; gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.);}`;
export const RIBBON_F = /* glsl */ `
uniform vec3 warm,act,glow; uniform float dark,shade,rope,see,t; varying vec2 k,way;
void main(){
  if(shade>.5){float a=smoothstep(0.,.35,k.y)*smoothstep(1.,.65,k.y); gl_FragColor=vec4(0.,.02,.015,a*mix(.24,.5,dark)*see); return;}
  // A raised lip along the upper edge, and a gentle hollow below it.
  float v=k.y, lip=smoothstep(.80,.84,v)*(1.-smoothstep(.955,1.,v)), tilt=(v-.42)*.9; tilt+=2.2*(smoothstep(.955,1.,v)-(smoothstep(.79,.82,v)-smoothstep(.82,.86,v)));
  vec3 L=normalize(vec3(-.45,.75,.62));
  vec3 n=normalize(vec3(way*tilt,1.)); float lit=max(dot(n,L),0.);
  vec3 lime=mix(warm,act*vec3(1.,1.,.4),.34*smoothstep(.45,1.,k.x)); vec3 c=lime*(.34+.8*lit)+.05*lip; c*=1.-.32*smoothstep(.2,0.,v); c*=.86+.2*sin(k.x*9.+1.);
  // The same band as a rope of soft threads.
  float s=v*46.+1.4*sin(k.x*13.+v*3.); vec2 w=way*cos(s)*.9*sign(sin(s)+2.); vec3 m=normalize(vec3(way*(v-.5)*2.6+w,1.)); vec3 r=vec3(.86,.85,.86)*(.24+.82*max(dot(m,L),0.))*(.45+.55*abs(sin(s*.5))); r+=vec3(1.6,.5,.08)*exp(-(1.-k.x)*22.);
  c=mix(c,r,rope); float a=smoothstep(0.,.012,v)*smoothstep(1.,.988,v); gl_FragColor=vec4(c,a*see);
}`;

export const PANELS = 16, DROPS = 18;
/** Everything put together. Each panel of the page is a slab of liquid glass that bends and frosts what is behind it, and the small drops melt into it when they touch. */
export const LENS = /* glsl */ `
uniform sampler2D from; uniform vec4 rect[${PANELS}]; uniform vec4 kind[${PANELS}]; uniform vec4 drop[${DROPS}]; uniform int panels,drops; uniform vec2 size; uniform vec3 paper,glow,act; uniform float dark,ratio; varying vec2 u;
float pure=0.;
float slab(vec2 p,vec4 q,float r){vec2 d=abs(p-q.xy)-q.zw+r;return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
float melt(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float solidAt(vec2 p,out float veil){float d=1e4;veil=0.;pure=0.;for(int i=0;i<${PANELS};i++){if(i>=panels)break;float e=slab(p,rect[i],kind[i].x);if(e<d){d=e;veil=kind[i].y;pure=kind[i].z;}}return d;}
float every(vec2 p,out float s,out float veil){s=solidAt(p,veil);float d=1e4;for(int i=0;i<${DROPS};i++){if(i>=drops)break;d=melt(d,length(p-drop[i].xy)-drop[i].z,16.);}return melt(s,d,26.);}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
vec3 frost(vec2 uv,float lod){vec2 s=exp2(lod)*.62/(size*ratio);vec3 c=textureLod(from,uv,lod).rgb*2.;c+=textureLod(from,uv+s*vec2(1.,.4),lod).rgb+textureLod(from,uv+s*vec2(-.4,1.),lod).rgb+textureLod(from,uv+s*vec2(-1.,-.4),lod).rgb+textureLod(from,uv+s*vec2(.4,-1.),lod).rgb;return c/6.;}
void main(){
  vec2 p=vec2(u.x,1.-u.y)*size; float s,veil,x,y; float d=every(p,s,veil),open=pure; vec3 c;
  float shade=0.; { float q; float e=solidAt(p-vec2(0.,14.),q); shade=exp(-max(e,0.)/22.)*.5*q; }
  if(d>1.){c=texture2D(from,u).rgb*(1.-shade*mix(.16,.5,dark));}
  else{
    vec2 g=vec2(0.); float edge=24.;
    if(d>-edge){g=vec2(every(p+vec2(1.,0.),x,y),every(p+vec2(0.,1.),x,y))-d;g/=max(length(g),1e-3);}
    float k=clamp(-d/edge,0.,1.), slope=(1.-k)*(1.-k), deep=smoothstep(6.,-14.,s)*veil;
    vec2 off=-g*slope*mix(22.,7.,open)/size*vec2(1.,-1.), uv=u+off; float lod=mix(.6,mix(4.6,5.3,open),deep)*mix(.55,1.,k)+log2(max(ratio,.5));
    c=vec3(frost(uv+off*.10,lod).r,frost(uv,lod).g,frost(uv-off*.10,lod).b);
    c=mix(c,paper,deep*mix(mix(.66,.7,dark),mix(.3,.12,dark),open)); c=mix(c,c*1.06+.02*glow,1.-deep);
    float L=dot(g,normalize(vec2(-.5,-.86))), line=exp(-abs(d+1.1)/1.15);
    float hi=pow(max(L,0.),1.6)+.42*pow(max(-L,0.),2.4);
    c+=vec3(1.)*(line*(.05+hi*mix(.6,.2,dark))+slope*slope*(.03+.12*hi)*.4);
    c-=mix(.1,.0,dark)*exp(-abs(d+4.5)/2.8)*max(-L,0.);
    c=mix(texture2D(from,u).rgb*(1.-shade*mix(.16,.5,dark)),c,smoothstep(1.,-.4,d));
  }
  c=mix(c,1.-exp(-(c-.8)*5.)*.2,step(.8,c)); // very bright light rolls off softly
  c=pow(max(c,0.),vec3(1./2.2)); c+=grain(p+fract(u*91.7))*.011; gl_FragColor=vec4(c,1.);
}`;
