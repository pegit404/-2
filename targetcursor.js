(function(){
if(!window.matchMedia||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
var S={targetSelector:'a, button, summary, .bc, .pl, .rc, .st, .task, [role="tab"], .cursor-target',cursorColor:'#ffffff',cursorColorOnTarget:null,spinDuration:2,hoverDuration:0.2,parallaxOn:true,hideDefaultCursor:true,size:36,cornerSize:12,thickness:3,padding:6,matchRadius:true,dotSize:4,showLabel:true,clickEffect:true};
var CORNER_ANGLES=[0,90,180,270],QUARTER=Math.PI/2;
function spring(st,goal,k,c,dt){var h=dt/2;for(var i=0;i<2;i++){st.v+=(k*(goal-st.x)-c*st.v)*h;st.x+=st.v*h}}
var css=document.createElement('style');
css.textContent='.target-cursor{position:fixed;inset:0;z-index:2147483647;pointer-events:none;mix-blend-mode:difference;opacity:0}.target-cursor__corner{position:absolute;top:0;left:0;box-sizing:border-box;border-style:solid;border-color:var(--target-cursor-color,#fff);transform-origin:0 0;will-change:transform}.target-cursor__dot{position:absolute;top:0;left:0;border-radius:50%;background:var(--target-cursor-color,#fff);will-change:transform}.target-cursor__label{position:absolute;top:0;left:0;color:var(--target-cursor-color,#fff);font-size:12px;font-weight:500;line-height:1;white-space:nowrap;opacity:0;will-change:transform,opacity}';
document.head.appendChild(css);
var root=document.createElement('div');root.className='target-cursor';root.setAttribute('aria-hidden','true');
var corners=CORNER_ANGLES.map(function(){var s=document.createElement('span');s.className='target-cursor__corner';root.appendChild(s);return s});
var dot=document.createElement('span');dot.className='target-cursor__dot';root.appendChild(dot);
var label=document.createElement('span');label.className='target-cursor__label';root.appendChild(label);
document.body.appendChild(root);
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var style=document.createElement('style');document.head.appendChild(style);
var pointer={x:0,y:0,inside:false,seen:false,pressed:false};
function V(){return{x:0,v:0}}
var centerX=V(),centerY=V(),halfW=V(),halfH=V(),radius=V(),turn=V(),lock=V(),press=V(),presence=V();
var target=null,targetRadius=0,quarter=0,spinSpeed=0,raf=0,last=0,lastLabel='',lastColor='';
function hideCursor(){var rule=S.hideDefaultCursor&&pointer.inside?'html, html * { cursor: none !important; } html body input, html body textarea, html body select { cursor: text !important; }':'';if(style.textContent!==rule)style.textContent=rule}
function findTarget(x,y,el){var node=el||document.elementFromPoint(x,y);return node&&node.closest?node.closest(S.targetSelector):null}
function lockOn(next){if(next===target)return;target=next;if(target){quarter=Math.round(turn.x/QUARTER);targetRadius=parseFloat(getComputedStyle(target).borderTopLeftRadius)||0;spinSpeed=0}}
function frame(now){raf=0;var s=S,dt=last?Math.min(0.05,(now-last)/1000):1/60;last=now;
if(target&&!target.isConnected)lockOn(null);
var rect=target?target.getBoundingClientRect():null,locked=!!rect&&pointer.inside;
var snapW=4.6/s.hoverDuration,snapK=snapW*snapW,snapC=2*0.62*snapW;
spring(presence,pointer.inside?1:0,260,32,dt);spring(lock,locked?1:0,snapK,2*snapW,dt);spring(press,pointer.pressed&&s.clickEffect?1:0,900,40,dt);
var goalX=pointer.x,goalY=pointer.y,goalW=s.size/2,goalH=s.size/2,goalR=Math.min(2,s.cornerSize/4);
if(locked){var cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,lean=s.parallaxOn?0.08:0;goalX=cx+(pointer.x-cx)*lean;goalY=cy+(pointer.y-cy)*lean;var odd=Math.abs(quarter)%2===1,w0=rect.width/2+s.padding,h0=rect.height/2+s.padding;goalW=odd?h0:w0;goalH=odd?w0:h0;goalR=s.matchRadius?Math.min(targetRadius+Math.max(0,s.padding),s.cornerSize):0}
if(!pointer.inside&&presence.x<0.01)pointer.seen=false;
if(!pointer.seen){centerX.x=goalX;centerY.x=goalY;halfW.x=goalW;halfH.x=goalH;pointer.seen=pointer.inside}
var follow=locked?snapK:2200,followC=locked?snapC:2*Math.sqrt(2200);
spring(centerX,goalX,follow,followC,dt);spring(centerY,goalY,follow,followC,dt);spring(halfW,goalW,snapK,snapC,dt);spring(halfH,goalH,snapK,snapC,dt);spring(radius,goalR,snapK,2*snapW,dt);
if(locked)spring(turn,quarter*QUARTER,snapK,snapC,dt);else{var sp=s.spinDuration>0&&!reduce?Math.PI*2/s.spinDuration:0;spinSpeed+=(sp-spinSpeed)*(1-Math.exp(-dt*3));turn.v=spinSpeed;turn.x+=spinSpeed*dt}
var squeeze=1-press.x*0.14,cos=Math.cos(turn.x),sin=Math.sin(turn.x),w=Math.max(0,halfW.x)*squeeze,h=Math.max(0,halfH.x)*squeeze,local=[[-w,-h],[w,-h],[w,h],[-w,h]],r=Math.max(0,Math.min(radius.x,s.cornerSize)),deg=turn.x*180/Math.PI,left=Infinity,top=Infinity;
corners.forEach(function(c,i){var lx=local[i][0],ly=local[i][1],x=centerX.x+lx*cos-ly*sin,y=centerY.x+lx*sin+ly*cos;left=Math.min(left,x);top=Math.min(top,y);c.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+(CORNER_ANGLES[i]+deg).toFixed(2)+'deg)';c.style.width=s.cornerSize+'px';c.style.height=s.cornerSize+'px';c.style.borderWidth=s.thickness+'px 0 0 '+s.thickness+'px';c.style.borderTopLeftRadius=r.toFixed(2)+'px'});
var ds=1-press.x*0.35;dot.style.transform='translate3d('+pointer.x+'px,'+pointer.y+'px,0) translate(-50%,-50%) scale('+ds.toFixed(3)+')';dot.style.width=s.dotSize+'px';dot.style.height=s.dotSize+'px';
var text=s.showLabel&&target?target.getAttribute('data-cursor-label')||'':'';if(text&&text!==lastLabel)label.textContent=text;if(text)lastLabel=text;var shown=text?Math.max(0,Math.min(1,lock.x)):0;label.style.transform='translate3d('+left.toFixed(2)+'px,'+(top-8).toFixed(2)+'px,0) translateY(-100%) translateY('+((1-shown)*4).toFixed(2)+'px)';label.style.opacity=shown.toFixed(3);
var mix=s.cursorColorOnTarget?Math.round(Math.max(0,Math.min(1,lock.x))*100):0,color=mix?'color-mix(in oklab, '+s.cursorColorOnTarget+' '+mix+'%, '+s.cursorColor+')':s.cursorColor;if(color!==lastColor){root.style.setProperty('--target-cursor-color',color);lastColor=color}
root.style.opacity=Math.max(0,Math.min(1,presence.x)).toFixed(3);
var resting=!pointer.inside&&presence.x<0.002&&Math.abs(presence.v)<0.002&&Math.abs(lock.x)<0.002&&Math.abs(press.x)<0.002,spinning=pointer.inside&&!locked&&spinSpeed>0.0001,moving=Math.abs(centerX.v)+Math.abs(centerY.v)+Math.abs(halfW.v)+Math.abs(halfH.v)+Math.abs(turn.v)>0.01||Math.abs(goalX-centerX.x)+Math.abs(goalY-centerY.x)>0.05||Math.abs(lock.v)+Math.abs(press.v)+Math.abs(presence.v)>0.001;
if(!resting&&(spinning||moving||locked))raf=requestAnimationFrame(frame);else last=0}
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
function onLeave(){pointer.inside=false;pointer.pressed=false;lockOn(null);hideCursor();wake()}
addEventListener('pointermove',function(e){if(e.pointerType&&e.pointerType!=='mouse')return;pointer.x=e.clientX;pointer.y=e.clientY;if(!pointer.inside){pointer.inside=true;hideCursor()}lockOn(findTarget(pointer.x,pointer.y,e.target));wake()},{passive:true});
addEventListener('pointerdown',function(e){if(e.pointerType&&e.pointerType!=='mouse')return;pointer.pressed=true;wake()},{passive:true});
addEventListener('pointerup',function(){pointer.pressed=false;wake()},{passive:true});
addEventListener('scroll',function(){if(!pointer.inside)return;lockOn(findTarget(pointer.x,pointer.y));wake()},{passive:true,capture:true});
document.documentElement.addEventListener('pointerleave',onLeave);addEventListener('blur',onLeave);
document.querySelectorAll('iframe').forEach(function(f){f.addEventListener('pointerenter',onLeave)});
})();
