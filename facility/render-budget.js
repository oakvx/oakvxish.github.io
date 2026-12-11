// Select the GPU budget before creating the renderer.
export function renderingProfile({mobile=false,quality=null,rt=null,software=false}={}){
 const lite=mobile||quality==='low',high=!lite&&quality==='high';
 return {lite,high,software,rayTracing:!lite&&rt==='1',reflection:high,
  postprocessing:!lite&&(!software||high),shadows:quality!=='low'&&(!software||high),
  fps:lite?30:60,pixels:lite?300000:high?2400000:1500000,maxDpr:lite?.85:high?1.25:1.1,minDpr:lite?.45:.60};
}
export function pixelRatio(profile,width,height,dpr=1,scale=1){
 return Math.max(.1,Math.min(dpr,profile.maxDpr*scale,Math.sqrt(profile.pixels*scale*scale/Math.max(1,width*height))));
}

// Live, scene-dependent controller. Every window uses completed draw-to-draw gaps,
// CPU submit time and (where the browser exposes it) asynchronous GPU timer queries.
export const FACILITY_MOBILE=[
 {fps:20,scale:.55,fire:6,shadows:false,post:false,reflection:false,rt:false},
 {fps:30,scale:.68,fire:6,shadows:false,post:false,reflection:false,rt:false},
 {fps:30,scale:1,fire:10,shadows:true,post:false,reflection:false,rt:false},
 {fps:30,scale:1,fire:12,shadows:true,post:false,reflection:false,rt:false},
 {fps:60,scale:1,fire:12,shadows:true,post:false,reflection:false,rt:false}
];
export const FACILITY_DESKTOP=[
 {fps:20,scale:.40,fire:6,shadows:false,post:false,reflection:false,rt:false},
 {fps:30,scale:.56,fire:10,shadows:false,post:false,reflection:false,rt:false},
 {fps:30,scale:.76,fire:16,shadows:true,post:false,reflection:false,rt:false},
 {fps:60,scale:1,fire:20,shadows:true,post:false,reflection:false,rt:false},
 {fps:60,scale:1,fire:28,shadows:true,post:true,reflection:false,rt:false},
 {fps:60,scale:1,fire:34,shadows:true,post:true,reflection:true,rt:false},
 {fps:60,scale:1,fire:34,shadows:true,post:true,reflection:true,rt:true}
];
export const POND_MOBILE=[
 {fps:20,dpr:.45,reflection:false},{fps:24,dpr:.60,reflection:false},
 {fps:30,dpr:.75,reflection:false},{fps:60,dpr:.75,reflection:false}
];
export const POND_DESKTOP=[
 {fps:20,dpr:.5,reflection:false},{fps:30,dpr:.75,reflection:false},
 {fps:30,dpr:1,reflection:false},{fps:60,dpr:1,reflection:false},
 {fps:60,dpr:1.25,reflection:true},{fps:60,dpr:1.5,reflection:true}
];
const quantile=(a,q)=>{const s=[...a].sort((a,b)=>a-b);return s[Math.ceil(q*s.length)-1]||0;};
export function createAutoBudget({levels,initial=0,max=levels.length-1,locked=false,onChange=()=>{},onStats=()=>{}}){
 let level=Math.max(0,Math.min(max,initial)),gaps=[],cpu=[],gpu=[],good=0,bad=0,skip=10,lastChange=-Infinity,noUpgradeBefore=-Infinity;
 function reset(){gaps=[];cpu=[];gpu=[];good=bad=0;skip=8;}
 function change(next,now,reason){
  if(next===level)return;
  if(next<level)noUpgradeBefore=now+30000;
  level=next;lastChange=now;reset();onChange(level,levels[level],reason);
 }
 function sample({gap,cpuMs=0,gpuMs=null,now}){
  if(!Number.isFinite(gap)||gap<=0||!Number.isFinite(now))return;
  if(skip>0){skip--;return;}
  gaps.push(Math.min(1000,gap));cpu.push(Math.max(0,cpuMs));
  if(Number.isFinite(gpuMs)&&gpuMs>=0)gpu.push(gpuMs);
  if(gaps.length<24)return;
  const target=1000/levels[level].fps,mean=gaps.reduce((s,x)=>s+x,0)/gaps.length,p90=quantile(gaps,.9),cpu90=quantile(cpu,.9),gpu90=gpu.length>=2?quantile(gpu,.9):null;
  const stats={level,fps:1000/mean,p90,cpu90,gpu90,target};
  onStats(stats);gaps=[];cpu=[];gpu=[];
  if(locked)return;
  const overloaded=mean>target*1.22||p90>target*1.65||cpu90>target*.91||(gpu90!==null&&gpu90>target*.92);
  const severe=mean>target*1.85||p90>target*3.1;
  const headroom=mean<target*1.10&&p90<target*1.23&&cpu90<target*.55&&(gpu90===null||gpu90<target*.65);
  if(overloaded){bad++;good=0;}
  else if(headroom){good++;bad=0;}
  else {bad=good=0;}
  if(level>0&&(severe||bad>=2)&&now-lastChange>900){change(level-1,now,severe?'severe-stall':'over-budget');return;}
  if(level<max&&good>=5&&now-lastChange>6000&&now>=noUpgradeBefore){
   // Without timer queries this is a measured, reversible trial, not a GPU capability claim.
   change(level+1,now,'headroom-probe');
  }
 }
 return {get level(){return level;},get settings(){return levels[level];},sample,reset};
}
// Non-blocking GPU timestamps. At most two in-flight queries, no gl.finish/readback.
export function gpuTimer(gl,enabled=true){
 const ext=enabled?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;
 if(!ext)return {supported:false,begin(){},end(){},poll(){return null;},dispose(){}};
 let pending=[],current=null,frame=0;
 function poll(){
  if(gl.isContextLost())return null;
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){for(const q of pending)gl.deleteQuery(q);pending=[];return null;}
  if(!pending.length||!gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))return null;
  const q=pending.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);return Number.isFinite(ms)?ms:null;
 }
 return {supported:true,poll,begin(){if(++frame%6||pending.length>=2||current||gl.isContextLost())return;try{current=gl.createQuery();if(current)gl.beginQuery(ext.TIME_ELAPSED_EXT,current);}catch{if(current)gl.deleteQuery(current);current=null;}},end(){if(!current)return;gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(current);current=null;},dispose(){for(const q of pending)gl.deleteQuery(q);pending=[];}};
}
