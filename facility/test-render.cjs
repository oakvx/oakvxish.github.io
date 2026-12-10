const {chromium}=require(process.env.TEST_DIR+'/node_modules/playwright');
const {PNG}=require(process.env.TEST_DIR+'/node_modules/pngjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:760},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR:',e.stack||String(e))});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error('BROWSER ERROR:',m.text())}});
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.classList.contains('ready')||document.body.dataset.initError,{},{timeout:90000});
  assert.equal(await page.locator('body').getAttribute('data-init-error'),null,'Scene initialization failed: '+errors.join('\n'));
  await page.waitForTimeout(1400);
  const bytes=await page.screenshot({path:'/tmp/facility-desktop.png',timeout:90000});
  const png=PNG.sync.read(bytes);let fire=0;
  for(let y=0;y<png.height*.70;y++)for(let x=0;x<png.width;x++){const i=(y*png.width+x)*4,[r,g,b]=png.data.subarray(i,i+3);if(r>190&&g>75&&r>g*1.12&&g>b*1.35)fire++}
  console.log('Warm flame-colored pixels in upper 70%:',fire);
  assert(fire>120,'No visibly warm rooftop flames detected');
  assert.equal(await page.locator('.view').count(),3);
  assert(Number(await page.locator('body').getAttribute('data-perimeter-instances'))>1000,'Exterior environment missing');
  assert.equal(await page.locator('body').getAttribute('data-facade-flames'),'0');
  assert.equal(await page.locator('.view .chapter').count(),2);
  assert.equal(await page.locator('#relocate').getAttribute('href'),'https://oakvx.github.io/');
  await page.mouse.move(400,380);await page.mouse.wheel(0,760);
  await page.waitForFunction(()=>scrollY>400,{},{timeout:20000});
  console.log('Detailed real window instances:',await page.locator('body').getAttribute('data-real-windows'));
  assert(Number(await page.locator('body').getAttribute('data-real-windows'))>100,'Detailed facade was not installed');
  await page.waitForTimeout(800);
  await page.screenshot({path:'/tmp/facility-view2.png',timeout:90000});
  assert(Number(await page.locator('body').getAttribute('data-roof-instances'))>500,'Detailed rooftop missing');
  await page.evaluate(()=>scrollTo(0,document.querySelectorAll('.view')[2].offsetTop));await page.waitForTimeout(1400);
  await page.screenshot({path:'/tmp/facility-view3.png',timeout:90000});
  await page.evaluate(()=>scrollTo(0,document.getElementById('new-world').offsetTop));
  await page.waitForFunction(()=>document.body.dataset.portalState==='open',{},{timeout:120000});
  const pond=page.frameLocator('#portal-water iframe');
  assert.equal(await pond.locator('body').getAttribute('data-pond-rendered'),'true');
  assert.equal(await pond.locator('.muro__titolo').textContent().then(s=>s.trim().startsWith('oakvx.')),true);
  await page.screenshot({path:'/tmp/facility-portal.png',timeout:90000});
  await page.evaluate(()=>scrollTo(0,0));
  await page.waitForFunction(()=>document.body.dataset.portalState==='closed',{},{timeout:30000});
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(800);
  await page.screenshot({path:'/tmp/facility-mobile.png',timeout:90000});
  console.log('Browser errors:',JSON.stringify(errors));
  assert.equal(errors.filter(x=>/shader|webgl|typeerror|referenceerror/i.test(x)).length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
