// A perspective-projected fracture mesh textured with the real frozen WebGL frame.
// Each plate has its own depth, angular momentum and delay. Canvas2D affine
// mapping of triangles avoids creating another WebGL context beside the two scenes.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const out=x=>1-Math.pow(1-clamp(x),3);
export function createFractureMesh(canvas,source,seam,{lite=false}={}){
 const ctx=canvas.getContext('2d',{alpha:true});
 let w=1,h=1,dpr=1,seed=218731;
 const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const cut=y=>{let i=0;while(i<seam.length-2&&seam[i+1][1]<y)i++;const a=seam[i],b=seam[i+1];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);};
 const plates=[],rows=seam.length-1,cols=lite?0:3;
 if(!lite)for(const side of [-1,1]){
  const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>{
   const y=seam[j][1],edge=cut(y),u=i/cols;
   return [side<0?edge*u:edge+(1-edge)*u,y];
  }));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
   const center=[(a[0]+b[0]+c[0]+d[0])/4,(a[1]+b[1]+c[1]+d[1])/4];
   const near=side<0?i===cols-1:i===0;
   plates.push({side,center,vertices:[a,b,c,d],delay:r()*.10,spin:(r()-.5)*1.8,tilt:(r()-.5)*1.3,depth:r()*.75,drift:(r()-.5)*.37,near});
  }
 }
 function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,lite?.5:1.3);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 function clear(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);}
 function triangle(uv,p){
  const a=uv.map(v=>[v[0]*source.width,v[1]*source.height]);
  const [a0,b,c]=a, [p0,q,s]=p;
  const ux=b[0]-a0[0],uy=b[1]-a0[1],vx=c[0]-a0[0],vy=c[1]-a0[1],det=ux*vy-uy*vx;
  if(Math.abs(det)<.01)return;
  const dx=q[0]-p0[0],dy=q[1]-p0[1],ex=s[0]-p0[0],ey=s[1]-p0[1];
  const A=(dx*vy-ex*uy)/det,B=(dy*vy-ey*uy)/det,C=(ex*ux-dx*vx)/det,D=(ey*ux-dy*vx)/det;
  ctx.save();ctx.beginPath();
  const mx=(p0[0]+q[0]+s[0])/3,my=(p0[1]+q[1]+s[1])/3;
  // Half-pixel expansion hides raster cracks between triangles on each plate.
  p.forEach(([x,y],i)=>{const len=Math.hypot(x-mx,y-my)||1,xx=x+(x-mx)/len*.48,yy=y+(y-my)/len*.48;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);});
  ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,p0[0]-A*a0[0]-C*a0[1],p0[1]-B*a0[0]-D*a0[1]);ctx.drawImage(source,0,0);ctx.restore();
 }
 function render(t){
  if(w!==innerWidth||h!==innerHeight)resize();clear();
  if(t<=0||t>=.995)return;
  const split=out((t-.30)/.65),fracture=smooth((t-.37)/.28);
  const lens=Math.max(w,h)*1.24;
  const list=plates.map(p=>{
   const u=out((t-.31-p.delay)/(.67-p.delay)),f=fracture*u;
   const rz=p.side*split*.19+p.spin*f,ry=p.side*(split*.52+p.tilt*f*.65);
   const cx=p.center[0]*w,cy=p.center[1]*h;
   const z=p.depth*f*lens*.30,tx=p.side*(split*w*.77+f*w*(p.near?.11:.035)),ty=p.side*split*h*.19+p.drift*f*h;
   const projected=p.vertices.map(([x,y])=>{
    let X=x*w-cx,Y=y*h-cy;
    const rx=X*Math.cos(ry),Z=-X*Math.sin(ry)+z;
    const xx=rx*Math.cos(rz)-Y*Math.sin(rz),yy=rx*Math.sin(rz)+Y*Math.cos(rz);
    const perspective=lens/Math.max(lens*.35,lens-Z);
    return [w/2+(cx-w/2+xx+tx)*perspective,h/2+(cy-h/2+yy+ty)*perspective];
   });
   return {p,projected,z,f};
  }).sort((a,b)=>a.z-b.z);
  for(const {p,projected:q,f} of list){
   if(q.every(v=>v[0]<-10)||q.every(v=>v[0]>w+10)||q.every(v=>v[1]<-10)||q.every(v=>v[1]>h+10))continue;
   const v=p.vertices;triangle([v[0],v[1],v[2]],[q[0],q[1],q[2]]);triangle([v[0],v[2],v[3]],[q[0],q[2],q[3]]);
   if(fracture>.04){ctx.beginPath();q.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle='rgba(8,9,10,'+(f*.22)+')';ctx.fill();
    ctx.strokeStyle='rgba(239,149,114,'+(Math.min(.72,fracture*.8)*(1-smooth((t-.61)/.30)))+')';ctx.lineWidth=.85+f*1.3;ctx.stroke();
   }
  }
 }
 resize();return {render,clear,resize,count:plates.length};
}
