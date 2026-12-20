import { T, scene, u, random, lightProfile } from './engine.js'

// Two world-space volumes. Wrap each coordinate separately only at the outer
// edge of its volume so a passing car moves through the rain.
const vertexShader = `
attribute vec4 seed;
uniform float time,rain,night;
uniform vec4 headlight,busSpace;
uniform vec3 cameraVelocity;
uniform sampler2D streetLight;
uniform vec4 streetFrame;
varying vec2 st;
varying vec3 light;
varying float visibility;
void main(){
 float farField=step(.42,seed.w);
 float side=mix(19.,59.,farField);
 float height=mix(17.,39.,farField);
 float phase=seed.y*6.283;
 float speed=6.2+seed.z*4.7;
 vec2 wind=vec2(1.27,.46)+vec2(.52,-.36)*cos(time*.78)+vec2(.22,.07)*sin(time*2.+phase);
 vec2 drift=vec2(1.27,.46)*time+vec2(.52,-.36)*sin(time*.78)/.78-vec2(.11,.035)*cos(time*2.+phase);
 vec2 delta=mod(seed.xy*side+drift-cameraPosition.xz+side*.5,side)-side*.5;
 vec2 ground=cameraPosition.xz+delta;
 // At the lookout, move the volume's bounds with the camera, keeping
 // individual drops in world space as we ascend through them.
 float floorY=max(0.,cameraPosition.y-height*.59);
 float y=floorY+mod(fract(seed.w*13.31)*height-time*speed-floorY,height);
 float k=fract(seed.x*78.);
 float fade=(1.-smoothstep(.38,.5,max(abs(delta.x),abs(delta.y))/side))*(1.-smoothstep(.78,1.,(y-floorY)/height));
 if(floorY>0.)fade*=smoothstep(.0,.12,(y-floorY)/height);
 if(max(abs(ground.x),abs(ground.y))<3.57-y*.025 && y<64.)fade=0.;
 float size=.0021+pow(k,3.)*.0085;
 float width=size;
 vec3 p=vec3(ground.x,y,ground.y);
 // The shutter records the drop's motion relative to the driver's eyes.
 vec3 velocity=vec3(wind.x,-speed,wind.y)-cameraVelocity*.68;
 vec3 end=p-velocity*(.008+.015*k+.004*seed.x);
 vec3 v=(viewMatrix*vec4(p,1.)).xyz;
 vec3 tail=(viewMatrix*vec4(end,1.)).xyz;
 vec2 tang=normalize(v.xy*tail.z-tail.xy*v.z+vec2(.000001));
 vec2 edge=vec2(tang.y,-tang.x);
 float d=length(v);
 float inside=step(cameraPosition.y,1.57);
 fade*=smoothstep(.39+inside,.99+inside,d);
 if(abs(ground.x+.026*ground.y)<3.53&&abs(abs(ground.y)-202.)<39.&&y<3.8)fade=0.;
 if(ground.x< -397.4&&ground.x> -406.65&&ground.y>12.3&&ground.y<32.&&y<4.1)fade=0.;
 vec2 fromBus=ground-busSpace.xy;
 if(dot(busSpace.zw,busSpace.zw)>.5&&y<3.3&&abs(dot(fromBus,busSpace.zw))<6.02&&abs(dot(fromBus,busSpace.wz*vec2(1.,-1.)))<1.38)fade=0.;
 vec2 rel=ground-headlight.xy;
 float along=dot(rel,headlight.zw);
 float lit=step(1.,along)*(1.-smoothstep(1.,2.2+.27*along,abs(dot(rel,headlight.wz*vec2(1.,-1.)))))*(1.-smoothstep(8.,23.,along))*(1.-smoothstep(.3,2.,y));
 float glint=pow(max(0.,sin(time*6.+phase*15.)),8.);
 vec4 urban=texture2D(streetLight,(ground-streetFrame.xy)/streetFrame.zw+.5);
 float lamps=(urban.r+urban.a*.82)*(1.-smoothstep(5.,11.,y))*night;
 light=mix(vec3(.768,.833,.91),vec3(.55,.655,.81),night)
       +night*lit*vec3(.72,.55,.26)+lamps*vec3(.53,.34,.087);
 float weight=rain*(.092+.164*k+.118*glint+night*lit*.38+lamps*.14);
 float opacity=weight*fade*(1.-.6*smoothstep(8.,32.,d));
 width=max(width,.00163*d);
 visibility=opacity*min(1.,.39+size/width);
 st=position.xy;
 vec3 view=mix(v,tail,st.y);
 view.xy+=edge*st.x*width;
 gl_Position=projectionMatrix*vec4(view,1.);
}`
const fragmentShader = `
varying vec2 st;varying vec3 light;varying float visibility;
void main(){
 float profile=(1.-smoothstep(.0,1.,abs(st.x)))*smoothstep(0.,.16,st.y)*(1.-smoothstep(.24,1.,st.y));
 gl_FragColor=vec4(light,profile*visibility);
}`
export function precipitation() {
  const count = 14800,
    seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = random()
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 3, 0])
  g.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  g.instanceCount = lightProfile ? 9400 : count
  const drops = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { ...u, cameraVelocity: { value: new T.Vector3() } },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
    }),
  )
  drops.layers.set(2)
  drops.frustumCulled = false
  drops.renderOrder = 3
  scene.add(drops)
  return drops
}

