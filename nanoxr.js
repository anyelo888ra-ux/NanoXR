/**
 * NanoXR v0.1.0 — dependency-free WebGL2 / WebXR starter engine.
 */
const VS = `#version 300 es
in vec3 p; in vec3 c; uniform mat4 vp; uniform mat4 model; out vec3 color;
void main(){gl_Position=vp*model*vec4(p,1.0);color=c;}`;
const FS = `#version 300 es
precision highp float; in vec3 color; out vec4 outColor;
void main(){outColor=vec4(color,1.0);}`;
const V = new Float32Array([
-1,-1,1,1,.3,.2, 1,-1,1,1,.3,.2, 1,1,1,1,.3,.2, -1,-1,1,1,.3,.2, 1,1,1,1,.3,.2, -1,1,1,1,.3,.2,
1,-1,-1,.2,.7,1, -1,-1,-1,.2,.7,1, -1,1,-1,.2,.7,1, 1,-1,-1,.2,.7,1, -1,1,-1,.2,.7,1, 1,1,-1,.2,.7,1,
-1,-1,-1,.4,1,.5, -1,-1,1,.4,1,.5, -1,1,1,.4,1,.5, -1,-1,-1,.4,1,.5, -1,1,1,.4,1,.5, -1,1,-1,.4,1,.5,
1,-1,1,1,.8,.2, 1,-1,-1,1,.8,.2, 1,1,-1,1,.8,.2, 1,-1,1,1,.8,.2, 1,1,-1,1,.8,.2, 1,1,1,1,.8,.2,
-1,1,1,.7,.4,1, 1,1,1,.7,.4,1, 1,1,-1,.7,.4,1, -1,1,1,.7,.4,1, 1,1,-1,.7,.4,1, -1,1,-1,.7,.4,1,
-1,-1,-1,.3,.8,.9, 1,-1,-1,.3,.8,.9, 1,-1,1,.3,.8,.9, -1,-1,-1,.3,.8,.9, 1,-1,1,.3,.8,.9, -1,-1,1,.3,.8,.9
]);
const PRESETS = {'ultra-low':.55,low:.7,medium:.85,high:1};
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function matPerspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
function matMultiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function modelAt(t){const a=t*.00045,b=t*.00031,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);return new Float32Array([ca,sa*sb,sa*cb,0,0,cb,-sb,0,-sa,ca*sb,ca*cb,0,0,0,-4.2,1]);}
function profile(){const ram=Number(navigator.deviceMemory)||null,cores=Number(navigator.hardwareConcurrency)||null,pixels=Math.round((screen.width||1)*(screen.height||1)*(devicePixelRatio||1)**2);let n=2;if(ram)n+=ram>=8?2:ram>=4?1:-1;if(cores)n+=cores>=8?2:cores>=4?1:-1;if(pixels>8e6)n--;return{memoryGB:ram,logicalCores:cores,screenPixels:pixels,estimatedTier:n>=5?'high':n>=3?'medium':'low',note:'Estimación heurística. El navegador no expone la VRAM exacta ni todos los datos del hardware.'};}
export class NanoXR{
 static version = '0.1.3';
 static getDeviceProfile(){return profile();}
 static getQualityPresets(){return Object.keys(PRESETS);}
 constructor({canvas,quality='low',autoOptimize=true,sceneRenderer=null,handStyle={visible:true,mode:'joints',color:[0.25,0.85,1],opacity:0.85,scale:1}}={}){if(!canvas)throw Error('NanoXR needs a canvas element.');this.canvas=canvas;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance'});if(!this.gl)throw Error('WebGL2 is not available.');this.device=profile();this.quality=PRESETS[quality]?quality:(this.device.estimatedTier==='high'?'high':'low');this.scale=PRESETS[this.quality];this.autoOptimize=autoOptimize;this.sceneRenderer=typeof sceneRenderer==='function'?sceneRenderer:null;this.handStyle={visible:true,mode:'joints',color:[0.25,0.85,1],opacity:0.85,scale:1,...handStyle};this.running=false;this.session=null;this.frames=0;this.fps=0;this.last=performance.now();this.samples=[];const gl=this.gl,p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,VS));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));this.program=p;this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);this.loc={p:gl.getAttribLocation(p,'p'),c:gl.getAttribLocation(p,'c'),vp:gl.getUniformLocation(p,'vp'),model:gl.getUniformLocation(p,'model')};this.resize();this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);}
 setXRBridge(bridge){this.bridge=bridge||null;return this;}
 setSceneRenderer(renderer){if(renderer!==null&&typeof renderer!=='function')throw new TypeError('Scene renderer must be a function or null.');this.sceneRenderer=renderer;return this;}
 setHandStyle(options={}){this.handStyle={...this.handStyle,...options};return this.handStyle;}
 resize(){const d=Math.min(devicePixelRatio||1,2)*this.scale,w=Math.max(1,Math.floor(this.canvas.clientWidth*d)),h=Math.max(1,Math.floor(this.canvas.clientHeight*d));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}this.gl.viewport(0,0,w,h);}
 setQuality(q){if(!(q in PRESETS))throw Error('Unknown quality preset: '+q);this.quality=q;this.scale=PRESETS[q];this.resize();}
 setAutoOptimize(v){this.autoOptimize=!!v;}
 adapt(dt){if(!this.autoOptimize||this.session)return;this.samples.push(dt);if(this.samples.length<90)return;const avg=this.samples.reduce((a,b)=>a+b,0)/this.samples.length;this.samples.length=0;if(avg>24)this.scale=Math.max(.5,this.scale-.05);else if(avg<15.5)this.scale=Math.min(1,this.scale+.025);this.resize();}
 draw(vp,time,viewport,frameContext={}){const g=this.gl;if(viewport)g.viewport(viewport.x,viewport.y,viewport.width,viewport.height);g.enable(g.DEPTH_TEST);g.clearColor(.025,.045,.075,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(this.sceneRenderer){this.sceneRenderer({gl:g,program:this.program,vp,time,engine:this,...frameContext});return;}g.useProgram(this.program);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);g.enableVertexAttribArray(this.loc.p);g.vertexAttribPointer(this.loc.p,3,g.FLOAT,false,24,0);g.enableVertexAttribArray(this.loc.c);g.vertexAttribPointer(this.loc.c,3,g.FLOAT,false,24,12);g.uniformMatrix4fv(this.loc.vp,false,vp);g.uniformMatrix4fv(this.loc.model,false,modelAt(time));g.drawArrays(g.TRIANGLES,0,V.length/6);}
 render(t){if(!this.running)return;const dt=t-this.last;this.last=t;this.adapt(dt);this.frames++;if(t-this.fpsTime>=500){this.fps=Math.round(this.frames*1000/(t-this.fpsTime));this.frames=0;this.fpsTime=t;this.onStats?.({fps:this.fps,resolutionScale:this.scale,quality:this.quality});}this.draw(matPerspective(Math.PI/3,this.canvas.width/Math.max(1,this.canvas.height),.1,100),t);this.raf=requestAnimationFrame(x=>this.render(x));}
 start(){if(this.running)return;this.running=true;this.last=this.fpsTime=performance.now();this.raf=requestAnimationFrame(t=>this.render(t));}
 stop(){this.running=false;cancelAnimationFrame(this.raf);}
 async isWebXRSupported(mode='immersive-vr'){return !!(navigator.xr&&await navigator.xr.isSessionSupported(mode).catch(()=>false));}
 async enterVR(){if(!navigator.xr)throw Error('WebXR unavailable. Use a compatible browser and HTTPS.');if(this.session)return this.session;this.stop();const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});await this.gl.makeXRCompatible();const layer=new XRWebGLLayer(s,this.gl,{antialias:false});await s.updateRenderState({baseLayer:layer});this.session=s;this.refSpace=await s.requestReferenceSpace('local');s.addEventListener('end',()=>{this.session=null;this.refSpace=null;this.resize();this.start();},{once:true});s.requestAnimationFrame((t,f)=>this.renderXR(t,f));return s;}
 renderXR(t,frame){const s=this.session;if(!s)return;const pose=frame.getViewerPose(this.refSpace);if(pose){const g=this.gl;g.bindFramebuffer(g.FRAMEBUFFER,s.renderState.baseLayer.framebuffer);const inputs=this.bridge?.readInputs(frame,this.refSpace,s)||[];const hands=this.bridge?.readHands(frame,this.refSpace,s)||[];for(const v of pose.views){const vp=s.renderState.baseLayer.getViewport(v);this.draw(matMultiply(new Float32Array(v.projectionMatrix),new Float32Array(v.transform.inverse.matrix)),t,vp,{frame,view:v,pose,inputs,hands,handStyle:this.handStyle});}}s.requestAnimationFrame((nt,nf)=>this.renderXR(nt,nf));}
 async exitVR(){if(this.session)await this.session.end();}
 dispose(){this.stop();if(this.session)this.session.end();window.removeEventListener('resize',this.resizeHandler);this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program);}
}
