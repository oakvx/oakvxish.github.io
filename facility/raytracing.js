import * as T from 'three';
// Static triangle BVH in floating-point textures. Fragment shaders trace world-space
// rays, including occluders outside the screen. No screen-space depth approximation.
const WIDTH=1024,MAX_TRIANGLES=180000;
function texture(values){
 const height=Math.ceil(values.length/(WIDTH*4)),data=new Float32Array(WIDTH*height*4);
 data.set(values);const t=new T.DataTexture(data,WIDTH,height,T.RGBAFormat,T.FloatType);
 t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
function collect(roots){
 const triangles=[],matrix=new T.Matrix4(),instance=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(const root of roots){root.updateWorldMatrix(true,true);root.traverse(o=>{
  if(!o.isMesh||!o.visible||o.material?.transparent||/glass|sodium/i.test(o.material?.name||''))return;
  const p=o.geometry.getAttribute('position'),ix=o.geometry.index;if(!p)return;
  const count=ix?ix.count:p.count;
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   if(o.isInstancedMesh){o.getMatrixAt(k,instance);if(Math.abs(instance.determinant())<1e-10)continue;matrix.multiplyMatrices(o.matrixWorld,instance);}else matrix.copy(o.matrixWorld);
   for(let j=0;j+2<count;j+=3){
    if(triangles.length>=MAX_TRIANGLES)throw Error('Ray tracing triangle budget exceeded');
    a.fromBufferAttribute(p,ix?ix.getX(j):j).applyMatrix4(matrix);
    b.fromBufferAttribute(p,ix?ix.getX(j+1):j+1).applyMatrix4(matrix);
    c.fromBufferAttribute(p,ix?ix.getX(j+2):j+2).applyMatrix4(matrix);
    const lo=[Math.min(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.min(a.z,b.z,c.z)],hi=[Math.max(a.x,b.x,c.x),Math.max(a.y,b.y,c.y),Math.max(a.z,b.z,c.z)];
    if(!lo.every(Number.isFinite)||!hi.every(Number.isFinite))continue;
    triangles.push({p:[a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z],lo,hi,center:[(a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3]});
   }
  }
 });}
 return triangles;
}
function buildBVH(triangles){
 const nodes=[],packed=[];
 function visit(list){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],cl=[Infinity,Infinity,Infinity],ch=[-Infinity,-Infinity,-Infinity];
  for(const t of list)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],t.lo[k]);hi[k]=Math.max(hi[k],t.hi[k]);cl[k]=Math.min(cl[k],t.center[k]);ch[k]=Math.max(ch[k],t.center[k]);}
  const index=nodes.length;nodes.push(null);
  if(list.length<=8){const first=packed.length/12;for(const t of list){for(let j=0;j<3;j++)packed.push(t.p[j*3],t.p[j*3+1],t.p[j*3+2],0);}nodes[index]=[...lo,first,...hi,list.length];}
  else {const ext=ch.map((v,k)=>v-cl[k]),axis=ext.indexOf(Math.max(...ext));list.sort((a,b)=>a.center[axis]-b.center[axis]);const mid=list.length>>1;const l=visit(list.slice(0,mid)),r=visit(list.slice(mid));nodes[index]=[...lo,l,...hi,-r-1];}
  return index;
 }
 if(!triangles.length)throw Error('No triangles for ray tracing');visit(triangles);
 return {nodes:texture(nodes.flat()),triangles:texture(packed),count:triangles.length,nodeCount:nodes.length};
}
const glsl=`
 uniform sampler2D facilityRTNodes,facilityRTTriangles;
 uniform float facilityRTStrength;
 varying vec3 vFacilityRTWorld;
 vec4 facilityRTFetch(sampler2D t,int i){return texelFetch(t,ivec2(i%1024,i/1024),0);}
 float facilityRTBox(vec3 ro,vec3 inv,vec3 lo,vec3 hi,float maxT){
  vec3 aa=(lo-ro)*inv,bb=(hi-ro)*inv;
  vec3 nearV=min(aa,bb),farV=max(aa,bb);
  float nearT=max(0.,max(nearV.x,max(nearV.y,nearV.z)));
  float farT=min(maxT,min(farV.x,min(farV.y,farV.z)));
  return farT>=nearT?nearT:-1.;
 }
 bool facilityRTTriangle(vec3 ro,vec3 rd,int index,float maxT){
  vec3 a=facilityRTFetch(facilityRTTriangles,index*3).xyz;
  vec3 b=facilityRTFetch(facilityRTTriangles,index*3+1).xyz;
  vec3 c=facilityRTFetch(facilityRTTriangles,index*3+2).xyz;
  vec3 e1=b-a,e2=c-a,q=cross(rd,e2);float det=dot(e1,q);
  if(abs(det)<.000001)return false;
  float invDet=1./det;vec3 s=ro-a;float u=dot(s,q)*invDet;if(u<0.||u>1.)return false;
  vec3 vq=cross(s,e1);float v=dot(rd,vq)*invDet;if(v<0.||u+v>1.)return false;
  float d=dot(e2,vq)*invDet;return d>.025&&d<maxT;
 }
 bool facilityRTAny(vec3 ro,vec3 rd,float maxT){
  vec3 safeDir=mix(vec3(.000001),rd,step(vec3(.000001),abs(rd)));
  vec3 inv=1./safeDir;int stack[48];int top=0;stack[0]=0;
  for(int iteration=0;iteration<384;iteration++){
   if(top<0)break;int node=stack[top];top--;
   vec4 lo=facilityRTFetch(facilityRTNodes,node*2),hi=facilityRTFetch(facilityRTNodes,node*2+1);
   if(facilityRTBox(ro,inv,lo.xyz,hi.xyz,maxT)<0.)continue;
   if(hi.w>=0.){
    int first=int(lo.w),count=int(hi.w);
    for(int j=0;j<8;j++){if(j>=count)break;if(facilityRTTriangle(ro,rd,first+j,maxT))return true;}
   }else if(top<45){
    int left=int(lo.w),right=int(-hi.w-1.);
    vec4 l0=facilityRTFetch(facilityRTNodes,left*2),l1=facilityRTFetch(facilityRTNodes,left*2+1);
    vec4 r0=facilityRTFetch(facilityRTNodes,right*2),r1=facilityRTFetch(facilityRTNodes,right*2+1);
    float dl=facilityRTBox(ro,inv,l0.xyz,l1.xyz,maxT),dr=facilityRTBox(ro,inv,r0.xyz,r1.xyz,maxT);
    if(dl>=0.&&dr>=0.){if(dl<dr){stack[++top]=right;stack[++top]=left;}else{stack[++top]=left;stack[++top]=right;}}
    else if(dl>=0.)stack[++top]=left;else if(dr>=0.)stack[++top]=right;
   }
  }
  return false;
 }
 `;
