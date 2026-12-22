# NanoXR

Lightweight, dependency-free WebGL2 / WebXR engine starter focused on browser 3D and adaptive performance on modest hardware.

## Current version

The version is maintained in `package.json`. Releases are created automatically by GitHub Actions.

## Use NanoXR from the public CDN

Latest development build (may change):

```js
import { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr.js';
```

Recommended: pin a released version so updates do not unexpectedly change your app. Replace `0.1.0` with the version you want:

```js
import { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.1.0/nanoxr.js';
```

No API key or separate server is required to download the library. Your app still needs to run on HTTP/HTTPS (ES modules do not work from `file://`).

## Create a release

1. Open the repository's **Actions** tab.
2. Select **NanoXR Release**.
3. Click **Run workflow** and choose patch, minor, or major.
4. The workflow increments the version in `package.json`, updates `NanoXR.version`, commits the change to `main`, creates a Git tag and GitHub Release, then requests a jsDelivr cache purge.
5. The versioned CDN URL is `https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@vX.Y.Z/nanoxr.js`.

The workflow needs the repository's normal GitHub Actions write permission. If GitHub blocks pushes from Actions, enable **Settings → Actions → General → Workflow permissions → Read and write permissions**.

## Features
- WebGL2 renderer with a built-in animated 3D test object.
- WebXR immersive-VR session support when available.\n- Optional WebXR bridge translating viewer, controller, gamepad and hand-joint data into stable NanoXR records.\n- Custom scene-renderer hook: keep the default animated cube or replace it with your own map/world renderer.\n- Configurable hand-rendering preferences exposed to custom renderers.
- Heuristic device profile using browser-exposed signals such as `navigator.deviceMemory` and `navigator.hardwareConcurrency`.
- Ultra Low, Low, Medium and High presets.
- Basic adaptive render-resolution scaling.
- No third-party runtime dependencies.

## Quick start

```html
<canvas id="view"></canvas>
<script type="module">
  import { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.1.0/nanoxr.js';
  const engine = new NanoXR({ canvas: document.querySelector('#view'), quality: 'low', autoOptimize: true });
  engine.onStats = stats => console.log(stats);
  engine.start();
</script>
```

## API
- `new NanoXR({ canvas, quality, autoOptimize })`
- `NanoXR.getDeviceProfile()` / `NanoXR.getQualityPresets()`
- `engine.start()` / `engine.stop()`
- `engine.setQuality('ultra-low' | 'low' | 'medium' | 'high')`
- `engine.setAutoOptimize(boolean)` / `engine.setSceneRenderer(fn | null)` / `engine.setXRBridge(bridge)` / `engine.setHandStyle(options)`
- `engine.isWebXRSupported('immersive-vr')`
- `engine.enterVR()` / `engine.exitVR()` / `engine.dispose()`

## WebXR bridge and custom scenes\n\nThe bridge converts native WebXR input and hand tracking into NanoXR-friendly records. Attach it before entering VR:\n\n```js\nimport { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr.js';\nimport { NanoXRWebXRBridge } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr-bridge.js';\n\nconst engine = new NanoXR({ canvas: document.querySelector('#view') });\nengine.setXRBridge(new NanoXRWebXRBridge());\nengine.setHandStyle({ visible: true, mode: 'joints', color: [0.2, 0.8, 1], opacity: 0.9, scale: 1 });\nengine.setSceneRenderer(({ gl, vp, time, inputs, hands, view }) => {\n  // Render your map/world here with WebGL.\n  // inputs and hands are normalized by NanoXRWebXRBridge.\n});\n```\n\nWhen no custom renderer is provided, NanoXR keeps its built-in rotating cube as the default test scene. The renderer callback receives the current XR frame context in VR and can draw a full map instead. Hand style is configuration metadata for your renderer; NanoXR does not ship a hand mesh yet.\n\n## NanoXR OS helper module

The optional `nanoxr-os.js` module adds small browser-side helpers for app registries, desktop spatial navigation, WebXR controller-pose sampling, safe external navigation and virtual-key input.

```js
import { NanoXRApps, NanoXRSpatial, NanoXRInput, NanoXRNavigator } from
  'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr-os.js';

const apps = new NanoXRApps();
apps.register({ id: 'hello', name: 'Hello', launch: () => console.log('Hello NanoXR') });
await apps.open('hello');

const movement = new NanoXRSpatial({ element: document.querySelector('.room') }).start();
movement.update(); // call from your animation loop
const controllers = new NanoXRInput();
// controllers.update(frame, referenceSpace, session) inside a WebXR frame callback
const browser = new NanoXRNavigator();
browser.open('https://www.google.com');
```

This helper module does not bypass iframe, CORS, authentication, network or website security restrictions. Websites that refuse embedding must open in a regular browser tab. Controller pose data is available only when the active WebXR session and device expose it.

## Limitations
Browsers do not expose exact GPU VRAM and cannot guarantee a specific FPS. Device detection is an estimate. Adaptive scaling reacts to measured frame times; it cannot guarantee 30 or 60 FPS on every device. Real WebXR requires a compatible browser/headset and a secure context (HTTPS or localhost). This is a starter engine, not a complete game engine.

## License
MIT. See LICENSE.
