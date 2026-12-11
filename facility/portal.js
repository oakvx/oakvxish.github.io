// The former website tears into two actual captured render halves. The lake is the original
// portfolio engine in a separate document, with its own vendored Three.js version.
import {createFinishEffects,finishPose} from './finish-effects.js?v=26';
import {createFractureMesh} from './fracture-mesh.js?v=26';
const CHANNEL='oakvx-portal',clamp=x=>Math.max(0,Math.min(1,x));
export function createPortal(sourceCanvas,{lite=false}={}){
 const root=document.getElementById('portal'),end=document.getElementById('new-world');
 const third=document.querySelectorAll('.view')[2];
 const panes=[document.getElementById('tear-left'),document.getElementById('tear-right')];
 const water=document.getElementById('portal-water'),body=document.body;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const seam=[[.64,0],[.608,.07],[.622,.12],[.571,.21],[.584,.26],[.533,.36],[.547,.40],[.496,.50],[.512,.55],[.465,.64],[.480,.68],[.425,.78],[.440,.82],[.387,.92],[.36,1]];
 const point=([x,y])=>`${x*100}% ${y*100}%`;
 panes[0].style.clipPath='polygon(0 0,'+seam.map(point).join(',')+',0 100%)';
 panes[1].style.clipPath='polygon('+seam[0].map(x=>x*100+'%').join(' ')+',100% 0,100% 100%,'+seam.slice(1).reverse().map(point).join(',')+')';
 let iframe=null,ready=false,failed=false,amount=0,captured=false,active=false,disposed=false,lastScroll=window.scrollY;
 let lastTick=0,opening=true;
 const effects=createFinishEffects(document.getElementById('tear-effects'),panes[0],seam,{lite});
 const fracture=createFractureMesh(document.getElementById('tear-mesh'),panes[0],seam,{lite});
 body.dataset.fracturePlates=String(fracture.count);
 const origin=location.origin;
 let revealed=false,start=0,finish=1;
 function resize(){start=third.offsetTop;finish=end.offsetTop;}
 resize();
 function post(type,extra={}){iframe?.contentWindow?.postMessage({channel:CHANNEL,type,...extra},origin);}
 function enable(value){if(value===active)return;active=value;post('active',{value});}
 function prepare(){
  if(iframe||failed||disposed)return;
  iframe=document.createElement('iframe');iframe.title='Laghetto originale di oakvx';iframe.setAttribute('aria-hidden','true');iframe.tabIndex=-1;
  const url=new URL('./facility/portal/index.html',location.href);
  const params=new URLSearchParams(location.search);
  if(params.has('ora'))url.searchParams.set('ora',params.get('ora'));
  if(lite||params.get('quality')==='low'||matchMedia('(max-width: 820px), (pointer: coarse)').matches)url.searchParams.set('quality','low');
  url.searchParams.set('v','26');iframe.src=url.href;
  water.append(iframe);body.dataset.portalState='loading';
 }
 function receive(e){
  if(e.origin!==origin||e.source!==iframe?.contentWindow||e.data?.channel!=='oakvx-pond')return;
  if(e.data.type==='ready'){ready=true;body.dataset.portalState='ready';enable(lite?amount>=.995:amount>.001);}
  if(e.data.type==='error'){failed=true;ready=false;body.dataset.portalState='fallback';console.warn('Portal pond unavailable:',e.data.message);}
 }
 window.addEventListener('message',receive);
 function capture(){
  try{
   for(let i=0;i<2;i++){
    const pane=panes[i];pane.width=sourceCanvas.width;pane.height=sourceCanvas.height;
    const ctx=pane.getContext('2d',{alpha:false});
    ctx.drawImage(sourceCanvas,0,0,pane.width,pane.height);
    ctx.beginPath();seam.forEach(([x,y],j)=>j?ctx.lineTo(x*pane.width,y*pane.height):ctx.moveTo(x*pane.width,y*pane.height));
    ctx.strokeStyle='#121914';ctx.lineWidth=Math.max(2,pane.width*.003);ctx.stroke();
    ctx.strokeStyle='#92968a';ctx.lineWidth=Math.max(1,pane.width*.0011);ctx.stroke();
   }
   captured=true;return true;
  }catch(error){failed=true;body.dataset.portalState='fallback';console.warn('Portal capture unavailable',error);return false;}
 }
 function reset(){
  captured=false;amount=0;lastTick=0;opening=true;effects.clear();fracture.clear();revealed=false;post('reveal',{value:false});enable(false);root.classList.remove('visible');
  body.classList.remove('portal-open','portal-transition');body.dataset.portalProgress='0';body.dataset.portalPhase='closed';
  if(ready)body.dataset.portalState='closed';
  for(const p of panes){p.style.transform='';p.style.visibility='';p.style.filter='';p.width=p.height=1;}
 }
 function step(dt,draw){
  if(disposed){draw();return true;}
  const y=window.scrollY;
  if(!lite&&y>=start-innerHeight*.38)prepare();
  const target=finish>start?clamp((y-start)/(finish-start)):0;
  if(failed){if(captured)reset();draw();return true;}
  if(lite&&target>.001&&!ready){
   if(!captured){draw(true);if(!capture())return true;}
   prepare();return false;
  }
  if(!ready){if(captured)reset();draw();return true;}
  if(target<.001&&!captured){draw();return true;}
  if(!captured){draw(true);if(!capture())return true;}
  if(!root.classList.contains('visible')){root.classList.add('visible');body.classList.add('portal-transition');enable(!lite);}
  if(amount>=.995&&target>=.995)return false;
  const goal=reduced.matches?(target>=.5?1:0):target;
  const now=performance.now(),elapsed=lastTick?Math.min(.10,(now-lastTick)/1000):Math.max(.001,dt);lastTick=now;
  const delta=goal-amount;
  if(Math.abs(delta)>.008)opening=delta>0;
  // A full swipe plays a ~1.65s directed sequence: anticipation, cut, hit-stop,
  // then rapid release. Partial scroll positions remain reversible.
  amount=reduced.matches?goal:amount+Math.sign(delta)*Math.min(Math.abs(delta),elapsed/(opening?1.65:.85));
  if(Math.abs(amount-goal)<.003)amount=goal;
  if(amount<=.001&&target<=.001){reset();draw();return true;}
  const pose=finishPose(amount),t=reduced.matches?amount:pose.split;
  const impact=reduced.matches||!opening?0:pose.impact;
  const shake=impact*Math.sin(amount*96)*.55;
  const zoom=reduced.matches?1:1+.055*pose.charge+.025*impact;
  for(let i=0;i<2;i++){
   const sign=i===0?-1:1,p=panes[i];
   p.style.transform=`translate3d(${sign*t*73+shake}vw,${sign*t*19+t*t*4}vh,0) rotate(${sign*t*11}deg) scale(${zoom})`;
   p.style.filter=reduced.matches?'none':`brightness(${1-.32*pose.charge+.27*impact}) saturate(${1-.52*pose.charge}) drop-shadow(0 0 ${12+impact*20}px rgba(8,12,9,.65))`;
   p.style.visibility=amount>=.995||(!lite&&!reduced.matches&&amount>.35)?'hidden':'visible';
  }
  if(reduced.matches){effects.clear();fracture.clear();}
  else if(amount<.995){if(!lite&&amount>.35)fracture.render(amount);else fracture.clear();effects.render(amount,pose,opening);}
  else if(!body.classList.contains('portal-open')){effects.clear();fracture.clear();}
  const showHero=amount>=.74;
  if(showHero!==revealed){revealed=showHero;post('reveal',{value:showHero});if(showHero){post('pointer',{event:'pointerdown',x:innerWidth*.5,y:innerHeight*.54,button:0,pointerType:'mouse'});}}

  body.dataset.portalProgress=amount.toFixed(3);
  body.dataset.portalPhase=amount>=.995?'revealed':amount<.12?'anticipation':amount<.25?'slash':amount<.30?'impact':'release';
  body.classList.toggle('portal-open',amount>=.995);
  if(lite)enable(amount>=.995);
  document.getElementById('relocate').setAttribute('aria-label',amount>=.995?'Entra nel nuovo sito oakvx.github.io':'Visita il nuovo sito oakvx.github.io');
  body.dataset.portalState=amount>=.995?'open':'tearing';
  if(Math.abs(y-lastScroll)>1){post('scroll',{px:y-lastScroll});lastScroll=y;}
  return false;
 }
 function pointer(e){
  if(!active||amount<.68||e.target.closest?.('a,button,input,textarea,select'))return;
  post('pointer',{event:e.type,x:e.clientX,y:e.clientY,pointerType:e.pointerType,button:e.button});
 }
 for(const event of ['pointermove','pointerdown','pointerleave'])window.addEventListener(event,pointer,{passive:true});
 function dispose(){disposed=true;window.removeEventListener('message',receive);for(const event of ['pointermove','pointerdown','pointerleave'])window.removeEventListener(event,pointer);iframe?.remove();}
 return {step,dispose,resize};
}
