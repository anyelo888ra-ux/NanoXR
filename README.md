# NanoXR

A lightweight, dependency-free WebGL2 3D engine with a scene graph and WebXR bridge. **v0.2.0 introduces the first real 3D core.**

## v0.2.0
- WebGL2 renderer with depth testing and basic directional lighting.
- Scene graph: `NanoXRScene`, `NanoXRNode`, `NanoXRMesh`.
- Box, sphere and plane geometry.
- Color materials and wireframe mode.
- Perspective camera.
- XR rendering uses per-eye view and projection matrices from WebXR.
- Existing bridge, adaptive resolution, diagnostics, Guardian and Lite modules remain available.

This is a first 3D foundation, not a full game engine: physics, glTF loading, textures, shadows, animation mixer, built-in hand meshes and production WebGPU renderer are not implemented yet.

## CDN
```js
import {NanoXR,NanoXRScene,NanoXRNode,NanoXRMesh,NanoXRGeometry,NanoXRMaterial} from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.2.0/nanoxr.js';
```

## First scene
```html
<canvas id="view" style="width:100%;height:480px;display:block"></canvas>
<script type="module">
import {NanoXR,NanoXRScene,NanoXRMesh,NanoXRGeometry,NanoXRMaterial} from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.2.0/nanoxr.js';
const engine=new NanoXR({canvas:document.querySelector('#view'),quality:'low'});
const scene=new NanoXRScene();
const cube=new NanoXRMesh(NanoXRGeometry.box(1.5,1.5,1.5),new NanoXRMaterial({color:[.15,.75,1]}),{name:'NanoXR Cube'});
scene.add(cube);engine.setScene(scene).start();
</script>
```
The default constructor creates a starter cube. Pass a scene or call `engine.setScene(scene)` to replace it.

## Scene graph
```js
const scene=new NanoXRScene();
const group=new NanoXRNode({name:'Group',position:[0,1,0]});
const orb=new NanoXRMesh(NanoXRGeometry.sphere(.5,24,16),new NanoXRMaterial({color:[1,.4,.2]}));
group.add(orb);scene.add(group);
group.rotation.y=.4; // radians
```
Geometry factories: `box(width,height,depth)`, `sphere(radius,widthSegments,heightSegments)`, `plane(width,height)`. Transforms are arrays: position, Euler rotation in radians, and scale.

## WebXR
```js
import {NanoXRWebXRBridge} from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.2.0/nanoxr-bridge.js';
engine.setXRBridge(new NanoXRWebXRBridge());
// Call engine.enterVR() from a user click handler after checking support.
```
The renderer uses the WebXR view/projection matrices. A secure context, compatible browser/headset and permission are required. Controller and hand-joint data are normalized by the bridge; built-in 3D controller and hand models are future work.

## Other modules
`./bridge`, `./guardian`, `./lite`, `./os`. The Guardian still requires an application-pinned public key and trusted policy endpoint. The renderer-adapter selector is not a WebGPU renderer.

## Development
Run `npm test`. CI checks syntax and smoke tests. Real browser/GPU/headset testing is still required; Node tests cannot certify graphics drivers.

## Roadmap
1. v0.2.0 scene graph and WebGL2 renderer.
2. Transform hierarchy and resource lifecycle improvements.
3. UVs, textures, glTF loading and animation.
4. XR controller and hand visualization.
5. Real WebGPU backend and device test matrix.

MIT License.
