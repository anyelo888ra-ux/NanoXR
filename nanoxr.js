/** NanoXR v0.2.0 — dependency-free WebGL2 / WebXR 3D engine. */
import {NanoXR3DRenderer,NanoXRScene,NanoXRNode,NanoXRMesh,NanoXRGeometry,NanoXRMaterial,NanoXRCamera,mat4Multiply} from './nanoxr-3d.js';
const PRESETS={'ultra-low':.55,low:.7,medium:.85,high:1};
function profile(){const ram=Number(navigator.deviceMemory)||null,cores=Number(navigator.hardwareConcurrency)||null,pixels=Math.round((screen.width||1)*(screen.height||1)*(devicePixelRatio||1)**2);let n=2;if(ram)n+=ram>=8?2:ram>=4?1:-1;if(cores)n+=cores>=8?2:cores>=4?1:-1;if(pixels>8e6)n--;return{memoryGB:ram,logicalCores:cores,screenPixels:pixels,estimatedTier:n>=5?'high':n>=3?'medium':'low',note:'Heuristic estimate; browsers do not expose exact VRAM or all hardware details.'};}
export class NanoXR{
 static version='0.2.1';
 static getDeviceProfile(){return profile();}
 static getQualityPresets(){return Object.keys(PRESETS);}
 constructor({canvas,quality='low',autoOptimize=true,sceneRenderer=null,scene=null,camera=null,handStyle={visible:true,mode:'joints',color:[.25,.85,1],opacity:.85,scale:1}}={}){
  if(!canvas)throw Error('NanoXR needs a canvas element.');
  this.canvas=canvas;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance'});if(!this.gl)throw Error('WebGL2 is not available.');
  this.device=profile();this.quality=PRESETS[quality]?quality:(this.device.estimatedTier==='high'?'high':'low');this.scale=PRESETS[this.quality];this.autoOptimize=autoOptimize;
  this.sceneRenderer=typeof sceneRenderer==='function'?sceneRenderer:null;this.handStyle={visible:true,mode:'joints',color:[.25,.85,1],opacity:.85,scale:1,...handStyle};
  this.scene=scene||new NanoXRScene();this.camera=camera||new NanoXRCamera({position:[0,0,5],target:[0,0,0]});
  if(!scene)this.scene.add(new NanoXRMesh(NanoXRGeometry.box(1.8,1.8,1.8),new NanoXRMaterial({color:[.15,.72,1]}),{name:'NanoXR Starter Cube'}));
  this.renderer=new NanoXR3DRenderer(this.gl);this.running=false;this.session=null;this.frames=0;this.fps=0;this.last=performance.now();this.samples=[];this.resize();this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);
 }
 setXRBridge(bridge){this.bridge=bridge||null;return this;}
 setScene(scene){if(!(scene instanceof NanoXRScene))throw new TypeError('setScene expects a NanoXRScene.');this.scene=scene;return this;}
 setCamera(camera){if(!(camera instanceof NanoXRCamera))throw new TypeError('setCamera expects a NanoXRCamera.');this.camera=camera;return this;}
 setSceneRenderer(renderer){if(renderer!==null&&typeof renderer!=='function')throw new TypeError('Scene renderer must be a function or null.');this.sceneRenderer=renderer;return this;}
 setHandStyle(options={}){this.handStyle={...this.handStyle,...options};return this.handStyle;}
 resize(){const d=Math.min(devicePixelRatio||1,2)*this.scale,w=Math.max(1,Math.floor(this.canvas.clientWidth*d)),h=Math.max(1,Math.floor(this.canvas.clientHeight*d));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}this.gl.viewport(0,0,w,h);}
 setQuality(q){if(!(q in PRESETS))throw Error('Unknown quality preset: '+q);this.quality=q;this.scale=PRESETS[q];this.resize();}
 setAutoOptimize(v){this.autoOptimize=!!v;}
 adapt(dt){if(!this.autoOptimize||this.session)return;this.samples.push(dt);if(this.samples.length<90)return;const avg=this.samples.reduce((a,b)=>a+b,0)/this.samples.length;this.samples.length=0;if(avg>24)this.scale=Math.max(.5,this.scale-.05);else if(avg<15.5)this.scale=Math.min(1,this.scale+.025);this.resize();}
 draw(_vp,time,viewport,frameContext={}){if(this.sceneRenderer){const view=frameContext.viewMatrix||this.camera.getViewMatrix(),projection=frameContext.projectionMatrix||this.camera.getProjectionMatrix(this.canvas.width/Math.max(1,this.canvas.height));this.sceneRenderer({gl:this.gl,program:this.renderer.program,vp:mat4Multiply(projection,view),time,engine:this,...frameContext});return;}this.renderer.render(this.scene,this.camera,{viewMatrix:frameContext.viewMatrix||null,projectionMatrix:frameContext.projectionMatrix||null,viewport,clear:true});}
 render(t){if(!this.running)return;const dt=t-this.last;this.last=t;this.adapt(dt);this.frames++;if(t-this.fpsTime>=500){this.fps=Math.round(this.frames*1000/(t-this.fpsTime));this.frames=0;this.fpsTime=t;this.onStats?.({fps:this.fps,resolutionScale:this.scale,quality:this.quality});}this.draw(null,t);this.raf=requestAnimationFrame(x=>this.render(x));}
 start(){if(this.running)return;this.running=true;this.last=this.fpsTime=performance.now();this.raf=requestAnimationFrame(t=>this.render(t));}
 stop(){this.running=false;cancelAnimationFrame(this.raf);}
 async isWebXRSupported(mode='immersive-vr'){return !!(navigator.xr&&await navigator.xr.isSessionSupported(mode).catch(()=>false));}
 async enterVR(){if(!navigator.xr)throw Error('WebXR unavailable. Use a compatible browser and HTTPS.');if(this.session)return this.session;this.stop();const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});await this.gl.makeXRCompatible();const layer=new XRWebGLLayer(s,this.gl,{antialias:false});await s.updateRenderState({baseLayer:layer});this.session=s;this.refSpace=await s.requestReferenceSpace('local');s.addEventListener('end',()=>{this.session=null;this.refSpace=null;this.resize();this.start();},{once:true});s.requestAnimationFrame((t,f)=>this.renderXR(t,f));return s;}
 renderXR(t,frame){const s=this.session;if(!s)return;const pose=frame.getViewerPose(this.refSpace);if(pose){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,s.renderState.baseLayer.framebuffer);const inputs=this.bridge?.readInputs(frame,this.refSpace,s)||[],hands=this.bridge?.readHands(frame,this.refSpace,s)||[];for(const view of pose.views){const viewport=s.renderState.baseLayer.getViewport(view);this.draw(null,t,viewport,{frame,view,pose,inputs,hands,handStyle:this.handStyle,viewMatrix:new Float32Array(view.transform.inverse.matrix),projectionMatrix:new Float32Array(view.projectionMatrix)});}}s.requestAnimationFrame((nt,nf)=>this.renderXR(nt,nf));}
 async exitVR(){if(this.session)await this.session.end();}
 dispose(){this.stop();if(this.session)this.session.end();window.removeEventListener('resize',this.resizeHandler);this.renderer.dispose();}
}
export {NanoXR3DRenderer,NanoXRScene,NanoXRNode,NanoXRMesh,NanoXRGeometry,NanoXRMaterial,NanoXRCamera};
