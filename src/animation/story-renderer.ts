import {coverScale,renderSize} from './hero-assets';
import type {storyAssets} from './story-assets';
type Assets=ReturnType<typeof storyAssets>;
const vertex=`attribute vec2 a_position;varying vec2 v_uv;void main(){gl_Position=vec4(a_position,0.,1.);v_uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);}`;
const fragment=`
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform vec2 u_cover;
uniform float u_phase;
uniform float u_scroll;
const float TAU=6.28318530718;
void main(){
 vec2 uv=(v_uv-.5)*u_cover+.5;
 float t=u_phase*TAU;
 float depth=texture2D(u_depth,clamp(uv,.002,.998)).r;
 vec2 shift=vec2(sin(t)*.0017,cos(t)*.0014+u_scroll*.002)*(.45+depth*.55);
 vec2 q=clamp((uv-.5)/1.012+.5+shift,.002,.998);
 gl_FragColor=vec4(texture2D(u_photo,q).rgb,1.);
}
`;
const dustVertex=`
attribute vec4 a_particle;
varying float v_alpha;
varying vec2 v_source;
uniform vec2 u_cover;
uniform float u_height;
uniform float u_pointMax;
void main(){
 vec2 uv=(a_particle.xy-.5)/u_cover+.5;
 gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);
 gl_PointSize=clamp(a_particle.z*u_height/u_cover.y,1.,u_pointMax);
 v_alpha=a_particle.w;
 v_source=a_particle.xy;
}
`;
const dustFragment=`
precision mediump float;
varying float v_alpha;
varying vec2 v_source;
uniform sampler2D u_flour;
uniform sampler2D u_depth;
void main(){
 float near=texture2D(u_depth,clamp(v_source,.002,.998)).r;
 float a=texture2D(u_flour,gl_PointCoord).a*v_alpha*(1.-.45*smoothstep(.65,.97,near));
 gl_FragColor=vec4(.99,.96,.89,a);
}
`;
const PARTICLES=64;
function seed(n:number){const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
// Seed once. Fine suspended dust, falling grains, and a few soft foreground motes.
const seeds=Array.from({length:PARTICLES},(_,i)=>({start:seed(i+11),x:seed(i+31),y:seed(i+71),size:seed(i+101),alpha:seed(i+19),wind:seed(i+151),group:i<38?0:i<58?1:2}));
export function flourFrame(phase:number,target:Float32Array,count=PARTICLES){
 for(let i=0;i<count;i++){
  const s=seeds[i];const q=((phase+s.start)%1+1)%1;
  const envelope=Math.sin(Math.PI*q)**2;
  const x=.39+.38*s.x+(q-.5)*(.07+.09*s.wind)+.018*Math.sin(q*Math.PI*2+i);
  const y=.20+.30*s.y+(q-.5)*(s.group===0?.24:s.group===1?.43:.15);
  const size=s.group===0?.003+.004*s.size:s.group===1?.006+.008*s.size:.016+.014*s.size;
  const opacity=s.group===2?.10+.08*s.alpha:.20+.35*s.alpha;
  target.set([x,y,size,opacity*envelope],i*4);
 }
 return target;
}
function loadImage(url:string,signal:AbortSignal):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{const img=new Image();const cleanup=()=>{signal.removeEventListener('abort',abort);img.onload=null;img.onerror=null};const abort=()=>{cleanup();img.src='';reject(new DOMException('Aborted','AbortError'))};if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});img.onload=()=>{cleanup();resolve(img)};img.onerror=()=>{cleanup();reject(Error('Story texture unavailable'))};img.src=url});
}
export interface StoryRenderer {canvas:HTMLCanvasElement;draw:(phase:number,scroll:number)=>void;resize:()=>void;dispose:()=>void}
export async function createStoryRenderer(stage:HTMLElement,asset:Assets,signal:AbortSignal,onLoss:()=>void):Promise<StoryRenderer>{
 const canvas=document.createElement('canvas');canvas.className='baking-story-surface';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');
 const shaders:WebGLShader[]=[],textures:WebGLTexture[]=[];let program:WebGLProgram|null=null,dustProgram:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,dustBuffer:WebGLBuffer|null=null,disposed=false;
 const loss=(event:Event)=>{event.preventDefault();if(!disposed)onLoss()};canvas.addEventListener('webglcontextlost',loss);
 const dispose=()=>{if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',loss);for(const t of textures)gl.deleteTexture(t);for(const s of shaders)gl.deleteShader(s);if(buffer)gl.deleteBuffer(buffer);if(dustBuffer)gl.deleteBuffer(dustBuffer);if(program)gl.deleteProgram(program);if(dustProgram)gl.deleteProgram(dustProgram);canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()};
 try{
  const compile=(kind:number,source:string)=>{const s=gl.createShader(kind);if(!s)throw Error('Shader allocation');shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Story shader compilation');return s};
  program=gl.createProgram();if(!program)throw Error('Program allocation');gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Story shader link');gl.useProgram(program);
  buffer=gl.createBuffer();if(!buffer)throw Error('Buffer allocation');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'a_position');
  const p=program;const uniform=(name:string)=>gl.getUniformLocation(p,name);
  const photo=stage.querySelector<HTMLImageElement>('picture img');if(!photo?.complete||!photo.naturalWidth)throw Error('Story poster not ready');
  const [d,flour]=await Promise.all([loadImage(asset.depth,signal),loadImage(asset.flour,signal)]);
  if(signal.aborted||disposed||gl.isContextLost())throw Error('Story renderer cancelled');
  for(const [i,image] of [photo,d,flour].entries()){
   const texture=gl.createTexture();if(!texture)throw Error('Texture allocation');textures.push(texture);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);if(i<2)gl.uniform1i(uniform(['u_photo','u_depth'][i]),i);
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('Story texture upload');
  const cover=uniform('u_cover'),phase=uniform('u_phase'),scroll=uniform('u_scroll');
  dustProgram=gl.createProgram();if(!dustProgram)throw Error('Dust program allocation');
  gl.attachShader(dustProgram,compile(gl.VERTEX_SHADER,dustVertex));gl.attachShader(dustProgram,compile(gl.FRAGMENT_SHADER,dustFragment));gl.linkProgram(dustProgram);if(!gl.getProgramParameter(dustProgram,gl.LINK_STATUS))throw Error('Dust shader link');
  dustBuffer=gl.createBuffer();if(!dustBuffer)throw Error('Dust buffer allocation');
  const dp=dustProgram;const du=(name:string)=>gl.getUniformLocation(dp,name);
  const particleLoc=gl.getAttribLocation(dp,'a_particle'),dustCover=du('u_cover'),dustHeight=du('u_height');
  gl.useProgram(dp);gl.uniform1i(du('u_flour'),2);gl.uniform1i(du('u_depth'),1);
  const range=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array;
  gl.uniform1f(du('u_pointMax'),Math.min(48,range[1]));
  const particles=new Float32Array(PARTICLES*4);
  let sx=1,sy=1;
  const resize=()=>{if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;const [pw,ph]=renderSize(w,h,window.devicePixelRatio||1);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}gl.viewport(0,0,pw,ph);[sx,sy]=coverScale(w,h,photo.naturalWidth,photo.naturalHeight)};
  const draw=(value:number,s:number)=>{if(disposed||gl.isContextLost())return;
   gl.useProgram(p);gl.disable(gl.BLEND);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   gl.uniform2f(cover,sx,sy);gl.uniform1f(phase,value);gl.uniform1f(scroll,s);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(loc);
   gl.useProgram(dp);gl.uniform2f(dustCover,sx,sy);gl.uniform1f(dustHeight,canvas.height);
   gl.bindBuffer(gl.ARRAY_BUFFER,dustBuffer);gl.bufferData(gl.ARRAY_BUFFER,flourFrame(value,particles),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(particleLoc);gl.vertexAttribPointer(particleLoc,4,gl.FLOAT,false,0,0);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.POINTS,0,PARTICLES);gl.disableVertexAttribArray(particleLoc);gl.disable(gl.BLEND);
  };
  resize();draw(0,0);return {canvas,resize,draw,dispose};
 }catch(error){dispose();throw error}
}
