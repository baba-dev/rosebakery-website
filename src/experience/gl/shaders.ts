export const vertex=/* glsl */`
attribute vec3 position;
attribute vec2 uv;
uniform vec4 uRect;
uniform vec2 uView;
varying vec2 vUv;
void main(){
 vUv=uv;
 vec2 px=uRect.xy+vec2(uv.x,1.0-uv.y)*uRect.zw;
 gl_Position=vec4(px.x/uView.x*2.0-1.0,1.0-px.y/uView.y*2.0,0.0,1.0);
}`;
export const fragment=/* glsl */`
precision highp float;
uniform sampler2D tMap;
uniform sampler2D tDepth;
uniform vec2 uImage;
uniform vec2 uSize;
uniform vec2 uFocus;
uniform vec4 uRadius;
uniform float uProgress;
uniform float uGrade;
uniform float uHasDepth;
uniform float uReveal;
varying vec2 vUv;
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
 vec3 c=texture2D(tMap,uv).rgb;
 float greenness=clamp((c.g-max(c.r,c.b))*11.0,0.0,1.0);
 float luma=dot(c,vec3(0.299,0.587,0.114));
 vec3 rose=vec3(luma)*vec3(1.08,0.78,0.86)+vec3(0.08,0.02,0.04);
 c=mix(c,rose,greenness*uGrade);
 float sd=sdRoundBox((vUv-0.5)*uSize,uSize*0.5,uRadius);
 float a=1.0-smoothstep(-1.0,0.5,sd);
 gl_FragColor=vec4(c,a*uReveal);
}`;
