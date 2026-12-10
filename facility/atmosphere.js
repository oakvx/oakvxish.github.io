import * as T from 'three';
export function createAtmosphere(scene,{lite=false}={}){
 const uniforms={uTime:{value:0},uFire:{value:1},uSky:{value:null},uHasSky:{value:0},uSkyExposure:{value:1}};
 const sky=new T.Mesh(new T.SphereGeometry(390,32,20),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vDir;uniform float uTime,uFire,uHasSky,uSkyExposure;uniform sampler2D uSky;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.03)+.125*noise(p*4.07)+.0625*noise(p*8.15);}
  void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);vec2 p=d.xz/(.29+y)*3.2+vec2(uTime*.012,-uTime*.006);float clouds=${lite?'noise(p)*.75+.25*noise(p*2.03)':'fbm(p)'};vec3 c=mix(vec3(.12,.17,.15),vec3(.035,.058,.052),smoothstep(.0,.85,y));c=mix(c,vec3(.24,.28,.25),smoothstep(.36,.75,clouds)*.54);float haze=pow(max(0.,dot(d,normalize(vec3(-.2,.52,-1.)))),12.);if(uHasSky>.5){vec2 skyUV=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);vec3 hdr=texture2D(uSky,skyUV).rgb*uSkyExposure;vec3 photo=hdr/(1.+hdr);photo=pow(max(photo,vec3(0.)),vec3(.4545))*vec3(.56,.66,.63);c=mix(c,photo,.86);}c+=vec3(.16,.049,.008)*haze*uFire*(.5+clouds);gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
  #include <colorspace_fragment>
  }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
 // Broken wet patches carry a cheap analytic reflection of the rooftop, not a second scene render.
 const puddles=new T.Group();puddles.position.z=-250;scene.add(puddles);
 let seed=1209;function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const puddleMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
 vertexShader:`varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec2 vUv;varying vec3 vWorld;uniform float uTime,uFire;
 void main(){vec2 uv=vUv*2.-1.;float d=length(uv)+.1*sin(uv.x*13.)*sin(uv.y*17.);float mask=1.-smoothstep(.72,1.,d);if(mask<.01)discard;vec3 eye=normalize(cameraPosition-vWorld);float f=pow(1.-abs(eye.y),3.);float streak=pow(max(0.,1.-abs(vWorld.x)*.04),2.);float ripple=.5+.5*sin(vWorld.z*12.+sin(vWorld.x*11.)+uTime*2.);vec3 c=mix(vec3(.045,.065,.06),vec3(.69,.17,.025),streak*f*ripple*.55*uFire);gl_FragColor=vec4(c,mask*(.3+f*.42));}`
 });
 const plane=new T.PlaneGeometry(1,1);
 for(let i=0;i<(lite?10:36);i++){const p=new T.Mesh(plane,puddleMat);p.rotation.x=-Math.PI/2;p.position.set((r()-.5)*53,.095,22+r()*54);p.scale.set(.6+r()*3,1+r()*6,1);puddles.add(p)}
 return {useRealReflections(enabled){puddles.visible=!enabled;},setSky(texture,exposure){uniforms.uSky.value=texture;uniforms.uSkyExposure.value=exposure;uniforms.uHasSky.value=1;},tick(camera,time){sky.position.copy(camera.position);uniforms.uTime.value=time;uniforms.uFire.value=.9+.1*Math.sin(time*2.7)+.07*Math.sin(time*9.4)},dispose(){plane.dispose();puddleMat.dispose();sky.geometry.dispose();sky.material.dispose()}};
}