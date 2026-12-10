import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export async function buildMonument(scene,loader){
 const group=new T.Group();group.position.z=-250;scene.add(group);
 const model=await loader.loadAsync('./facility/assets/monument.gltf');group.add(model.scene);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');let s=717;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const img=ctx.createImageData(1024,1024);for(let i=0;i<img.data.length;i+=4){const x=(i/4)%1024,y=Math.floor(i/4096),v=138+25*Math.sin(x*.018)*Math.cos(y*.014)+16*Math.sin(x*.092+y*.04)+r()*35;img.data[i]=v;img.data[i+1]=v*.98;img.data[i+2]=v*.91;img.data[i+3]=255}ctx.putImageData(img,0,0);
 for(let i=0;i<210;i++){const x=r()*1024,y=r()*1024,w=2+r()*22,h=40+r()*330;const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba(20,29,25,.45)');g.addColorStop(1,'rgba(20,29,25,0)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 model.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;const m=o.material;if(m.name==='Concrete'||m.name==='Dark concrete'||m.name==='Wet pavement'){m.map=tex;m.needsUpdate=true}if(m.name==='Sodium light')m.emissiveIntensity=5}});
 function sign(text,w,h,x,y,z){const c=document.createElement('canvas');c.width=2048;c.height=512;const a=c.getContext('2d');a.fillStyle='#be211b';a.textAlign='center';a.textBaseline='middle';a.font='900 430px Impact, Arial Black, sans-serif';a.fillText(text,1024,256,1990);a.globalCompositeOperation='destination-out';for(let i=0;i<3500;i++){a.globalAlpha=r()*.9;a.fillRect(r()*2048,r()*512,1+r()*16,1+r()*7)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.88,depthWrite:false,emissive:0x5c0c06,emissiveIntensity:.23}));p.position.set(x,y,z);group.add(p)}
 sign('НЕТ',25,2.7,0,12.4,17.48);sign('ОБЪЕКТ 07',30,4.7,0,topY(),6.48);
 function topY(){return 81}
 const amber=new T.PointLight(0xff7c23,24000,70,2);amber.position.set(0,92,-3);group.add(amber);
 for(let x of [-14,-5,5,14]){const light=new T.PointLight(0xff9a35,4200,24,2);light.position.set(x,94,-2);group.add(light)}
 const moon=new T.DirectionalLight(0xa6c2bf,1.4);moon.position.set(-35,80,40);group.add(moon);
 const fogMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float time;void main(){float a=sin(v.x*20.+time*.13)*sin(v.x*9.-time*.07)*.12+.27;float fade=pow(sin(v.y*3.14159),2.)*pow(sin(v.x*3.14159),.4);gl_FragColor=vec4(.37,.45,.43,a*fade);}`});
 for(let z of [25,42,60]){const fog=new T.Mesh(new T.PlaneGeometry(125,12),fogMat);fog.position.set(0,4,z);group.add(fog)}
 const count=1400,arr=new Float32Array(count*3);for(let i=0;i<count;i++){arr[i*3]=(r()-.5)*140;arr[i*3+1]=r()*110;arr[i*3+2]=-30+r()*130}const snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(arr,3));const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xbaccc8,size:.095,transparent:true,opacity:.48,depthWrite:false}));group.add(snow);
 return {group,views:[{p:V(32,2.1,-146),t:V(-2,43,-250),name:'01 / THE MONUMENT'},{p:V(-17,2.0,-203),t:V(0,34,-250),name:'02 / THE DEAD ENTRANCE'},{p:V(52,12,-220),t:V(0,59,-250),name:'03 / INDUSTRIAL CROWN'}],tick(dt,now){fogMat.uniforms.time.value=now*.001;amber.intensity=24000+1300*Math.sin(now*.0013)+280*Math.sin(now*.017);for(let i=0;i<count;i++){arr[i*3]+=.42*dt;arr[i*3+1]-=(.6+(i%7)*.09)*dt;if(arr[i*3]>70)arr[i*3]=-70;if(arr[i*3+1]<0)arr[i*3+1]=110}snowGeo.attributes.position.needsUpdate=true}};
}