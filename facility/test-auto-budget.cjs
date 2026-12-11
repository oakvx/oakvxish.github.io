const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const {createAutoBudget,FACILITY_MOBILE,FACILITY_DESKTOP}=await import('data:text/javascript;base64,'+fs.readFileSync('facility/render-budget.js').toString('base64'));
 let now=0,changes=[];
 const c=createAutoBudget({levels:FACILITY_MOBILE,initial:2,onChange:(i,s,r)=>changes.push([i,r])});
 const run=(n,gap,cpuMs=3,gpuMs=null)=>{for(let i=0;i<n;i++){now+=gap;c.sample({gap,cpuMs,gpuMs,now});}};
 run(40,100,30,70);assert.equal(c.level,1);
 run(40,100,30,70);assert.equal(c.level,0);
 run(240,50,2,4);assert.equal(c.level,0,'Recovery cooldown must prevent oscillation');
 for(let i=0;i<2000;i++){const gap=1000/c.settings.fps;now+=gap;c.sample({gap,cpuMs:2,gpuMs:4,now});}
 assert.equal(c.level,FACILITY_MOBILE.length-1,'Must recover after sustained headroom');
 run(40,100,30,70);assert.equal(c.level,3,'Failed promotion must roll back');
 for(let i=0;i<200;i++){const gap=1000/c.settings.fps;now+=gap;c.sample({gap,cpuMs:2,gpuMs:4,now});}
 assert.equal(c.level,3,'Failed promotion must respect cooldown');
 const desktop=createAutoBudget({levels:FACILITY_DESKTOP,initial:4,max:5});
 for(let i=0;i<60;i++)desktop.sample({gap:16.67,cpuMs:2,gpuMs:19,now:i*16.67});
 assert(desktop.level<4,'GPU overload must lower quality even before RAF stalls');
 const locked=createAutoBudget({levels:FACILITY_DESKTOP,initial:6,locked:true});
 for(let i=0;i<200;i++)locked.sample({gap:120,cpuMs:80,now:i*120});
 assert.equal(locked.level,6);
 console.log('Auto-sensing controller: overload, cooldown, recovery, GPU pressure and lock OK',changes);
})().catch(e=>{console.error(e);process.exitCode=1;});
