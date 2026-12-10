import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export async function buildMonument(scene,loader){
 const group=new T.Group();group.position.z=-250;scene.add(group);
 const model=await loader.loadAsync('./facility/assets/monument.gltf');group.add(model.scene);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');let s=717;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const img=ctx.createImageData(1024,1024);for(let i=0;i<img.data.length;i+=4){const x=(i/4)%1024,y=Math.floor(i/4096),v=138+25*Math.sin(x*.018)*Math.cos(y*.014)+16*Math.sin(x*.092+y*.04)+r()*35;img.data[i]=v;img.data[i+1]=v*.98;img.data[i+2]=v*.91;img.data[i+3]=255}ctx.putImageData(img,0,0);
 for(let i=0;i<210;i++){const x=r()*1024,y=r()*1024,w=2+r()*22,h=40+r()*330;const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba(20,29,25,.45)');g.addColorStop(1,'rgba(20,29,25,0)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 model.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;const m=o.material;if(m.name==='Concrete'||m.name==='Dark concrete'||m.name==='Wet pavement'){m.map=tex;m.needsUpdate=true}if(m.name==='Sodium light'){m.emissiveIntensity=.08;m.color.set(0x30251e)}}});
 function sign(text,w,h,x,y,z){const c=document.createElement('canvas');c.width=2048;c.height=512;const a=c.getContext('2d');a.fillStyle='#be211b';a.textAlign='center';a.textBaseline='middle';a.font='900 430px Impact, Arial Black, sans-serif';a.fillText(text,1024,256,1990);a.globalCompositeOperation='destination-out';for(let i=0;i<3500;i++){a.globalAlpha=r()*.9;a.fillRect(r()*2048,r()*512,1+r()*16,1+r()*7)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.88,depthWrite:false,emissive:0x5c0c06,emissiveIntensity:.23}));p.position.set(x,y,z);group.add(p)}
 sign('НЕТ',25,2.7,0,12.4,17.48);sign('ОБЪЕКТ 07',30,4.7,0,topY(),6.48);
 function topY(){return 81}

 // The crown is burning, not lit by decorative floodlights. Each volume is ray-marched
 // in world space, with an animated density field and self-emission.
 const fireVolumes=[],smokeVolumes=[],fireLights=[];
 const noiseGLSL=`
 float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.37,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){return .57*noise(p)+.28*noise(p*2.03)+.15*noise(p*4.07);}
 `;
 function volume(center,size,phase,isSmoke){
   const mat=new T.ShaderMaterial({
     uniforms:{uCenter:{value:new T.Vector3()},uSize:{value:V(...size)},uTime:{value:0},uPhase:{value:phase}},
     transparent:true,depthWrite:false,side:T.FrontSide,
     blending:isSmoke?T.NormalBlending:T.AdditiveBlending,
     vertexShader:`varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
     fragmentShader:`
       varying vec3 vWorld;uniform vec3 uCenter,uSize;uniform float uTime,uPhase;
       ${noiseGLSL}
       void main(){
         vec3 ro=(cameraPosition-uCenter)/uSize;
         vec3 rd=normalize(vWorld-cameraPosition)/uSize;
         vec3 inv=1.0/(rd+vec3(.0000001));
         vec3 a=(-vec3(.5)-ro)*inv,b=(vec3(.5)-ro)*inv;
         vec3 mn=min(a,b),mx=max(a,b);
         float start=max(0.,max(mn.x,max(mn.y,mn.z))),end=min(mx.x,min(mx.y,mx.z));
         if(end<=start)discard;
         float stepSize=(end-start)/32.;
         vec4 accum=vec4(0.);
         for(int i=0;i<32;i++){
           vec3 p=ro+rd*(start+(float(i)+.5)*stepSize);
           float h=p.y+.5,t=uTime+uPhase;
           ${isSmoke?`
           vec3 bent=p; bent.x-=h*h*.19; bent.z+=h*.09;
           float edge=1.-smoothstep(.10,.48,length(bent.xz*vec2(1.,1.35)));
           float n=fbm(vec3(bent.x*5.-t*.12,h*3.-t*.25,bent.z*5.+t*.08));
           float den=edge*smoothstep(.04,.18,h)*(1.-smoothstep(.67,1.,h))*smoothstep(.29,.72,n);
           float alpha=1.-exp(-den*stepSize*.20);
           vec3 col=mix(vec3(.16,.075,.035),vec3(.055,.067,.062),smoothstep(.0,.45,h));
           `:`
           vec3 p2=p; p2.x-=.15*h*h+.04*sin(t*3.+h*11.);p2.z+=.05*sin(t*2.+h*9.);
           float taper=1.-h*.74;
           float edge=1.-smoothstep(.12,.48,length(p2.xz)/max(.18,taper));
           float n=fbm(vec3(p2.x*6.+t*.17,h*5.-t*1.95,p2.z*6.));
           float tongues=smoothstep(.32,.68,n-h*.17);
           float den=edge*tongues*smoothstep(0.,.07,h)*(1.-smoothstep(.63,1.,h));
           float heat=clamp(1.05-h*.83+(n-.45)*.7,0.,1.);
           vec3 col=mix(vec3(.85,.045,.002),vec3(1.,.34,.014),smoothstep(.08,.55,heat));
           col=mix(col,vec3(1.,.88,.37),smoothstep(.65,1.,heat))*1.65;
           float alpha=1.-exp(-den*stepSize*.42);
           `}
           accum.rgb+=(1.-accum.a)*col*alpha;accum.a+=(1.-accum.a)*alpha;
           if(accum.a>.985)break;
         }
         if(accum.a<.004)discard;
         gl_FragColor=vec4(accum.rgb/max(accum.a,.001),accum.a);
       }`
   });
   const mesh=new T.Mesh(new T.BoxGeometry(...size),mat);mesh.position.set(...center);group.add(mesh);
   mesh.updateWorldMatrix(true,false);mesh.getWorldPosition(mat.uniforms.uCenter.value);
   mesh.renderOrder=isSmoke?4:5;
   (isSmoke?smokeVolumes:fireVolumes).push(mat);
 }
 // Flames start among the steel trusses and rise above the roof.
 for(let i=0;i<7;i++){
   const x=-16+i*5.2,z=-3+(i%2?2:-2),h=[15,21,26,22,17,25,14][i];
   volume([x,88+h*.46,z],[9.2,h,10.5],i*2.31,false);
 }
 // The smoke columns bend and merge downwind; dark masses extend beyond the roofline.
 for(let i=0;i<4;i++){const x=-13+i*9;volume([x+5,119+i%2*4,-5-i*2],[24,54,24],i*3.47,true);}
 const amber=new T.PointLight(0xff6317,12500,65,2);amber.position.set(0,94,0);group.add(amber);
 for(let i=0;i<5;i++){const l=new T.PointLight(0xff781c,3900,25,2);l.position.set(-15+i*7.5,91+i%2*4,-1);group.add(l);fireLights.push(l);}
 // GPU-driven ember particles, independent lifetimes, glowing irregular trajectories.
 const emberCount=520,ep=new Float32Array(emberCount*3),ph=new Float32Array(emberCount*3);
 for(let i=0;i<emberCount;i++){ep[i*3]=-17+r()*34;ep[i*3+1]=88+r()*9;ep[i*3+2]=-12+r()*17;ph[i*3]=r();ph[i*3+1]=.55+r()*1.8;ph[i*3+2]=r()*6.283;}
 const eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(ep,3));eg.setAttribute('aPhase',new T.BufferAttribute(ph,3));
 const em=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},vertexShader:`attribute vec3 aPhase;uniform float time;varying float vGlow;void main(){float age=fract(aPhase.x+time*(.08+aPhase.y*.045));vec3 p=position;p.y+=age*(12.+aPhase.y*10.);p.x+=age*age*10.+sin(age*12.+aPhase.z)*age*2.;p.z+=sin(age*8.+aPhase.z)*age*4.;vGlow=smoothstep(0.,.1,age)*(1.-smoothstep(.55,1.,age));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(210./max(1.,-mv.z)*aPhase.y,1.,5.);}`,fragmentShader:`varying float vGlow;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(1.,.32+.36*(1.-d),.04,vGlow*pow(1.-d,2.));}`});
 const embers=new T.Points(eg,em);embers.frustumCulled=false;embers.renderOrder=6;group.add(embers);
 function tickFire(now){const t=now*.001;for(const m of [...fireVolumes,...smokeVolumes])m.uniforms.uTime.value=t;em.uniforms.time.value=t;amber.intensity=12500+1800*Math.sin(t*2.1)+1200*Math.sin(t*6.3)+600*Math.sin(t*13.7);fireLights.forEach((l,i)=>{l.intensity=3900+1300*Math.sin(t*(3.1+i*.7)+i*2.6)+650*Math.sin(t*10.2+i*4.1)});}

 const moon=new T.DirectionalLight(0xa6c2bf,1.4);moon.position.set(-35,80,40);group.add(moon);
 const fogMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float time;void main(){float a=sin(v.x*20.+time*.13)*sin(v.x*9.-time*.07)*.12+.27;float fade=pow(sin(v.y*3.14159),2.)*pow(sin(v.x*3.14159),.4);gl_FragColor=vec4(.37,.45,.43,a*fade);}`});
 for(let z of [25,42,60]){const fog=new T.Mesh(new T.PlaneGeometry(125,12),fogMat);fog.position.set(0,4,z);group.add(fog)}
 const count=1400,arr=new Float32Array(count*3);for(let i=0;i<count;i++){arr[i*3]=(r()-.5)*140;arr[i*3+1]=r()*110;arr[i*3+2]=-30+r()*130}const snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(arr,3));const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xbaccc8,size:.095,transparent:true,opacity:.48,depthWrite:false}));group.add(snow);
 return {group,views:[{p:V(32,2.1,-146),t:V(-2,54,-250),name:'01 / THE MONUMENT'},{p:V(-17,2.0,-203),t:V(0,34,-250),name:'02 / THE DEAD ENTRANCE'},{p:V(52,12,-220),t:V(0,59,-250),name:'03 / BURNING CROWN'}],tick(dt,now){fogMat.uniforms.time.value=now*.001;tickFire(now);for(let i=0;i<count;i++){arr[i*3]+=.42*dt;arr[i*3+1]-=(.6+(i%7)*.09)*dt;if(arr[i*3]>70)arr[i*3]=-70;if(arr[i*3+1]<0)arr[i*3+1]=110}snowGeo.attributes.position.needsUpdate=true}};
}