// Coordinates on the inclined windscreen are metres from the wiper pivots.
// Invert their sinusoidal motion for the last crossing on both strokes.
export function windshield(dash) {
  const g = new T.PlaneGeometry(1.75, 0.83)
  const m = new T.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 glass;void main(){glass=position.xy+vec2(0.,.415);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 glass;uniform float rain,time,night;
 float hash(vec2 q){return fract(43.451*fract(19.219*dot(q,vec2(.314,.718)))+5.34*sin(q.x*53.+q.y*7.));}
 float wiped(vec2 p){
   float r=length(p);
   float a=(atan(p.y,p.x)-.021-.017/max(r,.16))/1.32;
   if(a<=0.||a>=1.||r>.713||r<.15)return 1.;
   float t=acos(1.-2.*a);
   float dt=min(mod(time*4.74-t,6.283185),mod(time*4.74+t,6.283185))/4.74;
   return .04+.86*smoothstep(.04,1.16,dt);
 }
 vec2 beads(vec2 p,float damp,float rate){
   vec2 id=floor(p);
   float h=hash(id);
   float age=fract(time*rate+h*29.);
   vec2 q=fract(p)-vec2(.28+.44*h,.74-.35*hash(id.yx)-.27*pow(age,4.));
   q.y*=.92-.47*pow(age,4.);
   float size=(.043+.159*hash(id+3.))*smoothstep(0.,.16,age)*(1.-smoothstep(.8,1.,age))*damp;
   float l=length(q)/max(.0001,size);
   float wet=1.-smoothstep(.72,1.,l);
   float shine=exp(-45.*dot(q/max(size,.0001)+vec2(.24,.37),q/max(size,.0001)+vec2(.24,.37)));
   return vec2(wet,wet*(shine+.51*smoothstep(.34,.84,l)*step(q.y,0.)));
 }
 void main(){
   if(abs(glass.x)>.849-.239*glass.y)discard;
   float damp=min(wiped(glass-vec2(.06,0.)),wiped(glass+vec2(.696,0.)));
   float a=rain*damp;
   vec2 water=beads(glass*40.,a,.48)+beads(glass*87.+4.,a,.73)*.57;
   vec3 c=mix(vec3(.035,.064,.108),vec3(1.),clamp(water.y*2.,0.,1.));
   gl_FragColor=vec4(c,min(.82,water.x*.37+water.y*.63)*rain);
 }`,
  })
  const screen = new T.Mesh(g, m)
  screen.rotation.x = -0.704
  screen.position.set(0, 0.889 + 0.415 * Math.cos(0.704), 1.045 - 0.415 * Math.sin(0.704))
  screen.layers.set(2)
  screen.renderOrder = 4
  dash.add(screen)
  return screen
}
