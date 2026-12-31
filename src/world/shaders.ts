// The three small programs that run on the graphics card: the light behind everything, the glass bubbles, and the liquid glass of the panels.

const NOISE = /* glsl */ `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;

export const FULL = /* glsl */ `varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/** Slow, wide light on a studio wall. */
export const BACK = /* glsl */ `
uniform vec3 ground,glow,warm,act; uniform float t,aspect,dark; varying vec2 u; ${NOISE}
void main(){
  vec2 p=(u-.5)*vec2(aspect,1.);
  vec2 w=p+.22*vec2(noise(vec3(p*1.3,t*.05)),noise(vec3(p*1.3+7.,t*.05)));
  float a=smoothstep(1.05,0.,length((w-vec2(-.34*aspect,.36))*vec2(.8,1.))), b=smoothstep(.95,0.,length((w-vec2(.36*aspect,-.3))*vec2(.75,1.)));
  float fold=noise(vec3(w*vec2(1.1,2.1)+3.,t*.04)); fold=smoothstep(-.1,.55,fold);
  vec3 c=mix(ground,warm,b*.85); c=mix(c,glow,a*.9); c=mix(c,mix(glow,warm,.35),fold*.38);
  float silk=noise(vec3(w*vec2(.7,1.5)+11.,t*.03)+.6*noise(vec3(w*1.1,t*.05))); silk=smoothstep(.02,.34,silk)*smoothstep(.62,.3,silk);
  c=mix(c,mix(act,warm,.35),silk*mix(.13,.3,dark)*smoothstep(-.55,.35,w.x/aspect));
  c*=1.-.1*(1.+dark)*dot(p,p)/(aspect*.6);
  gl_FragColor=vec4(c,1.);
}`;

/** Copies one picture onto another. */
export const COPY = /* glsl */ `uniform sampler2D from; varying vec2 u; void main(){gl_FragColor=texture2D(from,u);}`;

/** A bubble that breathes. \`wob\` is how much, and \`pull\` leans it the way it is moving. */
export const ORB_V = /* glsl */ `
uniform float t,seed,wob; uniform vec3 pull; varying vec3 n,v; varying vec4 clip; ${NOISE}
float bump(vec3 d){return wob*(noise(d*1.25+vec3(0.,t*.35,seed))+.35*noise(d*2.6+vec3(seed,0.,t*.5)));}
vec3 put(vec3 d){float s=dot(d,normalize(pull+vec3(1e-4)))*length(pull); return d*(1.+bump(d))+pull*(.5*s*s-.12);}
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
  col=mix(col,lit,rim*mix(.5,.62,dark)); col+=film*pow(f,2.2)*(1.-pow(f,7.))*mix(.09,.13,dark);
  col*=1.-mix(.34,.0,dark)*smoothstep(.72,.98,f)*(.55-.45*N.y);
  col+=vec3(1.)*(win*mix(.8,.5,dark)+strip*mix(.4,.22,dark))*(1.-.55*c*clear);
  col=mix(col,col*mix(vec3(1.),act*1.6+.25,.5)+act*.05,smoothstep(.25,1.,f)*(1.-dark)*.55); col+=act*pow(f,2.)*.16*dark; col+=mix(glow,act,.35)*pow(max(dot(N,normalize(vec3(.35,-.8,.35))),0.),6.)*mix(.1,.3,dark);
  gl_FragColor=vec4(col,fade*smoothstep(0.,sqrt(3.4/max(r,4.)),c)); // a soft edge, about one and a half pixels wide
}`;

/** The long glass ribbon that flows through the window. `u` runs along it and `v` round it. */
export const RIBBON_V = /* glsl */ `
uniform float t,phase; uniform vec3 lie; uniform vec2 size; varying vec3 n,v; varying vec4 clip; varying vec2 k;
vec3 mid(float a){float f=phase+a*4.6; return vec3((a-.5)*1.9*size.x*max(1.,.9*size.y/size.x),size.y*(lie.x+lie.y*sin(f+.32*sin(t*.16))-(a-.5)*lie.z+.05*sin(f*2.3-.6*sin(t*.13))),-330.+150.*sin(f*1.4+t*.13));}
vec3 put(vec2 q){float a=q.x,e=.004; vec3 c=mid(a),d=normalize(mid(a+e)-c),s=normalize(cross(d,vec3(0.,0.,1.))),b=cross(s,d); float tw=a*5.2+.5*sin(t*.12)+phase*1.3,r=q.y*6.28318; float w=min(size.y*.23,size.x*.42)*(.72+.34*sin(a*7.+phase+t*.1)); vec2 o=vec2(cos(r)*w,sin(r)*w*.3); return c+s*(o.x*cos(tw)-o.y*sin(tw))+b*(o.x*sin(tw)+o.y*cos(tw));}
void main(){vec3 p=put(uv),x=put(uv+vec2(.003,0.))-p,y=put(uv+vec2(0.,.006))-p; vec3 q=normalize(cross(x,y)); vec4 m=modelViewMatrix*vec4(p,1.); n=normalMatrix*q; v=-m.xyz; k=uv; clip=projectionMatrix*m; gl_Position=clip;}`;
export const RIBBON_F = /* glsl */ `
uniform sampler2D from; uniform vec3 glow,warm,act; uniform float dark; uniform vec2 size; varying vec3 n,v; varying vec4 clip; varying vec2 k;
void main(){
  vec3 V=normalize(v),N=normalize(n); if(dot(N,V)<0.)N=-N; float c=clamp(dot(N,V),0.,1.),f=1.-c; vec2 uv=clip.xy/clip.w*.5+.5, off=-N.xy*(9.+20.*f*f)/size;
  vec3 back=vec3(texture2D(from,uv+off*.94).r,texture2D(from,uv+off).g,texture2D(from,uv+off*1.06).b), R=reflect(-V,N);
  float sky=smoothstep(-.7,1.,R.y), strip=smoothstep(.16,.0,abs(R.y-.52))*smoothstep(-.9,.2,R.z), thin=smoothstep(.05,.0,abs(R.y+.34));
  vec3 body=mix(mix(warm,act,mix(.1,.5,dark)),glow,sky);
  vec3 col=mix(back,body,mix(.24,.34,dark)+.5*pow(f,1.6)); col+=mix(vec3(1.),glow+act*.5,.35*dark)*(strip*mix(.34,.42,dark)+thin*mix(.16,.2,dark)); col+=(.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.1+k.x*2.)))*f*f*mix(.07,.12,dark);
  col*=1.-mix(.16,.1,dark)*smoothstep(.2,-.9,N.y); gl_FragColor=vec4(col,1.);
}`;

