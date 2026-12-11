/* ---------- LineSpiral（改寫自 React Bits LineSpiral，原生 JS 版） ----------
   用法：LineSpiral(容器元素, { colors, lines, layers, ... })
   容器需有尺寸；回傳 { update(opts), destroy() }。                                   */
(function () {
  'use strict';

  var MAX_COLORS = 8, MAX_PULSES = 3, MAX_LAYERS = 4, MAX_RENDER_DIM = 2400, BLOOM_LEVELS = 4;
  var INTRO_SECONDS = 2.4, PULSE_SECONDS = 2.2;
  var DEFAULT_COLORS = ['#f2f5ff', '#7fb2ff', '#2f6bff'];

  var VERTEX = '#version 300 es\nvoid main() {\n  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}';

  var SCENE = '#version 300 es\nprecision highp float;\n' +
    'uniform vec2 uRes;\nuniform vec2 uLook;\nuniform float uFocal;\nuniform float uTravel;\nuniform float uSpin;\nuniform float uTwist;\n' +
    'uniform float uLines;\nuniform float uLayers;\nuniform float uWidth;\nuniform float uWarp;\nuniform float uWave;\nuniform float uReach;\n' +
    'uniform float uBlur;\nuniform float uSpread;\nuniform float uHue;\nuniform float uStreaks;\nuniform float uStreakPhase;\nuniform float uSeed;\n' +
    'uniform vec3 uColors[' + MAX_COLORS + '];\nuniform float uColorCount;\nuniform vec4 uPulses[' + MAX_PULSES + '];\n' +
    'uniform vec4 uCursor;\nuniform vec2 uDrag;\nuniform float uIntro;\nuniform float uIntroHead;\nout vec4 outColor;\n' +
    'const float TAU = 6.28318530718;\n' +
    'vec3 tint(float t) {\n  float x = fract(t) * uColorCount;\n  float i = floor(x);\n  float f = x - i;\n  f = f * f * (3.0 - 2.0 * f);\n' +
    '  int a = int(i);\n  int b = int(mod(i + 1.0, uColorCount));\n  return mix(uColors[a], uColors[b], f);\n}\n' +
    'float hash(float n) {\n  return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453);\n}\n' +
    'vec3 strand(float k, float d, float layer, float depth, float halfWidth, float edge, float lz) {\n' +
    '  float id = mod(k, uLines) + layer * 13.0;\n  float h1 = hash(id);\n  float h2 = hash(id + 41.0);\n' +
    '  halfWidth *= 0.7 + 0.6 * hash(id + 7.0);\n  float w = max(halfWidth, edge * 0.5);\n' +
    '  float t = clamp((w + edge - d) / (2.0 * edge), 0.0, 1.0);\n' +
    '  float body = t * t * (3.0 - 2.0 * t) * min(1.0, halfWidth / w);\n  if (body <= 0.0) return vec3(0.0);\n' +
    '  body *= 1.0 - 0.35 * smoothstep(0.0, w + edge, d);\n  float world = depth + uTravel;\n' +
    '  float band = pow(0.5 + 0.5 * sin(world * 1.1 + h1 * TAU + uStreakPhase), 6.0);\n' +
    '  float streak = mix(1.0, 0.3 + 2.6 * band, uStreaks);\n  float strength = 0.35 + 0.65 * h2;\n' +
    '  float front = uIntro - h1 * 0.4;\n  float reveal = smoothstep(front - 0.3, front, lz);\n' +
    '  float head = exp(-pow((lz - front) / 0.12, 2.0)) * uIntroHead;\n' +
    '  vec3 tone = tint(world * 0.06 * uSpread + uHue + h1 * 0.12);\n' +
    '  return tone * body * (strength * streak * reveal + head * 2.5);\n}\n' +
    'float pulses(float lz) {\n  float lift = 0.0;\n  for (int k = 0; k < ' + MAX_PULSES + '; k++) {\n    vec4 pulse = uPulses[k];\n' +
    '    if (pulse.w <= 0.0) continue;\n    float band = lz - pulse.x;\n    lift += pulse.y * exp(-band * band / 0.05);\n  }\n  return lift;\n}\n' +
    'void main() {\n  float px = 1.0 / uRes.y;\n  vec2 screen = (gl_FragCoord.xy - 0.5 * uRes) * px;\n' +
    '  vec2 toCursor = screen - uCursor.xy;\n  float spot = dot(toCursor, toCursor);\n  float near = exp(-spot / 0.04);\n' +
    '  vec2 uv = screen - toCursor * uCursor.w * near - uDrag * exp(-spot / 0.08) - uLook;\n' +
    '  float r = max(length(uv), 1e-3);\n  float angle = atan(uv.y, uv.x);\n  float lr = log(r);\n' +
    '  float wave = uWarp * (0.55 * sin(lr * 1.9 + uWave) + 0.3 * sin(lr * 3.7 - uWave * 1.37 + 2.1));\n' +
    '  float slope = uWarp * (1.045 * cos(lr * 1.9 + uWave) + 1.11 * cos(lr * 3.7 - uWave * 1.37 + 2.1));\n' +
    '  float cursor = 1.0 + uCursor.z * near;\n  vec3 light = vec3(0.0);\n' +
    '  for (int i = 0; i < ' + MAX_LAYERS + '; i++) {\n    float layer = float(i);\n    if (layer >= uLayers) break;\n' +
    '    float share = layer / max(uLayers - 1.0, 1.0);\n    float radius = pow(1.8, layer);\n    float depth = radius * uFocal / r;\n' +
    '    float far = 1.0 - smoothstep(uReach * 0.12, uReach, depth);\n    if (far <= 0.0) continue;\n' +
    '    float lz = log(depth);\n    float twist = uTwist * mix(1.0, 1.3, share);\n    float bend = slope - twist;\n' +
    '    float gap = r * TAU / (uLines * sqrt(1.0 + bend * bend)) / px;\n    float dense = smoothstep(2.5, 7.0, gap);\n' +
    '    float spin = uSpin * mix(1.0, 0.5, share) + hash(layer + 91.0) * TAU;\n' +
    '    float phase = (angle - twist * lz - spin - wave) * uLines / TAU;\n    float nearest = floor(phase + 0.5);\n' +
    '    float offset = phase - nearest;\n    float halfWidth = uWidth * r / radius / px;\n' +
    '    float soft = uBlur * 0.016 * max(log(1.6 / depth), 0.0) / px;\n    float edge = sqrt(soft * soft + 0.36);\n' +
    '    float lift = pulses(lz);\n    float weight = far * dense * mix(1.0, 0.55, share) * cursor;\n' +
    '    vec3 lit = strand(nearest, abs(offset) * gap, layer, depth, halfWidth, edge, lz);\n' +
    '    lit += strand(nearest + sign(offset), (1.0 - abs(offset)) * gap, layer, depth, halfWidth, edge, lz);\n' +
    '    light += (lit * (1.0 + lift) + vec3(dot(lit, vec3(0.3333))) * lift * 0.8) * weight;\n  }\n' +
    '  outColor = vec4(light, 1.0);\n}';

  var DOWN = '#version 300 es\nprecision highp float;\nuniform sampler2D uSource;\nuniform vec2 uTexel;\nuniform float uExposure;\nout vec4 outColor;\n' +
    'vec3 pick(vec2 at) {\n  vec3 c = texture(uSource, at).rgb * uExposure;\n  float peak = max(max(c.r, c.g), c.b);\n  return c * smoothstep(0.3, 1.4, peak);\n}\n' +
    'void main() {\n  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;\n  vec3 c = pick(uv + vec2(-0.5, -0.5) * uTexel);\n' +
    '  c += pick(uv + vec2(0.5, -0.5) * uTexel);\n  c += pick(uv + vec2(-0.5, 0.5) * uTexel);\n  c += pick(uv + vec2(0.5, 0.5) * uTexel);\n' +
    '  outColor = vec4(c * 0.25, 1.0);\n}';

  var SHRINK = '#version 300 es\nprecision highp float;\nuniform sampler2D uSource;\nuniform vec2 uTexel;\nout vec4 outColor;\n' +
    'void main() {\n  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;\n  vec3 c = texture(uSource, uv + vec2(-0.5, -0.5) * uTexel).rgb;\n' +
    '  c += texture(uSource, uv + vec2(0.5, -0.5) * uTexel).rgb;\n  c += texture(uSource, uv + vec2(-0.5, 0.5) * uTexel).rgb;\n' +
    '  c += texture(uSource, uv + vec2(0.5, 0.5) * uTexel).rgb;\n  outColor = vec4(c * 0.25, 1.0);\n}';

  var BLUR = '#version 300 es\nprecision highp float;\nuniform sampler2D uSource;\nuniform vec2 uStep;\nuniform vec2 uSize;\nout vec4 outColor;\n' +
    'void main() {\n  vec2 uv = gl_FragCoord.xy / uSize;\n  vec3 c = texture(uSource, uv).rgb * 0.2270270;\n' +
    '  c += texture(uSource, uv + uStep * 1.3846154).rgb * 0.3162162;\n  c += texture(uSource, uv - uStep * 1.3846154).rgb * 0.3162162;\n' +
    '  c += texture(uSource, uv + uStep * 3.2307692).rgb * 0.0702703;\n  c += texture(uSource, uv - uStep * 3.2307692).rgb * 0.0702703;\n' +
    '  outColor = vec4(c, 1.0);\n}';

  var UP = '#version 300 es\nprecision highp float;\nuniform sampler2D uSource;\nuniform sampler2D uBase;\nuniform vec2 uSize;\nout vec4 outColor;\n' +
    'void main() {\n  vec2 uv = gl_FragCoord.xy / uSize;\n  outColor = vec4(texture(uBase, uv).rgb + texture(uSource, uv).rgb, 1.0);\n}';

  var COMPOSITE = '#version 300 es\nprecision highp float;\nuniform sampler2D uScene;\nuniform sampler2D uBloom;\nuniform vec2 uRes;\n' +
    'uniform float uExposure;\nuniform float uGlow;\nuniform float uGrain;\nuniform float uFade;\nuniform float uFrame;\nuniform float uLightMode;\nuniform float uOpacity;\nout vec4 outColor;\n' +
    'float h31(vec3 p) {\n  p = fract(p * vec3(0.1031, 0.1030, 0.0973));\n  p += dot(p, p.yxz + 33.33);\n  return fract((p.x + p.y) * p.z);\n}\n' +
    'float feather(float x, float w) {\n  if (w <= 0.0) return 1.0;\n  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);\n' +
    '  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);\n}\n' +
    'void main() {\n  vec2 uv = gl_FragCoord.xy / uRes;\n' +
    '  vec3 c = texture(uScene, uv).rgb * uExposure + texture(uBloom, uv).rgb * uGlow;\n  vec3 col = 1.0 - exp(-c);\n' +
    '  col *= feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);\n  float top = max(max(col.r, col.g), col.b);\n' +
    '  float noise = h31(vec3(floor(gl_FragCoord.xy), uFrame)) - 0.5;\n' +
    '  if (uLightMode > 0.5) {\n    vec3 hue = col / max(top, 1e-3);\n    float lum = dot(hue, vec3(0.2126, 0.7152, 0.0722));\n' +
    '    vec3 ink = clamp(hue * (0.42 / max(lum, 0.22)), 0.0, 1.0);\n' +
    '    ink = mix(ink, vec3(0.11, 0.12, 0.16), clamp(1.0 - (top - min(min(col.r, col.g), col.b)) * 3.0, 0.0, 1.0) * 0.85);\n' +
    '    float alpha = clamp(top * 1.4 - 0.05, 0.0, 1.0) * 0.95;\n    alpha = clamp(alpha + noise * uGrain * alpha, 0.0, 1.0);\n' +
    '    outColor = vec4(ink * alpha, alpha) * uOpacity;\n    return;\n  }\n' +
    '  col = clamp(col + noise * uGrain * (0.25 + col), 0.0, 1.0);\n  outColor = vec4(col, max(max(col.r, col.g), col.b)) * uOpacity;\n}';

  var PROGRAMS = {
    scene: { source: SCENE, uniforms: ['uRes', 'uLook', 'uFocal', 'uTravel', 'uSpin', 'uTwist', 'uLines', 'uLayers', 'uWidth', 'uWarp', 'uWave',
      'uReach', 'uBlur', 'uSpread', 'uHue', 'uStreaks', 'uStreakPhase', 'uSeed', 'uColors', 'uColorCount', 'uPulses', 'uCursor', 'uDrag', 'uIntro', 'uIntroHead'] },
    down: { source: DOWN, uniforms: ['uSource', 'uTexel', 'uExposure'] },
    shrink: { source: SHRINK, uniforms: ['uSource', 'uTexel'] },
    blur: { source: BLUR, uniforms: ['uSource', 'uStep', 'uSize'] },
    up: { source: UP, uniforms: ['uSource', 'uBase', 'uSize'] },
    composite: { source: COMPOSITE, uniforms: ['uScene', 'uBloom', 'uRes', 'uExposure', 'uGlow', 'uGrain', 'uFade', 'uFrame', 'uLightMode', 'uOpacity'] }
  };
  var NAMES = Object.keys(PROGRAMS);

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, fb) { var p = Number(v); return isFinite(p) ? p : fb; }

  function compileShader(gl, type, source) {
    var s = gl.createShader(type); if (!s) return null;
    gl.shaderSource(s, source); gl.compileShader(s); return s;
  }
  function startProgram(gl, source) {
    var vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX), fragment = compileShader(gl, gl.FRAGMENT_SHADER, source);
    var program = vertex && fragment ? gl.createProgram() : null;
    if (!vertex || !fragment || !program) { if (vertex) gl.deleteShader(vertex); if (fragment) gl.deleteShader(fragment); return null; }
    gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
    return { program: program, vertex: vertex, fragment: fragment };
  }
  function finishProgram(gl, job, names) {
    var linked = gl.getProgramParameter(job.program, gl.LINK_STATUS);
    if (!linked && !gl.isContextLost()) {
      var broken = [job.vertex, job.fragment].filter(function (sh) { return !gl.getShaderParameter(sh, gl.COMPILE_STATUS); });
      if (broken.length) broken.forEach(function (sh) { console.error(gl.getShaderInfoLog(sh)); });
      else console.error(gl.getProgramInfoLog(job.program));
    }
    gl.deleteShader(job.vertex); gl.deleteShader(job.fragment);
    if (!linked) { gl.deleteProgram(job.program); return null; }
    var uniforms = {};
    names.forEach(function (n) { uniforms[n] = gl.getUniformLocation(job.program, n); });
    return { program: job.program, uniforms: uniforms };
  }

  var DEFAULTS = {
    colors: DEFAULT_COLORS, colorSpread: 1, colorSpeed: 0.15, lines: 5, layers: 3, twist: 1, direction: 'clockwise',
    speed: 1, spin: 0.2, thickness: 1, warp: 0.5, streaks: 0.6, depth: 1, blur: 0.35, glow: 0.6, brightness: 1, grain: 0,
    fade: 0, variation: 0, opacity: 1, intro: true, mouseInteraction: true, mouseStrength: 1, clickBurst: true,
    lightMode: false, paused: false, dpr: 0
  };

  function normalize(o) {
    var palette = (Array.isArray(o.colors) && o.colors.length ? o.colors : DEFAULT_COLORS).slice(0, MAX_COLORS).map(String);
    return {
      colors: palette, colorSpread: clamp(num(o.colorSpread, 1), 0, 6), colorSpeed: num(o.colorSpeed, 0.15),
      lines: Math.round(clamp(num(o.lines, 5), 1, 24)), layers: Math.round(clamp(num(o.layers, 3), 1, MAX_LAYERS)),
      twist: clamp(num(o.twist, 1), -3, 3), turn: o.direction === 'counterclockwise' ? 1 : -1,
      speed: num(o.speed, 1), spin: num(o.spin, 0.2), thickness: clamp(num(o.thickness, 1), 0.1, 6),
      warp: clamp(num(o.warp, 0.5), 0, 2), streaks: clamp(num(o.streaks, 0.6), 0, 1), depth: clamp(num(o.depth, 1), 0.2, 3),
      blur: clamp(num(o.blur, 0.35), 0, 2), glow: clamp(num(o.glow, 0.6), 0, 3), brightness: Math.max(0, num(o.brightness, 1)),
      grain: clamp(num(o.grain, 0), 0, 1), fade: clamp(num(o.fade, 0), 0, 1), variation: num(o.variation, 0),
      opacity: clamp(num(o.opacity, 1), 0, 1), intro: !!o.intro, mouseInteraction: !!o.mouseInteraction,
      mouseStrength: clamp(num(o.mouseStrength, 1), 0, 3), clickBurst: !!o.clickBurst, lightMode: !!o.lightMode,
      paused: !!o.paused, dpr: o.dpr
    };
  }

  function LineSpiral(container, options) {
    var opts = Object.assign({}, DEFAULTS, options || {});
    var settings = normalize(opts);
    container.classList.add('line-spiral-container');
    var canvas = document.createElement('canvas');
    canvas.className = 'line-spiral-canvas'; canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);
    var teardown = null, wakeFn = null;

    function start() {
      var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
      if (!gl) { container.classList.add('line-spiral--off'); return null; }
      var parallel = gl.getExtension('KHR_parallel_shader_compile');
      var floatTargets = Boolean(gl.getExtension('EXT_color_buffer_float'));
      var jobs = {}, programs = {}, broken = false;
      NAMES.forEach(function (name) { var job = startProgram(gl, PROGRAMS[name].source); if (!job) broken = true; else jobs[name] = job; });
      function finishAll() {
        NAMES.forEach(function (name) {
          var job = jobs[name]; if (!job) return; delete jobs[name];
          var done = finishProgram(gl, job, PROGRAMS[name].uniforms);
          if (done) programs[name] = done; else broken = true;
        });
        return !broken;
      }
      if (!parallel) finishAll();
      var vao = gl.createVertexArray();
      var probe = document.createElement('canvas'); probe.width = 1; probe.height = 1;
      var probeContext = probe.getContext('2d', { willReadFrequently: true });
      var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
      var colorData = new Float32Array(MAX_COLORS * 3), pulseData = new Float32Array(MAX_PULSES * 4);
      var state = {
        travel: 2, spin: 0, hue: 0, wave: 0, streak: 0, clock: 0, frame: 0,
        intro: settings.intro && !reduce && !settings.paused ? 0 : INTRO_SECONDS + 2,
        width: 1, height: 1, paletteKey: '', colorCount: 1, targets: null,
        pointer: { x: 0, y: 0, inside: false, placed: false }, look: { x: 0, y: 0, vx: 0, vy: 0 },
        cursor: { x: 0, y: 0, glow: 0, energy: 0 }, trail: { x: 0, y: 0 }, drag: { x: 0, y: 0 }, surge: 0, pulses: []
      };
      var raf = 0, last = 0, visible = true, alive = true, lost = false;

      function toRgb(value) {
        if (!probeContext || !value) return [1, 1, 1];
        var css = /^[0-9a-f]{3,8}$/i.test(value) ? '#' + value : value;
        probeContext.clearRect(0, 0, 1, 1); probeContext.fillStyle = '#000000'; probeContext.fillStyle = css;
        probeContext.fillRect(0, 0, 1, 1);
        var d = probeContext.getImageData(0, 0, 1, 1).data;
        return [d[0] / 255, d[1] / 255, d[2] / 255];
      }
      function syncPalette(s) {
        var key = s.colors.join('|'); if (key === state.paletteKey) return;
        state.paletteKey = key; colorData.fill(0);
        s.colors.forEach(function (c, i) { colorData.set(toRgb(c), i * 3); });
        state.colorCount = s.colors.length;
      }
      function makeTarget(width, height) {
        var texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, floatTargets ? gl.RGBA16F : gl.RGBA8, width, height, 0, gl.RGBA, floatTargets ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { texture: texture, framebuffer: framebuffer, width: width, height: height };
      }
      function freeTarget(t) { gl.deleteTexture(t.texture); gl.deleteFramebuffer(t.framebuffer); }
      function freeTargets() {
        if (!state.targets) return;
        freeTarget(state.targets.scene);
        state.targets.levels.forEach(function (l) { freeTarget(l.a); freeTarget(l.b); });
        state.targets = null;
      }
      function syncTargets() {
        var w = canvas.width, h = canvas.height, key = w + 'x' + h;
        if (state.targets && state.targets.key === key) return;
        freeTargets();
        var levels = [], lw = w, lh = h;
        for (var i = 0; i < BLOOM_LEVELS; i++) {
          lw = Math.max(1, Math.round(lw / 2)); lh = Math.max(1, Math.round(lh / 2));
          levels.push({ a: makeTarget(lw, lh), b: makeTarget(lw, lh) });
        }
        state.targets = { key: key, scene: makeTarget(w, h), levels: levels };
      }
      function draw(program, target, width, height) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
        gl.viewport(0, 0, width, height); gl.useProgram(program.program); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      function bind(unit, texture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); }

      function render() {
        var scene = programs.scene, down = programs.down, shrink = programs.shrink, blur = programs.blur, up = programs.up, composite = programs.composite;
        if (!scene || !down || !shrink || !blur || !up || !composite || broken || lost) return;
        var s = settings;
        syncPalette(s); syncTargets();
        if (!state.targets) return;
        var targets = state.targets, w = canvas.width, h = canvas.height;
        gl.disable(gl.BLEND); gl.bindVertexArray(vao);
        var reach = 12 * s.depth, seed = Math.abs(Math.round(s.variation)), u = scene.uniforms;
        gl.useProgram(scene.program);
        gl.uniform2f(u.uRes, w, h);
        gl.uniform2f(u.uLook, state.look.x, state.look.y);
        gl.uniform1f(u.uFocal, 0.9);
        gl.uniform1f(u.uTravel, state.travel + (seed % 37) * 1.7);
        gl.uniform1f(u.uSpin, (state.spin + (seed % 17) * 0.37) * s.turn);
        gl.uniform1f(u.uTwist, s.twist * 2.6 * s.turn);
        gl.uniform1f(u.uLines, s.lines);
        gl.uniform1f(u.uLayers, s.layers);
        gl.uniform1f(u.uWidth, 0.0075 * s.thickness);
        gl.uniform1f(u.uWarp, s.warp * 0.4);
        gl.uniform1f(u.uWave, state.wave + (seed % 23) * 0.61);
        gl.uniform1f(u.uReach, reach);
        gl.uniform1f(u.uBlur, s.blur * (s.lightMode ? 0.3 : 1));
        gl.uniform1f(u.uSpread, s.colorSpread);
        gl.uniform1f(u.uHue, state.hue + (seed % 11) * 0.09);
        gl.uniform1f(u.uStreaks, s.streaks);
        gl.uniform1f(u.uStreakPhase, state.streak + (seed % 13) * 0.83);
        gl.uniform1f(u.uSeed, (seed % 29) * 0.173);
        gl.uniform3fv(u.uColors, colorData);
        gl.uniform1f(u.uColorCount, state.colorCount);
        pulseData.fill(0);
        state.pulses.forEach(function (pulse, i) {
          var age = state.clock - pulse.start, life = 1 - age / PULSE_SECONDS;
          pulseData[i * 4] = Math.log(reach) - age * 1.9; pulseData[i * 4 + 1] = 6 * life * life; pulseData[i * 4 + 3] = 1;
        });
        gl.uniform4fv(u.uPulses, pulseData);
        var lens = state.cursor.glow * Math.min(0.3, 0.12 * s.mouseStrength);
        var lift = state.cursor.glow * s.mouseStrength * (0.25 + 0.45 * state.cursor.energy);
        gl.uniform4f(u.uCursor, state.cursor.x, state.cursor.y, lift, lens);
        gl.uniform2f(u.uDrag, state.drag.x, state.drag.y);
        var ramp = clamp(state.intro / INTRO_SECONDS, 0, 1), eased = 1 - Math.pow(1 - ramp, 3), done = ramp >= 1;
        gl.uniform1f(u.uIntro, done ? -20 : Math.log(reach) + 0.4 - eased * (Math.log(reach) + 1.6));
        gl.uniform1f(u.uIntroHead, done ? 0 : 1 - eased);
        draw(scene, targets.scene, w, h);

        var exposure = 2.6 * s.brightness, source = targets.scene;
        targets.levels.forEach(function (level, index) {
          var pass = index === 0 ? down : shrink;
          gl.useProgram(pass.program); bind(0, source.texture);
          gl.uniform1i(pass.uniforms.uSource, 0);
          gl.uniform2f(pass.uniforms.uTexel, 1 / source.width, 1 / source.height);
          if (index === 0) gl.uniform1f(pass.uniforms.uExposure, exposure);
          draw(pass, level.a, level.a.width, level.a.height);
          gl.useProgram(blur.program);
          gl.uniform1i(blur.uniforms.uSource, 0);
          gl.uniform2f(blur.uniforms.uSize, level.a.width, level.a.height);
          bind(0, level.a.texture); gl.uniform2f(blur.uniforms.uStep, 1 / level.a.width, 0);
          draw(blur, level.b, level.a.width, level.a.height);
          bind(0, level.b.texture); gl.uniform2f(blur.uniforms.uStep, 0, 1 / level.a.height);
          draw(blur, level.a, level.a.width, level.a.height);
          source = level.a;
        });
        for (var i = targets.levels.length - 2; i >= 0; i--) {
          var level = targets.levels[i];
          gl.useProgram(up.program);
          bind(0, targets.levels[i + 1].a.texture); bind(1, level.a.texture);
          gl.uniform1i(up.uniforms.uSource, 0); gl.uniform1i(up.uniforms.uBase, 1);
          gl.uniform2f(up.uniforms.uSize, level.b.width, level.b.height);
          draw(up, level.b, level.b.width, level.b.height);
          var swap = level.a; level.a = level.b; level.b = swap;
        }
        var cu = composite.uniforms;
        gl.useProgram(composite.program);
        bind(0, targets.scene.texture); bind(1, targets.levels[0].a.texture);
        gl.uniform1i(cu.uScene, 0); gl.uniform1i(cu.uBloom, 1);
        gl.uniform2f(cu.uRes, w, h);
        gl.uniform1f(cu.uExposure, exposure);
        gl.uniform1f(cu.uGlow, s.glow * (s.lightMode ? 0.06 : 0.6));
        gl.uniform1f(cu.uGrain, s.grain);
        gl.uniform1f(cu.uFade, s.fade);
        gl.uniform1f(cu.uFrame, state.frame % 977);
        gl.uniform1f(cu.uLightMode, s.lightMode ? 1 : 0);
        gl.uniform1f(cu.uOpacity, s.opacity);
        draw(composite, null, w, h);
        gl.bindVertexArray(null);
      }

      function resize() {
        var width = Math.max(1, container.clientWidth), height = Math.max(1, container.clientHeight);
        var base = Math.min(settings.dpr || window.devicePixelRatio || 1, 2), longest = Math.max(width, height) * base;
        var ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
        var pw = Math.max(1, Math.round(width * ratio)), ph = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
        state.width = width; state.height = height;
        render();
      }
      function pending() { return NAMES.filter(function (n) { return jobs[n]; }); }
      function compiling() {
        return NAMES.some(function (n) { var j = jobs[n]; return Boolean(j && parallel && !gl.getProgramParameter(j.program, parallel.COMPLETION_STATUS_KHR)); });
      }
      function ready() {
        if (broken) return false;
        if (!pending().length) return true;
        if (!parallel || compiling()) return false;
        return finishAll();
      }

      function frame(now) {
        raf = 0;
        if (!alive || !visible || document.hidden || lost) return;
        if (!ready()) { if (!broken && pending().length) raf = requestAnimationFrame(frame); return; }
        var s = settings, dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        var moving = !s.paused && !reduce;
        var pointer = state.pointer, look = state.look, cursor = state.cursor, trail = state.trail, drag = state.drag;
        if (moving) {
          state.clock += dt; state.frame += 1; state.intro += dt; state.surge *= Math.exp(-dt / 0.5);
          var ramp = clamp(state.intro / INTRO_SECONDS, 0, 1);
          var pace = s.speed * (0.4 + 0.6 * ramp * ramp) * (1 + state.surge * 3);
          state.travel += dt * pace * 1.6;
          state.spin += dt * s.spin * (1 + state.surge * 2);
          state.hue += dt * s.colorSpeed * 0.1;
          state.wave += dt * (0.45 + Math.abs(s.speed) * 0.2);
          state.streak += dt * (0.8 + state.surge * 2);
          state.pulses = state.pulses.filter(function (p) { return state.clock - p.start < PULSE_SECONDS; });
        } else if (state.intro < INTRO_SECONDS) {
          state.intro = INTRO_SECONDS + 2;
        }
        var active = s.mouseInteraction && pointer.inside && !reduce;
        var aspect = state.width / state.height;
        var px = (pointer.x / state.width - 0.5) * aspect, py = 0.5 - pointer.y / state.height;
        var drift = moving ? 0.025 : 0;
        var goalX = Math.sin(state.clock * 0.21) * drift * aspect, goalY = Math.sin(state.clock * 0.17 + 1.3) * drift;
        var glowGoal = active ? 1 : 0;
        if (dt > 0) {
          look.vx += (24 * (goalX - look.x) - 9 * look.vx) * dt;
          look.vy += (24 * (goalY - look.y) - 9 * look.vy) * dt;
          look.x += look.vx * dt; look.y += look.vy * dt;
          if (active) {
            var follow = 1 - Math.exp(-dt / 0.06);
            var stepX = (px - cursor.x) * follow, stepY = (py - cursor.y) * follow;
            cursor.x += stepX; cursor.y += stepY;
            var spd = Math.hypot(stepX, stepY) / dt;
            cursor.energy += (Math.min(1, spd * 0.8) - cursor.energy) * (1 - Math.exp(-dt / 0.25));
          } else {
            cursor.energy *= Math.exp(-dt / 0.4);
          }
          var lag = 1 - Math.exp(-dt / 0.22);
          trail.x += (cursor.x - trail.x) * lag; trail.y += (cursor.y - trail.y) * lag;
          var limit = 0.032 * Math.min(s.mouseStrength, 2) * cursor.glow;
          var pullX = (cursor.x - trail.x) * 0.7, pullY = (cursor.y - trail.y) * 0.7, pull = Math.hypot(pullX, pullY);
          var sc = pull > limit ? limit / pull : 1;
          drag.x = pullX * sc; drag.y = pullY * sc;
          cursor.glow += (glowGoal - cursor.glow) * (1 - Math.exp(-dt / 0.3));
        }
        render();
        var settling = Math.hypot(look.vx, look.vy) > 0.0005 || Math.hypot(goalX - look.x, goalY - look.y) > 0.0005 ||
          Math.hypot(cursor.x - trail.x, cursor.y - trail.y) > 0.0005 || cursor.energy > 0.002 || Math.abs(glowGoal - cursor.glow) > 0.002;
        if (moving || settling) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() { if (!raf && alive && visible && !document.hidden && !lost) raf = requestAnimationFrame(frame); }
      function locate(e) {
        var rect = container.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
        return { x: x, y: y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
      }
      function onPointerMove(e) {
        var spot = locate(e), pointer = state.pointer;
        if (spot.inside && !pointer.placed) {
          state.cursor.x = (spot.x / Math.max(state.width, 1) - 0.5) * (state.width / Math.max(state.height, 1));
          state.cursor.y = 0.5 - spot.y / Math.max(state.height, 1);
          if (state.cursor.glow < 0.05) { state.trail.x = state.cursor.x; state.trail.y = state.cursor.y; }
        }
        pointer.x = spot.x; pointer.y = spot.y; pointer.inside = spot.inside; pointer.placed = spot.inside;
        wake();
      }
      function onPointerDown(e) {
        var s = settings;
        if (!s.mouseInteraction || !s.clickBurst || e.button !== 0 || reduce || s.paused) return;
        if (e.target instanceof Element && e.target.closest('a, button, input, textarea, select, label, [role="button"]')) return;
        var spot = locate(e); if (!spot.inside) return;
        state.surge = Math.min(1.5, state.surge + 1);
        state.pulses.push({ start: state.clock });
        while (state.pulses.length > MAX_PULSES) state.pulses.shift();
        wake();
      }
      function onPointerLeave() { state.pointer.inside = false; state.pointer.placed = false; wake(); }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; }
      function onRestored() { if (teardown) teardown(); teardown = start(); }

      var ro = new ResizeObserver(resize); ro.observe(container);
      var io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) { return en.isIntersecting; });
        if (visible) { last = 0; wake(); }
      });
      io.observe(container);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown);
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
      document.addEventListener('visibilitychange', onVisibility);
      canvas.addEventListener('webglcontextlost', onLost);
      canvas.addEventListener('webglcontextrestored', onRestored);
      resize(); wake();
      wakeFn = function () { if (!raf) render(); wake(); };

      return function () {
        alive = false; cancelAnimationFrame(raf); wakeFn = null; ro.disconnect(); io.disconnect();
        window.removeEventListener('pointermove', onPointerMove); window.removeEventListener('pointerdown', onPointerDown);
        document.documentElement.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
        if (!gl.isContextLost()) {
          gl.deleteVertexArray(vao); freeTargets();
          NAMES.forEach(function (n) { var p = programs[n]; if (p) gl.deleteProgram(p.program); });
          pending().forEach(function (n) { var j = jobs[n]; gl.deleteShader(j.vertex); gl.deleteShader(j.fragment); gl.deleteProgram(j.program); delete jobs[n]; });
        }
      };
    }

    teardown = start();
    return {
      update: function (next) { Object.assign(opts, next || {}); settings = normalize(opts); if (wakeFn) wakeFn(); },
      destroy: function () { if (teardown) teardown(); teardown = null; canvas.remove(); }
    };
  }

  window.LineSpiral = LineSpiral;
})();
