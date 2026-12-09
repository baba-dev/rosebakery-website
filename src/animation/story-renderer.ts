import {coverScale,renderSize} from './hero-assets';
import type {storyAssets} from './story-assets';
type Assets=ReturnType<typeof storyAssets>;
const vertex=`attribute vec2 a_position;varying vec2 v_uv;void main(){gl_Position=vec4(a_position,0.,1.);v_uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);}`;
const fragment=`
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform sampler2D u_flour;
uniform vec2 u_cover;
uniform float u_phase;
uniform float u_scroll;
const float TAU=6.28318530718;
float hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
vec2 safeUV(vec2 uv){return clamp(uv,vec2(.002),vec2(.998));}
void main(){
 vec2 uv=(v_uv-.5)*u_cover+.5;
 float t=u_phase*TAU;
 float depth=texture2D(u_depth,safeUV(uv)).r;
 // Gentle scene-wide optical parallax, not independent hand deformation.
 vec2 shift=vec2(sin(t)*.0017,cos(t)*.0014+u_scroll*.002)*(0.45+depth*.55);
 vec2 q=safeUV((uv-.5)/1.012+.5+shift);
 vec3 color=texture2D(u_photo,q).rgb;
 float alpha=0.;
 for(int i=0;i<24;i++){
  float n=float(i)+1.;
  float progress=fract(u_phase+hash(n+11.));
  float x=.27+.46*hash(n+31.)+.035*sin(progress*TAU+n);
  float y=.18+.35*hash(n+71.)+.25*(progress-.5);
  float size=.006+.009*hash(n+101.);
  vec2 p=(uv-vec2(x,y))/size+.5;
  if(p.x>=0.&&p.x<=1.&&p.y>=0.&&p.y<=1.){
   float envelope=sin(progress*3.14159265);
   float a=texture2D(u_flour,p).a*envelope*envelope*(.18+.3*hash(n+19.));
   alpha=1.-(1.-alpha)*(1.-a);
  }
 }
 color=mix(color,vec3(.99,.96,.89),min(alpha,.55));
 gl_FragColor=vec4(color,1.);
}
`;
function loadImage(url:string,signal:AbortSignal):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{const img=new Image();const cleanup=()=>{signal.removeEventListener('abort',abort);img.onload=null;img.onerror=null};const abort=()=>{cleanup();img.src='';reject(new DOMException('Aborted','AbortError'))};if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});img.onload=()=>{cleanup();resolve(img)};img.onerror=()=>{cleanup();reject(Error('Story texture unavailable'))};img.src=url});
}
export interface StoryRenderer {canvas:HTMLCanvasElement;draw:(phase:number,scroll:number)=>void;resize:()=>void;dispose:()=>void}
export async function createStoryRenderer(stage:HTMLElement,asset:Assets,signal:AbortSignal,onLoss:()=>void):Promise<StoryRenderer>{
 const canvas=document.createElement('canvas');canvas.className='baking-story-surface';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');
 const shaders:WebGLShader[]=[],textures:WebGLTexture[]=[];let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,disposed=false;
 const loss=(event:Event)=>{event.preventDefault();if(!disposed)onLoss()};canvas.addEventListener('webglcontextlost',loss);
 const dispose=()=>{if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',loss);for(const t of textures)gl.deleteTexture(t);for(const s of shaders)gl.deleteShader(s);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()};
 try{
  const compile=(kind:number,source:string)=>{const s=gl.createShader(kind);if(!s)throw Error('Shader allocation');shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Story shader compilation');return s};
  program=gl.createProgram();if(!program)throw Error('Program allocation');gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Story shader link');gl.useProgram(program);
  buffer=gl.createBuffer();if(!buffer)throw Error('Buffer allocation');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const p=program;const uniform=(name:string)=>gl.getUniformLocation(p,name);
  const photo=stage.querySelector<HTMLImageElement>('picture img');if(!photo?.complete||!photo.naturalWidth)throw Error('Story poster not ready');
  const [d,flour]=await Promise.all([loadImage(asset.depth,signal),loadImage(asset.flour,signal)]);
  if(signal.aborted||disposed||gl.isContextLost())throw Error('Story renderer cancelled');
  for(const [i,image] of [photo,d,flour].entries()){
   const texture=gl.createTexture();if(!texture)throw Error('Texture allocation');textures.push(texture);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(uniform(['u_photo','u_depth','u_flour'][i]),i);
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('Story texture upload');
  const cover=uniform('u_cover'),phase=uniform('u_phase'),scroll=uniform('u_scroll');
  const resize=()=>{if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;const [pw,ph]=renderSize(w,h,window.devicePixelRatio||1);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}gl.viewport(0,0,pw,ph);const [sx,sy]=coverScale(w,h,photo.naturalWidth,photo.naturalHeight);gl.uniform2f(cover,sx,sy)};
  const draw=(value:number,s:number)=>{if(disposed||gl.isContextLost())return;gl.uniform1f(phase,value);gl.uniform1f(scroll,s);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  resize();draw(0,0);return {canvas,resize,draw,dispose};
 }catch(error){dispose();throw error}
}
