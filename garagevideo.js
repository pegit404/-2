(function(){
var sec=document.getElementById('s-garage');if(!sec)return;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var STEPS=[[0,'機械臂焊接','機械臂夾住機身，完成對接與焊接。'],[4.3,'機庫整備','整艘火箭立在 7 號機庫，完成最後檢查。'],[6,'推出發射台','機庫大門打開，火箭移到發射塔旁待命。'],[10,'點火升空','引擎點火，火箭帶著濃煙離開發射台。'],[14,'進入軌道','穿過大氣層、推進器分離，前往下一站。']];
var css=document.createElement('style');
css.textContent=
'.gv{position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(16px,3vw,26px);align-items:start;margin-top:20px;padding:clamp(16px,3vw,32px);border-radius:24px;background:radial-gradient(120% 90% at 0% 0%,#18205a,#070a24 70%);color:#fff;overflow:hidden;isolation:isolate}'+
'.gv::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent,rgba(232,84,28,.18),transparent 30%);animation:gvSpin 14s linear infinite}'+
'@keyframes gvSpin{to{transform:rotate(1turn)}}'+
'.gv-vid{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#0b1030;box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 2px rgba(255,255,255,.85);opacity:0;transform:translateY(40px) scale(.94) rotate(-2deg);transition:opacity .9s ease,transform 1.1s cubic-bezier(.2,.8,.2,1)}'+
'.gv.gv-in .gv-vid{opacity:1;transform:none}'+
'.gv-vid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'+
'.gv-vid::after{content:"";position:absolute;left:0;right:0;height:22%;top:-22%;background:linear-gradient(transparent,rgba(120,220,255,.28),transparent);pointer-events:none}'+
'.gv.gv-play .gv-vid::after{animation:gvScan 2.6s linear infinite}'+
'@keyframes gvScan{to{top:100%}}'+
'.gv-flash{position:absolute;inset:0;background:radial-gradient(35% 45% at 50% 75%,rgba(255,220,170,.85),transparent 70%);opacity:0;pointer-events:none;mix-blend-mode:screen}'+
'.gv-flash.on{animation:gvFlash .9s ease-out}'+
'@keyframes gvFlash{0%{opacity:0}20%{opacity:1}100%{opacity:0}}'+
'.gv-done{position:absolute;left:50%;bottom:7%;transform:translate(-50%,16px);padding:7px 16px;border-radius:999px;background:#46d86a;color:#062;font-weight:900;white-space:nowrap;opacity:0;transition:opacity .4s,transform .5s cubic-bezier(.3,1.6,.5,1);box-shadow:0 0 24px rgba(70,216,106,.7)}'+
'.gv.gv-done-on .gv-done{opacity:1;transform:translate(-50%,0)}'+
'.gv-bar{position:absolute;left:12px;right:12px;top:12px;height:4px;border-radius:4px;background:rgba(255,255,255,.25);overflow:hidden}'+
'.gv-bar i{display:block;height:100%;width:0;background:#ff8247;border-radius:4px}'+
'.gv-side h3{margin:0 0 6px;font-size:clamp(1.2rem,2.4vw,1.6rem);color:#fff}'+
'.gv-side>p{margin:0 0 18px;color:#b7c0e8}'+
'.gv-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}'+
'.gv-list li{position:relative;display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start;padding:12px 14px;border-radius:16px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);opacity:.75;transform:translateY(16px);transition:opacity .4s,transform .5s,border-color .4s,background .4s}'+
'.gv.gv-in .gv-list li{transform:none}'+
'.gv-list li.on{opacity:1;border-color:#ff8247;background:rgba(232,84,28,.14)}'+
'.gv-list li.ok{opacity:.85}'+
'.gv-list b{display:block;color:#fff}.gv-list span{display:block;color:#b7c0e8;font-size:.88rem}'+
'.gv-list i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;background:rgba(255,255,255,.1);color:#fff;transition:background .3s}'+
'.gv-list li.on i{background:#ff8247;color:#0d1233}.gv-list li.ok i{background:#4f8cff;color:#fff;box-shadow:0 0 12px rgba(79,140,255,.55)}'+
'.gv-act{display:flex;flex-wrap:wrap;gap:10px}'+
'.gv-act button,.gv-act a{min-height:44px;display:inline-flex;align-items:center;gap:8px;padding:0 18px;border-radius:999px;font:inherit;font-weight:700;font-size:.92rem;cursor:pointer;text-decoration:none}'+
'.gv-act button{border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff}'+
'.gv-act a{border:0;background:#ff8247;color:#0d1233}'+
'.gv-act button:focus-visible,.gv-act a:focus-visible{outline:2px solid #ffd60a;outline-offset:2px}'+
'.gv-list li{align-content:start}.gv-list span{text-wrap:pretty}.gv-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:12px 24px;margin-bottom:16px}.gv-head h3{margin:0 0 4px}.gv-head p{margin:0;color:#b7c0e8}'+'@media (min-width:621px){.gv-list li{grid-template-columns:minmax(0,1fr);gap:8px;padding:14px}}@media (max-width:999px) and (min-width:621px){.gv-list{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (max-width:620px){.gv-list{grid-template-columns:minmax(0,1fr)}}'+
/* 電腦：影片在左、步驟在右，一個畫面就能看完 */
'@media (min-width:1000px){.gv{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);align-items:center}.gv-list{grid-template-columns:minmax(0,1fr);gap:8px}.gv-list li{grid-template-columns:34px minmax(0,1fr);gap:12px;align-items:center;padding:9px 14px}}'+
'@media (prefers-reduced-motion:reduce){.gv::before,.gv.gv-play .gv-vid::after{animation:none}.gv-vid,.gv-list li{transition:none;transform:none;opacity:1}}';
document.head.appendChild(css);
var wrap=document.createElement('div');wrap.className='gv';wrap.id='g-video';
wrap.innerHTML='<div class="gv-vid"><video muted playsinline preload="none" poster="launch-start.jpg" aria-label="火箭從機庫焊接組裝到點火升空、進入軌道的影片"><source src="launch.mp4" type="video/mp4"></video><div class="gv-flash"></div><div class="gv-bar"><i></i></div></div>'+
 '<div class="gv-side"><div class="gv-head"><div><h3>從 7 號機庫到軌道</h3><p>燃料點數換成零件後，機械臂完成改裝，推上發射台就能點火出發。</p></div>'+
 '<div class="gv-act"><button type="button" class="gv-re">重新播放</button><a href="preview.html">到實機預覽試玩改裝台</a></div></div><ol class="gv-list"></ol></div>';
var list=wrap.querySelector('.gv-list');
STEPS.forEach(function(s,i){var li=document.createElement('li');li.style.transitionDelay=(i*.12)+'s';li.innerHTML='<i>'+(i+1)+'</i><div><b></b><span></span></div>';li.querySelector('b').textContent=s[1];li.querySelector('span').textContent=s[2];list.appendChild(li)});
sec.appendChild(wrap);
var v=wrap.querySelector('video'),bar=wrap.querySelector('.gv-bar i'),flash=wrap.querySelector('.gv-flash'),items=list.children,flashed=false;
function sync(){var t=v.currentTime,d=v.duration||16.45,k=-1;for(var i=0;i<STEPS.length;i++)if(t>=STEPS[i][0])k=i;
 for(i=0;i<items.length;i++){items[i].classList.toggle('on',i===k&&!v.ended);items[i].classList.toggle('ok',i<k||v.ended)}
 bar.style.width=Math.min(100,t/d*100)+'%';
 if(!flashed&&t>=10&&!reduce){flashed=true;flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on')}}
function play(){flashed=false;wrap.classList.remove('gv-done-on');try{v.currentTime=0}catch(e){}var p=v.play();if(p&&p.catch)p.catch(function(){});}
v.addEventListener('timeupdate',sync);
v.addEventListener('play',function(){wrap.classList.add('gv-play');(function f(){sync();if(!v.paused&&!v.ended)requestAnimationFrame(f)})()});
v.addEventListener('ended',function(){wrap.classList.remove('gv-play');wrap.classList.add('gv-done-on');sync()});
wrap.querySelector('.gv-re').addEventListener('click',play);
if(reduce){wrap.classList.add('gv-in');v.preload='metadata';v.setAttribute('poster','launch-end.jpg');v.controls=true;return}
var seen=false;
if('IntersectionObserver' in window){/* 影片 3.7MB：捲到前一個畫面高度時才開始下載 */
var pre=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){pre.disconnect();v.preload='auto'}},{rootMargin:'100% 0px'});pre.observe(wrap);
var io=new IntersectionObserver(function(es){es.forEach(function(e){
  if(e.isIntersecting){wrap.classList.add('gv-in');if(!seen||v.ended){seen=true;setTimeout(play,500)}else if(v.paused&&!v.ended)v.play().catch(function(){})}
  else if(!v.paused)v.pause()})},{threshold:.35});io.observe(wrap)}
else{wrap.classList.add('gv-in');play()}
})();
