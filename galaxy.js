(function(){
var steps=document.getElementById('steps');
if(steps&&!steps.querySelector(':scope>.lf-bg')){
 var css=document.createElement('style');
 css.textContent='#steps{position:relative;isolation:isolate}#steps>.lf-bg{position:absolute;top:0;bottom:0;left:calc(50% - 50vw);width:100vw;z-index:-1;overflow:hidden;background:#070a24}#steps>.lf-bg canvas{position:absolute;inset:0;display:block;width:100%;height:100%}';
 document.head.appendChild(css);
 var d=document.createElement('div');d.className='lf-bg';d.setAttribute('aria-hidden','true');d.appendChild(document.createElement('canvas'));steps.insertBefore(d,steps.firstChild);
}
document.querySelectorAll('#features>.lf-bg,#steps>.lf-bg').forEach(init);
function init(container){
var canvas=container.querySelector('canvas');if(!canvas)return;
var MAX_LAYERS=8,MAX_COLORS=4,INTRO_SECONDS=2.2;
var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

var FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform int uLayers;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform float uMode;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;

#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare, vec2 radial, float invReach) {
#ifdef WARP
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0));
#else
  float d = length(uv);
#endif
  float m = uStarGlow / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uFlareGain;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uFlareGain;
  m *= smoothstep(1.0, 0.2, d * invReach);
#ifdef WARP
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
#endif
  return m;
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uGloss / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

#ifdef PALETTE
      float pick = Hash21(si + 7.0) * float(uColorCount);
      vec3 base = uColors[int(min(floor(pick), float(uColorCount - 1)))];
#else
      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);
      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));
#endif

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
      vec2 shift = vec2(0.0);
      float invReach = 1.0;
#ifdef REPEL
      vec2 away = si + 0.5 + pad - repelAt;
      float dist = length(away);
      float q = dist * spread;
      float cells = pushCells * exp(-q * q);
      float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
      shift = away * (moved / max(dist, 0.0001));
      invReach = 1.0 / (1.0 - moved);
