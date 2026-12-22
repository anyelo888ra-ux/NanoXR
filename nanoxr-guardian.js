/**
 * NanoXR Guardian: signed security policy, diagnostics and capability checks.
 * Security policy format: { payload: "<exact JSON string>", signature: "<base64 Ed25519>" }.
 * The public key must be pinned by the application. Never trust an unsigned remote policy.
 */
const bytesFromBase64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const compareVersion = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return Math.sign(d); }
  return 0;
};
const editable = el => !!el?.closest?.('input,textarea,select,[contenteditable="true"]');

export class NanoXRUpdateGuardian {
  constructor({ version, publicKey, policyUrl = null, graceMs = 72 * 60 * 60 * 1000, fetchImpl = globalThis.fetch } = {}) {
    if (!version) throw new TypeError('NanoXR Guardian requires the installed engine version.');
    this.version = version; this.publicKey = publicKey; this.policyUrl = policyUrl;
    this.graceMs = graceMs; this.fetchImpl = fetchImpl; this.lastVerifiedAt = 0;
  }
  async verify(envelope) {
    if (!this.publicKey) throw new Error('No pinned Ed25519 public key configured.');
    if (!envelope || typeof envelope.payload !== 'string' || typeof envelope.signature !== 'string') throw new Error('Malformed signed security policy.');
    if (!globalThis.crypto?.subtle) throw new Error('Web Crypto is unavailable; signed policy cannot be verified.');
    const key = await globalThis.crypto.subtle.importKey('raw', bytesFromBase64(this.publicKey), { name: 'Ed25519' }, false, ['verify']);
    const ok = await globalThis.crypto.subtle.verify({ name: 'Ed25519' }, key, bytesFromBase64(envelope.signature), new TextEncoder().encode(envelope.payload));
    if (!ok) throw new Error('Security policy signature is invalid.');
    const policy = JSON.parse(envelope.payload);
    if (!policy.minSafeVersion || !Number.isFinite(Date.parse(policy.expiresAt))) throw new Error('Security policy is missing required fields.');
    if (policy.issuedAt && Date.parse(policy.issuedAt) > Date.now() + 5 * 60 * 1000) throw new Error('Security policy issue date is in the future.');
    if (Date.parse(policy.expiresAt) <= Date.now()) throw new Error('Signed security policy has expired.');
    this.lastVerifiedAt = Date.now();
    return policy;
  }
  async check({ envelope = null, lastVerifiedPolicy = null, lastVerifiedAt = 0 } = {}) {
    try {
      if (!envelope && this.policyUrl) {
        if (!this.fetchImpl) throw new Error('Fetch is unavailable.');
        const response = await this.fetchImpl(this.policyUrl, { cache: 'no-store', credentials: 'omit' });
        if (!response.ok) throw new Error('Security policy request failed: HTTP ' + response.status);
        envelope = await response.json();
      }
      if (!envelope) throw new Error('No signed security policy was supplied.');
      const policy = await this.verify(envelope);
      return this.evaluate(policy, 'online');
    } catch (error) {
      const age = Date.now() - Number(lastVerifiedAt || 0);
      if (lastVerifiedPolicy && age >= 0 && age <= this.graceMs) return { ...this.evaluate(lastVerifiedPolicy, 'offline-grace'), error: error.message, graceRemainingMs: this.graceMs - age };
      return { status: 'unknown', mode: 'restricted', reason: error.message, updateRequired: true, offline: true };
    }
  }
  evaluate(policy, source = 'verified') {
    const vulnerable = compareVersion(this.version, policy.minSafeVersion) < 0;
    return {
      status: vulnerable ? 'vulnerable' : 'safe',
      mode: vulnerable ? 'lite-only' : 'full',
      installedVersion: this.version,
      minimumSafeVersion: policy.minSafeVersion,
      latestVersion: policy.latestVersion || null,
      updateRequired: vulnerable,
      reason: vulnerable ? (policy.securityMessage || 'This version is below the minimum security version.') : 'Installed version meets the signed security baseline.',
      releaseUrl: policy.releaseUrl || null,
      source
    };
  }
}

