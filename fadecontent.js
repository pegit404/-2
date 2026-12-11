(function(){
/* 區塊淡入（FadeContent focus 效果）：從模糊、半透明、略小浮現，1.5 秒、依序 0.14 秒；
   捲出畫面後重置，捲回來重播。從錨點跳轉或帶 #hash 進站時直接顯示 */
if(!('IntersectionObserver' in window)||!Element.prototype.animate)return;
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var sels=['#about','#story','#journey','#values','#features','#steps','main.wrap','#reviews','#plans','#faq','.cta2','footer.ft'];
var css=document.createElement('style');
css.textContent='.fc-wait{opacity:0!important}';
document.head.appendChild(css);
var D=1500,STAG=140,EASE='cubic-bezier(.22,.61,.36,1)',secs=[],hold=false;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(hold)return;if(e.isIntersecting)play(e.target);else reset(e.target)})},{rootMargin:'0px 0px -10% 0px',threshold:0});
function kids(sec){return Array.prototype.filter.call(sec.children,function(c){
  if(c.matches('.lf-bg,.as-bg,.dg-bg,[role="dialog"],[hidden],script,style,template'))return false;
  var cs=getComputedStyle(c);return cs.display!=='none'&&cs.position!=='fixed'})}
function reset(sec){(sec._fc||[]).forEach(function(c){if(c._fa){c._fa.cancel();c._fa=null}c.classList.add('fc-wait')})}
function play(sec){(sec._fc||[]).forEach(function(c,i){if(c._fa)c._fa.cancel();
  var a=c.animate([{opacity:0,filter:'blur(12px)',transform:'translateY(18px) scale(.97)'},{opacity:1,filter:'blur(0px)',transform:'none'}],{duration:D,delay:i*STAG,easing:EASE,fill:'backwards'});
  c._fa=a;c.classList.remove('fc-wait');
  a.onfinish=function(){a.cancel();if(c._fa===a)c._fa=null};
})}
function showAll(){hold=true;secs.forEach(function(s){(s._fc||[]).forEach(function(c){if(c._fa){c._fa.cancel();c._fa=null}c.classList.remove('fc-wait')})});
  clearTimeout(showAll.t);showAll.t=setTimeout(function(){hold=false},1200)}
sels.forEach(function(s){var sec=document.querySelector(s);if(!sec)return;
  var list=kids(sec);if(!list.length)return;sec._fc=list;secs.push(sec);
  list.forEach(function(c){c.classList.add('fc-wait')});
  io.observe(sec)});
if(location.hash&&location.hash.length>1)showAll();
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href').length>1)showAll()},true);
addEventListener('hashchange',showAll);
addEventListener('beforeprint',showAll);
})();
