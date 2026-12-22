/**
 * NanoXR OS helpers — lightweight browser-side utilities.
 * Import alongside NanoXR; no server, API key or dependency required.
 */
export class NanoXRApps {
  constructor(){this.apps=new Map();}
  register({id,name,icon='◇',launch,description=''}){if(!id||typeof launch!=='function')throw new TypeError('App requires id and launch().');this.apps.set(id,{id,name:name||id,icon,launch,description});return this;}
  remove(id){return this.apps.delete(id);}
  list(){return [...this.apps.values()].map(({launch,...meta})=>meta);}
  async open(id,context={}){const app=this.apps.get(id);if(!app)throw new Error('App not found: '+id);return app.launch(context);}
}
export class NanoXRSpatial {
  constructor({element,step=28,turnStep=5}={}){this.element=element;this.step=step;this.turnStep=turnStep;this.x=0;this.z=0;this.yaw=0;this.keys=new Set();this.onKey=e=>{if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const k=e.key.toLowerCase();if(['w','a','s','d','q','e'].includes(k)){this.keys.add(k);e.preventDefault();}};this.onUp=e=>this.keys.delete(e.key.toLowerCase());}
  start(){window.addEventListener('keydown',this.onKey);window.addEventListener('keyup',this.onUp);return this;}
  update(){if(this.keys.has('w'))this.z-=this.step;if(this.keys.has('s'))this.z+=this.step;if(this.keys.has('a'))this.x-=this.step;if(this.keys.has('d'))this.x+=this.step;if(this.keys.has('q'))this.yaw-=this.turnStep;if(this.keys.has('e'))this.yaw+=this.turnStep;if(this.element)this.element.style.transform='translate3d('+this.x+'px,0,'+this.z+'px) rotateY('+this.yaw+'deg)';return{x:this.x,z:this.z,yaw:this.yaw};}
  stop(){window.removeEventListener('keydown',this.onKey);window.removeEventListener('keyup',this.onUp);}
}
export class NanoXRInput {
  constructor(){this.controllers=[];}
  update(frame,referenceSpace,session){this.controllers=[];if(!frame||!referenceSpace||!session)return this.controllers;for(const source of session.inputSources||[]){if(!source.gripSpace&&!source.targetRaySpace)continue;const grip=source.gripSpace?frame.getPose(source.gripSpace,referenceSpace):null;const ray=source.targetRaySpace?frame.getPose(source.targetRaySpace,referenceSpace):null;this.controllers.push({handedness:source.handedness||'none',targetRayMode:source.targetRayMode,grip:grip?.transform||null,ray:ray?.transform||null,gamepad:source.gamepad||null});}return this.controllers;}
}
export class NanoXRNavigator {
  constructor({target='_blank'}={}){this.target=target;}
  open(value){const url=new URL(value,location.href);if(!['http:','https:'].includes(url.protocol))throw new Error('Only HTTP and HTTPS URLs are supported.');return window.open(url.href,this.target,'noopener,noreferrer');}
}
export class NanoXRKeyboard {
  constructor({root,input}={}){this.root=root;this.input=input;this.onClick=e=>{const key=e.target.closest('[data-key]')?.dataset.key;if(!key||!this.input)return;this.input.value=key==='Backspace'?this.input.value.slice(0,-1):this.input.value+key;this.input.dispatchEvent(new Event('input',{bubbles:true}));};}
  attach(){this.root?.addEventListener('click',this.onClick);return this;}
  detach(){this.root?.removeEventListener('click',this.onClick);}
}
