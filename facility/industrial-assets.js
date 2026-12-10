import * as T from 'three';
export async function loadIndustrialAssets(group,loader){
 const manifests=await fetch('./facility/assets/manifest.json?v=9').then(r=>r.ok?r.json():[]).catch(()=>[]);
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
    if(spec.id==='factoryfacade'||spec.id==='apartmentfacade'){
      // The library is a laid-out kit, not a single building. Place real individual
      // facade panels on the existing structural grid, preserving the silhouette.
      const meshes=[];
      original.traverse(o=>{if(!o.isMesh)return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());if(s.x>1.3&&s.x<10&&s.y>1.4&&s.y<8&&s.z<Math.min(s.x,s.y)*.65)meshes.push({o,b,s});});
      const names=v=>v.o.name+' '+(v.o.material?.name||'');
      const windows=meshes.filter(v=>/window|glass|glaz/i.test(names(v)));
      const doors=meshes.filter(v=>/door|garage|loading/i.test(names(v)));
      const catalog=windows.length?windows:meshes.filter(v=>v.s.x/v.s.y>.5&&v.s.x/v.s.y<2.1);
      const putPanel=(entry,x,y,z,w,h,rotation=0)=>{
        const {o,b,s}=entry;const c=b.getCenter(new T.Vector3());o.updateMatrixWorld(true);
        const copy=o.clone();copy.matrixAutoUpdate=false;copy.matrix.copy(o.matrixWorld);
        copy.castShadow=true;copy.receiveShadow=true;
        const center=new T.Group();center.position.copy(c).multiplyScalar(-1);center.add(copy);
        const scale=new T.Group();scale.scale.set(w/s.x,h/s.y,Math.min(1,.8/s.z));scale.add(center);
        const pivot=new T.Group();pivot.position.set(x,y,z);pivot.rotation.y=rotation;pivot.add(scale);group.add(pivot);
      };
      if(spec.id==='factoryfacade'&&catalog.length){
        for(const side of [-1,1])for(let i=0;i<3;i++)for(let row=0;row<3;row++){
          const x=side*44+(i-1)*4.4,y=6+row*4;if(side>0&&y>=19)continue;
          putPanel(catalog[(i+row*3+(side>0?2:0))%catalog.length],x,y,-.55,3.8,3.4);
        }
        if(doors.length)for(const side of [-1,1])putPanel(doors[0],side*33,6.8,14.95,4.2,5);
      }
      if(spec.id==='apartmentfacade'&&catalog.length){
        const picks=catalog.slice(0,5);
        for(let floor=0;floor<17;floor++)for(let column=0;column<10;column++){
          if((floor*19+column*7)%7===0)continue;
          const x=-15.4+column*3.08,y=16.6+floor*3.12;
          if(Math.abs(x)<2.1||Math.abs(Math.abs(x)-12)<1.1)continue;
          putPanel(picks[(floor*3+column)%picks.length],x,y,5.25,2.4,2.35);
        }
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