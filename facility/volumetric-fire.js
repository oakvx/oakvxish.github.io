import * as T from 'three';
// Three-dimensional turbulent density and emission, sampled along view rays.
// No flame billboard or rectangular luminous panel is used.
export function createVolumetricFire(group,random,{lite=false}={}){
 const n=lite?32:48,data=new Uint8Array(n*n*n);
 for(let i=0;i<data.length;i++)data[i]=Math.round(random()*255);
 const noise=new T.Data3DTexture(data,n,n,n);
 noise.format=T.RedFormat;noise.type=T.UnsignedByteType;
 noise.minFilter=noise.magFilter=T.LinearFilter;
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;
 noise.unpackAlignment=1;noise.needsUpdate=true;
 const time={value:0},geometry=new T.BoxGeometry(1,1,1);
 const vertex=`out vec3 localPosition;
 void main(){localPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const fragment=`
 precision highp sampler3D;
 in vec3 localPosition;
 out vec4 outColor;
 #define gl_FragColor outColor
 uniform sampler3D densityNoise;
 uniform mat4 worldToVolume;
 uniform float time,phase,steps;
 float turbulence(vec3 p){
  return ${lite?'.72*texture(densityNoise,p*.12).r+.28*texture(densityNoise,p*.26+vec3(.11,.37,.22)).r':'.57*texture(densityNoise,p*.12).r+.28*texture(densityNoise,p*.26+vec3(.11,.37,.22)).r+.15*texture(densityNoise,p*.53+vec3(.43,.17,.62)).r'};
 }
 void main(){
  vec3 ro=(worldToVolume*vec4(cameraPosition,1.)).xyz;
  vec3 rd=normalize(localPosition-ro);
  vec3 safe=mix(vec3(.000001),rd,step(vec3(.000001),abs(rd)));
  vec3 inv=1./safe;
  vec3 a=(-vec3(.5)-ro)*inv,b=(vec3(.5)-ro)*inv;
  vec3 lo=min(a,b),hi=max(a,b);
  float nearT=max(0.,max(lo.x,max(lo.y,lo.z))),farT=min(hi.x,min(hi.y,hi.z));
  if(farT<=nearT)discard;
  float ds=(farT-nearT)/steps;
  float offset=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec4 acc=vec4(0.);
  for(int i=0;i<${lite?12:42};i++){
   if(float(i)>=steps)break;
   vec3 p=ro+rd*(nearT+(float(i)+offset)*ds);
   float h=clamp(p.y+.5,0.,1.);
   float t=time+phase;
   vec3 q=p;
   q.x-=h*h*.22+.045*sin(t*1.6+h*10.+phase);
   q.z+=h*.035*sin(t*2.1+h*9.);
   float radius=length(q.xz*vec2(1.,1.05));
   float broad=texture(densityNoise,vec3(q.x*.62,h*.45-t*.025,q.z*.62)+phase*.071).r;
   float n1=turbulence(vec3(q.x*4.,h*6.-t*.72,q.z*4.)+phase*.14);
   float width=mix(.43,.12,pow(h,.85))*(.8+.35*broad);
   float edge=1.-smoothstep(width*.5,width+.065,radius+(n1-.5)*.24);
   float plume=smoothstep(.30,.64,n1-.16*h);
   float base=smoothstep(0.,.065,h);
   float top=1.-smoothstep(.72+.16*broad,1.,h);
   float density=edge*plume*base*top;
   float heat=clamp(.94-h*.73+(n1-.48)*.55,0.,1.);
   vec3 emission=mix(vec3(.57,.024,.002),vec3(2.35,.31,.012),smoothstep(.04,.55,heat));
   emission=mix(emission,vec3(3.1,1.67,.43),smoothstep(.58,1.,heat));
   float alpha=1.-exp(-density*ds*12.);
   acc.rgb+=(1.-acc.a)*alpha*emission;
   acc.a+=(1.-acc.a)*alpha;
   if(acc.a>.97)break;
  }
  if(acc.a<.018)discard;
  gl_FragColor=vec4(acc.rgb/max(acc.a,.001),acc.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 const volumes=[];
 for(let i=0;i<(lite?7:14);i++){
   const h=7+random()*11,w=5.1+random()*3.8,z=-10+(i%2)*9+(random()-.5)*2;
   const uniforms={densityNoise:{value:noise},worldToVolume:{value:new T.Matrix4()},time,phase:{value:random()*25},steps:{value:lite?10:28}};
   const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,side:T.FrontSide,depthWrite:false,blending:T.NormalBlending,toneMapped:true});
   const mesh=new T.Mesh(geometry,mat);
   mesh.position.set(-17+(i%7)*5.5+(random()-.5)*1.6,88+h*.46,z);
   mesh.scale.set(w,h,5.4+random()*3.2);
   mesh.renderOrder=5;
   mesh.onBeforeRender=function(){uniforms.worldToVolume.value.copy(mesh.matrixWorld).invert();};
   group.add(mesh);volumes.push(mesh);
 }
 return {count:volumes.length,tick(t){time.value=t;},setQuality(mode){for(const v of volumes)v.material.uniforms.steps.value=mode==='minimum'?6:lite?10:mode==='low'?20:34;},setSteps(n){for(const v of volumes)v.material.uniforms.steps.value=Math.max(4,Math.min(lite?12:42,n));},dispose(){noise.dispose();geometry.dispose();for(const v of volumes){group.remove(v);v.material.dispose();}}};
}
