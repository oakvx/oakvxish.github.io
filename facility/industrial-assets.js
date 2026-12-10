import * as T from 'three';
export async function loadIndustrialAssets(group,loader,monument,{lite=false}={}){
 const manifests=await fetch('./facility/assets/manifest.json?v=11').then(r=>r.ok?r.json():[]).catch(()=>[]);
 const specs=manifests.filter(a=>a.scene==='exterior'&&a.id!=='apartmentfacade'&&(!lite||a.id==='roadbarrier'));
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
    if(spec.id==='factoryfacade'){
      const names=['window_centered_large_01','window_centered_large_02','window_centered_large_03','window_centered_large_04','window_tall_large_02','window_tall_large_03','window_tall_large_05'];
      const modules=names.map(name=>original.getObjectByName(name)).filter(Boolean).map(node=>{
        const bounds=new T.Box3().setFromObject(node),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
        const pieces=[];node.traverse(o=>{if(o.isMesh)pieces.push(o)});
        return {size,center,pieces,placements:[]};
      }).filter(v=>v.pieces.length&&v.size.x>.4&&v.size.y>.4);
      if(!modules.length)throw Error('No matching factory window modules');
      const dummy=new T.Object3D(),instance=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
      let count=0;
      // Use the original world-aligned window instance transforms. Leave open
      // recesses and the missing glass of burned windows exactly where they are.
      monument.traverse(o=>{
        if(!o.isInstancedMesh||o.material.name!=='Dirty glass')return;
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);instance.decompose(dummy.position,dummy.quaternion,dummy.scale);
          const {x,y,z}=dummy.position;const s=dummy.scale;
          if(y<16||y>86||s.y<.85)continue;
          const front=z>4&&z<5.4&&Math.abs(x)<18.5;
          const side=Math.abs(Math.abs(x)-18.09)<.2&&z>=-19&&z<4;
          if(!front&&!side)continue;
          const mod=modules[(i*13+Math.floor(y)*7)%modules.length];
          const w=front?s.x:s.z;
          mod.placements.push({x:front?x:x+Math.sign(x)*.06,y,z:front?z+.14:z,w,h:s.y,rot:front?0:Math.sign(x)*Math.PI/2});
          o.setMatrixAt(i,zero);count++;
        }
        o.instanceMatrix.needsUpdate=true;
      });
      // Real geometry is instanced by module and primitive, not cloned hundreds of
      // times, so the high-detail kit doesn't introduce hundreds of draw calls.
      const shift=new T.Matrix4(),scale=new T.Matrix4(),placement=new T.Matrix4(),result=new T.Matrix4(),quat=new T.Quaternion(),axis=new T.Vector3(0,1,0),pos=new T.Vector3(),unit=new T.Vector3(1,1,1);
      const mats=new Map();
      for(const mod of modules){
        if(!mod.placements.length)continue;
        shift.makeTranslation(-mod.center.x,-mod.center.y,-mod.center.z);
        for(const piece of mod.pieces){
          let material=mats.get(piece.material);
          if(!material){material=piece.material.clone();if(/glass/i.test(material.name)){material.color.set(0x343d3a);material.map=null;material.alphaMap=null;material.normalMap=null;material.roughnessMap=null;material.metalnessMap=null;material.aoMap=null;material.transparent=false;material.opacity=1;material.transmission=0;material.roughness=.34;material.metalness=.12;material.envMapIntensity=.45;material.depthWrite=true;material.alphaTest=0;}else{material.color.multiplyScalar(.48);material.roughness=.83;}material.needsUpdate=true;mats.set(piece.material,material);}
          const batch=new T.InstancedMesh(piece.geometry,material,mod.placements.length);
          for(let i=0;i<mod.placements.length;i++){
            const p=mod.placements[i];quat.setFromAxisAngle(axis,p.rot);pos.set(p.x,p.y,p.z);
            placement.compose(pos,quat,unit);scale.makeScale(p.w/mod.size.x,p.h/mod.size.y,.8);
            result.copy(placement).multiply(scale).multiply(shift).multiply(piece.matrixWorld);
            batch.setMatrixAt(i,result);if(/glass/i.test(material.name)){const v=.24+.62*((i*17+mod.placements.length*3)%23)/22;batch.setColorAt(i,new T.Color(v,v*.98,v*.95));}
          }
          batch.castShadow=true;batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);
        }
      }
      group.userData.realWindows=count;
      // Place complete detailed lower facade modules on the service buildings.
      const panel=original.getObjectByName('wall_window_centered_large_01');
      const window=original.getObjectByName('window_centered_large_01');
      const door=original.getObjectByName('dado_garage_door_01');
      function putPart(node,x,y,z,w,h){
        if(!node)return;const b=new T.Box3().setFromObject(node),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
        if(s.x<.01||s.y<.01)return;
        const clone=node.clone(true);clone.matrixAutoUpdate=false;clone.matrix.copy(node.matrixWorld);
        const inner=new T.Group();inner.position.copy(c).multiplyScalar(-1);inner.add(clone);
        const pivot=new T.Group();pivot.position.set(x,y,z);pivot.scale.set(w/s.x,h/s.y,.8);pivot.add(inner);group.add(pivot);
        pivot.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      }
      for(const side of [-1,1]){
        for(let row=0;row<3;row++)for(let col=0;col<3;col++){
          const x=side*44+(col-1)*4.4,y=6+row*4;if(side>0&&y>=19)continue;
          putPart(panel,x,y,-.55,4.35,3.8);putPart(window,x,y,-.48,2.95,2.05);
        }
        putPart(door,side*33,6.8,14.95,4.2,5);
      }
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