import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createPortal} from './portal.js?v=23';
import {createRayTracing} from './raytracing.js?v=23';
import {buildMonument} from './monument.js?v=23';
import {loadPhotographicSky} from './photographic.js?v=23';
import {createWetReflection} from './reflection.js?v=23';
import {createAtmosphere} from './atmosphere.js?v=23';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';

export async function start(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Scene();
 scene.background=new T.Color(0x293734);
 scene.fog=new T.FogExp2(0x303d38,.0055);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.05;
 renderer.outputColorSpace=T.SRGBColorSpace;
 const world=document.getElementById('world');
 world.append(renderer.domElement);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 const environment=pmrem.fromScene(room,.04);
 scene.environment=environment.texture;scene.environmentIntensity=.24;
 room.dispose();pmrem.dispose();
 scene.add(new T.HemisphereLight(0xa6c2bf,0x353a30,.47));
 const camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.08,420);
 const monument=await buildMonument(scene,new GLTFLoader());
 const atmosphere=createAtmosphere(scene);
 let photoResources=null;const photoReady=loadPhotographicSky(renderer,scene,atmosphere).then(v=>{photoResources=v;});
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
 const software=/swiftshader|llvmpipe|software/i.test(gpu);
 const quality=new URLSearchParams(location.search).get('quality');
 const forceQuality=quality==='high',lowQuality=quality==='low';
 monument.fire.setQuality(lowQuality||software&&!forceQuality);
 const rtOption=new URLSearchParams(location.search).get('rt');
 const forceRT=rtOption==='1';
 const highQuality=!lowQuality&&(!software||forceQuality)&&!reduced.matches&&!matchMedia('(max-width: 600px)').matches;
 let wetReflection=null;if(highQuality){wetReflection=createWetReflection(scene);atmosphere.useRealReflections(true);}
 if(software){renderer.shadowMap.enabled=forceQuality;renderer.setPixelRatio(forceQuality?.8:1);}
 let composer=null,bloom=null,fxaa=null;
 if(highQuality){
   composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
   bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.32,.42,.88);
   composer.addPass(bloom);composer.addPass(new OutputPass());fxaa=new ShaderPass(FXAAShader);composer.addPass(fxaa);
 }
 function draw(){if(composer)composer.render();else renderer.render(scene,camera)}
 function renderSize(){renderer.setSize(innerWidth,innerHeight);if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);if(fxaa)fxaa.material.uniforms.resolution.value.set(1/(innerWidth*renderer.getPixelRatio()),1/(innerHeight*renderer.getPixelRatio()))}}
 const views=monument.views.slice(0,3);
 if(views.length!==3)throw Error('Three exterior viewpoints are required');
 camera.position.copy(views[0].p);
 const target=views[0].t.clone(),position=new T.Vector3(),look=new T.Vector3();
 camera.lookAt(target);
 await Promise.allSettled([monument.assetsReady,photoReady]);
 let raytracing=null;
 document.body.dataset.raytracing='off';
 if(rtOption!=='0'&&(forceRT||(highQuality&&!software))){
  try{raytracing=createRayTracing(monument.rayRoots);document.body.dataset.raytracing='active';document.body.dataset.rayTriangles=String(raytracing.count);document.body.dataset.rayNodes=String(raytracing.nodeCount);}
  catch(error){console.warn('Ray tracing unavailable; using raster rendering',error);document.body.dataset.raytracing='fallback';}
 }
 document.body.dataset.realWindows=String(monument.group.userData.realWindows||0);
 document.body.dataset.roofInstances=String(monument.group.userData.roofInstances||0);
 document.body.dataset.facadeFlames=String(monument.group.userData.facadeFlames);
 document.body.dataset.volumetricFire=String(monument.group.userData.volumetricFire);
 document.body.dataset.perimeterInstances=String(monument.group.userData.perimeterInstances||0);
 document.body.classList.add('ready');
 const portal=createPortal(renderer.domElement);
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
   updateProgress();
 }
 resize();progress=desired;
 window.addEventListener('resize',resize);
 window.addEventListener('scroll',updateProgress,{passive:true});
 function render(now){
   if(!running)return;
   frame=requestAnimationFrame(render);
   if(document.hidden){last=now;return}
   const elapsed=(now-last)/1000;const dt=Math.min(.05,elapsed);last=now;
   progress=reduced.matches?desired:T.MathUtils.lerp(progress,desired,1-Math.exp(-dt*7));
   const i=Math.min(1,Math.floor(progress)),t=T.MathUtils.clamp(progress-i,0,1);
   const easing=t*t*(3-2*t);
   position.copy(views[i].p).lerp(views[i+1].p,easing);
   look.copy(views[i].t).lerp(views[i+1].t,easing);
   camera.position.copy(position);target.copy(look);camera.lookAt(target);
   if(!reduced.matches)monument.tick(dt,now);
   atmosphere.tick(camera,reduced.matches?0:now*.001);if(wetReflection)wetReflection.tick(now*.001);
   if(!portal.step(dt,draw)){frames=0;total=0;return;}
   total+=elapsed*1000;
   if(++frames===45){if(total/frames>25&&renderer.getPixelRatio()>.8){renderer.setPixelRatio(Math.max(.8,renderer.getPixelRatio()-.2));renderSize()}if(total/frames>42&&raytracing&&!forceRT){raytracing.dispose();raytracing=null;document.body.dataset.raytracing='adaptive-off'}if(total/frames>38&&composer&&!forceQuality){bloom.dispose();if(fxaa)fxaa.dispose();composer.dispose();composer=null}if(total/frames>45&&wetReflection&&!forceQuality){wetReflection.dispose();wetReflection=null;atmosphere.useRealReflections(false)}frames=0;total=0;}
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
   for(const g of geometries)g.dispose();for(const t of textures)t.dispose();if(composer){bloom.dispose();if(fxaa)fxaa.dispose();composer.dispose()}if(photoResources){photoResources.hdr.dispose();photoResources.pmrem.dispose()}environment.dispose();renderer.dispose();
 },{once:true});
 frame=requestAnimationFrame(render);
}