export const PANELS = 16, DROPS = 18;
/** Everything put together. Each panel of the page is a slab of liquid glass that bends and frosts what is behind it, and the small drops melt into it when they touch. */
export const LENS = /* glsl */ `
uniform sampler2D from; uniform vec4 rect[${PANELS}]; uniform vec4 kind[${PANELS}]; uniform vec4 drop[${DROPS}]; uniform int panels,drops; uniform vec2 size; uniform vec3 paper,glow,act; uniform float dark,ratio; varying vec2 u;
float slab(vec2 p,vec4 q,float r){vec2 d=abs(p-q.xy)-q.zw+r;return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
float melt(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float solidAt(vec2 p,out float veil){float d=1e4;veil=0.;for(int i=0;i<${PANELS};i++){if(i>=panels)break;float e=slab(p,rect[i],kind[i].x);if(e<d){d=e;veil=kind[i].y;}}return d;}
float every(vec2 p,out float s,out float veil){s=solidAt(p,veil);float d=1e4;for(int i=0;i<${DROPS};i++){if(i>=drops)break;d=melt(d,length(p-drop[i].xy)-drop[i].z,16.);}return melt(s,d,26.);}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
vec3 frost(vec2 uv,float lod){vec2 s=exp2(lod)*.62/(size*ratio);vec3 c=textureLod(from,uv,lod).rgb*2.;c+=textureLod(from,uv+s*vec2(1.,.4),lod).rgb+textureLod(from,uv+s*vec2(-.4,1.),lod).rgb+textureLod(from,uv+s*vec2(-1.,-.4),lod).rgb+textureLod(from,uv+s*vec2(.4,-1.),lod).rgb;return c/6.;}
void main(){
  vec2 p=vec2(u.x,1.-u.y)*size; float s,veil,x,y; float d=every(p,s,veil); vec3 c;
  float shade=0.; { float q; float e=solidAt(p-vec2(0.,14.),q); shade=exp(-max(e,0.)/22.)*.5*q; }
  if(d>1.){c=texture2D(from,u).rgb*(1.-shade*mix(.16,.5,dark));}
  else{
    vec2 g=vec2(0.); float edge=24.;
    if(d>-edge){g=vec2(every(p+vec2(1.,0.),x,y),every(p+vec2(0.,1.),x,y))-d;g/=max(length(g),1e-3);}
    float k=clamp(-d/edge,0.,1.), slope=(1.-k)*(1.-k), deep=smoothstep(6.,-14.,s)*veil;
    vec2 off=-g*slope*34./size*vec2(1.,-1.), uv=u+off; float lod=mix(.6,4.6,deep)*mix(.55,1.,k)+log2(max(ratio,.5));
    c=vec3(frost(uv+off*.10,lod).r,frost(uv,lod).g,frost(uv-off*.10,lod).b);
    c=mix(c,paper,deep*mix(.66,.72,dark)); c=mix(c,c*1.06+.02*glow,1.-deep);
    float L=dot(g,normalize(vec2(-.5,-.86))), line=exp(-abs(d+1.1)/1.15);
    float hi=pow(max(L,0.),1.6)+.42*pow(max(-L,0.),2.4);
    c+=vec3(1.)*(line*(.16+hi*mix(1.1,.62,dark))+slope*slope*(.05+.22*hi)*mix(.45,.45,dark));
    c-=mix(.1,.0,dark)*exp(-abs(d+4.5)/2.8)*max(-L,0.);
    c=mix(texture2D(from,u).rgb*(1.-shade*mix(.16,.5,dark)),c,smoothstep(1.,-.4,d));
  }
  c=mix(c,1.-exp(-(c-.8)*5.)*.2,step(.8,c)); // very bright light rolls off softly
  c=pow(max(c,0.),vec3(1./2.2)); c+=grain(p+fract(u*91.7))*.011; gl_FragColor=vec4(c,1.);
}`;
