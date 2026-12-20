import { textureFiles } from './recursos.js'
import { joints } from './personas.js'
import * as T from 'three'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)),
  mix = (a, b, k) => a + (b - a) * k
let seed = 1936
export const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  pick = (a) => a[Math.floor(random() * a.length)]
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(66, 1, 0.165, 1500)
// Optional low-memory profile for shared GPUs and multiple local windows.
export const lightProfile =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('liviano')
export const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#view'),
  antialias: !lightProfile,
  powerPreference: 'high-performance',
})
renderer.autoClear = true
export const textures = {},
  mats = {},
  groups = []
const loader = new T.TextureLoader()
export async function assets() {
  const loaderText = document.querySelector('#progress')
  const total = Object.keys(textureFiles).length
  let loaded = 0
  await Promise.all(
    Object.entries(textureFiles).map(async ([k, v]) => {
      let t = await loader.loadAsync(window.cityFiles?.[v] || './' + v)
      if (lightProfile) {
        const w = t.image.width,
          h = t.image.height
        const factor = Math.min(1, (k === 'day' || k === 'sunset' ? 1536 : 896) / Math.max(w, h))
        if (factor < 1) {
          const reduced = document.createElement('canvas')
          reduced.width = Math.round(w * factor)
          reduced.height = Math.round(h * factor)
          const ctx = reduced.getContext('2d', { willReadFrequently: true })
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(t.image, 0, 0, reduced.width, reduced.height)
          t.image = reduced
          t.needsUpdate = true
        }
      }
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = k === 'road' || k === 'stone' ? 4 : 2
      textures[k] = t
      loaded++
      if (loaderText)
        loaderText.textContent =
          loaded === total
            ? 'Armando la ciudad…'
            : `Preparando Buenos Aires · ${Math.round((100 * loaded) / total)}%`
    }),
  )
}
export function canvasTex(w, h, draw) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.anisotropy = 4
  return t
}
const lightCam = new T.OrthographicCamera(-150, 150, 150, -150, 1, 650),
  mirror = new T.PerspectiveCamera()
const shadowSize = lightProfile ? 1024 : 2048
const depth = new T.WebGLRenderTarget(shadowSize, shadowSize)
depth.depthTexture = new T.DepthTexture(shadowSize, shadowSize, T.UnsignedIntType)
depth.depthTexture.compareFunction = T.LessEqualCompare
depth.depthTexture.magFilter = depth.depthTexture.minFilter = T.LinearFilter
const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
const water = new T.WebGLRenderTarget(lightProfile ? 480 : 768, lightProfile ? 270 : 432)
const mirrors = [
  ['rear', 384, 112, 0],
  ['rearLeft', 208, 114, 1],
  ['rearRight', 208, 114, -1],
].map(([key, w, h, s]) => {
  const target = new T.WebGLRenderTarget(w, h)
  textures[key] = target.texture
  const eye = new T.PerspectiveCamera(s ? 35 : 29, w / h, 0.18, 310)
  eye.layers.enable(1)
  eye.layers.enable(2)
  return { target, eye, s }
})
let lastRear = -20,
  index = 0
