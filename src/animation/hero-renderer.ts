import {coverScale,renderSize,type heroAssets} from './hero-assets';
type Assets=ReturnType<typeof heroAssets>;
const vertex=`
attribute vec2 a_position;
varying vec2 v_uv;
void main(){gl_Position=vec4(a_position,0.,1.);v_uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);}
`;
const fragment=`
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform sampler2D u_plate;
uniform sampler2D u_subject;
uniform vec2 u_cover;
uniform vec2 u_pointer;
uniform float u_phase;
uniform float u_scroll;
uniform float u_direction;
const float TAU=6.28318530718;
vec2 safeUV(vec2 uv){return clamp(uv,vec2(.002),vec2(.998));}
float hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
void main(){
 float t=u_phase*TAU;
 vec2 uv=(v_uv-.5)*u_cover+.5;
 float depth=texture2D(u_depth,safeUV(uv)).r;
 float originalAlpha=texture2D(u_subject,safeUV(uv)).a;
 vec2 camera=vec2(sin(t)*.002+u_pointer.x*.0025,cos(t)*.0015+u_pointer.y*.0015+u_scroll*.003);
 vec2 warp=vec2(sin(t+uv.y*7.)*.0035,cos(t+uv.x*4.)*.0012)*(1.-depth)*(1.-originalAlpha);
 vec2 q=safeUV((uv-.5)/1.008+.5+camera*(.25+depth*.75)+warp);
 vec4 oldSubject=texture2D(u_subject,q);
 vec2 drift=vec2(u_direction*sin(t)*.0022+u_pointer.x*.0008,cos(t)*.0010);
 vec4 moving=texture2D(u_subject,safeUV(q-drift));
 vec3 photo=texture2D(u_photo,q).rgb;
 vec3 plate=texture2D(u_plate,q).rgb;
 // Only reconstruct the pixels revealed by the original subject. Retain photographic surroundings.
 vec3 background=mix(photo,plate,oldSubject.a);
 vec3 color=mix(background,moving.rgb,moving.a);
 float crumb=0.;
 for(int i=0;i<14;i++){
  float n=float(i)+1.;
  float progress=fract(u_phase+hash(n+9.));
  float side=mix(.55,.95,hash(n+2.));
  if(u_direction<0.)side=1.-side;
  vec2 p=vec2(side+.018*sin(progress*TAU+n),.12+.48*hash(n+30.)+.12*(progress-.5));
  vec2 delta=(uv-p)*vec2(2.06,1.);
  float size=.0012+.0014*hash(n+20.);
  float dotAlpha=(1.-smoothstep(size*.35,size,length(delta)))*sin(progress*3.14159265)*.36;
  crumb=max(crumb,dotAlpha);
 }
 color=mix(color,vec3(.87,.60,.29),crumb);
 gl_FragColor=vec4(color,1.);
}
`;
function loadImage(url:string,signal:AbortSignal):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{
  const img=new Image();
  const abort=()=>{cleanup();img.src='';reject(new DOMException('Aborted','AbortError'))};
  const cleanup=()=>{signal.removeEventListener('abort',abort);img.onload=null;img.onerror=null};
  if(signal.aborted){abort();return}
  signal.addEventListener('abort',abort,{once:true});
  img.onload=()=>{cleanup();resolve(img)};
  img.onerror=()=>{cleanup();reject(Error('Hero texture unavailable'))};
  img.src=url;
 });
}
export interface HeroRenderer{canvas:HTMLCanvasElement;draw:(phase:number,x:number,y:number,scroll:number)=>void;resize:()=>void;dispose:()=>void}
export async function createHeroRenderer(stage:HTMLElement,asset:Assets,signal:AbortSignal,onLoss:()=>void):Promise<HeroRenderer>{
 if(!asset.composite)throw Error('Composite unavailable');
 const canvas=document.createElement('canvas');
 canvas.className='living-hero-surface';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL unavailable');
 const shaders:WebGLShader[]=[],textures:WebGLTexture[]=[];let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,disposed=false;
 const loss=(event:Event)=>{event.preventDefault();if(!disposed)onLoss()};
 canvas.addEventListener('webglcontextlost',loss);
 const dispose=()=>{if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',loss);for(const texture of textures)gl.deleteTexture(texture);for(const shader of shaders)gl.deleteShader(shader);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()};
 try{
  const compile=(kind:number,source:string)=>{const shader=gl.createShader(kind);if(!shader)throw Error('Shader allocation failed');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Hero shader compilation failed');return shader};
  program=gl.createProgram();if(!program)throw Error('Program allocation failed');gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Hero shader link failed');gl.useProgram(program);
  buffer=gl.createBuffer();if(!buffer)throw Error('Buffer allocation failed');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const location=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
  const p=program;const uniform=(name:string)=>gl.getUniformLocation(p,name);
  const photo=stage.querySelector<HTMLImageElement>('picture img');if(!photo?.complete||!photo.naturalWidth)throw Error('Poster not ready');
  const [d,bg,subject]=await Promise.all([loadImage(asset.composite.depth,signal),loadImage(asset.composite.plate,signal),loadImage(asset.composite.subject,signal)]);
  if(signal.aborted||disposed||gl.isContextLost())throw Error('Hero initialization cancelled');
  const images=[photo,d,bg,subject];
  for(const [i,image] of images.entries()){
   const texture=gl.createTexture();if(!texture)throw Error('Texture allocation failed');textures.push(texture);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(uniform(['u_photo','u_depth','u_plate','u_subject'][i]),i);
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('Hero texture upload failed');
  const cover=uniform('u_cover'),pointer=uniform('u_pointer'),phase=uniform('u_phase'),scroll=uniform('u_scroll');
  gl.uniform1f(uniform('u_direction'),asset.variant==='rtl'?-1:1);
  const resize=()=>{if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;const [pw,ph]=renderSize(w,h,window.devicePixelRatio||1);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}gl.viewport(0,0,pw,ph);const [sx,sy]=coverScale(w,h,photo.naturalWidth,photo.naturalHeight);gl.uniform2f(cover,sx,sy)};
  const draw=(value:number,x:number,y:number,s:number)=>{if(disposed||gl.isContextLost())return;gl.uniform1f(phase,value);gl.uniform2f(pointer,x,y);gl.uniform1f(scroll,s);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  resize();draw(0,0,0,0);return {canvas,draw,resize,dispose};
 }catch(error){dispose();throw error}
}
