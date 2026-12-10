const {chromium}=require(process.env.TEST_DIR+'/node_modules/playwright');
const {PNG}=require(process.env.TEST_DIR+'/node_modules/pngjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:680,height:640},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR:',e.stack||String(e))});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error('BROWSER ERROR:',m.text())}});
 await page.goto('http://127.0.0.1:8765/?quality=high&rt=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.classList.contains('ready')||document.body.dataset.initError,{},{timeout:120000});
  assert.equal(await page.locator('body').getAttribute('data-init-error'),null,'Scene initialization failed: '+errors.join('\n'));
 assert.equal(await page.locator('body').getAttribute('data-raytracing'),'active');
 const triangles=Number(await page.locator('body').getAttribute('data-ray-triangles'));assert(triangles>10000);console.log('Ray-traced triangles:',triangles);
 assert(Number(await page.locator('body').getAttribute('data-volumetric-fire'))>=10,'Volumetric fire not installed');
 await page.waitForTimeout(1000);
 const bytes=await page.screenshot({path:'/tmp/facility-high.png',timeout:120000});
 const png=PNG.sync.read(bytes);let fire=0;
 for(let y=0;y<png.height*.7;y++)for(let x=0;x<png.width;x++){let i=(y*png.width+x)*4,[r,g,b]=png.data.subarray(i,i+3);if(r>190&&g>75&&r>g*1.12&&g>b*1.35)fire++}
 console.log('High-quality fire pixels:',fire,'windows:',await page.locator('body').getAttribute('data-real-windows'),'roof:',await page.locator('body').getAttribute('data-roof-instances'));
 console.log('Browser errors:',JSON.stringify(errors));
 assert(fire>120,'No visible fire in high-quality path');
 assert.equal(errors.filter(x=>/shader|webgl|typeerror|referenceerror/i.test(x)).length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
