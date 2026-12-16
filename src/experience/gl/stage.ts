import {Renderer,Program,Mesh,Plane,Transform,Texture} from 'ogl';
import {gsap} from 'gsap';
import type {TierConfig} from '../capabilities';
import {loadTexture,clearTextures} from './textures';
import {vertex,fragment} from './shaders';
export interface PlaneOptions {element:HTMLElement;src:string;depth?:string;next?:string;grade?:'rose'|'none';velocity?:boolean}
export interface PlaneHandle {setProgress(p:number):void;setUniform(name:string,value:number):void;remove():void}
interface PlaneState {opts:PlaneOptions;mesh:Mesh;program:Program;manualProgress:number|null;focus:[number,number];radius:[number,number,number,number];removed:boolean}
const MARGIN=0.5;
function focusOf(element:HTMLElement):[number,number]{
 const img=element.querySelector('img');
 if(!img)return [.5,.5];
 const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
 return [Number.isFinite(x)?x:.5,Number.isFinite(y)?y:.5];
}
function radiusOf(element:HTMLElement,scale=1):[number,number,number,number]{
 const s=getComputedStyle(element);
 const r=(v:string)=>Math.max(0,parseFloat(v)||0);
 const tl=r(s.borderTopLeftRadius),tr=r(s.borderTopRightRadius),br=r(s.borderBottomRightRadius),bl=r(s.borderBottomLeftRadius);
 // CSS scales all radii down together when neighbouring ones would overlap; mirror that so arches stay semicircles.
 const w=element.offsetWidth||1,h=element.offsetHeight||1;
 const f=Math.min(1,tl+tr>0?w/(tl+tr):1,bl+br>0?w/(bl+br):1,tl+bl>0?h/(tl+bl):1,tr+br>0?h/(tr+br):1);
 // order expected by the shader: top-right, bottom-right, top-left, bottom-left
 return [tr*f*scale,br*f*scale,tl*f*scale,bl*f*scale];
}
export class GLStage {
 private renderer:Renderer;
 readonly scene=new Transform();
 readonly layers=new Map<string,{setIntensity(n:number):void;setEnergy(n:number):void}>();
 private frameCallbacks=new Set<(time:number,dt:number)=>void>();
 private particles=0;
 private vel=0;
 private velTarget=0;
 private planes=new Set<PlaneState>();
 private handles=new Map<HTMLElement,PlaneHandle>();
 private listeners=new Map<HTMLElement,Set<(h:PlaneHandle)=>void>>();
 private running=false;
 private lost=false;
 private frames=0;
  private readonly onLost=(e:Event)=>{e.preventDefault();this.lost=true;this.halt();this.canvas.dataset.glState='lost';this.planes.forEach(p=>p.opts.element.removeAttribute('data-gl-ready'))};
 private readonly onRestored=()=>{this.rebuild();this.lost=false;if(!document.hidden)this.start();else this.canvas.dataset.glState='paused'};
 private readonly onVisibility=()=>{if(this.lost)return;if(document.hidden)this.stop();else this.start()};
 private readonly onResize=()=>{this.renderer.setSize(innerWidth,innerHeight);this.planes.forEach(p=>{p.radius=radiusOf(p.opts.element);p.focus=focusOf(p.opts.element)})};
 constructor(private canvas:HTMLCanvasElement,readonly cfg:TierConfig){
  this.renderer=this.createRenderer();
  canvas.addEventListener('webglcontextlost',this.onLost);
  canvas.addEventListener('webglcontextrestored',this.onRestored);
  document.addEventListener('visibilitychange',this.onVisibility);
  window.addEventListener('resize',this.onResize);
  canvas.dataset.glState='paused';
  canvas.dataset.glFrames='0';
  canvas.dataset.glDistortion=cfg.distortion?'on':'off';
  canvas.dataset.glVelocity='0';
 }
 get contextLost():boolean{return this.lost}
 get gl(){return this.renderer.gl}
 report(key:string,value:string):void{this.canvas.dataset[key]=value}
 particleBudget():number{return Math.max(0,this.cfg.particles-this.particles)}
 withPlane(el:HTMLElement,cb:(h:PlaneHandle)=>void):()=>void{
  let set=this.listeners.get(el);
  if(!set){set=new Set();this.listeners.set(el,set)}
  set.add(cb);
  const existing=this.handles.get(el);
  if(existing)cb(existing);
  return ()=>{set.delete(cb)};
 }
 particleTotal(delta:number):number{this.particles=Math.max(0,this.particles+delta);return this.particles}
 onFrame(cb:(time:number,dt:number)=>void):()=>void{this.frameCallbacks.add(cb);return ()=>{this.frameCallbacks.delete(cb)}}
 private createRenderer():Renderer{
  const r=new Renderer({canvas:this.canvas,alpha:true,antialias:false,depth:false,dpr:Math.min(window.devicePixelRatio||1,this.cfg.dprCap)});
  r.setSize(innerWidth,innerHeight);
  r.gl.clearColor(0,0,0,0);
  return r;
 }
 async add(o:PlaneOptions):Promise<PlaneHandle>{
  const gl=this.renderer.gl;
  const loads:Promise<Texture|null>[]=[loadTexture(gl,o.src),o.depth?loadTexture(gl,o.depth):Promise.resolve(null),o.next?loadTexture(gl,o.next):Promise.resolve(null)];
  let map:Texture|null,depth:Texture|null,next:Texture|null;
  try{[map,depth,next]=await Promise.all(loads)}catch(error){o.element.removeAttribute('data-gl-ready');throw error}
  if(!map||this.renderer.gl!==gl)throw new Error('stage changed while loading');
  const image=map.image as HTMLImageElement;
  // A texture with no intrinsic size uploads nothing; keep the <img> visible instead of hiding it behind a blank plane.
  if(!(image.naturalWidth>0&&image.naturalHeight>0))throw new Error('texture has no intrinsic size');
  const program=new Program(gl,{
   vertex,fragment,transparent:true,cullFace:null,depthTest:false,depthWrite:false,
   uniforms:{
    tMap:{value:map},tDepth:{value:depth??map},tNext:{value:next??map},
    uImage:{value:[image.naturalWidth||1,image.naturalHeight||1]},
    uRect:{value:[0,0,1,1]},uView:{value:[innerWidth,innerHeight]},uSize:{value:[1,1]},
    uFocus:{value:[.5,.5]},uRadius:{value:[0,0,0,0]},
    uProgress:{value:.5},uGrade:{value:o.grade==='rose'?1:0},uHasDepth:{value:depth?1:0},uReveal:{value:1},uVelocity:{value:0},uLiquid:{value:0},uFoil:{value:-1}
   }
  });
  const mesh=new Mesh(gl,{geometry:new Plane(gl,{widthSegments:20,heightSegments:20}),program,frustumCulled:false});
  mesh.visible=false;
  mesh.setParent(this.scene);
  const state:PlaneState={opts:o,mesh,program,manualProgress:null,focus:focusOf(o.element),radius:radiusOf(o.element),removed:false};
  this.planes.add(state);
  o.element.setAttribute('data-gl-ready','');
  const handle:PlaneHandle={
   setProgress:p=>{state.manualProgress=p},
   setUniform:(name,value)=>{const u=state.program.uniforms[name];if(u)u.value=value},
   remove:()=>{state.removed=true;this.planes.delete(state);this.handles.delete(o.element);mesh.setParent(null);o.element.removeAttribute('data-gl-ready')}
  };
  this.handles.set(o.element,handle);
  this.listeners.get(o.element)?.forEach(cb=>cb(handle));
  return handle;
 }
 setScroll(_y:number,velocity:number):void{if(this.cfg.distortion)this.velTarget=Math.max(-1,Math.min(1,velocity/40))}
 start():void{
  if(this.running||this.lost)return;
  this.running=true;
  gsap.ticker.add(this.tick);
  this.canvas.dataset.glState='running';
 }
 stop():void{
  this.halt();
  if(!this.lost)this.canvas.dataset.glState='paused';
 }
 private halt():void{
  if(!this.running)return;
  this.running=false;
  gsap.ticker.remove(this.tick);
 }
 private tick=(time:number,deltaTime:number):void=>{
  const dt=Math.max(0,deltaTime)/1000;
  this.velTarget*=Math.exp(-dt/0.2);
  this.vel+=(this.velTarget-this.vel)*(1-Math.exp(-dt/0.1));
  if(Math.abs(this.vel)<0.001)this.vel=0;
  this.frameCallbacks.forEach(cb=>cb(time,dt));
  const vw=innerWidth,vh=innerHeight;
  let drawn=false;
  this.planes.forEach(p=>{
   const el=p.opts.element;
   const rect=el.getBoundingClientRect();
   const near=rect.width>0&&rect.height>0&&rect.bottom>-vh*MARGIN&&rect.top<vh*(1+MARGIN);
   p.mesh.visible=near;
   if(!near)return;
   if(el.hasAttribute('data-gl-live'))p.radius=radiusOf(el,rect.width/(el.offsetWidth||1));
   const u=p.program.uniforms;
   u.uRect.value=[rect.left,rect.top,rect.width,rect.height];
   u.uView.value=[vw,vh];
   u.uSize.value=[rect.width,rect.height];
   u.uFocus.value=p.focus;
   u.uRadius.value=p.radius;
   u.uProgress.value=p.manualProgress??Math.min(1,Math.max(0,(vh-rect.top)/(vh+rect.height)));
   if(p.opts.velocity!==false)u.uVelocity.value=this.vel;
   drawn=true;
  });
  this.canvas.dataset.glVelocity=this.vel.toFixed(3);
  if(!drawn&&this.particles===0)return;
  this.renderer.render({scene:this.scene,sort:false,frustumCull:false});
  this.frames++;
  this.canvas.dataset.glFrames=String(this.frames);
 };
 private rebuild():void{
  const options=[...this.planes].map(p=>p.opts);
  this.planes.forEach(p=>p.mesh.setParent(null));
  this.planes.clear();
  this.handles.clear();
  clearTextures(this.renderer.gl);
  this.renderer=this.createRenderer();
  options.forEach(o=>{this.add(o).catch(()=>{})});
 }
 dispose():void{
  this.halt();
  this.canvas.removeEventListener('webglcontextlost',this.onLost);
  this.canvas.removeEventListener('webglcontextrestored',this.onRestored);
  document.removeEventListener('visibilitychange',this.onVisibility);
  window.removeEventListener('resize',this.onResize);
  this.planes.forEach(p=>p.opts.element.removeAttribute('data-gl-ready'));
  this.planes.clear();
  this.handles.clear();
  this.listeners.clear();
  this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
}
