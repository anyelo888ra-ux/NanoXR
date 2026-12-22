# NanoXR

Lightweight browser 3D/XR engine starter. The current core release is WebGL2-based; optional modules provide diagnostics, security-policy verification, renderer-adapter selection and a minimal fallback renderer.

## Current version

The package version is maintained in `package.json`. The release workflow creates versioned GitHub Releases and CDN tags.

## Install from CDN

Pin a release instead of using the moving `main` branch:

```js
import { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@v0.1.2/nanoxr.js';
import { NanoXRDebugConsole, NanoXRUpdateGuardian, NanoXRSelfTest, NanoXRAutoRenderer } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr-guardian.js';
import { NanoXRLite } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr-lite.js';
```

Use HTTPS or localhost for browser modules and WebXR.

## Diagnostics

```js
const debug = new NanoXRDebugConsole({ version: NanoXR.version }).start();
// Press Ctrl + Shift + F10 to open/close the diagnostics panel.
debug.log('info', 'Application initialized');
const report = await NanoXRSelfTest.run();
console.table(report.results);
```

The console records browser errors and unhandled promise rejections. It deliberately does not inspect form values, passwords, tokens or page storage. Call `debug.dispose()` when the application shuts down.

## Signed security updates

NanoXRUpdateGuardian verifies an Ed25519-signed policy using a public key pinned by the consuming application. The signed envelope has this shape:

```js
{ payload: '<exact UTF-8 JSON payload>', signature: '<base64 Ed25519 signature>' }
```

Payload example (the signature must be generated over the exact payload string):

```json
{"minSafeVersion":"0.2.0","latestVersion":"0.2.1","expiresAt":"2027-01-01T00:00:00Z","releaseUrl":"https://github.com/anyelo888ra-ux/NanoXR/releases","securityMessage":"Update required to receive a critical security fix."}
```

```js
const guardian = new NanoXRUpdateGuardian({
  version: NanoXR.version,
  publicKey: 'YOUR_PINNED_ED25519_PUBLIC_KEY_BASE64',
  policyUrl: 'https://YOUR-TRUSTED-HOST/nanoxr-security.json',
  graceMs: 72 * 60 * 60 * 1000
});
const status = await guardian.check();
if (status.mode === 'lite-only') {
  // Do not start vulnerable full features. Preserve project data and show the official update link.
  const fallback = new NanoXRLite({ canvas: document.querySelector('canvas') }).start();
}
```

Do not invent a public key or trust unsigned JSON. Keep the Ed25519 private key offline; never publish it in this repository or a browser app. A consuming app may pass a previously verified policy and its verification timestamp to `check({ lastVerifiedPolicy, lastVerifiedAt })` for the configured offline grace period. The module does not silently persist security state. See [SECURITY.md](./SECURITY.md).

**Deployment status:** this repository does not yet publish a signed policy or a production pinned public key. The Guardian is a verification component; maintainers must provision the signing key and trusted policy endpoint before mandatory remote policy checks can be enforced in production.

## Renderer selection

`NanoXRAutoRenderer` tries supplied backend adapters in order: WebGPU first, then WebGL2. It only selects a backend after its `initialize()` succeeds. Each adapter must implement its own `initialize(context)`, `render(...args)` and optional `dispose()`. The existing `NanoXR` core currently creates a WebGL2 context directly; a complete native WebGPU renderer and integration into the core are still future work. The adapter selector does not pretend that API detection alone means WebGPU rendering is working.

## Lite fallback

`NanoXRLite` is an intentionally small WebGL2 fallback with a minimal animated triangle and start/stop/dispose lifecycle. It is not feature-equivalent to the full engine and cannot recover if WebGL2 itself is unavailable or the GPU process is lost.

## Existing engine and WebXR bridge

```js
import { NanoXR } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr.js';
import { NanoXRWebXRBridge } from 'https://cdn.jsdelivr.net/gh/anyelo888ra-ux/NanoXR@main/nanoxr-bridge.js';
const engine = new NanoXR({ canvas: document.querySelector('#view'), quality: 'low', autoOptimize: true });
engine.setXRBridge(new NanoXRWebXRBridge());
engine.start();
```

The bridge normalizes WebXR viewer, controller, gamepad and hand-joint data. Hand style is metadata for a custom renderer; the current engine does not include a built-in hand mesh renderer.

## Tests and release

Run `npm test` for smoke tests. The GitHub Actions release workflow validates JavaScript syntax and runs the smoke tests before publishing. Use the repository Actions tab to create a patch, minor or major release.

## Limitations

Browser GPU information is incomplete; device profiles are estimates. WebXR requires a compatible browser/device and secure context. WebGPU support varies and must be validated by actual backend initialization. NanoXR is an evolving engine, not a security boundary for untrusted websites or scripts.

## License

MIT. See [LICENSE](./LICENSE).