const fragment=`
 if(facilityRTStrength>.001){
  vec3 rtP=vFacilityRTWorld;
  vec3 rtN=normalize(cross(dFdx(rtP),dFdy(rtP)));
  if(dot(rtN,cameraPosition-rtP)<0.)rtN=-rtN;
  vec3 rtT=normalize(cross(rtN,abs(rtN.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
  vec3 rtB=cross(rtN,rtT);
  vec3 rtOrigin=rtP+rtN*.085;
  float rtOcc=0.;
  if(facilityRTAny(rtOrigin,normalize(rtN+rtT*.72+rtB*.35),3.7))rtOcc+=.5;
  if(facilityRTAny(rtOrigin,normalize(rtN-rtT*.62-rtB*.48),3.7))rtOcc+=.5;
  outgoingLight*=1.-rtOcc*.34*facilityRTStrength;
  vec3 rtToFire=vec3(0.,95.,-250.)-rtP;
  float rtDist=length(rtToFire);vec3 rtDir=rtToFire/max(rtDist,.001);
  float rtCos=max(0.,dot(rtN,rtDir));
  if(rtDist<60.&&rtCos>.05&&!facilityRTAny(rtOrigin,rtDir,max(.01,rtDist-3.))){
   outgoingLight+=diffuseColor.rgb*vec3(1.,.26,.045)*rtCos*(.6/(1.+rtDist*rtDist*.012))*facilityRTStrength;
  }
 }
 `;
export function createRayTracing(roots){
 const bvh=buildBVH(collect(roots)),strength={value:1},materials=new Map();
 for(const root of roots)root.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.transparent||/glass|sodium/i.test(o.material.name))return;
  const m=o.material;if(materials.has(m))return;
  const previous=m.onBeforeCompile,cache=m.customProgramCacheKey;
  materials.set(m,{previous,cache});
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.facilityRTNodes={value:bvh.nodes};shader.uniforms.facilityRTTriangles={value:bvh.triangles};shader.uniforms.facilityRTStrength=strength;
   shader.vertexShader='varying vec3 vFacilityRTWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 facilityRTPos=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfacilityRTPos=instanceMatrix*facilityRTPos;\n#endif\nvFacilityRTWorld=(modelMatrix*facilityRTPos).xyz;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+glsl).replace('#include <opaque_fragment>',fragment+'\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=function(){return cache.call(this)+'|facility-triangle-rt-v1';};m.needsUpdate=true;
 });
 return {count:bvh.count,nodeCount:bvh.nodeCount,disable(){strength.value=0;},setEnabled(value){strength.value=value?1:0;},dispose(){for(const [m,v] of materials){m.onBeforeCompile=v.previous;m.customProgramCacheKey=v.cache;m.needsUpdate=true;}bvh.nodes.dispose();bvh.triangles.dispose();}};
}