#endif
      float star = Star(gv - offset - pad - shift, flareSize, radial, invReach);
      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) / uResolution.y;
  vec2 mouseNorm = uMouse - vec2(0.5);

  vec2 repelAt = vec2(0.0);
  float strength = 0.0;
  float push = 0.0;
  if (uAutoCenterRepulsion > 0.0) {
    strength = uAutoCenterRepulsion;
    push = strength * 0.05;
  } else if (uMouseRepulsion > 0.5) {
    repelAt = (uMouse * uResolution - focalPx) / uResolution.y;
    strength = max(uRepulsionStrength, 0.0);
    push = strength * 0.05 * uMouseActiveFactor;
  } else {
    uv += mouseNorm * 0.1 * uMouseActiveFactor;
  }
  float radius = 0.16 + 0.04 * strength;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  float angle = uRotationAngle;
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;
  radial = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * radial;
  radial = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * radial;
  repelAt = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * repelAt;
  repelAt = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * repelAt;

  vec3 col = vec3(0.0);
  float layers = float(uLayers);
  for (int k = 0; k < ${MAX_LAYERS}; k++) {
    if (k >= uLayers) break;
    float i = float(k) / layers;
    float depth = fract(i + uDepth);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    vec2 offset = vec2(i * 453.32);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale, 1.0 / (scale * radius)) * fade;
  }
  col *= uReveal;

  if (uMode > 1.5) {
    vec3 lit = col * smoothstep(0.0, 0.3, length(col));
    float energy = max(max(lit.r, lit.g), lit.b);
    vec3 tint = lit / max(energy, 0.0001);
    vec3 ink = tint * (0.16 / max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.16));
    float coverage = pow(min(energy * 1.3, 1.0), 1.3) * 0.92 * uOpacity;
    outColor = uMode > 2.5 ? vec4(ink * coverage, coverage) : vec4(mix(uBackground, ink, coverage), 1.0);
  } else if (uMode > 0.5) {
    float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0) * uOpacity;
    outColor = vec4(col * alpha, alpha);
  } else {
    outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
  }
}`;


function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
var S={focal:[0.5,0.5],rotation:[1,0],starSpeed:0.5,density:1,hueShift:140,speed:1,mouseInteraction:true,glowIntensity:0.3,saturation:0,mouseRepulsion:true,repulsionStrength:2,twinkleIntensity:0.3,rotationSpeed:0.1,autoCenterRepulsion:0,transparent:true,lightMode:false,palette:[],starSize:1,flareIntensity:1,layers:4,reverse:false,clickWarp:true,intro:true,backgroundColor:null,opacity:1,dpr:null};
var gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
if(!gl)return;
function keyOf(p,r,w){return (p?4:0)+(r?2:0)+(w?1:0)}
function start(p,r,w){var d=(p?'#define PALETTE\n':'')+(r?'#define REPEL\n':'')+(w?'#define WARP\n':'');
 var pr=gl.createProgram(),v=gl.createShader(gl.VERTEX_SHADER),f=gl.createShader(gl.FRAGMENT_SHADER);if(!pr||!v||!f)return null;
 gl.shaderSource(v,VERTEX);gl.shaderSource(f,FRAGMENT.replace('\n','\n'+d));gl.compileShader(v);gl.compileShader(f);
 gl.attachShader(pr,v);gl.attachShader(pr,f);gl.bindAttribLocation(pr,0,'aPosition');gl.linkProgram(pr);gl.deleteShader(v);gl.deleteShader(f);return pr}
function finish(pr){if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;var u={},n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);
 for(var i=0;i<n;i++){var info=gl.getActiveUniform(pr,i);if(info)u[info.name.replace('[0]','')]=gl.getUniformLocation(pr,info.name)}return{program:pr,uniforms:u}}
var parallel=gl.getExtension('KHR_parallel_shader_compile'),programs=new Map();
function entry(p,r,w){var k=keyOf(p,r,w),f=programs.get(k);if(!f){f={program:start(p,r,w),linked:null,done:false};programs.set(k,f)}return f}
function variant(p,r,w,wait){var f=entry(p,r,w);if(!f.done&&f.program){if(!wait&&parallel&&!gl.getProgramParameter(f.program,parallel.COMPLETION_STATUS_KHR))return null;f.linked=finish(f.program);f.done=true}return f.linked}
if(!variant(false,false,false,true))return;
var buffer=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
var reduce=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)').matches:false;
var colors=new Float32Array(MAX_COLORS*3),bg=new Float32Array([0,0,0]);
var pointer={x:.5,y:.5,inside:false};
var st={time:0,gloss:0,depth:0,angle:0,mx:.5,my:.5,active:0,boost:0,reveal:S.intro&&!reduce?0:1};
var raf=0,last=0,visible=true;
function render(){var mode=S.lightMode?(S.transparent?3:2):(S.transparent?1:0);var pal=S.palette.length>0;
 var repel=S.autoCenterRepulsion>0||(S.mouseRepulsion&&S.repulsionStrength>0&&st.active>0),warp=st.boost>0;
 var base=variant(pal,false,false,true);if(!base)return;var prog=((repel||warp)?variant(pal,repel,warp,false):null)||base,u=prog.uniforms;
 gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(prog.program);gl.bindVertexArray(vao);
 gl.uniform1f(u.uTime,st.time);gl.uniform2f(u.uResolution,canvas.width,canvas.height);gl.uniform2f(u.uFocal,S.focal[0],S.focal[1]);
 gl.uniform2f(u.uRotation,S.rotation[0],S.rotation[1]);gl.uniform1f(u.uGloss,st.gloss);gl.uniform1f(u.uDepth,st.depth);
 gl.uniform1f(u.uDensity,S.density);gl.uniform1f(u.uHueShift,S.hueShift);gl.uniform1f(u.uSpeed,S.speed);gl.uniform2f(u.uMouse,st.mx,st.my);
 var stretch=1+st.boost*5;gl.uniform1f(u.uStarGlow,(0.05*S.glowIntensity*S.starSize)/Math.pow(stretch,0.6));
 gl.uniform1f(u.uFlareGain,S.glowIntensity*S.flareIntensity);gl.uniform1f(u.uSquash,1-1/(stretch*stretch));
 gl.uniform1f(u.uSaturation,S.saturation);gl.uniform1f(u.uMouseRepulsion,S.mouseRepulsion?1:0);gl.uniform1f(u.uTwinkleIntensity,S.twinkleIntensity);
 gl.uniform1f(u.uRotationAngle,st.angle);gl.uniform1f(u.uRepulsionStrength,S.repulsionStrength);gl.uniform1f(u.uMouseActiveFactor,st.active);
 gl.uniform1f(u.uAutoCenterRepulsion,S.autoCenterRepulsion);gl.uniform1i(u.uLayers,S.layers);gl.uniform3fv(u.uColors,colors);
 gl.uniform1i(u.uColorCount,S.palette.length);gl.uniform1f(u.uWarp,st.boost);var fd=Math.min(1,st.reveal/0.35);
 gl.uniform1f(u.uReveal,fd*fd*(3-2*fd));gl.uniform1f(u.uMode,mode);gl.uniform3fv(u.uBackground,bg);gl.uniform1f(u.uOpacity,S.opacity);
 gl.drawArrays(gl.TRIANGLES,0,3)}
function frame(now){raf=0;if(!visible||document.hidden)return;var dt=last?clamp((now-last)/1000,0.0005,0.05):1/60;last=now;
 var motion=reduce?0:1;
 if(S.intro&&!reduce&&st.reveal<1){st.reveal=Math.min(1,st.reveal+dt/INTRO_SECONDS);st.boost=Math.max(st.boost,Math.pow(1-st.reveal,2)*1.4)}else if(!S.intro||reduce)st.reveal=1;
 var flight=(S.starSpeed/10)*(S.reverse?-1:1);st.time+=dt*motion;st.gloss+=dt*flight*motion;st.depth+=dt*flight*S.speed*motion*(1+st.boost*14);
 st.angle+=dt*S.rotationSpeed*motion;st.boost*=Math.exp(-dt*1.3);if(st.boost<0.001)st.boost=0;
 var follow=1-Math.exp(-dt/0.325),engaged=S.mouseInteraction&&pointer.inside&&!reduce;
 if(engaged){st.mx+=(pointer.x-st.mx)*follow;st.my+=(pointer.y-st.my)*follow}
 var target=engaged?1:0;st.active+=(target-st.active)*follow;if(Math.abs(target-st.active)<0.001)st.active=target;
 render();var busy=motion>0||st.boost>0||st.active!==target||st.reveal<1;if(busy)raf=requestAnimationFrame(frame);else last=0}
function wake(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
function resize(){var w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight),r=Math.min(S.dpr||window.devicePixelRatio||1,2);
 canvas.width=Math.max(1,Math.round(w*r));canvas.height=Math.max(1,Math.round(h*r));render();wake()}
function locate(e){var rc=container.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;
 pointer.inside=x>=0&&y>=0&&x<=rc.width&&y<=rc.height;pointer.x=x/Math.max(1,rc.width);pointer.y=1-y/Math.max(1,rc.height)}
addEventListener('pointermove',function(e){locate(e);wake()},{passive:true});
addEventListener('pointerdown',function(e){locate(e);if(!pointer.inside||!S.clickWarp||reduce)return;st.boost=Math.min(1.6,st.boost+1);wake()},{passive:true});
function up(e){if(e.pointerType!=='mouse')pointer.inside=false}
addEventListener('pointerup',up,{passive:true});addEventListener('pointercancel',up,{passive:true});
document.documentElement.addEventListener('pointerleave',function(){pointer.inside=false});
document.addEventListener('visibilitychange',function(){last=0;wake()});
new ResizeObserver(resize).observe(container);
new IntersectionObserver(function(es){visible=es.some(function(x){return x.isIntersecting});if(visible){last=0;wake()}}).observe(container);
resize();
entry(false,false,true);entry(false,true,false);entry(false,true,true);
}
})();
