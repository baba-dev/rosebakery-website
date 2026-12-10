export const vertex=/* glsl */`
attribute vec3 position;
attribute vec2 uv;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uVelocity;
varying vec2 vUv;
void main(){
 vUv=uv;
 vec2 px=uRect.xy+vec2(uv.x,1.0-uv.y)*uRect.zw;
 px.y+=sin(uv.x*3.14159)*uVelocity*uRect.w*0.06;
 px.x+=sin(uv.y*3.14159)*uVelocity*uRect.z*0.015;
 gl_Position=vec4(px.x/uView.x*2.0-1.0,1.0-px.y/uView.y*2.0,0.0,1.0);
}`;
export const fragment=/* glsl */`
precision highp float;
uniform sampler2D tMap;
uniform sampler2D tDepth;
uniform sampler2D tNext;
uniform vec2 uImage;
uniform vec2 uSize;
uniform vec2 uFocus;
uniform vec4 uRadius;
uniform float uProgress;
uniform float uGrade;
uniform float uHasDepth;
uniform float uReveal;
uniform float uVelocity;
uniform float uLiquid;
uniform float uFoil;
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*0.55+noise(p*2.03)*0.3+noise(p*4.1)*0.15;}
float sdRoundBox(vec2 p,vec2 b,vec4 r){
 r.xy=(p.x>0.0)?r.xy:r.zw;
 r.x=(p.y>0.0)?r.x:r.y;
 vec2 q=abs(p)-b+r.x;
 return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r.x;
}
void main(){
 vec2 ratio=vec2(min((uSize.x/uSize.y)/(uImage.x/uImage.y),1.0),min((uSize.y/uSize.x)/(uImage.y/uImage.x),1.0));
 vec2 uv=vUv*ratio+(1.0-ratio)*vec2(uFocus.x,1.0-uFocus.y);
 uv=(uv-0.5)/1.14+0.5;
 float depth=texture2D(tDepth,uv).r;
 float p=uProgress-0.5;
 uv.y+=p*0.03+p*0.05*(depth-0.5)*uHasDepth;
 uv=clamp(uv,0.001,0.999);
 float split=uVelocity*0.012;
 vec4 base=texture2D(tMap,uv);
 vec3 c=vec3(texture2D(tMap,uv+vec2(0.0,split)).r,base.g,texture2D(tMap,uv-vec2(0.0,split)).b);
 float tex_a=base.a;
 if(uLiquid>0.001){
  float n=fbm(vUv*3.0+uLiquid*1.5);
  float edge=uLiquid*1.5-0.25;
  float t=smoothstep(edge-0.25,edge,n*0.6+vUv.x*0.4);
  vec2 warp=vec2(n-0.5,(n-0.5)*0.6)*uLiquid*(1.0-uLiquid)*0.25;
  vec3 nx=texture2D(tNext,uv+warp).rgb;
  c=mix(nx,c,t);
 }
 float greenness=clamp((c.g-max(c.r,c.b))*11.0,0.0,1.0);
 float luma=dot(c,vec3(0.299,0.587,0.114));
 vec3 rose=vec3(luma)*vec3(1.08,0.78,0.86)+vec3(0.08,0.02,0.04);
 c=mix(c,rose,greenness*uGrade);
 if(uFoil>-0.5){
  float band=smoothstep(0.18,0.0,abs(vUv.x*0.8+vUv.y*0.35-uFoil*1.5+0.1));
  c+=vec3(1.0,0.78,0.62)*band*0.65;
  c=mix(c,c*vec3(1.05,0.9,0.86),0.35);
 }
 float sd=sdRoundBox((vUv-0.5)*uSize,uSize*0.5,uRadius);
 float a=1.0-smoothstep(-1.0,0.5,sd);
 gl_FragColor=vec4(c,a*uReveal*tex_a);
}`;
