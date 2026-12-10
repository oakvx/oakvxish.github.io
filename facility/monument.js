import * as T from 'three';
import {loadPhotographicGround} from './photographic.js?v=16';
import {loadIndustrialAssets} from './industrial-assets.js?v=16';
import {addExteriorDetails} from './details.js?v=16';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export async function buildMonument(scene,loader){
 const group=new T.Group();group.position.z=-250;group.scale.x=1.2;scene.add(group);
 const model=await loader.loadAsync('./facility/assets/monument.gltf?v=16');group.add(model.scene);
 const roof=await loader.loadAsync('./facility/assets/roof-plant.gltf?v=16');roof.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});group.add(roof.scene);group.userData.roofInstances=roof.parser.json.extras.instances;
 addExteriorDetails(group);
 const industrial=loadIndustrialAssets(group,loader,model.scene);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');let s=717;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const R=(min,max)=>min+(max-min)*r();
 const img=ctx.createImageData(1024,1024);for(let i=0;i<img.data.length;i+=4){const x=(i/4)%1024,y=Math.floor(i/4096),v=145+37*Math.sin(x*.018)*Math.cos(y*.014)+19*Math.sin(x*.092+y*.04)+r()*48;img.data[i]=v;img.data[i+1]=v*.98;img.data[i+2]=v*.91;img.data[i+3]=255}ctx.putImageData(img,0,0);
 for(let i=0;i<210;i++){const x=r()*1024,y=r()*1024,w=2+r()*22,h=40+r()*330;const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba(20,29,25,.45)');g.addColorStop(1,'rgba(20,29,25,0)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h)}
 // Spalled areas, diagonal cracks and vertical mineral deposits.
 for(let i=0;i<95;i++){let x=r()*1024,y=r()*1024;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*32;y+=6+r()*24;ctx.lineTo(x,y)}ctx.lineWidth=.8+r()*2;ctx.strokeStyle='rgba(20,25,22,.58)';ctx.stroke();}
 for(let i=0;i<130;i++){const x=r()*1024,y=r()*1024;ctx.fillStyle='rgba(194,199,184,.16)';ctx.fillRect(x,y,1+r()*4,12+r()*85)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 model.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true;const m=o.material;if(m.name==='Concrete'||m.name==='Dark concrete'||m.name==='Wet pavement'){if(m.name==='Concrete')m.color.setRGB(.49,.53,.49);else if(m.name==='Dark concrete')m.color.setRGB(.28,.31,.28);else m.color.setRGB(.19,.21,.19);m.map=tex;m.bumpMap=tex;m.bumpScale=.22;m.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 vWeatherPosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 weather=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nweather=instanceMatrix*weather;\n#endif\nvWeatherPosition=(modelMatrix*weather).xyz;\nvec3 worldFace=normal;\n#ifdef USE_INSTANCING\nworldFace=mat3(instanceMatrix)*worldFace;\n#endif\nworldFace=abs(normalize(mat3(modelMatrix)*worldFace));\nvec2 physicalUV=(worldFace.y>worldFace.x && worldFace.y>worldFace.z)?vWeatherPosition.xz:(worldFace.x>worldFace.z?vWeatherPosition.zy:vWeatherPosition.xy);\nphysicalUV*=0.5;\n#ifdef USE_MAP\nvMapUv=physicalUV;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv=physicalUV;\n#endif\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv=physicalUV;\n#endif\n#ifdef USE_BUMPMAP\nvBumpMapUv=physicalUV;\n#endif');shader.fragmentShader='varying vec3 vWeatherPosition;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 p=vWeatherPosition;float stain=sin(p.x*3.1+sin(p.z*1.3)*2.0)*sin(p.y*.075+1.4)+.48*sin(p.x*12.7+p.z*8.2);float weatherPatch=sin(p.x*.62+p.z*.48)*sin(p.y*.38+p.x*.15);diffuseColor.rgb*=mix(.48,1.35,smoothstep(-.8,.9,stain+weatherPatch*.65));float soot=smoothstep(56.,88.,p.y)*smoothstep(-.2,.7,sin(p.x*.62+sin(p.y*.19)));diffuseColor.rgb*=1.-soot*.6;');};m.needsUpdate=true}if(m.name==='Wet pavement'){m.roughness=.29;m.metalness=.18;}if(m.name==='Dirty glass'){m.color.multiplyScalar(.33);m.roughness=.62;m.metalness=.08;}if(m.name==='Sodium light'){m.emissiveIntensity=0;m.color.set(0x25231f)}}});

// Optional local PBR maps. Procedural weathering stays available until the asset bundle is loaded.
 const pbrLoader=new T.TextureLoader();
 fetch('./facility/assets/concrete/manifest.json').then(res=>{if(!res.ok)throw Error('PBR bundle not installed');return res.json()}).then(()=>Promise.all(['diff','nor_gl','rough'].map(kind=>pbrLoader.loadAsync('./facility/assets/concrete/'+kind+'.jpg')))).then(([diff,normal,rough])=>{
  diff.colorSpace=T.SRGBColorSpace;
  for(const t of [diff,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1);t.anisotropy=4;}
  model.scene.traverse(o=>{if(!o.isMesh||!['Concrete','Dark concrete'].includes(o.material.name))return;const mat=o.material;mat.map=diff;mat.normalMap=normal;mat.normalScale.set(.65,.65);mat.roughnessMap=rough;mat.bumpMap=null;mat.needsUpdate=true;});
 }).catch(()=>{});
 const ground=loadPhotographicGround(model.scene);
 function sign(text,w,h,x,y,z){const c=document.createElement('canvas');c.width=2048;c.height=512;const a=c.getContext('2d');a.fillStyle='#be211b';a.textAlign='center';a.textBaseline='middle';a.font='900 430px Impact, Arial Black, sans-serif';a.fillText(text,1024,256,1990);a.globalCompositeOperation='destination-out';for(let i=0;i<3500;i++){a.globalAlpha=r()*.9;a.fillRect(r()*2048,r()*512,1+r()*16,1+r()*7)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.88,depthWrite:false,emissive:0x5c0c06,emissiveIntensity:.23}));p.position.set(x,y,z);group.add(p)}
 sign('ЗАКРЫТО',25,2.7,0,12.4,17.48);

 // Real-time fire: animated crossed 3D flame meshes with procedural turbulent
 // emission, independently moving smoke billows and incandescent cores.
 const fireLights=[],flames=[],smoke=[];
 const clock={value:0};
 const fireGeometry=new T.PlaneGeometry(1,1,6,10);
 const vertex=`varying vec2 vUv;uniform float time,phase;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.y*8.-time*2.7+phase)*uv.y*uv.y*.19;p.x+=uv.y*uv.y*.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
 const fragment=`varying vec2 vUv;uniform float time,phase;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 u=vUv;float y=u.y,t=time+phase;float turbulence=.58*n(vec2(u.x*5.,y*6.-t*3.1))+.29*n(vec2(u.x*11.+phase,y*12.-t*5.))+.13*n(vec2(u.x*24.,y*20.-t*7.));
 float center=.5+sin(y*11.-t*2.)*.12*y;
 float width=max(.06,.48*(1.-pow(y,1.42)));
 float edge=1.-smoothstep(width*.57,width,abs(u.x-center)+(turbulence-.5)*.24);
 float top=1.-smoothstep(.76+turbulence*.12,1.,y);
 float alpha=edge*top*smoothstep(0.,.045,y)*smoothstep(.15,.55,turbulence);
 if(alpha<.025)discard;
 float heat=clamp(1.05-y*.92+(turbulence-.5)*.58,0.,1.);
 vec3 col=mix(vec3(.91,.028,.002),vec3(1.,.37,.015),smoothstep(.05,.52,heat));
 col=mix(col,vec3(1.,.75,.24),smoothstep(.57,.98,heat));
 gl_FragColor=vec4(col,alpha*.76);}`;
 const firePoints=Array.from({length:32},(_,i)=>({x:-18+r()*36,z:-13+r()*18,y:88,h:7+r()*13,w:5+r()*6}));
 for(const {x,y,z,h,w} of firePoints){
   const phase=r()*20;
   const mat=new T.ShaderMaterial({uniforms:{time:clock,phase:{value:phase}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.NormalBlending,toneMapped:false});
   const pivot=new T.Group();pivot.position.set(x,y,z);group.add(pivot);
   for(let j=0;j<2;j++){const mesh=new T.Mesh(fireGeometry,mat);mesh.rotation.y=j*Math.PI/2+phase;mesh.scale.set(w,h,1);mesh.position.y=h*.5;pivot.add(mesh);mesh.renderOrder=5;}
   flames.push({pivot,h,w,phase,x,z});
 }
 function softTexture(smokeMode){
   const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),im=ctx.createImageData(256,256);
   const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
   const noise=(x,y)=>{let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v};
   const fbm=(x,y)=>noise(x,y)*.53+noise(x*2.03+17,y*2.03-9)*.26+noise(x*4.11-7,y*4.11+11)*.14+noise(x*8.15,y*8.15)*.07;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
     const dx=(x-127.5)/128,dy=(y-127.5)/128,dist=Math.hypot(dx,dy),n=fbm(dx*5+12,dy*5+17);
     let alpha=smokeMode?Math.max(0,1-Math.pow(dist,1.4))*Math.max(0,Math.min(1,(n-.22)*1.8)):Math.pow(Math.max(0,1-dist),2.8);
     if(smokeMode)alpha*=Math.max(0,1-Math.pow(dist,5));
     const i=(y*256+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(alpha*255);
   }
   ctx.putImageData(im,0,0);return new T.CanvasTexture(c);
 }
 const smokeTex=softTexture(true),glowTex=softTexture(false);
 // The lower facade remains unlit. Only subtle soot traces remain above the damaged openings.
 const sootCanvas=document.createElement('canvas');sootCanvas.width=128;sootCanvas.height=256;
 const sc=sootCanvas.getContext('2d');
 for(let i=0;i<85;i++){const x=64+(r()-.5)*68,y=35+r()*205,rx=5+r()*21,ry=12+r()*37;
   const grad=sc.createRadialGradient(x,y,0,x,y,rx);grad.addColorStop(0,'rgba(9,12,10,.17)');grad.addColorStop(1,'rgba(9,12,10,0)');
   sc.save();sc.translate(x,y);sc.scale(1,ry/rx);sc.translate(-x,-y);sc.fillStyle=grad;sc.fillRect(x-rx,y-rx,2*rx,2*rx);sc.restore();
 }
 const sootMap=new T.CanvasTexture(sootCanvas);sootMap.colorSpace=T.SRGBColorSpace;
 const sootMat=new T.MeshBasicMaterial({map:sootMap,transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const [x,y,z] of model.parser.json.extras?.scorchedWindows||[]){const stain=new T.Mesh(new T.PlaneGeometry(1.7,3.8),sootMat);stain.position.set(x,y+3.1,z+.02);group.add(stain);}
 group.userData.facadeFlames=0;
 for(let i=0;i<62;i++){const mat=new T.SpriteMaterial({map:smokeTex,color:0x080a09,transparent:true,opacity:.65,depthWrite:false,toneMapped:false});const sprite=new T.Sprite(mat);group.add(sprite);sprite.renderOrder=3;smoke.push({sprite,x:-17+r()*34,z:-12+r()*16,phase:r(),speed:.038+r()*.02,angle:r()*6.28})}
 for(let i=0;i<8;i++){const mat=new T.SpriteMaterial({map:glowTex,color:0xff6419,opacity:.35,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});const sprite=new T.Sprite(mat);sprite.position.set(-18+i*5.2,93,-1);sprite.scale.set(18,20,1);sprite.renderOrder=4;group.add(sprite)}
 const amber=new T.PointLight(0xff6214,16000,75,2);amber.position.set(0,94,0);group.add(amber);
 for(let i=0;i<5;i++){const l=new T.PointLight(0xff8a30,4800,30,2);l.position.set(-15+i*7.5,91+i%2*4,2);group.add(l);fireLights.push(l);}
 // GPU-driven ember particles, independent lifetimes, glowing irregular trajectories.
 const emberCount=720,ep=new Float32Array(emberCount*3),ph=new Float32Array(emberCount*3);
 for(let i=0;i<emberCount;i++){ep[i*3]=-17+r()*34;ep[i*3+1]=88+r()*9;ep[i*3+2]=-12+r()*17;ph[i*3]=r();ph[i*3+1]=.55+r()*1.8;ph[i*3+2]=r()*6.283;}
 const eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(ep,3));eg.setAttribute('aPhase',new T.BufferAttribute(ph,3));
 const em=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},vertexShader:`attribute vec3 aPhase;uniform float time;varying float vGlow;void main(){float age=fract(aPhase.x+time*(.08+aPhase.y*.045));vec3 p=position;p.y+=age*(12.+aPhase.y*10.);p.x+=age*age*10.+sin(age*12.+aPhase.z)*age*2.;p.z+=sin(age*8.+aPhase.z)*age*4.;vGlow=smoothstep(0.,.1,age)*(1.-smoothstep(.55,1.,age));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(210./max(1.,-mv.z)*aPhase.y,1.,5.);}`,fragmentShader:`varying float vGlow;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(1.,.32+.36*(1.-d),.04,vGlow*pow(1.-d,2.));}`});
 const embers=new T.Points(eg,em);embers.frustumCulled=false;embers.renderOrder=6;group.add(embers);
 function tickFire(now){const t=now*.001;clock.value=t;em.uniforms.time.value=t;for(const f of flames){const v=1+.22*Math.sin(t*4.3+f.phase)+.12*Math.sin(t*8.7+f.phase*2.);f.pivot.scale.set(1+.12*Math.sin(t*2+f.phase),v,1);f.pivot.rotation.z=.06*Math.sin(t*2.8+f.phase)-.07;}for(const s of smoke){const age=(s.phase+t*s.speed)%1,spread=13+age*42;s.sprite.position.set(s.x+age*age*53+Math.sin(age*7+s.angle)*age*5,94+age*59,s.z+age*8);s.sprite.scale.set(spread,spread*1.1,1);s.sprite.material.rotation=s.angle+age*.5;s.sprite.material.opacity=.93*Math.min(1,age*12)*(1-Math.pow(age,3.2));s.sprite.material.color.setRGB(.014+.035*Math.pow(1-age,4),.017+.012*Math.pow(1-age,4),.016+.002*Math.pow(1-age,4));}amber.intensity=16000+3000*Math.sin(t*2.1)+1200*Math.sin(t*6.3);fireLights.forEach((l,i)=>{l.intensity=4800+1800*Math.sin(t*(3.1+i*.7)+i*2.6)});}tickFire(0);

 const moon=new T.DirectionalLight(0x9dbab4,2.2);moon.position.set(-40,95,85);moon.target.position.set(0,23,0);group.add(moon,moon.target);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-70,right:70,top:75,bottom:-75,near:1,far:240});moon.shadow.camera.updateProjectionMatrix();moon.shadow.normalBias=.09;moon.shadow.bias=-.00015;moon.shadow.radius=2;moon.shadow.autoUpdate=false;moon.shadow.needsUpdate=true;industrial.then(()=>{moon.shadow.needsUpdate=true});
 const fogMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float time;void main(){float a=sin(v.x*20.+time*.13)*sin(v.x*9.-time*.07)*.12+.27;float fade=pow(sin(v.y*3.14159),2.)*pow(sin(v.x*3.14159),.4);gl_FragColor=vec4(.37,.45,.43,a*fade*.55);}`});
 // Low drifting wisps instead of a perfectly horizontal translucent curtain.
 const groundMist=[];
 for(let i=0;i<17;i++){const material=new T.SpriteMaterial({map:smokeTex,color:0x788681,transparent:true,opacity:.09,depthWrite:false,toneMapped:false});const sprite=new T.Sprite(material);const x=R(-58,58),z=R(18,70),y=R(.9,2.7);sprite.position.set(x,y,z);sprite.scale.set(R(12,27),R(2,5.4),1);group.add(sprite);groundMist.push({sprite,x,z,y,phase:R(0,6.28)});}
 const count=1400,arr=new Float32Array(count*3);for(let i=0;i<count;i++){arr[i*3]=(r()-.5)*140;arr[i*3+1]=r()*110;arr[i*3+2]=-30+r()*130}const snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(arr,3));const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xbaccc8,size:.095,transparent:true,opacity:.48,depthWrite:false}));group.add(snow);
 return {group,rayRoots:[model.scene,roof.scene],assetsReady:Promise.allSettled([industrial,ground]),views:[{p:V(37,3.1,-132),t:V(-2,50,-250),name:'01 / THE MONUMENT'},{p:V(-17,2.0,-203),t:V(0,34,-250),name:'02 / THE DEAD ENTRANCE'},{p:V(50,44,-190),t:V(0,93,-250),name:'03 / BURNING CROWN'}],tick(dt,now){fogMat.uniforms.time.value=now*.001;tickFire(now);for(const mist of groundMist){mist.sprite.position.x=mist.x+Math.sin(now*.00014+mist.phase)*4;mist.sprite.material.opacity=.065+.025*Math.sin(now*.0003+mist.phase)}for(let i=0;i<count;i++){arr[i*3]+=.42*dt;arr[i*3+1]-=(.6+(i%7)*.09)*dt;if(arr[i*3]>70)arr[i*3]=-70;if(arr[i*3+1]<0)arr[i*3+1]=110}snowGeo.attributes.position.needsUpdate=true}};
}