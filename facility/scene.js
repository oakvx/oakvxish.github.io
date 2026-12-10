import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {renderingProfile,pixelRatio} from './render-budget.js?v=25';
import {createPortal} from './portal.js?v=25';
import {createRayTracing} from './raytracing.js?v=25';
import {buildMonument} from './monument.js?v=25';
import {loadPhotographicSky} from './photographic.js?v=25';
import {createWetReflection} from './reflection.js?v=25';
import {createAtmosphere} from './atmosphere.js?v=25';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';

export async function start(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const params=new URLSearchParams(location.search);
 const mobile=matchMedia('(max-width: 600px), (pointer: coarse)').matches;
 const quality=params.get('quality'),rtOption=params.get('rt');
 const initial=renderingProfile({mobile,quality,rt:rtOption});
 const scene=new T.Scene();
 scene.background=new T.Color(0x293734);
 scene.fog=new T.FogExp2(0x303d38,.0055);
 const renderer=new T.WebGLRenderer({antialias:!initial.lite,powerPreference:'high-performance'});
 renderer.setPixelRatio(pixelRatio(initial,innerWidth,innerHeight,devicePixelRatio));
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.05;
 renderer.outputColorSpace=T.SRGBColorSpace;
 const world=document.getElementById('world');
 world.append(renderer.domElement);
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
 const software=/swiftshader|llvmpipe|software/i.test(gpu);
 const profile=renderingProfile({mobile,quality,rt:rtOption,software});
 const forceQuality=profile.high,forceRT=profile.rayTracing,highQuality=profile.postprocessing&&!reduced.matches;
 const ciQuality=software&&forceQuality;
 let resolutionScale=1,frameLimit=profile.fps,environment=null;
 renderer.shadowMap.enabled=profile.shadows;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=profile.shadows;
 renderer.setPixelRatio(ciQuality?.8:pixelRatio(profile,innerWidth,innerHeight,devicePixelRatio));
 renderer.setSize(innerWidth,innerHeight);
 if(!profile.lite){const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=.24;room.dispose();pmrem.dispose();}
 scene.add(new T.HemisphereLight(0xa6c2bf,0x353a30,profile.lite?.82:.47));
 const camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.08,420);
 const monument=await buildMonument(scene,new GLTFLoader(),{lite:profile.lite});
 const atmosphere=createAtmosphere(scene,{lite:profile.lite});
 let photoResources=null;const photoReady=profile.lite?Promise.resolve():loadPhotographicSky(renderer,scene,atmosphere).then(v=>{photoResources=v;});
 monument.fire.setQuality(profile.lite?'mobile':software&&!forceQuality?'low':'high');
 let wetReflection=null;if(profile.reflection&&!reduced.matches){wetReflection=createWetReflection(scene);atmosphere.useRealReflections(true);}
 let composer=null,bloom=null,fxaa=null;
 if(highQuality){
   composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
   bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.32,.42,.88);
   composer.addPass(bloom);composer.addPass(new OutputPass());fxaa=new ShaderPass(FXAAShader);composer.addPass(fxaa);
 }
 let lastDraw=0,lastDrawGap=0,drawn=false;
 function draw(force=false){
  const now=performance.now(),interval=1000/frameLimit;
  if(!force&&lastDraw&&now-lastDraw<interval-3)return false;
  lastDrawGap=lastDraw?now-lastDraw:interval;
  const dt=Math.min(.12,lastDrawGap/1000);lastDraw=now;
  if(!reduced.matches)monument.tick(dt,now);
  atmosphere.tick(camera,reduced.matches?0:now*.001);if(wetReflection)wetReflection.tick(now*.001);
  if(composer)composer.render();else renderer.render(scene,camera);
  drawn=true;return true;
 }
 function renderSize(){renderer.setPixelRatio(ciQuality?.8:pixelRatio(profile,innerWidth,innerHeight,devicePixelRatio,resolutionScale));renderer.setSize(innerWidth,innerHeight);if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);if(fxaa)fxaa.material.uniforms.resolution.value.set(1/(innerWidth*renderer.getPixelRatio()),1/(innerHeight*renderer.getPixelRatio()))}}
 const views=monument.views.slice(0,3);
 if(views.length!==3)throw Error('Three exterior viewpoints are required');
 camera.position.copy(views[0].p);
 const target=views[0].t.clone(),position=new T.Vector3(),look=new T.Vector3();
 camera.lookAt(target);
 await Promise.allSettled([monument.assetsReady,photoReady]);
 let raytracing=null;
 document.body.dataset.raytracing='off';
 if(forceRT&&!reduced.matches){
  try{raytracing=createRayTracing(monument.rayRoots);document.body.dataset.raytracing='active';document.body.dataset.rayTriangles=String(raytracing.count);document.body.dataset.rayNodes=String(raytracing.nodeCount);}
  catch(error){console.warn('Ray tracing unavailable; using raster rendering',error);document.body.dataset.raytracing='fallback';}
 }
 document.body.dataset.realWindows=String(monument.group.userData.realWindows||0);
 document.body.dataset.roofInstances=String(monument.group.userData.roofInstances||0);
 document.body.dataset.facadeFlames=String(monument.group.userData.facadeFlames);
 document.body.dataset.volumetricFire=String(monument.group.userData.volumetricFire);
 document.body.dataset.perimeterInstances=String(monument.group.userData.perimeterInstances||0);
 renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
 document.body.dataset.renderProfile=profile.lite?'mobile':profile.high?'high':'balanced';
 document.body.dataset.pixelRatio=renderer.getPixelRatio().toFixed(2);
 document.body.dataset.frameLimit=String(frameLimit);
 document.body.classList.add('ready');
 const portal=createPortal(renderer.domElement,{lite:profile.lite});
 const sections=[...document.querySelectorAll('.view')];
 let stops=[],progress=0,desired=0,frame=0,running=true,last=performance.now(),frames=0,total=0;
 function updateProgress(){
   const y=window.scrollY;
   if(y<=stops[0])desired=0;
   else if(y>=stops[2])desired=2;
   else {const i=y<stops[1]?0:1;desired=i+(y-stops[i])/Math.max(1,stops[i+1]-stops[i]);}
   if(reduced.matches)desired=Math.round(desired);
 }
 function resize(){
   camera.aspect=innerWidth/innerHeight;
   camera.fov=camera.aspect<.8?70:54;
   camera.updateProjectionMatrix();renderSize();
   stops=sections.map(el=>el.getBoundingClientRect().top+window.scrollY);
   portal.resize();updateProgress();
 }
 resize();progress=desired;
 window.addEventListener('resize',resize);
 window.addEventListener('scroll',updateProgress,{passive:true});
 function render(now){
   if(!running)return;
   frame=requestAnimationFrame(render);
   if(document.hidden){last=now;lastDraw=0;frames=0;total=0;return}
   const elapsed=(now-last)/1000;const dt=Math.min(.15,elapsed);last=now;
   progress=reduced.matches?desired:T.MathUtils.lerp(progress,desired,1-Math.exp(-dt*7));
   const i=Math.min(1,Math.floor(progress)),t=T.MathUtils.clamp(progress-i,0,1);
   const easing=t*t*(3-2*t);
   position.copy(views[i].p).lerp(views[i+1].p,easing);
   look.copy(views[i].t).lerp(views[i+1].t,easing);
   camera.position.copy(position);target.copy(look);camera.lookAt(target);
   drawn=false;
   if(!portal.step(dt,draw)){frames=0;total=0;lastDraw=0;return;}
   if(!drawn)return;
   total+=Math.min(500,lastDrawGap);frames++;
   if(frames>=30){
    const average=total/frames;
    document.body.dataset.measuredFps=(1000/average).toFixed(1);
    document.body.dataset.drawCalls=String(renderer.info.render.calls);
    if(!ciQuality&&!software&&average>(profile.lite?43:27)){
      // Shed expensive effects before lowering the resolution further.
      if(raytracing){raytracing.dispose();raytracing=null;document.body.dataset.raytracing='adaptive-off';}
      else if(wetReflection){wetReflection.dispose();wetReflection=null;atmosphere.useRealReflections(false);}
      else if(composer){bloom.dispose();if(fxaa)fxaa.dispose();composer.dispose();composer=null;}
      else if(renderer.getPixelRatio()>profile.minDpr+.04){resolutionScale*=Math.max(.82,profile.minDpr/renderer.getPixelRatio());renderSize();}
      else if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;monument.group.traverse(o=>{if(o.isMesh&&o.material)o.material.needsUpdate=true;});}
      else if(profile.lite){frameLimit=24;monument.fire.setQuality('minimum');}
      document.body.dataset.pixelRatio=renderer.getPixelRatio().toFixed(2);
      document.body.dataset.frameLimit=String(frameLimit);
    }
    frames=0;total=0;
   }
 }
 const canvas=renderer.domElement;
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();running=false;cancelAnimationFrame(frame);document.body.classList.remove('ready');document.getElementById('status').textContent='Ambiente 3D non disponibile.'});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 window.addEventListener('pagehide',event=>{
   if(event.persisted)return;
   running=false;cancelAnimationFrame(frame);portal.dispose();
   window.removeEventListener('scroll',updateProgress);window.removeEventListener('resize',resize);
   if(raytracing){raytracing.dispose();raytracing=null;}if(wetReflection){wetReflection.dispose();wetReflection=null;}
   monument.fire.dispose();
   const geometries=new Set(),materials=new Set(),textures=new Set();
   scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m)});
   for(const m of materials){for(const key in m)if(m[key]?.isTexture)textures.add(m[key]);m.dispose()}
   for(const g of geometries)g.dispose();for(const t of textures)t.dispose();if(composer){bloom.dispose();if(fxaa)fxaa.dispose();composer.dispose()}if(photoResources){photoResources.hdr.dispose();photoResources.pmrem.dispose()}environment?.dispose();renderer.dispose();
 },{once:true});
 frame=requestAnimationFrame(render);
}