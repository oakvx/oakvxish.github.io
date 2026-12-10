// The former website tears into two actual captured render halves. The lake is the original
// portfolio engine in a separate document, with its own vendored Three.js version.
const CHANNEL='oakvx-portal',clamp=x=>Math.max(0,Math.min(1,x));
export function createPortal(sourceCanvas){
 const root=document.getElementById('portal'),end=document.getElementById('new-world');
 const third=document.querySelectorAll('.view')[2];
 const panes=[document.getElementById('tear-left'),document.getElementById('tear-right')];
 const water=document.getElementById('portal-water'),body=document.body;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const seam=[[.50,0],[.485,.07],[.514,.13],[.493,.19],[.525,.25],[.504,.32],[.476,.38],[.502,.45],[.487,.52],[.518,.57],[.496,.64],[.515,.70],[.481,.77],[.505,.83],[.490,.90],[.52,.96],[.50,1]];
 const point=([x,y])=>`${x*100}% ${y*100}%`;
 panes[0].style.clipPath='polygon(0 0,'+seam.map(point).join(',')+',0 100%)';
 panes[1].style.clipPath='polygon('+seam[0].map(x=>x*100+'%').join(' ')+',100% 0,100% 100%,'+seam.slice(1).reverse().map(point).join(',')+')';
 let iframe=null,ready=false,failed=false,amount=0,captured=false,active=false,disposed=false,lastScroll=window.scrollY;
 const origin=location.origin;
 function post(type,extra={}){iframe?.contentWindow?.postMessage({channel:CHANNEL,type,...extra},origin);}
 function enable(value){if(value===active)return;active=value;post('active',{value});}
 function prepare(){
  if(iframe||failed||disposed)return;
  iframe=document.createElement('iframe');iframe.title='Laghetto originale di oakvx';iframe.setAttribute('aria-hidden','true');iframe.tabIndex=-1;
  const url=new URL('./facility/portal/index.html',location.href);
  const params=new URLSearchParams(location.search);
  if(params.has('ora'))url.searchParams.set('ora',params.get('ora'));
  if(params.get('quality')==='low'||matchMedia('(max-width: 820px), (pointer: coarse)').matches)url.searchParams.set('quality','low');
  iframe.src=url.href;
  water.append(iframe);body.dataset.portalState='loading';
 }
 function receive(e){
  if(e.origin!==origin||e.source!==iframe?.contentWindow||e.data?.channel!=='oakvx-pond')return;
  if(e.data.type==='ready'){ready=true;body.dataset.portalState='ready';enable(amount>.001);}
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
  captured=false;amount=0;enable(false);root.classList.remove('visible');
  body.classList.remove('portal-open','portal-transition');
  if(ready)body.dataset.portalState='closed';
  for(const p of panes){p.style.transform='';p.style.visibility='';p.width=p.height=1;}
 }
 function step(dt,draw){
  if(disposed){draw();return true;}
  const y=window.scrollY,start=third.getBoundingClientRect().top+y,finish=end.getBoundingClientRect().top+y;
  if(y>=start-innerHeight*.38)prepare();
  const target=finish>start?clamp((y-start)/(finish-start)):0;
  if(failed){if(captured)reset();draw();return true;}
  if(!ready||target<.001&&!captured){draw();return true;}
  if(!captured){draw();if(!capture())return true;root.classList.add('visible');body.classList.add('portal-transition');enable(true);}
  const goal=reduced.matches?(target>=.5?1:0):target;
  amount=reduced.matches?goal:amount+(goal-amount)*(1-Math.exp(-Math.max(.001,dt)*6.5));
  if(Math.abs(amount-goal)<.004)amount=goal;
  if(amount<=.001&&target<=.001){reset();draw();return true;}
  const t=amount*amount*(3-2*amount);
  for(let i=0;i<2;i++){
   const sign=i===0?-1:1,p=panes[i];
   p.style.transform=`translate3d(${sign*t*65}vw,${t*t*5}vh,0) rotate(${sign*t*4.5}deg)`;
   p.style.visibility=amount>=.995?'hidden':'visible';
  }
  body.classList.toggle('portal-open',amount>=.995);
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
 return {step,dispose};
}
