import assert from 'node:assert/strict';
import { NanoXRUpdateGuardian, NanoXRAutoRenderer } from '../nanoxr-guardian.js';
import { NanoXRLite } from '../nanoxr-lite.js';

const guardian = new NanoXRUpdateGuardian({ version: '0.1.2', publicKey: 'unused' });
assert.equal(guardian.evaluate({ minSafeVersion: '0.1.2' }).mode, 'full');
assert.equal(guardian.evaluate({ minSafeVersion: '0.1.3' }).mode, 'lite-only');
assert.equal(guardian.evaluate({ minSafeVersion: '0.1.2', latestVersion: '0.9.0' }).updateRequired, false);

const attempts = [];
const auto = new NanoXRAutoRenderer({
  webgpu: { async initialize() { attempts.push('webgpu'); throw new Error('unsupported'); } },
  webgl2: { async initialize() { attempts.push('webgl2'); }, render() { return 'ok'; } }
});
const selected = await auto.initialize();
assert.deepEqual(attempts, ['webgpu', 'webgl2']);
assert.equal(selected.renderer, 'webgl2');
assert.equal(auto.render(), 'ok');
auto.dispose();
assert.equal(typeof NanoXRLite, 'function');
console.log('NanoXR smoke tests passed.');
