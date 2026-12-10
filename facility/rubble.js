import * as T from 'three';
export async function addPhotographicRubble(group){
 const root='./facility/assets/photographic/rubble/';
 try{
  const response=await fetch(root+'manifest.json');if(!response.ok)return;
  const manifest=await response.json(),paths=Object.keys(manifest.files),loader=new T.TextureLoader();
  const [diff,nor,rough]=await Promise.all(['diff','nor_gl','rough'].map(kind=>loader.loadAsync(root+paths.find(x=>x.startsWith(kind+'.')))));
  diff.colorSpace=T.SRGBColorSpace;
  for(const t of [diff,nor,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}
  const material=new T.MeshStandardMaterial({map:diff,normalMap:nor,roughnessMap:rough,roughness:1,color:0x9ca39a});
  let seed=12713;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  // Uneven, low mounds along the bases of the walls rather than rubble everywhere.
  const geometry=new T.PlaneGeometry(1,1,9,9);geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),d=Math.hypot(x,z);
   pos.setY(i,Math.max(0,1-d*2.1)*(.13+r()*.24)-.025);
   uv.setXY(i,(x+.5)*2,(z+.5)*2);
  }geometry.computeVertexNormals();
  const mesh=new T.InstancedMesh(geometry,material,35),dummy=new T.Object3D();
  for(let i=0;i<35;i++){
    const side=i%2?1:-1;dummy.position.set(side*(12+r()*24),.025,18+r()*12);
    dummy.rotation.y=r()*6.28;dummy.scale.set(2+r()*4,1+r()*.7,2+r()*3);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;group.add(mesh);
 }catch(e){console.warn('Optional rubble material unavailable',e.message);}
}
