(function(){
var root=document.querySelector('#plans .plans');if(!root)return;
var cards=root.querySelectorAll('.pl');if(!cards.length)return;
var accents=['#3f63e0','#e8541c','#0f9d7a'];
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
function stops(softness,invert){var core=clamp(1-softness,0,0.95),out=[];for(var i=0;i<=12;i++){var t=i/12,u=clamp((t-core)/Math.max(0.0001,1-core),0,1),a=1-u*u*u*(u*(u*6-15)+10);if(invert)a=1-a;out.push('rgba(0,0,0,'+a.toFixed(3)+') '+(t*100).toFixed(1)+'%')}return out.join(', ')}
var css=document.createElement('style');
var mk=function(r,st){return 'radial-gradient(circle '+r+' at calc(var(--chroma-x) - var(--chroma-ox, 0px)) calc(var(--chroma-y) - var(--chroma-oy, 0px)), '+st+')'};
var spot=mk('var(--chroma-r)','var(--chroma-stops)'),hole=mk('calc(var(--chroma-r) * var(--chroma-power) + 1px)','var(--chroma-inv)');
css.textContent=
'.chroma-grid{--chroma-x:-9999px;--chroma-y:-9999px;--chroma-power:0}'+
'#plans .pl.chroma-card{position:relative;isolation:isolate}'+
'#plans .pl.chroma-card>.ph,#plans .pl.chroma-card>ul,#plans .pl.chroma-card>.pf{position:relative;z-index:1}'+
'.chroma-wash,.chroma-mono,.chroma-card-glow{position:absolute;inset:0;border-radius:inherit;pointer-events:none}'+
'.chroma-wash{z-index:0;background:radial-gradient(130% 70% at 50% 100%,var(--chroma-accent),transparent 72%);opacity:0;transition:opacity .6s ease}'+
'.chroma-mono{z-index:2;-webkit-backdrop-filter:grayscale(var(--chroma-gray)) brightness(calc(1 - var(--chroma-dim)));backdrop-filter:grayscale(var(--chroma-gray)) brightness(calc(1 - var(--chroma-dim)));opacity:1;transition:opacity .6s ease}'+
'.chroma-card-glow{z-index:3;box-shadow:inset 0 0 0 2px var(--chroma-accent),inset 0 0 24px -8px var(--chroma-accent);opacity:0;transition:opacity .6s ease}'+
'.chroma-card.chroma-on>.chroma-wash{opacity:calc(var(--chroma-glow) * .45);transition-duration:.25s}'+
'.chroma-card.chroma-on>.chroma-mono{opacity:0;transition-duration:.25s}'+
'.chroma-card.chroma-on>.chroma-card-glow{opacity:var(--chroma-border);transition-duration:.25s}'+
'@media (prefers-reduced-motion:reduce){.chroma-card>span{transition:none!important}}'+
/* 特效只給電腦尺寸：手機、平板（含橫向）與觸控裝置一律顯示原色 */
'@media (max-width:1200px),(hover:none),(pointer:coarse){.chroma-wash,.chroma-mono,.chroma-card-glow{display:none}}';
document.head.appendChild(css);
root.classList.add('chroma-grid');
var vars={'--chroma-r':'260px','--chroma-stops':stops(0.6,false),'--chroma-inv':stops(0.6,true),'--chroma-gray':'0.9','--chroma-dim':'0.1','--chroma-glow':'0.5','--chroma-border':'1'};
for(var k in vars)root.style.setProperty(k,vars[k]);
cards.forEach(function(c,i){c.classList.add('chroma-card');c.setAttribute('data-chroma-area','');c.style.setProperty('--chroma-accent',accents[i]||'#ffffff');['chroma-wash','chroma-mono','chroma-card-glow'].forEach(function(n){var s=document.createElement('span');s.className=n;s.setAttribute('aria-hidden','true');c.appendChild(s)})});
var S={damping:0.45,fadeOut:0.6};
var reduce=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)').matches:false;
var state={x:0,y:0,tx:0,ty:0,power:0,target:0,primed:false},raf=0,last=0;
function place(){var box=root.getBoundingClientRect();root.querySelectorAll('[data-chroma-area]').forEach(function(n){var r=n.getBoundingClientRect();n.style.setProperty('--chroma-ox',(r.left-box.left)+'px');n.style.setProperty('--chroma-oy',(r.top-box.top)+'px')})}
function frame(now){raf=0;var dt=last?Math.min(0.05,(now-last)/1000):1/60;last=now;
var follow=reduce?1:1-Math.exp(-dt/Math.max(0.01,S.damping*0.32));state.x+=(state.tx-state.x)*follow;state.y+=(state.ty-state.y)*follow;
var span=state.target>state.power?0.1:Math.max(0.02,S.fadeOut*0.35);state.power+=(state.target-state.power)*(reduce?1:1-Math.exp(-dt/span));
root.style.setProperty('--chroma-x',state.x.toFixed(2)+'px');root.style.setProperty('--chroma-y',state.y.toFixed(2)+'px');root.style.setProperty('--chroma-power',state.power.toFixed(4));
if(Math.abs(state.tx-state.x)<0.1&&Math.abs(state.ty-state.y)<0.1&&Math.abs(state.target-state.power)<0.002){state.power=state.target;root.style.setProperty('--chroma-power',state.power.toFixed(4));last=0}else raf=requestAnimationFrame(frame)}
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
function onMove(e){place();var box=root.getBoundingClientRect();state.tx=e.clientX-box.left;state.ty=e.clientY-box.top;if(!state.primed||state.power<0.02){state.x=state.tx;state.y=state.ty;state.primed=true}state.target=1;wake()}
function setOn(c){cards.forEach(function(k){k.classList.toggle('chroma-on',k===c)})}
function onLeave(){state.target=0;setOn(null);wake()}
root.addEventListener('pointerover',function(e){setOn(e.target.closest&&e.target.closest('.chroma-card'))});
new ResizeObserver(place).observe(root);
root.addEventListener('pointermove',onMove);root.addEventListener('pointerdown',onMove);root.addEventListener('pointerleave',onLeave);root.addEventListener('pointercancel',onLeave);
addEventListener('scroll',place,{passive:true});
place();
})();
