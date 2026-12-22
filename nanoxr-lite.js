/**
 * NanoXR Lite — small emergency WebGL2 fallback.
 * It intentionally exposes only a clear screen, a rotating triangle and lifecycle methods.
 */
export class NanoXRLite {
  static version = '0.1.0-lite';
  constructor({ canvas, background = [0.025, 0.045, 0.075, 1] } = {}) {
    if (!canvas) throw new TypeError('NanoXRLite requires a canvas.');
    this.canvas = canvas; this.background = background; this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!this.gl) throw new Error('NanoXR Lite requires WebGL2; no compatible fallback renderer is available.');
    const gl = this.gl;
    const vs = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(vs, '#version 300 es\nin vec2 p; uniform float t; void main(){float c=cos(t),s=sin(t);gl_Position=vec4(c*p.x-s*p.y,s*p.x+c*p.y,0.0,1.0);}'); gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(fs, '#version 300 es\nprecision mediump float; out vec4 color; void main(){color=vec4(0.25,0.8,1.0,1.0);}'); gl.compileShader(fs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS) || !gl.getShaderParameter(fs, gl.COMPILE_STATUS)) throw new Error('NanoXR Lite shader compilation failed.');
    const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('NanoXR Lite program linking failed.');
    this.program = program; this.timeLocation = gl.getUniformLocation(program, 't');
    this.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0.65,-0.58,-0.5,0.58,-0.5]), gl.STATIC_DRAW);
    this.position = gl.getAttribLocation(program, 'p'); this.running = false; this.raf = 0;
  }
  draw(time = 0) {
    const gl = this.gl; const dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr)), h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(...this.background); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.enableVertexAttribArray(this.position); gl.vertexAttribPointer(this.position, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.timeLocation, time * 0.0005); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  start() { if (this.running) return this; this.running = true; const loop = t => { if (!this.running) return; this.draw(t); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); return this; }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  dispose() { this.stop(); this.gl.deleteBuffer(this.buffer); this.gl.deleteProgram(this.program); }
}
