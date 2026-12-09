import {coverScale,renderSize} from './hero-assets';
import type {bakeryAssets} from './bakery-assets';
type Assets=ReturnType<typeof bakeryAssets>;
const vertex=`attribute vec2 a_position;varying mediump vec2 v_uv;void main(){gl_Position=vec4(a_position,0.,1.);v_uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);}`;
const fragment=`
precision mediump float;
varying mediump vec2 v_uv;
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform vec2 u_cover;
uniform vec2 u_texel;
uniform float u_phase;
uniform float u_scroll;
uniform float u_strength;
const float TAU=6.28318530718;
vec2 safeUV(vec2 uv){return clamp(uv,vec2(.001),vec2(.999));}
void main(){
 vec2 uv=(v_uv-.5)*u_cover+.5;
 float t=u_phase*TAU;
 // Preserve rigid architectural edges: depth displacement is gated near depth discontinuities.
 float d=texture2D(u_depth,safeUV(uv)).r;
 float dx=texture2D(u_depth,safeUV(uv+vec2(u_texel.x*2.,0.))).r-texture2D(u_depth,safeUV(uv-vec2(u_texel.x*2.,0.))).r;
 float dy=texture2D(u_depth,safeUV(uv+vec2(0.,u_texel.y*2.))).r-texture2D(u_depth,safeUV(uv-vec2(0.,u_texel.y*2.))).r;
 float stable=1.-smoothstep(.012,.075,abs(dx)+abs(dy));
 float zoom=1.+u_strength*(.009+.020*(1.-cos(t))*.5);
 vec2 camera=vec2(.0035*sin(t),.0016*sin(t+.4)+.0014*(u_scroll-.5))*u_strength;
 vec2 parallax=vec2(.00055*sin(t)*stable*(d-.5),0.)*u_strength;
 vec2 q=safeUV((uv-.5)/zoom+.5+camera+parallax);
 vec3 color=texture2D(u_photo,q).rgb;
 // Existing windows occupy the right half of the unmirrored desktop photograph.
 float light=exp(-dot((q-vec2(.80,.31))*vec2(2.1,2.8),(q-vec2(.80,.31))*vec2(2.1,2.8)));
 float luminance=dot(color,vec3(.2126,.7152,.0722));
 float soft=light*(1.-smoothstep(.76,1.,luminance))*(.5+.5*cos(t-.5))*u_strength;
 color=clamp(color+vec3(.032,.021,.009)*soft,0.,1.);
 gl_FragColor=vec4(color,1.);
}
`;
function loadDepth(url:string,signal:AbortSignal):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{
  const img=new Image();
  const cleanup=()=>{signal.removeEventListener('abort',abort);img.onload=null;img.onerror=null};
  const abort=()=>{cleanup();img.src='';reject(new DOMException('Aborted','AbortError'))};
  if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});
  img.onload=()=>{cleanup();resolve(img)};img.onerror=()=>{cleanup();reject(Error('Bakery depth unavailable'))};img.src=url;
 });
}
export function decodePoster(img:HTMLImageElement,signal:AbortSignal):Promise<void>{
 return new Promise((resolve,reject)=>{
  const abort=()=>{signal.removeEventListener('abort',abort);reject(new DOMException('Aborted','AbortError'))};
  if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});
  void img.decode().then(()=>{signal.removeEventListener('abort',abort);if(!signal.aborted)resolve()},error=>{signal.removeEventListener('abort',abort);reject(error)});
 });
}
export interface BakeryRenderer{canvas:HTMLCanvasElement;resize:()=>void;draw:(phase:number,scroll:number,strength:number)=>void;dispose:()=>void}
export async function createBakeryRenderer(stage:HTMLElement,asset:Assets,signal:AbortSignal,onLoss:()=>void):Promise<BakeryRenderer>{
 const photo=stage.querySelector<HTMLImageElement>('picture img');if(!photo)throw Error('Bakery poster missing');
 await decodePoster(photo,signal);
 if(signal.aborted||!photo.naturalWidth)throw Error('Bakery poster unavailable');
 const depth=await loadDepth(asset.depth,signal);
 if(signal.aborted||depth.naturalWidth!==asset.depthWidth||depth.naturalHeight!==asset.depthHeight)throw Error('Bakery depth dimensions invalid');
 const canvas=document.createElement('canvas');canvas.className='bakery-motion-surface';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL unavailable');
 const shaders:WebGLShader[]=[],textures:WebGLTexture[]=[];
 let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,disposed=false;
 const loss=(event:Event)=>{event.preventDefault();if(!disposed)onLoss()};
 canvas.addEventListener('webglcontextlost',loss);
 const dispose=()=>{if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',loss);for(const t of textures)gl.deleteTexture(t);for(const s of shaders)gl.deleteShader(s);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()};
 try{
  const compile=(type:number,source:string)=>{const shader=gl.createShader(type);if(!shader)throw Error('Shader allocation');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Bakery shader compilation');return shader};
  program=gl.createProgram();if(!program)throw Error('Program allocation');gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Bakery shader link');gl.useProgram(program);
  buffer=gl.createBuffer();if(!buffer)throw Error('Buffer allocation');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const p=program;const uniform=(name:string)=>gl.getUniformLocation(p,name);
  for(const [i,img] of [photo,depth].entries()){
   const texture=gl.createTexture();if(!texture)throw Error('Texture allocation');textures.push(texture);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.uniform1i(uniform(i?'u_depth':'u_photo'),i);
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('Bakery texture upload');
  gl.uniform2f(uniform('u_texel'),1/depth.naturalWidth,1/depth.naturalHeight);
  const cover=uniform('u_cover'),phase=uniform('u_phase'),scroll=uniform('u_scroll'),strength=uniform('u_strength');
  const resize=()=>{if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;const [pw,ph]=renderSize(w,h,devicePixelRatio||1);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}gl.viewport(0,0,pw,ph);const [sx,sy]=coverScale(w,h,photo.naturalWidth,photo.naturalHeight);gl.uniform2f(cover,sx,sy)};
  const draw=(t:number,s:number,a:number)=>{if(disposed||gl.isContextLost())return;gl.uniform1f(phase,t);gl.uniform1f(scroll,s);gl.uniform1f(strength,a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  resize();draw(0,.5,0);return {canvas,resize,draw,dispose};
 }catch(error){dispose();throw error}
}
