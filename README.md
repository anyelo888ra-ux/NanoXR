# NanoXR

Lightweight, dependency-free WebGL2 / WebXR engine starter focused on browser 3D and adaptive performance on modest hardware.

## v0.1.0
- WebGL2 renderer with a built-in animated 3D test object.
- WebXR immersive-VR session support when available.
- Heuristic device profile using browser-exposed signals such as navigator.deviceMemory and navigator.hardwareConcurrency.
- Ultra Low, Low, Medium and High presets.
- Basic adaptive render-resolution scaling.
- No third-party runtime dependencies.

## Quick start

```html
<canvas id="view"></canvas>
<script type="module">
  import { NanoXR } from './nanoxr.js';
  const engine = new NanoXR({ canvas: document.querySelector('#view'), quality: 'low', autoOptimize: true });
  engine.onStats = stats => console.log(stats);
  engine.start();
  document.querySelector('#vr')?.addEventListener('click', () => engine.enterVR().catch(console.error));
</script>
```

## API
- new NanoXR({ canvas, quality, autoOptimize })
- NanoXR.getDeviceProfile() / NanoXR.getQualityPresets()
- engine.start() / engine.stop()
- engine.setQuality('ultra-low' | 'low' | 'medium' | 'high')
- engine.setAutoOptimize(boolean)
- engine.isWebXRSupported('immersive-vr')
- engine.enterVR() / engine.exitVR() / engine.dispose()

## Limitations
Browsers do not expose exact GPU VRAM and cannot guarantee a specific FPS. Device detection is an estimate. Adaptive scaling reacts to measured frame times; it cannot guarantee 30 or 60 FPS on every device. Real WebXR requires a compatible browser/headset and a secure context (HTTPS or localhost). This is a starter engine, not a complete game engine.

Serve over HTTP/HTTPS; ES modules generally do not work from file://.

## License
MIT. See LICENSE.
