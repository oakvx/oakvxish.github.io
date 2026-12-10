import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
const root='./facility/assets/photographic/';
async function manifest(name){const r=await fetch(root+name+'/manifest.json');if(!r.ok)throw Error('Asset not yet installed');return r.json();}
export async function loadPhotographicGround(model,{lite=false}={}){
 const texLoader=new T.TextureLoader();
 try{
   const data=await manifest('asphalt');const paths=Object.keys(data.files);
   const texture=kind=>texLoader.loadAsync(root+'asphalt/'+paths.find(p=>p.startsWith(kind+'.')));
   const [diff,nor,rough]=await Promise.all((lite?['diff']:['diff','nor_gl','rough']).map(texture));
   diff.colorSpace=T.SRGBColorSpace;
   for(const t of [diff,nor,rough].filter(Boolean)){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}
   model.traverse(o=>{if(!o.isMesh||o.material.name!=='Wet pavement')return;const m=o.material;m.map=diff;m.normalMap=nor||null;m.normalScale.set(.8,.8);m.roughnessMap=rough||null;m.bumpMap=null;m.roughness=.66;m.metalness=.02;m.needsUpdate=true;});
 }catch(e){console.warn('Optional ground texture unavailable',e.message);}
}
export async function loadPhotographicSky(renderer,scene,atmosphere){
 try{
   await manifest('sky');
   const hdr=await new RGBELoader().loadAsync(root+'sky/sky.hdr');
   hdr.mapping=T.EquirectangularReflectionMapping;
   const data=hdr.image.data;let sum=0,n=0;
   for(let i=0;i<data.length;i+=4*31){const v=T.DataUtils.fromHalfFloat(data[i])*.2126+T.DataUtils.fromHalfFloat(data[i+1])*.7152+T.DataUtils.fromHalfFloat(data[i+2])*.0722;if(Number.isFinite(v)&&v>0){sum+=Math.log(Math.max(.00001,v));n++;}}
   const exposure=.18/Math.max(.00001,Math.exp(sum/Math.max(1,n)));
   const generator=new T.PMREMGenerator(renderer),pmrem=generator.fromEquirectangular(hdr);generator.dispose();
   scene.environment=pmrem.texture;scene.environmentIntensity=T.MathUtils.clamp(exposure*.45,.025,.75);
   atmosphere.setSky(hdr,exposure);
   return {hdr,pmrem};
 }catch(e){console.warn('Photographic HDR sky not available',e.message);return null;}
}
