import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export function addExteriorDetails(group,{lite=false}={}){
 let seed=771;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const R=(a,b)=>a+(b-a)*r();
 const steel=new T.MeshStandardMaterial({color:0x282e29,roughness:.83,metalness:.65});
 const insulation=new T.MeshStandardMaterial({color:0x64645b,roughness:.96});
 const frost=new T.MeshPhysicalMaterial({color:0x9eb5b6,roughness:.24,metalness:0,clearcoat:.6,transparent:true,opacity:.76,depthWrite:false});
 const tube=(points,radius,mat)=>{const curve=new T.CatmullRomCurve3(points);const mesh=new T.Mesh(new T.TubeGeometry(curve,Math.max(6,points.length*3),radius,6,false),mat);group.add(mesh);return mesh;};
 // Real suspended cable curves spanning posts along the plaza, and broken feeder lines.
 for(const side of [-1,1]){
  const x=side*19;
  for(let z=26;z<62;z+=12){
   tube([V(x,7,z),V(x,5.9,z+6),V(x,7,z+12)],.055,steel);
   if(r()<.7)tube([V(x,6.9,z),V(x+side*.4,3.8,z+.6),V(x+side*1.1,.22,z+1.5)],.043,steel);
  }
  for(let i=0;i<5;i++){const y=9+i*1.5;const xx=side*25.8;tube([V(xx,y,12),V(xx,y,16),V(xx-side*.8,y-.6,17.4),V(xx-side*3,y-1.6,17.4)],.13,steel);}
 }
 // Irregular tapered, bent ice mesh. Instancing keeps the detail cheap.
 const vertices=[],indices=[],sides=7,rings=9;
 for(let j=0;j<=rings;j++){const h=j/rings,rad=Math.pow(1-h,.8)*.5+.004;
  for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;const d=rad*(1+.14*Math.sin(i*2.7+j*.8));vertices.push(Math.cos(a)*d+.08*h*h,-h,Math.sin(a)*d+.05*Math.sin(h*3));}}
 for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){let a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,d=b+sides;indices.push(a,c,b,b,c,d)}
 const iceGeo=new T.BufferGeometry();iceGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));iceGeo.setIndex(indices);iceGeo.computeVertexNormals();
 const ice=new T.InstancedMesh(iceGeo,frost,230),dummy=new T.Object3D();let n=0;
 function icicle(x,y,z,len,w){dummy.position.set(x,y,z);dummy.rotation.set(R(-.08,.08),R(0,6.28),R(-.12,.12));dummy.scale.set(w,len,w);dummy.updateMatrix();ice.setMatrixAt(n++,dummy.matrix)}
 for(let i=0;i<102;i++)icicle(R(-15,15),11.04,R(17.25,17.43),R(.25,1.8),R(.07,.24));
 for(let i=0;i<64;i++){const side=i%2?1:-1;icicle(side*R(23,39),side<0?22.5:15.5,R(-4.8,-4.5),R(.2,1.2),R(.06,.18))}
 for(let i=0;i<64;i++){const side=i%2?1:-1;icicle(side*R(21,37),14.7,17.4,R(.15,1.1),R(.06,.22))}
 ice.count=n;ice.instanceMatrix.needsUpdate=true;group.add(ice);
 // Torn insulation around exposed cables, and dropped concrete shards.
 const shardGeo=new T.DodecahedronGeometry(1,0),shards=new T.InstancedMesh(shardGeo,insulation,100);
 for(let i=0;i<100;i++){dummy.position.set((r()-.5)*68,R(.04,.21),R(20,65));dummy.rotation.set(R(0,6.28),R(0,6.28),R(0,6.28));dummy.scale.set(R(.07,.55),R(.04,.15),R(.07,.42));dummy.updateMatrix();shards.setMatrixAt(i,dummy.matrix)}group.add(shards);
 // A sparse dusty web is anchored inside the sheltered entrance, rather than exposed on the roof.
 const silk=new T.MeshStandardMaterial({color:0x9b9f91,transparent:true,opacity:.38,roughness:.5,depthWrite:false});
 if(lite)return;
 for(const x of [-12.7,12.7]){const c=V(x,9.9,14.2),anchors=[V(x-1,11,14.3),V(x+.9,11,14.3),V(x+1.1,9.5,14.5),V(x+.5,8.9,14.4),V(x-.8,9,14.6),V(x-1.1,10.1,14.5)];for(const a of anchors)tube([c,c.clone().lerp(a,.5).add(V(0,-.05,0)),a],.004,silk);for(let k=1;k<7;k++)for(let i=0;i<anchors.length;i++){if(r()<.22)continue;const a=c.clone().lerp(anchors[i],k/7),b=c.clone().lerp(anchors[(i+1)%anchors.length],k/7);tube([a,a.clone().lerp(b,.5).add(V(0,-.035,0)),b],.003,silk)}}
}
