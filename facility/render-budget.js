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
