import * as T from 'three';
export async function loadIndustrialAssets(group,loader){
 const manifests=await fetch('./facility/assets/manifest.json?v=8').then(r=>r.ok?r.json():[]).catch(()=>[]);
 const specs=manifests.filter(a=>a.scene==='exterior');
 const jobs=specs.map(async spec=>{
   try{
    // Do not fetch a guessed URL: the vendoring workflow updates the manifest.
    if(!spec.remote)return;
    const gltf=await loader.loadAsync(spec.local);
    const original=gltf.scene;original.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(original),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    if(size.length()<=.001)return;
    const put=(x,y,z,scale,rotation)=>{
      const copy=original.clone(true);copy.scale.setScalar(scale);copy.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      const pivot=new T.Group();pivot.position.set(x,y,z);pivot.rotation.y=rotation;pivot.add(copy);
      pivot.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});group.add(pivot);
    };
    if(spec.id==='roadbarrier'){
      const scale=1.5/Math.max(size.x,size.z);
      for(const [x,z,a] of [[-8,28,.02],[-6.3,28,-.04],[7,28,.1],[8.7,28,-.14],[-16,44,1.25],[16,47,-1.15],[-12,23,.4],[12,23,-.3]])put(x,.04,z,scale,a);
    }
    if(spec.id==='fireescape'){
      // Architectural kit arranged as a single model: use a single mesh module rather than stacking the entire asset atlas.
      const meshes=[];original.traverse(o=>{if(o.isMesh)meshes.push(o)});
      const candidates=meshes.map(o=>({o,b:new T.Box3().setFromObject(o)})).map(v=>({...v,s:v.b.getSize(new T.Vector3())})).filter(v=>v.s.y>v.s.x*.7&&v.s.y>1&&v.s.y<15).sort((a,b)=>b.s.y-a.s.y);
      if(candidates.length){
        const {o,b,s}=candidates[0];o.updateMatrixWorld(true);const module=o.clone();module.matrixAutoUpdate=false;module.matrix.copy(o.matrixWorld);
        const center=b.getCenter(new T.Vector3()),height=4.2,scale=height/s.y;
        for(let i=0;i<5;i++){const pivot=new T.Group();pivot.position.set(25.5,8+i*4.2,4.7);const inner=new T.Group();inner.scale.setScalar(scale);inner.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);const copy=module.clone();copy.castShadow=true;copy.receiveShadow=true;inner.add(copy);pivot.add(inner);group.add(pivot)}
      }
    }
   }catch(error){console.warn('Optional exterior asset unavailable:',spec.id,error.message);}
 });
 await Promise.allSettled(jobs);
}