// Deterministic cinematic finish: no external sprites or game assets.
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
const easeOut=x=>1-Math.pow(1-sat(x),3);
export function finishPose(t){
 t=sat(t);
 const slash=smooth((t-.12)/.12),impact=smooth((t-.20)/.055)*(1-smooth((t-.28)/.18));
 const split=easeOut((t-.30)/.62),release=smooth((t-.72)/.28);
 return {slash,impact,split,release,charge:smooth(t/.12)*(1-smooth((t-.26)/.20)),debris:1-smooth((t-.74)/.23)};
}
export function createFinishEffects(canvas,source,seam,{lite=false}={}){
 const ctx=canvas.getContext('2d',{alpha:true});
 let w=1,h=1,dpr=1,seed=90873;
 const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const shards=Array.from({length:lite?12:96},()=>({y:r(),dir:r()<.5?-1:1,s:.007+r()*.027,speed:.28+r()*.85,spin:(r()-.5)*8,delay:r()*.10,dy:(r()-.5)*.8,shape:[r(),r(),r()]}));
 const streaks=Array.from({length:lite?16:58},()=>({a:r()*Math.PI*2,len:.08+r()*.25,d:.10+r()*.75,width:.7+r()*2.2}));
 const seamX=y=>{let i=0;while(i<seam.length-2&&seam[i+1][1]<y)i++;const a=seam[i],b=seam[i+1];return (a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))*w};
 function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,lite?.7:1.25);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 function clear(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);}
 function trace(limit,offset=0){
  ctx.beginPath();ctx.moveTo(seam[0][0]*w+offset,0);
  for(let i=1;i<seam.length;i++){const [x,y]=seam[i];if(y<=limit){ctx.lineTo(x*w+offset,y*h);}else{ctx.lineTo(seamX(limit)+offset,limit*h);break;}}
 }
 function render(t,pose,opening){
  if(w!==innerWidth||h!==innerHeight)resize();clear();
  if(t<=0||t>=.995)return;
  const {slash,impact,split,charge,debris}=pose;
  if(opening&&charge>.001){
   ctx.fillStyle='rgba(20,5,8,'+charge*.19+')';ctx.fillRect(0,0,w,h);
  }
  if(opening&&impact>.001){
   // Directional manga-like impact rays, not a full-screen strobe.
   const cx=w*.50,cy=h*.46,L=Math.hypot(w,h);
   ctx.lineCap='round';
   for(const s of streaks){const a=s.a,dx=Math.cos(a),dy=Math.sin(a),d=L*s.d*.68;
    ctx.beginPath();ctx.moveTo(cx+dx*d,cy+dy*d);ctx.lineTo(cx+dx*(d+L*s.len),cy+dy*(d+L*s.len));
    ctx.strokeStyle='rgba(255,215,192,'+impact*(.13+s.width*.07)+')';ctx.lineWidth=s.width;ctx.stroke();
   }
   const flash=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.47);
   flash.addColorStop(0,'rgba(255,240,213,'+impact*.19+')');flash.addColorStop(1,'rgba(255,70,44,0)');ctx.fillStyle=flash;ctx.fillRect(0,0,w,h);
  }
  // A single expanding pressure ring, plus lightning-like secondary fractures.
  const shock=smooth((t-.25)/.29),shockAlpha=(1-smooth((t-.37)/.35))*smooth((t-.23)/.055);
  if(opening&&shockAlpha>.001){
   ctx.save();ctx.translate(w*.5,h*.48);ctx.rotate(-.32);ctx.scale(1,.70);
   const radius=Math.max(w,h)*(.035+shock*.67);
   ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.strokeStyle='rgba(255,123,100,'+shockAlpha*.48+')';ctx.lineWidth=7*(1-shock)+1;ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,radius*.98,0,Math.PI*2);ctx.strokeStyle='rgba(255,231,207,'+shockAlpha*.78+')';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  }
  const crack=smooth((t-.20)/.16)*(1-smooth((t-.40)/.30));
  if(opening&&crack>.001){
   for(let i=1;i<seam.length-1;i+=2){
    const [x,y]=seam[i],side=i%4===1?-1:1,span=Math.min(w,h)*(.08+(i%5)*.025);
    ctx.beginPath();ctx.moveTo(x*w,y*h);ctx.lineTo(x*w+side*span*.44,y*h-span*.26);ctx.lineTo(x*w+side*span*.68,y*h-span*.18);ctx.lineTo(x*w+side*span,y*h-span*.55);
    ctx.strokeStyle='rgba(255,185,142,'+crack*.62+')';ctx.lineWidth=1.4;ctx.stroke();
   }
  }
  const glow=(1-smooth((t-.33)/.39))*Math.min(1,slash*3);
  if(opening&&glow>.002){
   ctx.lineJoin='miter';ctx.lineCap='round';
   for(const [width,color] of [[Math.max(25,w*.045),'rgba(162,12,22,'+glow*.15+')'],[Math.max(9,w*.012),'rgba(255,46,48,'+glow*.7+')'],[Math.max(3,w*.004),'rgba(255,216,165,'+glow*.92+')'],[1.6,'rgba(255,255,235,'+glow+')']]){
    trace(slash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
   }
  }
  if(t>.30&&t<.98&&debris>.001){
   // Shards contain actual pixels from the frozen building frame.
   for(const s of shards){
    const u=sat((t-.30-s.delay)/.60);if(!u)continue;
    const y=s.y*h,x=seamX(s.y),size=s.s*Math.min(w,h);
    const travel=easeOut(u)*s.speed*w*.67,fall=s.dy*h*u+u*u*h*.18;
    ctx.save();ctx.translate(x+s.dir*travel,y+fall);ctx.rotate(s.spin*u);ctx.globalAlpha=debris;
    ctx.beginPath();ctx.moveTo(-size*.8,-size*.8);ctx.lineTo(size*(.6+s.shape[0]),-size*.35);ctx.lineTo(size*.1,size*(.7+s.shape[1]));ctx.lineTo(-size*.4,size*.2);ctx.closePath();
    ctx.save();ctx.clip();ctx.drawImage(source,Math.max(0,Math.min(source.width-1,(x/w)*source.width-size)),Math.max(0,Math.min(source.height-1,(y/h)*source.height-size)),Math.max(1,size*2),Math.max(1,size*2),-size*1.6,-size*1.6,size*3.2,size*3.2);ctx.restore();
    ctx.strokeStyle='rgba(230,149,112,'+(.35*(1-u))+')';ctx.lineWidth=1;ctx.stroke();ctx.restore();
   }
  }
 }
 resize();return {render,clear,resize};
}
