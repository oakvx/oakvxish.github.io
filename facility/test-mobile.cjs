const {webkit,chromium}=require(process.env.TEST_DIR+'/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {renderingProfile,pixelRatio}=await import('data:text/javascript;base64,'+fs.readFileSync('facility/render-budget.js').toString('base64'));
 const p=renderingProfile({mobile:true,quality:'high',rt:'1'});
 assert.equal(p.lite,true);assert.equal(p.rayTracing,false);assert.equal(p.reflection,false);assert.equal(p.postprocessing,false);
 assert(pixelRatio(p,390,844,3)<=.85);assert(pixelRatio(p,844,390,3)<=.85);
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:8765/?quality=high&rt=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.classList.contains('ready')||document.body.dataset.initError,{},{timeout:90000});
 const data=await page.locator('body').evaluate(e=>({...e.dataset}));
 console.log('Mobile policy:',JSON.stringify(data));assert.equal(data.initError,undefined);assert.equal(data.renderProfile,'mobile');assert.equal(data.raytracing,'off');assert(Number(data.pixelRatio)<=.85);assert.equal(data.frameLimit,'30');assert.equal(data.volumetricFire,'7');
 await page.waitForTimeout(600);await page.screenshot({path:'/tmp/facility-mobile-budget.png',timeout:90000});
 await page.evaluate(()=>scrollTo(0,document.getElementById('new-world').offsetTop));
 await page.waitForFunction(()=>document.body.dataset.portalState==='open',{},{timeout:120000});
 assert(await page.locator('#relocate .relocate-new').isVisible());
 await page.screenshot({path:'/tmp/facility-mobile-portal.png',timeout:90000});
 console.log('Mobile errors:',JSON.stringify(errors));assert.equal(errors.filter(x=>/shader|webgl|typeerror|referenceerror/i.test(x)).length,0);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
