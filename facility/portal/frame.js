import {createAutoBudget,POND_MOBILE,POND_DESKTOP} from '../render-budget.js?v=26';
import {mount} from './assets/lago/lago.js?v=26';
import {leggiOra,minutiASassuolo} from './assets/lago/giorno.js';
const origin=location.origin,host=document.getElementById('lago'),canvas=document.getElementById('acqua');
const params=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite=params.get('quality')==='low'||matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const fixedTime=leggiOra(params.get('ora'));
let ctl,active=false,first=false,disposed=false,clock=null;
const levels=lite?POND_MOBILE:POND_DESKTOP;
const auto=createAutoBudget({levels,initial:lite?2:3,max:lite?3:5,locked:reduced,onChange(i,s){apply(i,s);},onStats(s){Object.assign(document.body.dataset,{pondFps:s.fps.toFixed(1),pondP90:s.p90.toFixed(1)});}});
function apply(i,s){if(!ctl)return;ctl.fps(s.fps);ctl.pixelRatio(s.dpr);ctl.riflessi(s.reflection);Object.assign(document.body.dataset,{pondLevel:String(i),pondFrameLimit:String(s.fps),pondDpr:String(s.dpr)});}
function send(type,extra={}){parent.postMessage({channel:'oakvx-pond',type,...extra},origin);}
function sync(){if(ctl&&first&&!disposed)ctl.pause(!active||document.hidden);}
function rendered(){
 if(first)return;first=true;
 document.body.dataset.pondRendered='true';
 // Send readiness only AFTER the real lake has rendered, not after loading a script.
 send('ready');
 requestAnimationFrame(sync);
}
function message(e){
 if(e.source!==parent||e.origin!==origin||e.data?.channel!=='oakvx-portal')return;
 const d=e.data;
 if(d.type==='active'){if(active!==!!d.value)auto.reset();active=!!d.value;sync();}
 if(d.type==='reveal'){document.body.classList.toggle('hero-revealed',!!d.value);return;}
 if(!ctl||!active||!first)return;
 if(d.type==='scroll'){ctl.scorri(Math.min(1000,Math.abs(Number(d.px)||0)));return;}
 if(d.type==='pointer'&&['pointermove','pointerdown','pointerleave'].includes(d.event)){
  const x=Number(d.x),y=Number(d.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  host.dispatchEvent(new PointerEvent(d.event,{bubbles:true,clientX:x,clientY:y,pointerType:d.pointerType==='touch'?'touch':'mouse',button:d.button===0?0:-1}));
 }
}
window.addEventListener('message',message);
try{
 ctl=mount(canvas,{host,eventi:host,width:innerWidth,height:innerHeight,lite,still:reduced,riflessi:!lite,maxDpr:lite?.75:1.5,simRis:lite?200:384,minuti:fixedTime??minutiASassuolo(),dopoDisegno:rendered,onFrame:s=>{if(active&&!document.hidden)auto.sample(s);}});
 apply(auto.level,auto.settings);
 ctl.start();
 window.addEventListener('resize',()=>{if(!disposed)ctl.resize(innerWidth,innerHeight)});
 document.addEventListener('visibilitychange',()=>{auto.reset();sync();});
 if(fixedTime===null)clock=setInterval(()=>{if(active&&!document.hidden)ctl.luce(minutiASassuolo());},30000);
 window.addEventListener('pagehide',()=>{disposed=true;if(clock)clearInterval(clock);ctl.dispose()},{once:true});
}catch(error){console.error('Pond initialization failed',error);send('error',{message:String(error)});}