export class NanoXRDebugConsole {
  constructor({ version = 'unknown', shortcut = { ctrl: true, shift: true, key: 'F10' }, parent = document.body } = {}) {
    this.version = version; this.shortcut = shortcut; this.parent = parent; this.entries = [];
    this.onKey = event => {
      if (editable(event.target)) return;
      if (event.key === shortcut.key && event.ctrlKey === !!shortcut.ctrl && event.shiftKey === !!shortcut.shift && !event.altKey) {
        event.preventDefault(); this.toggle();
      }
    };
    this.onError = event => this.log('error', event.message || 'Window error', { source: event.filename, line: event.lineno });
    this.onReject = event => this.log('error', 'Unhandled promise rejection', { reason: String(event.reason?.message || event.reason) });
  }
  start() {
    if (this.started) return this; this.started = true;
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('error', this.onError);
    window.addEventListener('unhandledrejection', this.onReject);
    this.log('info', 'NanoXR Debug Console ready', { version: this.version, shortcut: 'Ctrl + Shift + F10' });
    return this;
  }
  log(level, message, details = null) {
    const item = { time: new Date().toISOString(), level, message: String(message), details };
    this.entries.push(item); if (this.entries.length > 300) this.entries.shift();
    if (this.panel) this.render();
    return item;
  }
  toggle() { if (this.panel) { this.panel.remove(); this.panel = null; } else this.show(); }
  show() {
    if (!this.parent || this.panel) return;
    const panel = document.createElement('section');
    panel.setAttribute('aria-label', 'NanoXR diagnostics');
    Object.assign(panel.style, { position: 'fixed', zIndex: '2147483647', right: '12px', bottom: '12px', width: 'min(560px, calc(100vw - 24px))', maxHeight: '65vh', overflow: 'auto', background: '#101722', color: '#e8f2ff', border: '1px solid #4a789b', borderRadius: '10px', padding: '12px', font: '12px/1.5 ui-monospace,monospace', boxShadow: '0 8px 32px #0009' });
    const header = document.createElement('header'); header.textContent = 'NanoXR Debug · v' + this.version + ' · Ctrl+Shift+F10';
    const close = document.createElement('button'); close.textContent = 'Close'; close.style.cssFloat = 'right'; close.onclick = () => this.toggle(); header.append(close);
    const body = document.createElement('pre'); body.style.whiteSpace = 'pre-wrap'; body.style.overflowWrap = 'anywhere';
    panel.append(header, body); this.parent.append(panel); this.panel = panel; this.body = body; this.render();
  }
  render() { if (this.body) this.body.textContent = this.entries.slice(-100).map(x => '[' + x.time + '] ' + x.level.toUpperCase() + ' ' + x.message + (x.details ? '\n' + JSON.stringify(x.details) : '')).join('\n\n'); }
  dispose() {
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('error', this.onError);
    window.removeEventListener('unhandledrejection', this.onReject); this.panel?.remove(); this.panel = null; this.started = false;
  }
}

export class NanoXRSelfTest {
  static async run() {
    const results = [];
    const add = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
    add('WebGL2 API', typeof WebGL2RenderingContext !== 'undefined');
    let gl = null;
    try { const canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2'); add('WebGL2 context', !!gl, gl ? 'Context created' : 'Unavailable'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
    catch (error) { add('WebGL2 context', false, error.message); }
    add('WebGPU API', !!globalThis.navigator?.gpu, navigator?.gpu ? 'API exposed; adapter still needs validation' : 'Unavailable');
    add('WebXR API', !!globalThis.navigator?.xr, navigator?.xr ? 'API exposed; session depends on device and permissions' : 'Unavailable');
    add('Web Crypto', !!globalThis.crypto?.subtle);
    return { version: '1', passed: results.every(x => x.ok), results, timestamp: new Date().toISOString() };
  }
}

/**
 * Selects a supplied backend by attempting real initialization. The core engine's
 * WebGPU renderer must be provided as a renderer adapter; otherwise WebGL2 is used.
 */
export class NanoXRAutoRenderer {
  constructor({ webgpu = null, webgl2 = null } = {}) { this.backends = { webgpu, webgl2 }; this.active = null; this.name = null; }
  async initialize(context = {}) {
    const order = [ ['webgpu', this.backends.webgpu], ['webgl2', this.backends.webgl2] ];
    const errors = [];
    for (const [name, backend] of order) {
      if (!backend || typeof backend.initialize !== 'function') continue;
      try { await backend.initialize(context); this.active = backend; this.name = name; return { renderer: name, fallback: name !== 'webgpu', errors }; }
      catch (error) { errors.push({ renderer: name, message: error.message }); try { backend.dispose?.(); } catch {} }
    }
    throw new Error('No NanoXR renderer backend could initialize: ' + JSON.stringify(errors));
  }
  render(...args) { if (!this.active) throw new Error('Call initialize() before render().'); return this.active.render?.(...args); }
  dispose() { this.active?.dispose?.(); this.active = null; this.name = null; }
}
