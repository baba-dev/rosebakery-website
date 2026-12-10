import {Renderer,Program,Mesh,Plane,Transform,Texture} from 'ogl';
import {gsap} from 'gsap';
import type {TierConfig} from '../capabilities';
import {loadTexture,clearTextures} from './textures';
import {vertex,fragment} from './shaders';
export interface PlaneOptions {element:HTMLElement;src:string;depth?:string;grade?:'rose'|'none';velocity?:boolean}
export interface PlaneHandle {setProgress(p:number):void;setUniform(name:string,value:number):void;remove():void}
interface PlaneState {opts:PlaneOptions;mesh:Mesh;program:Program;manualProgress:number|null;focus:[number,number];radius:[number,number,number,number];removed:boolean}
const MARGIN=0.5;
function focusOf(element:HTMLElement):[number,number]{
 const img=element.querySelector('img');
 if(!img)return [.5,.5];
 const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
 return [Number.isFinite(x)?x:.5,Number.isFinite(y)?y:.5];
}
function radiusOf(element:HTMLElement):[number,number,number,number]{
 const s=getComputedStyle(element);
 const r=(v:string)=>Math.max(0,parseFloat(v)||0);
 // order expected by the shader: top-right, bottom-right, top-left, bottom-left
 return [r(s.borderTopRightRadius),r(s.borderBottomRightRadius),r(s.borderTopLeftRadius),r(s.borderBottomLeftRadius)];
}
export class GLStage {
 private renderer:Renderer;
 private scene=new Transform();
 private planes=new Set<PlaneState>();
 private running=false;
 private lost=false;
 private frames=0;
 private velocity=0;
 private readonly onLost=(e:Event)=>{e.preventDefault();this.lost=true;this.halt();this.canvas.dataset.glState='lost'};
 private readonly onRestored=()=>{this.rebuild();this.lost=false;if(!document.hidden)this.start();else this.canvas.dataset.glState='paused'};
 private readonly onVisibility=()=>{if(this.lost)return;if(document.hidden)this.stop();else this.start()};
 private readonly onResize=()=>{this.renderer.setSize(innerWidth,innerHeight);this.planes.forEach(p=>{p.radius=radiusOf(p.opts.element);p.focus=focusOf(p.opts.element)})};
 constructor(private canvas:HTMLCanvasElement,private cfg:TierConfig){
  this.renderer=this.createRenderer();
  canvas.addEventListener('webglcontextlost',this.onLost);
  canvas.addEventListener('webglcontextrestored',this.onRestored);
  document.addEventListener('visibilitychange',this.onVisibility);
  window.addEventListener('resize',this.onResize);
  canvas.dataset.glState='paused';
  canvas.dataset.glFrames='0';
 }
 get contextLost():boolean{return this.lost}
 private createRenderer():Renderer{
  const r=new Renderer({canvas:this.canvas,alpha:true,antialias:false,depth:false,dpr:Math.min(window.devicePixelRatio||1,this.cfg.dprCap)});
  r.setSize(innerWidth,innerHeight);
  r.gl.clearColor(0,0,0,0);
  return r;
 }
 async add(o:PlaneOptions):Promise<PlaneHandle>{
  const gl=this.renderer.gl;
  const loads:Promise<Texture|null>[]=[loadTexture(gl,o.src),o.depth?loadTexture(gl,o.depth):Promise.resolve(null)];
  let map:Texture|null,depth:Texture|null;
  try{[map,depth]=await Promise.all(loads)}catch(error){o.element.removeAttribute('data-gl-ready');throw error}
  if(!map||this.renderer.gl!==gl)throw new Error('stage changed while loading');
  const image=map.image as HTMLImageElement;
  const program=new Program(gl,{
   vertex,fragment,transparent:true,cullFace:null,depthTest:false,depthWrite:false,
   uniforms:{
    tMap:{value:map},tDepth:{value:depth??map},
    uImage:{value:[image.naturalWidth||1,image.naturalHeight||1]},
    uRect:{value:[0,0,1,1]},uView:{value:[innerWidth,innerHeight]},uSize:{value:[1,1]},
    uFocus:{value:[.5,.5]},uRadius:{value:[0,0,0,0]},
    uProgress:{value:.5},uGrade:{value:o.grade==='rose'?1:0},uHasDepth:{value:depth?1:0},uReveal:{value:1},uVelocity:{value:0}
   }
  });
  const mesh=new Mesh(gl,{geometry:new Plane(gl,{widthSegments:1,heightSegments:1}),program,frustumCulled:false});
  mesh.visible=false;
  mesh.setParent(this.scene);
  const state:PlaneState={opts:o,mesh,program,manualProgress:null,focus:focusOf(o.element),radius:radiusOf(o.element),removed:false};
  this.planes.add(state);
  o.element.setAttribute('data-gl-ready','');
  return {
   setProgress:p=>{state.manualProgress=p},
   setUniform:(name,value)=>{const u=state.program.uniforms[name];if(u)u.value=value},
   remove:()=>{state.removed=true;this.planes.delete(state);mesh.setParent(null);o.element.removeAttribute('data-gl-ready')}
  };
 }
 setScroll(_y:number,velocity:number):void{this.velocity=velocity}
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
 private tick=():void=>{
  const vw=innerWidth,vh=innerHeight;
  let drawn=false;
  this.planes.forEach(p=>{
   const el=p.opts.element;
   const rect=el.getBoundingClientRect();
   const near=rect.width>0&&rect.height>0&&rect.bottom>-vh*MARGIN&&rect.top<vh*(1+MARGIN);
   p.mesh.visible=near;
   if(!near)return;
   const u=p.program.uniforms;
   u.uRect.value=[rect.left,rect.top,rect.width,rect.height];
   u.uView.value=[vw,vh];
   u.uSize.value=[rect.width,rect.height];
   u.uFocus.value=p.focus;
   u.uRadius.value=p.radius;
   u.uProgress.value=p.manualProgress??Math.min(1,Math.max(0,(vh-rect.top)/(vh+rect.height)));
   if(p.opts.velocity)u.uVelocity.value=this.velocity;
   drawn=true;
  });
  if(!drawn)return;
  this.renderer.render({scene:this.scene,sort:false,frustumCull:false});
  this.frames++;
  this.canvas.dataset.glFrames=String(this.frames);
 };
 private rebuild():void{
  const options=[...this.planes].map(p=>p.opts);
  this.planes.forEach(p=>p.mesh.setParent(null));
  this.planes.clear();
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
  this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
}
