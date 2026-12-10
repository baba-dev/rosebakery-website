import {Geometry,Mesh,Program} from 'ogl';
import type {GLStage} from './stage';
const vertex=/* glsl */`
attribute vec4 aSeed;
uniform float uTime;
uniform float uIntensity;
uniform float uPx;
uniform float uKind;
uniform vec2 uView;
varying vec4 vSeed;
varying float vAlpha;
void main(){
 vSeed=aSeed;
 float speed=uKind<0.5?0.018+aSeed.z*0.035:0.006+aSeed.z*0.012;
 float t=fract(aSeed.y+uTime*speed);
 float sway=sin(uTime*(0.25+aSeed.z*0.4)+aSeed.w*6.2831)*(uKind<0.5?0.05:0.015);
 float x=fract(aSeed.x+sway);
 float y=uKind<0.5?1.0-t:0.5+(t-0.5)*0.9;
 float visible=step(aSeed.w,uIntensity);
 vAlpha=visible*smoothstep(0.0,0.08,t)*smoothstep(1.0,0.9,t);
 gl_Position=vec4(x*2.0-1.0,y*2.0-1.0,0.0,1.0);
 gl_PointSize=(uKind<0.5?6.0+aSeed.z*11.0:1.5+aSeed.z*2.5)*uPx;
}`;
const fragment=/* glsl */`
precision highp float;
uniform float uKind;
uniform float uTime;
varying vec4 vSeed;
varying float vAlpha;
void main(){
 vec2 p=gl_PointCoord-0.5;
 float a=vSeed.z*6.2831+uTime*(0.4+vSeed.x);
 float c=cos(a),s=sin(a);
 p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
 float d;
 vec3 col;
 if(uKind<0.5){
  d=length(p*vec2(1.0,2.1))-0.18;
  col=mix(vec3(0.91,0.64,0.66),vec3(0.96,0.8,0.78),vSeed.y);
 }else{
  d=length(p)-0.28;
  col=vec3(0.99,0.96,0.9);
 }
 float alpha=(1.0-smoothstep(0.0,0.08,d))*vAlpha*(uKind<0.5?0.85:0.6);
 if(alpha<0.01)discard;
 gl_FragColor=vec4(col,alpha);
}`;
export class Particles {
 private mesh:Mesh;
 private program:Program;
 private off:()=>void;
 readonly count:number;
 private energy=1;
 private clock=0;
 private kind:string;
 constructor(private stage:GLStage,kind:'petals'|'flour',count:number){
  this.kind=kind;
  const gl=stage.gl;
  this.count=Math.max(0,Math.min(Math.floor(count),stage.particleBudget()));
  const seed=new Float32Array(this.count*4);
  for(let i=0;i<seed.length;i++)seed[i]=Math.random();
  const geometry=new Geometry(gl,{position:{size:3,data:new Float32Array(this.count*3)},aSeed:{size:4,data:seed}});
  this.program=new Program(gl,{vertex,fragment,transparent:true,depthTest:false,depthWrite:false,cullFace:null,uniforms:{
   uTime:{value:0},uIntensity:{value:1},uPx:{value:Math.min(window.devicePixelRatio||1,stage.cfg.dprCap)},uKind:{value:kind==='petals'?0:1},uView:{value:[innerWidth,innerHeight]}
  }});
  this.mesh=new Mesh(gl,{mode:gl.POINTS,geometry,program:this.program,frustumCulled:false});
  this.mesh.setParent(stage.scene);
  this.off=stage.onFrame((_time,dt)=>{this.clock+=dt*this.energy;this.program.uniforms.uTime.value=this.clock});
  stage.layers.set(kind,this);
  stage.report('glParticles',String(stage.particleTotal(this.count)));
 }
 setEnergy(n:number):void{this.energy=Math.max(0,n)}
 setIntensity(n:number):void{this.program.uniforms.uIntensity.value=Math.min(1,Math.max(0,n))}
 dispose():void{
  this.off();
  if(this.stage.layers.get(this.kind)===this)this.stage.layers.delete(this.kind);
  this.mesh.setParent(null);
  const gl=this.stage.gl;
  this.mesh.geometry.attributes&&Object.values(this.mesh.geometry.attributes).forEach(a=>{if(a.buffer)gl.deleteBuffer(a.buffer)});
  gl.deleteProgram(this.program.program);
  this.stage.report('glParticles',String(this.stage.particleTotal(-this.count)));
 }
}
