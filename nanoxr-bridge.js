/**
 * NanoXR WebXR compatibility bridge.
 * Converts native WebXR frame/input/hand data into stable NanoXR records.
 */
const JOINTS = [
  'wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip',
  'index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-phalanx-intermediate','index-finger-phalanx-distal','index-finger-tip',
  'middle-finger-metacarpal','middle-finger-phalanx-proximal','middle-finger-phalanx-intermediate','middle-finger-phalanx-distal','middle-finger-tip',
  'ring-finger-metacarpal','ring-finger-phalanx-proximal','ring-finger-phalanx-intermediate','ring-finger-phalanx-distal','ring-finger-tip',
  'pinky-finger-metacarpal','pinky-finger-phalanx-proximal','pinky-finger-phalanx-intermediate','pinky-finger-phalanx-distal','pinky-finger-tip'
];
function poseRecord(pose){
  if(!pose)return null;
  const t=pose.transform,p=t.position,q=t.orientation;
  return {position:{x:p.x,y:p.y,z:p.z},orientation:{x:q.x,y:q.y,z:q.z,w:q.w},matrix:new Float32Array(t.matrix),emulated:!!pose.emulatedPosition};
}
export class NanoXRWebXRBridge{
  constructor({jointNames=JOINTS,includeGamepad=true}={}){
    this.jointNames=[...jointNames];this.includeGamepad=includeGamepad;this.lastFrame=null;
  }
  readInputs(frame,referenceSpace,session){
    if(!frame||!referenceSpace||!session)return [];
    const records=[];
    for(const source of session.inputSources||[]){
      const grip=source.gripSpace?poseRecord(frame.getPose(source.gripSpace,referenceSpace)):null;
      const ray=source.targetRaySpace?poseRecord(frame.getPose(source.targetRaySpace,referenceSpace)):null;
      let axes=[],buttons=[];
      if(this.includeGamepad&&source.gamepad){
        axes=Array.from(source.gamepad.axes||[]);
        buttons=Array.from(source.gamepad.buttons||[],b=>({value:b.value,pressed:!!b.pressed,touched:!!b.touched}));
      }
      records.push({handedness:source.handedness||'none',targetRayMode:source.targetRayMode||'unknown',profiles:[...(source.profiles||[])],grip,ray,axes,buttons,hasHand:!!source.hand});
    }
    this.lastFrame={inputs:records};
    return records;
  }
  readHands(frame,referenceSpace,session){
    if(!frame||!referenceSpace||!session)return [];
    const hands=[];
    for(const source of session.inputSources||[]){
      if(!source.hand)continue;
      const joints={};
      for(const name of this.jointNames){
        const space=source.hand.get(name);
        if(!space)continue;
        const pose=frame.getJointPose?frame.getJointPose(space,referenceSpace):frame.getPose(space,referenceSpace);
        const record=poseRecord(pose);
        if(record){
          const radius=pose.radius;
          joints[name]={...record,radius:Number.isFinite(radius)?radius:null};
        }
      }
      hands.push({handedness:source.handedness||'none',joints,available:Object.keys(joints).length>0});
    }
    return hands;
  }
  readFrame(frame,referenceSpace,session){
    const pose=frame?.getViewerPose?.(referenceSpace)||null;
    return {viewer:pose?{transform:poseRecord({transform:pose.transform}),views:pose.views.map(v=>({eye:v.eye,projectionMatrix:new Float32Array(v.projectionMatrix),transform:poseRecord({transform:v.transform})}))}:null,
      inputs:this.readInputs(frame,referenceSpace,session),hands:this.readHands(frame,referenceSpace,session)};
  }
  static getJointNames(){return [...JOINTS];}
}
export { JOINTS as NANOXR_HAND_JOINTS };
