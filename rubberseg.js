(function(){
var nav=document.querySelector('.secnav');if(!nav)return;
var links=Array.prototype.slice.call(nav.querySelectorAll('a'));if(links.length<2)return;
var reduce=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)').matches:false;
var css=document.createElement('style');
css.textContent=
'.secnav .rs-track{position:relative;display:inline-flex;flex:none;gap:2px;padding:4px;border:1px solid var(--line);border-radius:999px;background:var(--card);box-shadow:0 4px 14px rgba(8,12,48,.08)}'+
'.secnav .rs-track>a{position:relative;z-index:1;border:0!important;background:none!important;box-shadow:none!important;color:var(--ink);opacity:.75;transition:color .2s ease,opacity .16s ease!important}'+
'.secnav .rs-track>a:hover{opacity:1;color:var(--accent)}'+
'.secnav .rs-track>a.rs-on,.secnav .rs-track>a.rs-on:hover{color:#fff;opacity:1}'+
'.secnav .rs-track>a.rs-press{transform:scale(.96)!important;transition:transform .16s cubic-bezier(.23,1,.32,1)!important}'+
'.secnav .rs-thumb{position:absolute;z-index:0;top:4px;bottom:4px;left:0;width:0;border-radius:999px;background:var(--accent);box-shadow:0 6px 16px color-mix(in srgb,var(--accent) 35%,transparent);pointer-events:none;will-change:transform,width}';
document.head.appendChild(css);
var track=document.createElement('div');track.className='rs-track';
links.forEach(function(a){track.appendChild(a)});
var thumb=document.createElement('span');thumb.className='rs-thumb';thumb.setAttribute('aria-hidden','true');
track.insertBefore(thumb,track.firstChild);nav.appendChild(track);

var E={l:{v:0,a:null},r:{v:0,a:null}},slots=[],cur=-1,gen=0,hand=0;
function draw(){thumb.style.transform='translateX('+E.l.v.toFixed(2)+'px)';thumb.style.width=Math.max(0,E.r.v-E.l.v).toFixed(2)+'px'}
var easeOut=function(t){return 1-Math.pow(1-t,4)};
var spring=function(t){return 1-(1+8*t)*Math.exp(-8*t)};
function tween(e,to,ms,ease,done){var from=e.v,t0=performance.now(),tok={};e.a=tok;
  (function step(now){if(e.a!==tok)return;var p=Math.min(1,(now-t0)/ms);e.v=from+(to-from)*ease(p);draw();
   if(p<1)requestAnimationFrame(step);else{e.v=to;draw();e.a=null;done&&done()}})(t0)}
function stop(){E.l.a=E.r.a=null;clearTimeout(hand);gen++}
function measure(){slots=links.map(function(a){return{l:a.offsetLeft,r:a.offsetLeft+a.offsetWidth}});if(cur>=0)jump(cur)}
function jump(i){var s=slots[i];if(!s)return;stop();E.l.v=s.l;E.r.v=s.r;draw()}
function mark(i){links.forEach(function(a,k){a.classList.toggle('rs-on',k===i)})}
var STRETCH=1,SQUASH=3;
function land(to){var b=slots[to];if(!b)return;var g=++gen;
  var dir=Math.sign((b.l+b.r)/2-(E.l.v+E.r.v)/2)||1;
  var lead=dir>0?E.r:E.l,leadTo=dir>0?b.r:b.l,trail=dir>0?E.l:E.r,trailTo=dir>0?b.l:b.r;
  tween(lead,leadTo,300,spring);
  tween(trail,trailTo+dir*SQUASH,300,spring,function(){if(gen===g)tween(trail,trailTo,160,easeOut)})}
function travel(from,to){var a=slots[from],b=slots[to];if(!b)return;
  if(reduce||!a||from<0){jump(to);return}
  stop();
  tween(E.l,b.l+(Math.min(a.l,b.l)-b.l)*STRETCH,190,easeOut);
  tween(E.r,b.r+(Math.max(a.r,b.r)-b.r)*STRETCH,190,easeOut);
  hand=setTimeout(function(){land(to)},150)}
function go(i){if(i===cur||i<0)return;var from=cur;cur=i;mark(i);travel(from,i);
  var a=links[i],L=a.offsetLeft+track.offsetLeft,R=L+a.offsetWidth;
  if(L<nav.scrollLeft||R>nav.scrollLeft+nav.clientWidth-28)nav.scrollTo({left:Math.max(0,L-24),behavior:reduce?'auto':'smooth'})}

var lock=0,lockT=0;
function unlockLater(){clearTimeout(lockT);lockT=setTimeout(function(){lock=0;sync()},180)}
addEventListener('scroll',function(){if(lock)unlockLater()},{passive:true});
links.forEach(function(a,i){
  a.addEventListener('pointerdown',function(e){if(e.button===0&&!reduce)a.classList.add('rs-press')});
  ['pointerup','pointerleave','pointercancel'].forEach(function(t){a.addEventListener(t,function(){a.classList.remove('rs-press')})});
  a.addEventListener('click',function(){lock=1;go(i);clearTimeout(lockT);lockT=setTimeout(function(){lock=0;sync()},1200)});
  a.addEventListener('keydown',function(e){var n=null;if(e.key==='ArrowRight')n=Math.min(links.length-1,i+1);else if(e.key==='ArrowLeft')n=Math.max(0,i-1);else if(e.key==='Home')n=0;else if(e.key==='End')n=links.length-1;
    if(n===null)return;e.preventDefault();links[n].focus()})});
function sync(){if(lock)return;for(var k=0;k<links.length;k++)if(links[k].classList.contains('on')){go(k);return}}
new MutationObserver(sync).observe(track,{subtree:true,attributes:true,attributeFilter:['class']});
measure();
if(window.ResizeObserver)new ResizeObserver(measure).observe(track);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);
var first=0;for(var k=0;k<links.length;k++)if(links[k].classList.contains('on')){first=k;break}
cur=first;mark(first);measure();
})();