// The first wet frame used to compile all the reflected material variants
// while the player was moving. Pre-link one representative of each world
// material during loading. No geometry or textures are duplicated.
export async function prepareWeather() {
  const pass = new T.Group()
  const seen = new Set()
  scene.traverse(obj => {
    const mat=obj.material
    if(!mat?.isShaderMaterial || seen.has(mat) || (obj.layers.mask&3)===0) return
    seen.add(mat)
    pass.children.push(obj)
  })
  try {
    renderer.setRenderTarget(water)
    await renderer.compileAsync(pass,camera,scene)
  } finally {
    renderer.setRenderTarget(null)
    pass.children.length=0
  }
  await renderer.compileAsync(scene,camera)
}
export function rearView(dash, p, economy = false) {
  const delta = u.time.value - lastRear
  const first = delta < 0 || delta > 0.48
  if (delta >= 0 && delta < (economy ? 0.081 : Math.abs(p.speed) < 0.02 ? 0.059 : 0.033)) return
  lastRear = u.time.value
  dash.visible = false
  for (let j = 0; j < (first && !economy ? 3 : 1); j++) {
    const { target, eye, s } = mirrors[index++ % 3]
    const x = 0.962 * s,
      z = s ? 0.64 : -1.76
    eye.position.set(
      p.x + x * Math.cos(p.a) + z * Math.sin(p.a),
      dash.position.y + (s ? 1.05 : 1.296),
      p.z - x * Math.sin(p.a) + z * Math.cos(p.a),
    )
    eye.rotation.set(s ? -0.109 : -0.042, p.a - s * 0.328, 0, 'YXZ')
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
  }
  renderer.setRenderTarget(null)
  dash.visible = true
}
const uni = (v) => ({ value: v })
export const u = {
  sun: uni(new T.Vector3()),
  day: uni(0.9),
  gold: uni(0),
  rain: uni(0),
  night: uni(0),
  time: uni(0),
  broadcast: uni(0),
  haze: uni(new T.Vector3()),
  lightVP: uni(new T.Matrix4()),
  shadow: uni(depth.depthTexture),
  sunlightDepth: uni(depth.depthTexture),
  reflection: uni(water.texture),
  reflectVP: uni(new T.Matrix4()),
  clouds: uni(0),
  outbreak: uni(0),
  normalTex: uni(null),
  streetLight: uni(null),
  streetFrame: uni(new T.Vector4(0, 680, 3328, 4704)),
  busSpace: uni(new T.Vector4()),
  headlight: uni(new T.Vector4()),
  siren: uni(new T.Vector4()),
  pulsoLuz: uni(new T.Vector4()),
  pulsoTinte: uni(new T.Vector3()),
  cycle: uni(0),
}
const header = `
uniform vec3 sun,haze;
uniform float day,gold,rain,night,time,cycle,clouds,outbreak;
`
export function sky() {
  u.normalTex.value = textures.normal
  const m = new T.ShaderMaterial({
    uniforms: { ...u, skyDay: uni(textures.day), skyGold: uni(textures.sunset) },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:
      header +
      `
 varying vec3 dir;uniform sampler2D skyDay,skyGold;
 void main(){
 vec3 d=normalize(dir); float s=clamp(dot(d,sun),0.,1.);
 vec2 uv=vec2(.59+atan(d.z*sun.x-d.x*sun.z,d.x*sun.x+d.z*sun.z)/6.283185,.50+asin(clamp(d.y,-1.,1.))/.31415927e1);
 // The azimuth wraps by one whole turn. Avoid the spurious jump in the
 // implicit LOD at atan's cut by differentiating the continuous coordinates.
 vec2 gx=dFdx(uv),gy=dFdy(uv);
 gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5);
 vec3 a=textureGrad(skyDay,uv,gx,gy).rgb*vec3(1.03,1.14,1.17);
 vec3 b=textureGrad(skyGold,uv,gx,gy).rgb*vec3(1.13,.92,.86);
 b+=vec3(.42,.17,.038)*pow(s,5.)+vec3(.15,.05,.02)*(1.-smoothstep(0.,.45,d.y));
 vec3 c=mix(a,b,gold);
 c=mix(c,vec3(.53,.58,.65)*(.5+c.r*.65),max(rain,clouds*.92));
 // Faint warm city glow under the clouds, fading into a cool zenith.
 float horizon=exp(-4.6*max(0.,d.y));
 vec3 skyline=vec3(.015,.03,.072)+a*vec3(.081,.087,.113)
   +horizon*vec3(.17,.083,.03)*(.37+.80*a.r);
 c=mix(c,skyline,night);
 c+=vec3(.13,.047,.009)*gold*horizon*pow(s,2.)*(1.-rain);
 if(rain>.001){
   vec2 skyUv=uv+vec2(-.095-time*.0016,.022);
   vec3 storm=textureGrad(skyDay,skyUv,gx,gy).rgb;
   float billow=.51*storm.r+.49*a.r;
   c=mix(c,mix(vec3(.255,.29,.345),vec3(.681,.726,.767),smoothstep(.33,.98,billow))*(.13+.87*day),rain*.78);
   c+=vec3(.091,.052,.031)*rain*night*horizon*(.43+billow);
 }
 c=mix(haze,c,smoothstep(-.035,.22,d.y));
 c+=vec3(1.,.77,.46)*(pow(s,100.)*.62+smoothstep(.99988,.99996,s)*1.5)*(1.-night)*(1.-max(rain,clouds));
 if(outbreak>0.){
    float eclipse=distance(d,normalize(vec3(-.245,.205,1.)));
    float light=exp(-4.0*eclipse);
    vec3 smoke=mix(vec3(.23,.093,.115),vec3(.071,.091,.124),smoothstep(.0,.66,d.y));
    smoke+=vec3(1.,.39,.133)*light*(.37+.47*b.r);
    smoke+=vec3(.52,.29,.156)*(1.-smoothstep(.071,.074,eclipse))*(1.-rain*.82);
    smoke+=clamp(b.r-.56,0.,1.)*vec3(.45,.21,.1);
    c=mix(c,smoke,outbreak*.81);
 }
 gl_FragColor=vec4(c,1.);}`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(5, 36, 20), m)
  sky.frustumCulled = false
  sky.renderOrder = 500
  sky.layers.set(1)
  scene.add(sky)
  camera.layers.enable(1)
}
const vs = `
uniform float time;
attribute vec4 tint;
#ifdef PERSON
varying vec3 garment;
${joints}
#endif
varying vec3 P,N;varying vec2 U;varying vec4 C;
void main(){
 vec4 local=vec4(position,1.);
 vec3 norm=normal;
 #ifdef USE_INSTANCING
 #ifdef PERSON
 garment=position;
 poseBody(local,norm,tint.w);
 #endif
 local=instanceMatrix*local;norm=mat3(instanceMatrix)*norm;
 #endif
 vec4 wp=modelMatrix*local;P=wp.xyz;N=normalize(mat3(modelMatrix)*norm);
 U=uv;C=tint;
 #if defined(GRASS) && defined(USE_INSTANCING)
 float sway=sin(P.x*1.9+P.z*.72-time*2.4)+.4*sin(P.z*1.1-time*3.84);
 float detail=1.-smoothstep(8.,23.,distance(cameraPosition,wp.xyz));
 wp.x+=uv.y*sway*.011;
 wp.y=mix(.009,wp.y,detail);
 U=instanceMatrix[3].xz/6.;
 C.rgb*=.78+.55*uv.y;
 #endif
 #ifdef TREE
 float gust=sin(time*1.31+P.z*.18)+.42*sin(time*2.44+P.x*.42);
 wp.x+=.047*uv.y*uv.y*gust;
 #endif
 #ifdef USE_INSTANCING_COLOR
 if(tint.w>=6.99)C.rgb*=instanceColor;
 #endif
 gl_Position=projectionMatrix*viewMatrix*wp;
}`
const fs =
  header +
  `
varying vec3 P,N;varying vec2 U;varying vec4 C;
#ifdef PERSON
 varying vec3 garment;
 #endif
 uniform vec4 headlight;
 uniform vec4 siren, pulsoLuz;
 uniform vec3 pulsoTinte;
 uniform sampler2D streetEnv,wardrobe,portraits,plates,marcas;
uniform mat4 lightVP,reflectVP;uniform sampler2D tex,reflection,normalTex,streetLight;
uniform vec4 streetFrame;
uniform highp sampler2DShadow sunlightDepth;
 #ifdef ADS
 uniform float broadcast;
 #endif
float hash(vec2 p){return fract(sin(dot(p,vec2(41.23,289.1)))*4326.32);}
#ifdef PIZZA
float noiseFire(vec2 v){
 vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
vec3 oven(vec3 original,vec2 uv){
 // Source coordinates in the two tiled oven walls. Keep the dark logs in front of the fire.
 vec2 q=(uv-vec2(.435,.113))*vec2(8.35,8.7);
 float t=time+(P.z<25.?33.:0.);
 float light=.53+.18*sin(7.1*t)+.09*sin(15.9*t)+.17*sin(3.17*t+.4)+.07*sin(28.*t);
 vec3 warm=vec3(1.,.46,.098);
 vec2 dd=q-vec2(.23,.4);
 vec3 base=original+warm*(light-.37)*.39*exp(-.94*dot(dd,dd));
 if(q.x<-.1||q.x>1.04||q.y<-.1||q.y>1.1)return base;
 float arch=1.-smoothstep(.47,.51,length(vec2(q.x-.5,max(0.,q.y-.18)*.61)));
 float mouth=arch*smoothstep(-.065,.04,q.y);
 vec2 stream=q*vec2(6.,3.3)-vec2(0.,3.45*t);
 float swirl=noiseFire(stream+.38*sin(stream.yx))-.5;
 float n=noiseFire(stream*2.3+swirl*2.6)*.65+noiseFire(stream*5.3)*.35;
 float x=q.x+.14*swirl+.14*sin(q.y*7.-t*5.1)*q.y-.086*q.y;
 float f=0.;
 for(int i=0;i<6;i++){
  float k=float(i);
  float h=.73+.21*sin(5.4*t+2.3*k)+.18*cos(8.3*t-2.7*k)-.058*k+.15*light;
  float reach=q.y/max(.13,h);
  float w=abs(x-.036-k*.085+.039*sin(4.*k+q.y*15.-t*4.));
  f=max(f,1.-reach*.72-w*6.8+(n-.47)*.61);
 }
 float hot=smoothstep(.25,.78,original.g)*step(.62,original.r);
 float wood=1.-smoothstep(.16,.52,original.r+.39*original.g);
 vec3 coal=mix(original,vec3(.39,.085,.008),hot);
 coal+=warm*(.24+.66*n+.49*light)*exp(-22.*abs(q.y-.046))*smoothstep(.13,.58,original.r);
 vec3 flame=vec3(1.3,.23,.012)*smoothstep(.16,.34,f)+vec3(.35,.66,.036)*smoothstep(.32,.61,f)+vec3(.0,.38,.93)*smoothstep(.54,.85,f);
 vec3 fire=coal+(1.-wood)*flame;
 for(int i=0;i<6;i++){
  float k=float(i),seed=hash(vec2(k,14.3));
  float a=fract(t*(.46+.62*seed)+k*.17);
  vec2 spark=vec2(.08+.55*hash(vec2(k,floor(t*(.46+.62*seed)+k*.17)))+.066*sin(a*5.+k),a*.88);
  fire+=vec3(1.7,.72,.11)*(1.-a)*exp(-length((q-spark)*vec2(147.,56.)));
 }
 return mix(base,fire,mouth);
}
#endif
float sunlit(vec3 n){
 // Bias the receiver along its normal. A fixed depth bias leaves stripes
 // on the monument at grazing angles, especially in the smaller shadow map.
 const float pixel=1./${shadowSize}.;
 vec3 offset=n*(300.*pixel*1.73*(1.-abs(dot(sun,n))));
 vec3 q=(lightVP*vec4(P+offset,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.499 || day<.001)return .8;
 q.z-=.00009;
 float v=texture(sunlightDepth,q);
 // Use bilinear hardware comparisons. Four rotated taps soften silhouettes
 // while the centre retains contact detail.
 #ifndef LIGHT_PROFILE
 vec2 tap=vec2(.93,.41)*pixel;
 vec3 t=vec3(tap,0.),p=vec3(-tap.y,tap.x,0.);
 v=(2.*v+texture(sunlightDepth,q+t)+texture(sunlightDepth,q-t)
  +texture(sunlightDepth,q+p)+texture(sunlightDepth,q-p))/6.;
 #endif
 return mix(v,.8,smoothstep(.438,.499,edge));
}
void main(){
 vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=max(.001,dist);
 vec2 uv=U;float fx=C.a;
 #if defined(VIDRIERAS) || defined(FACADE) || defined(FRENTES) || defined(RELIEF) || defined(SOLID)
 if(P.x>-406.38&&P.x<-397.63&&P.z>12.54&&P.z<31.6&&P.y<3.91)discard;
 #endif
 #ifdef TREE
 if(abs(dot(n,V))<.22)discard;
 #endif
 #if defined(FACADE) || defined(FRENTES)
 vec2 st=fract(uv);
 vec2 which=vec2(mod(fx,2.),floor(fx*.5));
 uv=(mix(vec2(.004),vec2(.996),st)+vec2(which.x,1.-which.y))*.5;
 #endif
 vec4 al=vec4(C.rgb,1.);
 #ifdef TEXTURE
 #ifdef SALON
 if(fx==1.)al*=texture2D(tex,uv);
 #elif defined(ADS)
 if(broadcast>.5)al*=texture2D(tex,uv);
 else {
   // Keep lettering in the atlas, animate the light and rotate tiles on
   // the GPU instead of rasterizing and uploading 9 MiB every 210 ms.
   vec2 grid=vec2(2.,4.);
   vec2 p=vec2(uv.x,1.-uv.y)*grid;
   vec2 base=floor(p);
   float screen=base.x+2.*base.y;
   float tile=mod(screen+floor(time/7.),8.);
   vec2 st=p-base;
   vec2 xy=st*vec2(768.,384.);
   st.y-=sin(time*1.6)*.015625*smoothstep(.08,.21,st.y)*(1.-smoothstep(.66,.745,st.y));
   vec2 texel=(vec2(mod(tile,2.),floor(tile*.5))+st)/grid;
   al*=texture2D(tex,vec2(texel.x,1.-texel.y));
   float x=384.+sin(time+screen)*300.;
   float r=clamp((length(xy-vec2(x,160.))-10.)/450.,0.,1.);
   float ring=abs(length(xy-vec2(x,384.))-300.);
   float width=max(fwidth(ring),1.);
   vec3 light=al.rgb*(1.-mix(.27,.145,r))+.27*(1.-r);
   light=mix(light,vec3(1.),.22*(1.-smoothstep(19.-width,19.+width,ring)));
   float letter=tile==1.?1.-smoothstep(.25,.65,al.g):smoothstep(.76,.97,min(al.r,min(al.g,al.b)));
   al.rgb=mix(light,al.rgb,letter);
 }
 #elif defined(COLECTIVO)
 vec3 livery=texture2D(tex,uv).rgb;
 float red=smoothstep(.09,.32,livery.r-max(livery.g,livery.b));
 al.rgb=mix(livery,C.rgb*(.41+.73*livery.r),red*fx);
 if(fx>.5&&uv.y>.218&&uv.y<.283&&abs(uv.x-.50)<.23)al.rgb=vec3(.84,.84,.83);
 #elif defined(PERSON)
 if(uv.x< -2.5){
    float streaks=sin(garment.x*523.+garment.y*278.+sin(garment.z*90.)*1.76);
    float grain=hash(floor(garment.xy*448.+garment.zz*320.));
    al.rgb*=.66+.38*smoothstep(1.6,1.76,garment.y)+.082*streaks+.19*(grain-.5);
 }
 else if(uv.x< -1.5){
    // Printed cotton. Local coordinates keep the print attached to both sleeves.
    vec2 q=vec2(garment.x+garment.z*.46,garment.y)*16.;
    float trim=abs(fract(q.y)-.5);
    float diamond=abs(fract(q.x)-.5)+trim;
    float printInk=max(smoothstep(.38,.42,trim),1.-smoothstep(.055,.10,abs(diamond-.27)));
    float collar=smoothstep(1.332,1.348,garment.y-.96*abs(garment.x));
    al.rgb=mix(al.rgb,vec3(.96,.942,.91),max(collar,printInk*.84));
 }
 else if(uv.x>3.5){
    vec3 cloth=texture2D(portraits,uv-vec2(4.,0.)).rgb;
    al.rgb=mix(al.rgb,cloth*1.14,fx>30.?.988:.83);
    if(fx>31.5&&garment.z<.053){
      bool julio=uv.x<4.5;
      float back=1.-smoothstep(-.036,.036,garment.z);
      float neck=1.-smoothstep(1.432,1.577,garment.y);
      float curve=abs(garment.x)*.62+garment.z*.1;
      float h=garment.y+.008*sin(curve*78.+1.)+.004*sin(curve*131.);
      float fringe=smoothstep(1.536+curve*.85,1.558+curve*.85,h);
      vec2 polar=vec2(garment.x*2.7+garment.z,garment.y*3.45);
      vec2 hairTex=vec2(.739,.951)+vec2(.023,.009)*sin(polar*vec2(3.,5.));
      vec3 hair=min(vec3(.31,.274,.27),texture2D(portraits,hairTex).rgb);
      vec2 scalpTex=vec2(julio?.258:.751,.668)+.012*sin(polar*vec2(3.,7.));
      vec3 skin=texture2D(portraits,scalpTex).rgb*mix(1.28,1.,neck);
      if(julio){
        skin=mix(skin,texture2D(portraits,vec2(.25,.948)+.016*sin(polar*4.)).rgb*1.06,smoothstep(1.542,1.736,h));
        hair=mix(hair,vec3(.661,.542,.479),.55);
        fringe*=.73*(1.-smoothstep(1.638,1.71,h));
      }
      float grain=hash(floor(garment.xy*439.+garment.zz*408.))-.5;
      al.rgb=mix(al.rgb,mix(skin,hair,fringe)+grain*.038,back);
    }
    if(fx>31.5&&garment.y<1.555){
      float neck=1.-smoothstep(1.493,1.555,garment.y);
      float shadow=1.-smoothstep(.115,.35,cloth.r);
      al.rgb=mix(al.rgb,vec3(.663,.428,.347),shadow*neck);
      al.rgb*=1.-.135*neck;
    }
 }
 else if(fx>30.)al.rgb=mix(al.rgb,texture2D(tex,uv).rgb, .94);
 else if(uv.x>1.5){
  vec3 cloth=texture2D(wardrobe,uv-vec2(2.,0.)).rgb;
  al.rgb=mix(al.rgb,cloth*1.17,.82);
 }
 #elif defined(BUMPER) || defined(FOCUS) || defined(FLOTA)
 #ifdef FOCUS
 if(fx>23.5&&fx<25.5){
   vec3 part=texture2D(tex,uv).rgb;
   if(fx>24.5){
    vec3 R=reflect(-V,n);
    float glare=pow(max(0.,dot(R,sun)),33.)*day;
    float lamp=smoothstep(.31,.88,part.g)*night;
    part=part*(.84+.17*day)+vec3(.99,.951,.828)*(.71*lamp+glare)+vec3(.053,.074,.092)*smoothstep(.02,.46,R.y);
   }else part*=.53+.53*day;
   gl_FragColor=vec4(mix(part,haze,smoothstep(44.,230.,dist)),1.);return;
 }
 #endif
 if(fx>26.){
   vec3 decal=fx<27.5?texture2D(marcas,vec2(uv.x,1.-(floor(uv.y)+1.-fract(uv.y))/7.)).rgb:
    texture2D(plates,vec2(uv.x,(mod(floor(C.r*59.)+(6.-floor(uv.y))*5.,16.)+fract(uv.y))/16.)).rgb;
   #ifndef FLOTA
   if(fx>27.5){
     vec2 p=fract(uv);
     vec2 start=uv.y<1.?vec2(.175,.755):uv.y<2.?vec2(.18,.045):vec2(.19,.52);
     vec2 size=uv.y<1.?vec2(.15,.095):uv.y<2.?vec2(.14,.10):vec2(.114,.11);
     decal=texture2D(tex,start+p*size).rgb;
   }
   #endif
   gl_FragColor=vec4(decal*(.59+.43*day),1.);return;
 }
 if(!gl_FrontFacing){gl_FragColor=vec4(.081,.086,.092,1.);return;}
 vec3 paint=texture2D(tex,uv).rgb;
 float mask=smoothstep(.4,.77,paint.g)*(1.-smoothstep(.06,.21,abs(paint.b-paint.r)));
 float edge=abs(fract(uv.x*2.)-.5);
 #ifdef FLOTA
 float row=floor(uv.y*3.),h=fract(uv.y*3.);
 float plateH=fx>8.5?(row<1.?.265:row<2.?.4:.29):(row<1.?.7:row<2.?.66:.215);
 float plate=(1.-smoothstep(.14,.179,edge))*(1.-smoothstep(.08,.12,abs(h-plateH)));
 float lamp=step(8.5,fx);
 if(row<1.) lamp*=1.-smoothstep(.099,.127,length(vec2(edge-.376,(h-.758)*.677)));
 else if(row<2.)lamp*=smoothstep(.21,.31,edge)*smoothstep(.64,.75,h)*(1.-smoothstep(.84,.91,h));
 else lamp*=smoothstep(.23,.34,edge)*smoothstep(.5,.7,h)*(1.-smoothstep(.87,.98,h));
 #else
 #ifdef FOCUS
 uv.y*=.5;
 #endif
 float lamp=step(8.5,fx)*smoothstep(.27,.345,edge)*smoothstep(.51,.65,fract(uv.y*2.))*(1.-smoothstep(.75,.9,fract(uv.y*2.)));
 float plate=1.-smoothstep(.083,.108,abs(fract(uv.x*2.)-.5)*.5);
 #ifdef FOCUS
 plate*=1.-smoothstep(.08,.105,abs(fract(uv.y*2.)-(fx>8.5?.32:.62)));
 #else
 plate*=1.-smoothstep(.087,.105,abs(fract(uv.y*2.)-(fx>8.5?.35:uv.y>.5?.62:.16)));
 #endif
 #endif
 al.rgb=paint*mix(vec3(1.),C.rgb,mask*(1.-lamp)*(1.-plate));
 #ifdef FLOTA
 // Separate registrations per model and finish on both bumpers.
 vec2 ctr=vec2(fx>8.5?(row<1.?.495:.51):(row<1.?.515:row<2.?.529:.516),plateH);
 vec2 pUV=(vec2(fract(uv.x*2.),h)-ctr)/vec2(.349,.217)+.5;
 if(all(greaterThanEqual(pUV,vec2(0)))&&all(lessThanEqual(pUV,vec2(1)))){
  float key=mod(floor(C.r*59.)+row*5.,16.);
  al.rgb=texture2D(plates,vec2(pUV.x,(key+pUV.y)/16.)).rgb;
 }
 #endif
 #else
 al*=texture2D(tex,uv);
 #endif
 #ifndef SHADE
 if(al.a<.38)discard;
 #else
 gl_FragColor=vec4(.04,.03,.03,al.a);return;
 #endif
 #endif
 bool innerDeck=false;
 #ifdef PLASTER
 innerDeck=P.y>59.8 && max(abs(P.x),abs(P.z))<1.92 && dot(n,V)<0.;
 #endif
 if(dot(n,V)<0.)n=-n; float lit=innerDeck?0.:sunlit(n);
 #ifdef PLASTER
 al.rgb=mix(al.rgb,vec3(.94,.93,.888),.71);
 #endif
 float direct=max(0.,dot(n,sun));
 float overcast=max(rain,clouds);
 vec3 ambient=mix(vec3(.681,.731,.793),vec3(.245,.293,.414),night);
 vec3 sunlight=mix(vec3(.59,.56,.49),vec3(.98,.562,.292),gold);
 // Cool skylight on upward faces and warm bounce under ledges/vehicles.
 float skyFill=.5+.5*n.y;
 vec3 bounce=mix(vec3(.62,.53,.485),vec3(.14,.123,.143),night);
 vec3 light=mix(bounce,ambient,skyFill*.84+.16)
   +sunlight*lit*direct*day*(1.-overcast*.91);
 #if defined(ROAD) || defined(STONE) || defined(MARK) || defined(GRASS) || defined(MOBILE) || defined(PERSON) || defined(TREE)
 vec2 cityUV=(P.xz-streetFrame.xy)/streetFrame.zw+.5;
 vec4 street=texture2D(streetLight,cityUV);
 float lamps=min(1.,night+gold*.19+overcast*.2);
 vec3 spill=(street.r*vec3(.65,.49,.29)+street.a*vec3(.72,.405,.167))*lamps;
 light+=spill*(.68+.32*n.y)*(1.-smoothstep(1.9,7.,P.y));
 #endif
 vec3 col=al.rgb*light;
 #if defined(FACADE) || defined(FRENTES)
 vec2 panes=vec2(5.,3.);
 #ifdef FRENTES
 panes.x=fx==2.?4.:3.;
 #endif
 vec2 cell=floor(U*panes);
 float w=hash(cell+floor(dot(P.xz,n.xz)*5.)+fx*7.);
 float glassMask=(1.-smoothstep(.27,.54,al.g))*smoothstep(.04,.19,al.g);
 float windowMask=glassMask*smoothstep(.48,.54,w);
 vec3 R=reflect(-V,n);
 float reflected=smoothstep(.03,.5,R.y+.057*cos(R.x*52.+R.z*64.));
 col+=glassMask*day*haze*(.025+.22*reflected);
 col+=night*windowMask*mix(vec3(.94,.64,.338),vec3(.65,.76,.87),step(.88,w))*(.16+.69*al.r)*w;
 col*=.74+.26*smoothstep(1.,14.,P.y);
 #elif defined(VIDRIERAS)
 vec3 R=reflect(-V,n);
 vec2 probe=vec2(atan(R.x,R.z)*.65+dot(P.xz,vec2(.003,.003)),R.y*1.24);
 vec3 city=texture2D(streetEnv,fract(probe)*.49+.004).rgb;
 float f=pow(1.-abs(dot(V,n)),3.);
 col=al.rgb*vec3(1.1,1.035,.972)*(.83+.15*night+.11*day*lit);
 col=mix(col,city*(.36+.65*day)+haze*.13,(.11+.46*f)*(.38+.62*day));
 col+=vec3(.86,.69,.43)*night*pow(al.r,5.)*.14;
 col*=.68+.32*smoothstep(.06,.67,P.y);
 #elif defined(CORNER)
 col=mix(col,al.rgb*vec3(1.12,1.03,.93),.32+.59*night);
 #elif defined(COLECTIVO)
 col=al.rgb*(.58+.56*light);
 vec2 lens=vec2(abs(uv.x-.5),uv.y);
 float beam=length((lens-vec2(.395,.187))*vec2(1.,1.16));
 col+=vec3(1.,.91,.71)*night*exp(-beam*34.)*2.44;
 col+=al.rgb*night*.54*smoothstep(.77,.79,uv.y)*(1.-smoothstep(.93,.96,uv.y));
 #elif defined(COLON)
 col+=vec3(.365,.24,.095)*night*al.rgb;
 #elif defined(BUMPER) || defined(FOCUS) || defined(FLOTA)
 col+=night*(vec3(.74,.027,.01)*smoothstep(.08,.35,paint.r-paint.g)+lamp*paint*vec3(1.55,1.46,1.28));
 col+=.027*mask*day;
 #elif defined(FLAG)
 float weave=.982+.018*sin(uv.x*1760.)*cos(uv.y*1140.);
 col=al.rgb*weave*(ambient*(1.06+.17*n.y)+.22*night+sunlight*day*(.26+.59*abs(dot(n,sun)))*(1.-rain*.65));
 col*=.93+.07*smoothstep(.0,.012,min(1.-uv.x,min(uv.y,1.-uv.y)));
 #elif defined(TREE)
 float crown=smoothstep(1.9,12.,P.y);
 float back=pow(max(0.,dot(-V,sun)),3.)*lit*day*(1.-overcast);
 col=al.rgb*(ambient+day*(.13+.29*lit)*crown+spill*(1.-crown))*(.72+.3*crown);
 col+=al.rgb*vec3(.66,.51,.13)*back;
 #elif defined(GRASS)
 if(P.y>.19){
   // Dedicated uplights at the base of the topiary letters.
   float horizontal=abs(P.x-3.);
   float falloff=exp(-.36*abs(horizontal-2.53));
   col+=al.rgb*(.274+.419*falloff)*(1.08-.081*P.y)*night;
   col+=vec3(.046,.039,.017)*falloff*night;
 }else{
   vec2 patches=texture2D(tex,P.xz*vec2(.047,.037)).xy-.4;
   vec2 grassDetail=texture2D(tex,P.xz*vec2(.67,.53)+.17).xy-.45;
   col*=vec3(.968,.815,.959)+patches.x*vec3(.55,.337,.13)+grassDetail.y*.36;
   col+=vec3(.067,.049,.012)*pow(1.-abs(dot(V,n)),4.)*day*lit;
 }
 #elif defined(ROAD) || defined(STONE)
 vec2 rough=texture2D(normalTex,P.xz*.153).xy-.533;
 vec2 grain=texture2D(normalTex,P.xz*.886).xy-.533;
 vec2 patches=texture2D(normalTex,vec2(dot(P.xz,vec2(.043,.031)),dot(P.xz,vec2(-.031,.043)))).xy-.533;
 #ifdef ROAD
 col*=.985+.21*patches.x+.116*grain.x+.14*rough.y;
 #else
 col*=.994+.136*patches.x+.107*grain.y;
 #endif
 float wet=rain;
 #ifdef STONE
 wet*=.56;
 #endif
 if(wet>.005){
 vec4 r=reflectVP*vec4(P,1.);
 vec2 q=r.xy/r.w*.5+.5;
 // Broad depressions pool before the coarser aggregate becomes glossy.
 float puddle=smoothstep(-.026,.057,.004+patches.r+.49*rough.y+.087*grain.x);
 float edge=smoothstep(0.,.052,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
 vec2 ripple=vec2(0.);
 float flash=0.;
 if(dist<23.){
  vec2 spot=P.xz*3.25;
  vec2 id=floor(spot);
  float h=hash(id),t=fract(time*(1.51+h)+h*23.);
  vec2 delta=fract(spot)-.5+vec2(h-.5,hash(id.yx)-.5)*.38;
  float r=length(delta);
  float wave=(1.-t)*(1.-smoothstep(.005,.047,abs(r-.31*t)));
  ripple=delta*(wave*.07);
  flash=(wave*.18+(1.-smoothstep(.0,.08,r))*(1.-smoothstep(.0,.28,t))*.8)*(1.-smoothstep(11.,23.,dist));
 }
 q+=(rough*vec2(.079,.164)+grain*.026)*(1.-.71*puddle)+ripple;
 vec3 refl=texture2D(reflection,q).rgb;
 refl=(refl*2.+texture2D(reflection,q+vec2(.001,.009)).rgb+texture2D(reflection,q-vec2(.001,.009)).rgb)*.25;
 float gloss=.13+.485*pow(1.-max(V.y,0.),2.);
 col=mix(col*(1.-wet*(.232+.14*puddle)),refl*1.07,(gloss+.206*puddle)*wet*edge);
 col+=spill*wet*(.13+.12*puddle);
 col+=flash*vec3(.75,.84,.96)*wet;
 }
 vec2 delta=P.xz-headlight.xy;
 float along=dot(delta,headlight.zw),side=abs(dot(delta,vec2(-headlight.w,headlight.z)));
 col+=vec3(.6,.54,.4)*night*smoothstep(1.,3.,along)*(1.-smoothstep(5.,23.,along))*(1.-smoothstep(1.,2.5+max(0.,along)*.26,side));
 col+=spill*(.045+.022*grain.x);
 #else
 #ifdef SOLID
 if(P.y>2.9&&abs(n.y)<.1&&fx==0.){
   vec2 brick=vec2(dot(P.xz,vec2(n.z,-n.x)),P.y);
   float flecks=texture2D(normalTex,brick*.13).r;
   float streak=texture2D(normalTex,brick*vec2(.068,.018)).y;
   col*=.74+.34*flecks+.17*streak;
 }
 #endif
 #if defined(MOBILE) || defined(WINDOWS)
 vec3 env=reflect(-V,n); float line=.23+.08*sin(env.x*31.)+.07*sin(env.z*67.);
 float f=pow(1.-max(0.,dot(n,V)),3.);
 col=mix(col,haze,(f*.22+.09)*smoothstep(line-.025,line+.03,env.y)*smoothstep(.16,.38,al.g));
 if(fx>6.5&&fx<7.5){
   float stripes=smoothstep(line-.012,line+.024,env.y);
   col+=vec3(.17,.181,.2)*(.28+.72*day)*(.12+stripes*.46+f*.72);
   col+=vec3(1.,.9,.75)*day*pow(max(0.,dot(env,sun)),128.);
   col*=.64+.36*smoothstep(.16,.91,P.y);
   // Keep the creases visible even in direct sunlight on light paint.
   vec3 hot=max(col-.70,0.);
   col=min(col,vec3(.70))+.30*(1.-exp(-hot*3.33));
   col+=vec3(.034,.043,.058)*smoothstep(.08,.62,env.y)*(.26+.74*day);
   if(dist<38.){
     vec2 probe=vec2(atan(env.x,env.z)*.77+dot(P.xz,vec2(.006,.003)),env.y*1.7);
     vec3 city=texture2D(streetEnv,fract(probe)*.49+.004).rgb;
     col+=city*(.04+f*.12)*(.43+day)*(1.-stripes);
   }
 }
 if(fx==0.&&al.b>.21)col+=vec3(.5,.45,.32)*day*pow(max(0.,dot(env,sun)),61.);
 #endif
 if(fx>.5&&fx<1.5)col=al.rgb*1.12;
 if(fx>1.5&&fx<2.5)col=mix(col,al.rgb*1.5,night);
 if(fx>2.5&&fx<3.5){
 vec3 R=reflect(-V,n);
 col=mix(col,mix(haze,vec3(.18,.24,.305)*(.4+day),smoothstep(-.12,.45,R.y)),.26+.38*pow(1.-abs(dot(V,n)),3.));
 #if defined(WINDOWS) || defined(MOBILE)
 if(dist<38.){vec2 street=vec2(atan(R.x,R.z)*.77+dot(P.xz,vec2(.006,.003)),R.y*1.7);
 col+=texture2D(streetEnv,fract(street)*.49+.004).rgb*(.077+.17*day)*(1.-smoothstep(.16,.53,R.y));}
 #endif
 float horizon=.22+.05*sin(R.x*17.)+.04*sin(R.z*51.);
 col=mix(col,haze*(.65-.25*night),.39*smoothstep(horizon-.02,horizon+.02,R.y));
 col+=vec3(.7,.6,.48)*pow(max(dot(R,sun),0.),65.)*day;
 }
 if(fx>3.5&&fx<4.5)col+=al.rgb*(.4+night*.84);
 #if defined(INTERIOR)||defined(SALON)
 vec3 R=reflect(-V,n);
 float grain=hash(floor(P.xy*610.+P.zz*350.))-.5;
 col=al.rgb*(.8+.26*n.y+.17*day)+vec3(1.,.98,.91)*(.055+.061*day)*pow(1.-abs(dot(n,V)),2.)+grain*.019;
 col+=vec3(.074,.079,.086)*smoothstep(.61,.97,R.y)*(.33+.67*day);
 if(fx==1.)col=al.rgb;
 #ifdef SALON
 if(fx==2.)col=vec3(1.,.986,.92);
 #endif
 #ifdef SALON
 if(fx==7.){float cloth=hash(floor(uv*vec2(32.,67.)));col=col*(.81+.4*cloth)+step(.95,cloth)*vec3(.16,.23,.24);}
 if(fx==8.)col=col*.77+grain*.093;
 #endif
 #endif
 #ifdef PERSON
 if(abs(P.z)<13.&&abs(P.x)>65.)col+=al.rgb*vec3(.42,.33,.21)*night;
 if(P.x< -397.4&&P.x> -406.7&&P.z>10.&&P.z<32.)col=al.rgb*vec3(.94,.82,.69)*(.91+.12*n.y);
 if(P.y>.65&&P.y<2.15&&garment.y>P.y-.4)col+=al.rgb*(.29*night);
 float Y=garment.y;
 float x=garment.x;
 float folds=sin(Y*97.+x*15.+.9*sin(x*34.))*.016+sin(84.*x+Y*6.)*.01;
 float edges=.88+.145*abs(dot(n,V))+.067*n.y;
 float occlusion=.83+.17*smoothstep(.005,.115,abs(x)+abs(Y-.85)*.14);
 if(Y<1.42&&Y>.14)col*=edges*occlusion*(.94+folds+.065*hash(floor(garment.xy*650.)));
 if(Y>1.4)col*=edges*(.77+.28*smoothstep(1.48,1.57,Y));
 col*=.73+.27*smoothstep(.0,.39,Y);
 #endif
 if(fx>4.5&&fx<5.5)col=al.rgb*(.83+.18*n.y)*(.91+.09*cos(2.75*P.z))*vec3(1.1,1.,.92);
 if(fx>5.5&&fx<6.5){
   #ifdef PLASTER
   float side=abs(dot(P.xz,vec2(n.z,-n.x)));
   float falloff=exp(-max(0.,P.y)*.061);
   float wash=1.-smoothstep(.9+P.y*.037,3.4+.061*P.y,side);
   vec3 uplight=mix(vec3(.541,.534,.521),vec3(.774,.718,.55),falloff);
   col+=al.rgb*night*uplight*(.595+.404*wash+.129*abs(n.z));
   #else
   col+=al.rgb*(night*(.58+.39*exp(-P.y*.1)));
   #endif
 }
 if(fx>9.5&&fx<16.){
 float phase=fx<13.?mod(cycle,24.):mod(cycle+12.,24.);
 float lampIndex=phase<9.6?2.:phase<11.?1.:0.;
 col=al.rgb*(abs(mod(fx-10.,3.)-lampIndex)<.3?1.55:.14);
 }
 #endif
 #ifdef PIZZA
 if(uv.y<.5)col=oven(col,uv);
 #endif
 if(P.x< -397.4&&P.x> -406.7&&P.z>13.&&P.z<32.&&P.y<4.){
 vec3 d=P-vec3(-397.69,1.82,17.5),e=P-vec3(-401.7,1.47,31.3);
 float pulse=.46+.23*sin(time*7.1)+.16*cos(time*15.9)+.12*sin(time*3.17);
 col+=vec3(.46,.177,.039)*pulse/(1.+min(dot(d,d),dot(e,e)));
 }
 #if defined(PERSON)||defined(DETAIL)
 if(abs(P.x+.026*P.z)<3.3&&abs(abs(P.z)-202.)<39.&&P.y<3.6)
 col+=night*al.rgb*vec3(.76,.72,.61)*(.74+.15*n.y);
 #endif
 #ifdef PLASTER
 // The plaster shell is double-sided. Interior light comes through the four
 // windows and from the ceiling downlights, not from the exterior shadow map.
 if(innerDeck){
   float u=min(abs(P.x),abs(P.z));
   float reveal=exp(-3.*max(0.,u-.67))*smoothstep(60.22,60.99,P.y)*(1.-smoothstep(62.27,62.88,P.y));
   float pool=exp(-2.8*pow(abs(u-1.),2.)-1.06*pow(abs(P.y-62.54),2.));
   float ao=(.91+.09*smoothstep(0.,.23,1.78-u))*(.81+.19*smoothstep(60.2,60.68,P.y));
   vec3 fill=vec3(.48,.435,.389)+vec3(.254,.28,.31)*day;
   col=al.rgb*ao*(fill+vec3(.138,.085,.039)*pool+vec3(.1,.116,.13)*reveal*day);
 }
 #endif
 #if defined(ROAD) || defined(STONE) || defined(MARK) || defined(GRASS)
 // The shadow canopy follows the sun as it arcs over 9 de Julio.
 vec2 shift=sun.xz*(6.5/max(.48,sun.y));
 float cover=texture2D(streetLight,cityUV+shift/streetFrame.zw).b;
 float dapple=texture2D(normalTex,P.xz*.29+vec2(.006,.003)*sin(time*1.9)).g;
 col*=1.-(street.g*.434+street.b*.139)*(1.-smoothstep(.0,.65,P.y));
 col*=1.-smoothstep(.0,.76,cover)*(.16+.35*smoothstep(.495,.58,dapple))*lit*day*(1.-overcast);
 #endif
 #if defined(FACADE) || defined(FRENTES) || defined(MARK) || defined(GRASS) || defined(STONE) || defined(PLASTER) || defined(PERSON) || defined(ROAD)
 // A soft shoulder preserves fine stone details even in direct light.
 vec3 highlight=max(col-vec3(.805),vec3(0.));
 col=min(col,vec3(.805))+.195*highlight/(.195+highlight);
 #endif
 if(pulsoLuz.w>0.){
   vec3 L=pulsoLuz.xyz-P;
   float d2=dot(L,L);
   float falloff=(1.-smoothstep(2.,26.,d2))/(.75+d2);
   float direct=.13+.84*max(0.,dot(n,L)*inversesqrt(.01+d2));
   float shine=pow(max(0.,dot(n,normalize(V+normalize(L)))),24.);
   col+=pulsoTinte*(pulsoLuz.w*falloff)*(.3+.41*night+.22*rain)*(direct+shine*(.23+rain));
 }
 if(siren.w>0.) {
   vec3 fromBeacon=siren.xyz-P;
   float intensity=max(0.,dot(n,fromBeacon))*siren.w/(1.+dot(fromBeacon,fromBeacon));
   col+=vec3(.097,.51,1.48)*intensity;
 }
 if(outbreak>0.){
   float smoke=1.-exp(-dist*.0064);
   vec3 ash=vec3(.36,.205,.19)+.12*gold;
   float l=dot(col,vec3(.27,.62,.11));
   vec3 grade=mix(col,vec3(l),.38)*vec3(.69,.68,.74)+vec3(.006,.017,.022);
   grade+=max(col-.58,vec3(0.))*vec3(.68,.33,.27);
   grade=mix(grade,ash,smoke*.76);
   col=mix(col,grade,outbreak);
 }
 float lookout=smoothstep(52.,60.,cameraPosition.y);
 float fog=1.-exp(-dist*dist*(mix(.0000035,.00000164,lookout)+.000022*rain)-dist*(.0008+.00165*rain));
 col=mix(col,haze,clamp(fog,0.,1.));
 if(!innerDeck)col+=vec3(.275,.164,.077)*gold*pow(max(0.,dot(-V,sun)),8.)*(1.-overcast)*(.33+.67*smoothstep(4.,105.,dist));
 #ifdef WINDOWS
 gl_FragColor=vec4(col,.56+.29*pow(1.-abs(dot(n,V)),2.));
 #else
 gl_FragColor=vec4(col,1.);
 #endif
}`
export function material(key) {
  if (!mats[key])
    mats[key] = new T.ShaderMaterial({
      transparent: key === 'shade' || key === 'windows',
      depthWrite: !['shade', 'windows'].includes(key),
      defines: {
        [key.toUpperCase()]: 1,
        ...(textures[key] ? { TEXTURE: 1 } : {}),
        ...(lightProfile ? { LIGHT_PROFILE: 1 } : {}),
      },
      uniforms: {
        ...u,
        tex: uni(textures[key] || null),
        streetEnv: uni(textures.facade),
        wardrobe: uni(textures.clothes),
        portraits: uni(textures.portraits),
        plates: uni(textures.plates),
        marcas: uni(textures.marcas),
      },
      vertexShader: vs,
      fragmentShader: fs,
      side: T.DoubleSide,
    })
  return mats[key]
}
let last = -1e4,
  sx = 0,
  sz = 0,
  frame = 0,
  lastCullingX = Infinity, lastCullingZ = Infinity, lastRange = 0,
  wetFrame = -20
export function render(hour, rain, time, cycle, economy = false) {
  let a = ((hour - 6) * PI) / 13.5,
    alt = Math.sin(a),
    day = clamp((alt + 0.1) * 5.5),
    gold = clamp(1.5 - Math.abs(alt) * 3.5) * day
  u.sun.value.set(Math.cos(a), Math.max(0.09, alt), -0.35).normalize()
  u.day.value = day
  u.gold.value = gold
  u.rain.value = rain
  u.night.value = 1 - day
  u.time.value = time
  u.cycle.value = cycle
  u.haze.value
    .set(0.83 + 0.12 * gold, 0.885 - 0.17 * gold, 0.957 - 0.38 * gold)
    .lerp(new T.Vector3(0.55, 0.59, 0.643), rain)
    .lerp(new T.Vector3(0.078, 0.106, 0.19), 1 - day)
  let pos = camera.position
  // Batches have world-space bounding spheres. Their visibility depends on
  // distance, not camera rotation. Keep a margin for steps between updates.
  const limit = pos.y < 7 && (economy || lightProfile) ? (economy ? 225 : 315) : 480
  if (limit !== lastRange || Math.abs(pos.x-lastCullingX)>4 || Math.abs(pos.z-lastCullingZ)>4) {
    lastRange = limit
    lastCullingX=pos.x
    lastCullingZ=pos.z
    for (let [o, d] of groups) {
      const c = o.geometry.boundingSphere
      const dx = c.center.x - pos.x,
        dz = c.center.z - pos.z
      const range = (limit<480 ? Math.min(limit,d) : d) + c.radius + 6
      o.visible = dx * dx + dz * dz < range * range
    }
  }
  const shadowUpdate = Math.abs(hour - last) > 0.22 || Math.hypot(pos.x - sx, pos.z - sz) > 53
  if (shadowUpdate) {
    sx = pos.x
    sz = pos.z
    last = hour
    lightCam.position
      .copy(u.sun.value)
      .multiplyScalar(300)
      .add(new T.Vector3(sx, 0, sz))
    lightCam.lookAt(sx, 0, sz)
    lightCam.updateMatrixWorld()
    u.lightVP.value.multiplyMatrices(lightCam.projectionMatrix, lightCam.matrixWorldInverse)
    scene.overrideMaterial = depthMat
    renderer.setRenderTarget(depth)
    renderer.render(scene, lightCam)
    scene.overrideMaterial = null
    renderer.setRenderTarget(null)
  }
  const inBus = u.busSpace.value.z !== 0 || u.busSpace.value.w !== 0
  // Stagger road reflections, shadow maps and the rear view on slow GPUs.
  frame++
  const interval = economy ? 5 : inBus || pos.y < 1.45 ? 3 : 2
  const spare = !shadowUpdate && (lastRear < time - .001 || !economy)
  if (rain > .004 && pos.y > 0 && frame-wetFrame >= interval &&
      (spare || frame-wetFrame > interval+2)) {
    wetFrame=frame
    mirror.copy(camera)
    mirror.far=economy?140:340
    mirror.updateProjectionMatrix()
    mirror.layers.set(0)
    mirror.layers.enable(1)
    mirror.position.y *= -1
    let dir = camera.getWorldDirection(new T.Vector3())
    dir.y *= -1
    mirror.up.set(0, 1, 0)
    mirror.lookAt(dir.add(mirror.position))
    mirror.updateMatrixWorld()
    u.reflectVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    renderer.setRenderTarget(water)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
  }
  camera.layers.enable(2)
  renderer.render(scene, camera)
}
const rgb = new Map()
function color(c) {
  if (Array.isArray(c)) return c
  if (!rgb.has(c)) rgb.set(c, [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255])
  return rgb.get(c)
}
export class Batch {
  constructor() {
    this.v = []
    this.n = []
    this.u = []
    this.c = []
    this.i = []
  }
  face(p, c = 0xffffff, fx = 0, uv = [0, 0, 1, 0, 1, 1, 0, 1], normal) {
    let a = this.v.length / 3
    if (!normal) {
      let A = p[0],
        B = p[1],
        D = p[2],
        x = B[0] - A[0],
        y = B[1] - A[1],
        z = B[2] - A[2],
        i = D[0] - A[0],
        j = D[1] - A[1],
        k = D[2] - A[2]
      normal = [y * k - z * j, z * i - x * k, x * j - y * i]
      let l = Math.hypot(...normal) || 1
      normal = normal.map((v) => v / l)
    }
    const [r, g, b] = color(c)
    for (let i = 0; i < p.length; i++) {
      this.v.push(...p[i])
      this.n.push(...normal)
      this.u.push(uv[i * 2], uv[i * 2 + 1])
      this.c.push(r, g, b, fx)
    }
    this.i.push(a, a + 1, a + 2)
    if (p.length === 4) this.i.push(a, a + 2, a + 3)
  }
  wall(x, z, X, Z, y, Y, c, fx = 0, uv) {
    this.face(
      [
        [x, y, z],
        [X, y, Z],
        [X, Y, Z],
        [x, Y, z],
      ],
      c,
      fx,
      uv,
    )
  }
  panel(x, y, z, w, h, r, c, fx = 0, uv) {
    const a = (Math.cos(r) * w) / 2,
      b = (-Math.sin(r) * w) / 2
    this.wall(x - a, z - b, x + a, z + b, y - h / 2, y + h / 2, c, fx, uv)
  }
  box(x, y, z, w, h, d, c, r = 0, fx = 0) {
    let a = Math.cos(r),
      b = Math.sin(r),
      p = [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([i, j]) => [x + (a * w * i + b * d * j) * 0.5, z + (a * d * j - b * w * i) * 0.5])
    for (let i = 0; i < 4; i++) this.wall(...p[i], ...p[(i + 1) % 4], y - h / 2, y + h / 2, c, fx)
    this.face(
      p.map(([x, z]) => [x, y + h / 2, z]),
      c,
      fx,
    )
    this.face(
      p.reverse().map(([x, z]) => [x, y - h / 2, z]),
      c,
      fx,
    )
  }
  cyl(x, y, z, r, h, c, n = 8, fx = 0, top = r) {
    for (let i = 0; i < n; i++) {
      let a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n,
        f = (t, k, j) => [x + Math.cos(t) * k, j, z + Math.sin(t) * k],
        A = f(a, top, y + h),
        B = f(b, top, y + h)
      this.face([f(b, r, y), f(a, r, y), A, B], c, fx)
      if (top) this.face([B, A, [x, y + h, z]], c, fx)
    }
  }
  geo() {
    let g = new T.BufferGeometry()
    for (let [key, arr, n] of [
      ['position', this.v, 3],
      ['normal', this.n, 3],
      ['uv', this.u, 2],
      ['tint', this.c, 4],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    g.setIndex(this.i)
    g.computeBoundingSphere()
    return g
  }
  mesh(key = 'solid', parent = scene, layer = 0, dist = 0) {
    let o = new T.Mesh(this.geo(), material(key))
    o.layers.set(layer)
    parent.add(o)
    if (dist) groups.push([o, dist])
    return o
  }
}
export const rect = (x = 0, y = 0, w = 1, h = 1) => [x, y, x + w, y, x + w, y + h, x, y + h]
const batches = new Map()
export function batch(key = 'solid', x = 0, z = 0, dist = 0) {
  const cell = key === 'relief' ? 65 : 155
  const id = key + '_' + Math.floor(x / cell) + '_' + Math.floor(z / cell) + '_' + dist
  if (!batches.has(id)) batches.set(id, [new Batch(), key, dist])
  return batches.get(id)[0]
}
export const groundKeys = ['stone', 'road', 'grass', 'mark', 'floor', 'shade']
export function finish() {
  for (let [b, k, d] of batches.values())
    if (b.i.length) {
      // Static blocks are baked in world coordinates. Don't rebuild thousands
      // of identity matrices for the camera, mirrors and water each frame.
      const mesh = b.mesh(
        k,
        scene,
        groundKeys.includes(k) ? 2 : ['tree', 'sign', 'ads'].includes(k) ? 1 : 0,
        d || 480,
      )
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    }
  batches.clear()
}
export function poly(g, p, h, c, fx = 0, s = 1, idx = null) {
  let q =
    idx ||
    T.ShapeUtils.triangulateShape(
      p.map((v) => new T.Vector2(...v)),
      [],
    ).flat()
  for (let i = 0; i < q.length; i += 3) {
    let verts = q.slice(i, i + 3).map((j) => p[j])
    g.face(
      verts.map(([x, z]) => [x, h, z]),
      c,
      fx,
      verts.flatMap(([x, z]) => [x / s, z / s]),
      [0, 1, 0],
    )
  }
}
export function strip(g, x, z, X, Z, w, h, c, s = 0, fx = 0, over = 0) {
  let d = Math.hypot(X - x, Z - z)
  if (d < 0.001) return
  let a = (Z - z) / d,
    b = (x - X) / d,
    l = w * 0.5
  x += b * over
  z -= a * over
  X -= b * over
  Z += a * over
  let p = [
    [x - a * l, h, z - b * l],
    [X - a * l, h, Z - b * l],
    [X + a * l, h, Z + b * l],
    [x + a * l, h, z + b * l],
  ]
  g.face(p, c, fx, s ? p.flatMap(([x, y, z]) => [x / s, z / s]) : rect(), [0, 1, 0])
}
