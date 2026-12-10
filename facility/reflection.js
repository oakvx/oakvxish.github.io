import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
export function createWetReflection(scene){
 const shader={
  uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uTime:{value:0}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 vReflection;varying vec3 vWorld;void main(){vReflection=textureMatrix*vec4(position,1.);vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;varying vec4 vReflection;varying vec3 vWorld;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  void main(){vec2 p=vWorld.xz;float wet=noise(p*.23)*.58+noise(p*.74)*.27+noise(p*2.7)*.15;float mask=smoothstep(.43,.64,wet);if(mask<.025)discard;
  vec2 uv=vReflection.xy/vReflection.w;vec2 ripple=vec2(sin(p.x*3.1+p.y*5.2+uTime*2.),sin(p.y*8.2-uTime*2.3+p.x*4.))*.0018;uv+=ripple;
  vec3 c=texture2D(tDiffuse,uv).rgb*.4;vec2 b=vec2(.004,.006);
  c+=(texture2D(tDiffuse,uv+b).rgb+texture2D(tDiffuse,uv-b).rgb+texture2D(tDiffuse,uv+vec2(b.x,-b.y)).rgb+texture2D(tDiffuse,uv+vec2(-b.x,b.y)).rgb)*.15;
  float angle=abs(normalize(cameraPosition-vWorld).y);float fresnel=.14+.72*pow(1.-angle,3.);gl_FragColor=vec4(c*.82,mask*fresnel);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 };
 const mirror=new Reflector(new T.PlaneGeometry(90,68),{textureWidth:512,textureHeight:512,clipBias:.003,shader,multisample:0});
 mirror.rotation.x=-Math.PI/2;mirror.position.set(0,.115,-203);mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=1;scene.add(mirror);
 return {tick(t){mirror.material.uniforms.uTime.value=t},disable(){mirror.visible=false},dispose(){mirror.dispose();mirror.geometry.dispose();scene.remove(mirror)}};
}