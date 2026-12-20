import { alturaLanus } from './lanusPlano.js'
import { T, u, textures, scene, camera, lightProfile } from './engine.js'
import { TRAPITO, escalaTrapito } from './horda.js'

// Local axes are +Z forward and +Y up. Dimensions and joint centers in metres.
// Build an indexed surface once per LOD. Each ring carries a bone ID and the
// material region, which lets the vertex shader pose all instances in one pass.
const BODY = 0,
  SKULL = 1,
  THIGH = 2,
  ARM = 4
const CLOTH = 0,
  TROUSERS = 1,
  LEATHER = 2,
  SOLE = 3,
  SKIN = 4,
  FACE = 5,
  HAIR = 6,
  LOCKS = 7,
  BAND = 8,
  CAP = 9,
  RAG = 10
function body(detail) {
  const xyz = [],
    rig = [],
    idx = []
  function loft(bone, fabric, rows, n, displace) {
    const first = xyz.length / 3
    for (let j = 0; j < rows.length; j++) {
      const [y, rx, rz, z = 0, x = 0] = rows[j]
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n,
          s = Math.sin(a),
          c = Math.cos(a)
        const p = [x + rx * s, y, z + rz * c]
        if (displace) displace(p, j, a, c, s)
        xyz.push(...p)
        rig.push(bone, fabric)
        if (j > 0) {
          const a = first + (j - 1) * n + i,
            b = first + (j - 1) * n + ((i + 1) % n)
          idx.push(a, b, b + n, a, b + n, a + n)
        }
      }
    }
  }
  function fabric(p, j, a) {
    const r = Math.cos(13 * p[0] + 37 * p[1] - a * 2) * 0.004 + Math.sin(76 * p[1] + 8 * p[0] + a * 3) * 0.002
    p[0] += r * Math.sin(a)
    p[2] += r * Math.cos(a)
  }
  const n = detail ? 16 : 8
  loft(
    BODY,
    TROUSERS,
    [
      [0.726, 0.038, 0.07],
      [0.792, 0.172, 0.123, -0.015],
      [0.889, 0.17, 0.121, -0.005],
      [0.93, 0.143, 0.1],
    ],
    n,
  )
  loft(
    BODY,
    CLOTH,
    detail
      ? [
          [0.851, 0.14, 0.116],
          [0.842, 0.185, 0.138],
          [0.869, 0.192, 0.14],
          [0.895, 0.182, 0.135],
          [0.922, 0.186, 0.133],
          [0.957, 0.179, 0.136],
          [1.029, 0.172, 0.127, 0.005],
          [1.094, 0.173, 0.124, 0.005],
          [1.177, 0.188, 0.133],
          [1.25, 0.201, 0.143],
          [1.294, 0.209, 0.129],
          [1.344, 0.214, 0.111, -0.013],
          [1.385, 0.204, 0.103, -0.015],
          [1.401, 0.147, 0.092, -0.018],
          [1.421, 0.086, 0.073, -0.017],
          [1.424, 0.05, 0.05],
        ]
      : [
          [0.845, 0.181, 0.134],
          [1.1, 0.17, 0.125],
          [1.25, 0.207, 0.141],
          [1.366, 0.218, 0.112],
          [1.42, 0.06, 0.058],
        ],
    n,
    (p, j, a) => {
      if (j <= 1) p[1] += 0.013 * Math.sin(4 * a) + 0.022 * Math.sin(9 * a)
      fabric(p, j, a)
    },
  )
  loft(
    BODY,
    SKIN,
    [
      [1.38, 0.071, 0.064, -0.015],
      [1.427, 0.063, 0.066],
      [1.498, 0.057, 0.06, 0.016],
      [1.54, 0.065, 0.064, 0.014],
    ],
    n,
  )
  if (detail)
    loft(
      BODY,
      BAND,
      [
        [1.37, 0.104, 0.089, -0.012],
        [1.406, 0.103, 0.092, -0.01],
        [1.439, 0.09, 0.079, -0.014],
        [1.444, 0.072, 0.076, -0.014],
      ],
      n,
      (p, j, a, c) => {
        p[1] -= 0.041 * Math.max(0, c) ** 3
        p[2] += 0.024 * Math.max(0, c)
      },
    )
  // The brow casts forward of the eye sockets. The cheeks slope back sharply
  // from the nose, with extra rows to allow the jaw to open independently.
  loft(
    SKULL,
    FACE,
    detail
      ? [
          [1.457, 0.007, 0.018, 0.07],
          [1.465, 0.039, 0.061, 0.041],
          [1.478, 0.061, 0.075, 0.036],
          [1.495, 0.076, 0.084, 0.03],
          [1.505, 0.08, 0.085, 0.028],
          [1.511, 0.081, 0.087, 0.025],
          [1.521, 0.082, 0.089, 0.024],
          [1.532, 0.085, 0.091, 0.019],
          [1.544, 0.087, 0.091, 0.018],
          [1.553, 0.09, 0.096, 0.013],
          [1.564, 0.092, 0.099, 0.009],
          [1.579, 0.096, 0.099, 0.006],
          [1.59, 0.094, 0.094, 0.004],
          [1.598, 0.093, 0.094, 0.003],
          [1.609, 0.094, 0.101, 0.004],
          [1.62, 0.095, 0.105, 0.003],
          [1.647, 0.093, 0.107],
          [1.672, 0.087, 0.093, -0.004],
          [1.697, 0.071, 0.086, -0.01],
          [1.717, 0.041, 0.045],
          [1.723, 0.001, 0.001],
        ]
      : [
          [1.459, 0.032, 0.045, 0.055],
          [1.498, 0.077, 0.081, 0.027],
          [1.516, 0.081, 0.088, 0.022],
          [1.559, 0.093, 0.1, 0.01],
          [1.601, 0.095, 0.103],
          [1.664, 0.091, 0.104],
          [1.72, 0.019, 0.028],
        ],
    detail ? 32 : 12,
    (p, j, a, c, s) => {
      const eye = Math.exp(-(((p[1] - 1.595) * 78) ** 2) - ((Math.abs(p[0]) - 0.036) * 44) ** 2)
      const brow = Math.exp(-(((p[1] - 1.612 - Math.abs(p[0]) * 0.16) * 80) ** 2))
      const nose =
        Math.exp(-(((p[1] - 1.555) * 43) ** 2)) * 0.028 + Math.exp(-(((p[1] - 1.586) * 34) ** 2)) * 0.009
      if (c > 0) {
        p[2] += c ** 32 * nose + c ** 2 * (0.008 * brow - 0.004 * eye)
        p[2] += 0.013 * s * s * c
      }
    },
  )
  loft(
    SKULL,
    HAIR,
    [
      [1.536, 0.065, 0.024, -0.085],
      [1.572, 0.092, 0.048, -0.067],
      [1.626, 0.101, 0.085, -0.032],
      [1.657, 0.103, 0.118, -0.004],
      [1.694, 0.091, 0.107, -0.008],
      [1.726, 0.062, 0.068, -0.012],
      [1.738, 0.001, 0.001, -0.014],
    ],
    detail ? 28 : 9,
    (p, j, a, c, s) => {
      const strand = Math.sin(a * 9 + j * 0.4) * 0.007 + Math.cos(a * 5) * 0.005
      p[0] += s * strand + (j > 3 ? 0.004 * (j - 3) : 0)
      p[2] += c * strand
      p[1] += 0.009 * Math.sin(a * 8 + j * 0.5) + (j === 3 ? -0.017 * Math.sin(a * 5) : 0)
    },
  )
  loft(
    SKULL,
    LOCKS,
    [
      [1.334, 0.096, 0.031, -0.142],
      [1.405, 0.112, 0.047, -0.112],
      [1.509, 0.108, 0.063, -0.082],
      [1.633, 0.101, 0.064, -0.048],
      [1.691, 0.077, 0.065, -0.051],
    ],
    n,
    (p, j, a, c) => {
      p[1] += Math.cos(a * 5 + j * 0.2) * 0.026
      p[2] += 0.014 * c * Math.cos(a * 4)
    },
  )
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1,
      leg = THIGH + i,
      arm = ARM + i
    if (detail) {
      loft(
        SKULL,
        SKIN,
        [
          [1.542, 0.004, 0.006, -0.002, side * 0.091],
          [1.556, 0.012, 0.015, -0.004, side * 0.096],
          [1.591, 0.017, 0.022, -0.007, side * 0.099],
          [1.607, 0.012, 0.012, -0.004, side * 0.098],
          [1.611, 0.003, 0.004, -0.004, side * 0.095],
        ],
        8,
      )
    }
    const x = 0.091 * side
    loft(
      leg,
      TROUSERS,
      (detail
        ? [
            [0.074, 0.05, 0.059],
            [0.11, 0.067, 0.073],
            [0.127, 0.07, 0.074],
            [0.142, 0.064, 0.069],
            [0.174, 0.069, 0.075],
            [0.198, 0.061, 0.068],
            [0.32, 0.077, 0.086, -0.014],
            [0.391, 0.074, 0.078, -0.007],
            [0.43, 0.07, 0.077, 0.005],
            [0.458, 0.068, 0.072, 0.005],
            [0.479, 0.072, 0.077, 0.011],
            [0.498, 0.072, 0.081, 0.011],
            [0.527, 0.073, 0.084, 0.012],
            [0.614, 0.083, 0.1],
            [0.73, 0.095, 0.111],
            [0.813, 0.099, 0.123, -0.005],
            [0.869, 0.093, 0.119, -0.006],
          ]
        : [
            [0.08, 0.062, 0.069],
            [0.27, 0.078, 0.082, -0.013],
            [0.46, 0.07, 0.078],
            [0.52, 0.075, 0.08],
            [0.78, 0.097, 0.115],
            [0.861, 0.095, 0.117],
          ]
      ).map(([y, w, d, z]) => [y, w, d, z, x]),
      detail ? 12 : 6,
      fabric,
    )
    loft(
      leg,
      LEATHER,
      [
        [0.024, 0.067, 0.138, 0.052, x],
        [0.063, 0.068, 0.14, 0.052, x],
        [0.089, 0.064, 0.128, 0.046, x],
        [0.12, 0.058, 0.076, 0.003, x],
        [0.139, 0.051, 0.065, 0.001, x],
      ],
      detail ? 14 : 6,
    )
    if (detail)
      loft(
        leg,
        SOLE,
        [
          [0.004, 0.043, 0.132, 0.05, x],
          [0.011, 0.068, 0.141, 0.052, x],
          [0.033, 0.069, 0.14, 0.052, x],
        ],
        14,
      )
    const s = 0.203 * side,
      b = 0.235 * side,
      w = 0.247 * side
    loft(
      arm,
      CLOTH,
      detail
        ? [
            [1.068, 0.054, 0.067, 0, b],
            [1.08, 0.067, 0.078, 0, b],
            [1.114, 0.063, 0.071, 0, b],
            [1.164, 0.069, 0.074, 0, b],
            [1.214, 0.067, 0.081, -0.002, b],
            [1.261, 0.077, 0.083, 0, s * 1.11],
            [1.313, 0.081, 0.091, 0, s * 1.05],
            [1.361, 0.077, 0.088, -0.007, s],
            [1.394, 0.049, 0.071, -0.01, s * 0.95],
            [1.404, 0.011, 0.018, -0.007, s * 0.92],
          ]
        : [
            [1.068, 0.061, 0.072, 0, b],
            [1.226, 0.07, 0.08, 0, b],
            [1.33, 0.081, 0.085, 0, s],
            [1.4, 0.043, 0.057, 0, s * 0.92],
          ],
      detail ? 12 : 7,
      (p, j, a) => {
        if (j === 0) p[1] += 0.019 * Math.sin(a * 4)
        fabric(p, j, a)
      },
    )
    loft(
      arm,
      SKIN,
      detail
        ? [
            [0.708, 0.014, 0.04, 0.043, w],
            [0.738, 0.021, 0.046, 0.04, w],
            [0.773, 0.023, 0.042, 0.036, w],
            [0.811, 0.025, 0.031, 0.029, w],
            [0.836, 0.026, 0.033, 0.028, w],
            [0.906, 0.033, 0.041, 0.019, w],
            [0.981, 0.049, 0.051, 0.01, w],
            [1.05, 0.052, 0.058, 0, b],
            [1.103, 0.055, 0.056, 0, b],
            [1.15, 0.049, 0.052, 0.001, b],
          ]
        : [
            [0.642, 0.01, 0.022, 0.027, w],
            [0.743, 0.024, 0.048, 0.045, w],
            [0.84, 0.023, 0.034, 0.028, w],
            [1, 0.05, 0.054, 0.008, w],
            [1.15, 0.054, 0.057, 0, b],
          ],
      detail ? 11 : 6,
    )
    if (detail) {
      for (let j = 0; j < 4; j++) {
        const tip = [0.655, 0.628, 0.622, 0.631][j],
          z = 0.011 + j * 0.021
        loft(
          arm,
          SKIN,
          [
            [tip, 0.004, 0.006, z + (j - 1.5) * 0.009, w - side * 0.036],
            [tip + 0.011, 0.009, 0.008, z + (j - 1.5) * 0.009, w - side * 0.025],
            [tip + 0.037, 0.01, 0.009, z + (j - 1.5) * 0.006, w - side * 0.009],
            [0.724, 0.011, 0.009, z, w + side * 0.004],
          ],
          6,
        )
      }
      loft(
        arm,
        SKIN,
        [
          [0.685, 0.006, 0.007, 0.1, w - side * 0.041],
          [0.709, 0.012, 0.012, 0.097, w - side * 0.033],
          [0.745, 0.014, 0.016, 0.083, w - side * 0.019],
          [0.769, 0.015, 0.012, 0.068, w - side * 0.003],
        ],
        7,
      )
    }
  }
  // The attendant wears the same red cap and carries the same red cloth
  // as the one on Corrientes. Keep both props in the instanced batches.
  loft(
    SKULL,
    CAP,
    [
      [1.638, 0.103, 0.119, -0.008],
      [1.649, 0.113, 0.128, -0.006],
      [1.704, 0.111, 0.123, -0.008],
      [1.746, 0.075, 0.083, -0.003],
      [1.761, 0.009, 0.01],
    ],
    detail ? 20 : 9,
    (p, j, a, c) => {
      p[1] += 0.008 * c
      if (j === 2) p[2] += 0.002 * Math.cos(6 * a)
    },
  )
  loft(
    SKULL,
    CAP,
    [
      [1.642, 0.079, 0.081, 0.12],
      [1.648, 0.112, 0.102, 0.112],
      [1.655, 0.112, 0.102, 0.112],
      [1.659, 0.048, 0.068, 0.115],
    ],
    detail ? 18 : 8,
    (p) => {
      p[1] -= 1.58 * p[0] ** 2 + 0.12 * (p[2] - 0.13)
    },
  )
  // Rest coordinates on this patch are cloth coordinates, not joint offsets.
  // The vertex shader hangs it from the posed hand, even during a car strike.
  const columns = detail ? 8 : 4,
    rows = detail ? 10 : 4
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const k = xyz.length / 3
      xyz.push((2 * i) / columns - 1, j / rows, 0)
      rig.push(ARM + 1, RAG)
      if (i && j) idx.push(k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1)
    }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('rig', new T.Float32BufferAttribute(rig, 2))
  g.computeVertexNormals()
  return g
}

const pose = `
attribute vec2 rig;
attribute vec4 gait,extra;
varying vec3 pos,N,rest;
varying vec4 look, skin;
vec2 turn(vec2 p, float a){
  float c=cos(a),s=sin(a);
  return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
void bend(inout vec3 p,inout vec3 n,vec2 pivot,float angle) {
  p.yz = pivot + turn(p.yz - pivot,angle);
  n.yz=turn(n.yz,angle);
}
void twist(inout vec3 p,inout vec3 n,float angle) {
  p.xz=turn(p.xz,angle);
  n.xz=turn(n.xz,angle);
}
void roll(inout vec3 p,inout vec3 n,vec2 pivot,float angle){
  p.xy=pivot+turn(p.xy-pivot,angle);
  n.xy=turn(n.xy,angle);
}
void main(){
  float phase=gait.x, speed=gait.y, bite=abs(gait.z), age=gait.w;
  float slam=step(gait.z,-.00001);
  float impact=step(11.,extra.z);
  float id=extra.x,kind=extra.y,hurt=extra.z,dead=extra.w;
  float bone=rig.x,region=rig.y;
  bool attendant=kind>2.5;
  float style=mod(id+floor(id/8.)*3.,8.);
  float woman=mod(style,2.);
  float bulk=step(1.5,kind);
  float build=.99-woman*.112+.27*bulk+.025*mod(id,4.);
  if(attendant) build=1.39;
  vec3 p=position,n=normal;
  float fall=smoothstep(.04,.81,dead*(1.+.55*impact));
  hurt=impact>.5?1.:hurt;
  float alive=1.-fall;
  float side=mod(bone,2.)<.5?1.:-1.;
  float seed=id*5.143;
  float clock=age+seed;
  hurt*=1.-smoothstep(.02,.21,dead);
  float cadence=sin(phase),run=smoothstep(1.9,4.7,speed);
  float swing=side*cadence;
  float grab=smoothstep(0.,.26,bite)*(1.-smoothstep(.78,1.,bite));
  float lunge=sin(3.141593*pow(clamp(bite,0.,1.),1.35));
  lunge*=lunge;
  float chew=smoothstep(.16,.42,bite)*(1.-smoothstep(.53,.63,bite))+.4*smoothstep(.66,.74,bite)*(1.-smoothstep(.77,.97,bite));
  float move=smoothstep(.01,.88,speed)*alive*(1.-grab);
  float twitch=sin(clock*6.)*(.5+.5*sin(clock*1.6));
  float jaw=clamp(.39+.13*sin(clock*4.2)+chew*.72-.31*lunge+run*.17+hurt*.32,.045,1.);
  float walk=move*(.78+.22*run);
  float limb=walk*(.91+.09*side*sin(seed));
  float drift=.064*cos(phase)*move+.044*sin(clock*2.7)*alive;
  float fold=sin(fall*3.14159);
  float lean=(.125+.085*run+.038*sin(clock*2.5))*(1.-lunge)+.51*lunge;
  lean=lean*alive-.135*hurt+.29*fold;
  rest=position;
  bool rag=region>9.5;
  if(rag) p=vec3(-.247,.716,.056);
  if(bone>1.5 && bone<3.5) {
    float knee=.085+.05*sin(clock)+(.67+run*.68)*pow(max(0.,side*cos(phase-.27)),2.)*limb;
    knee+=lunge*(.33-.13*side)+.96*fold+.18*fall;
    float hip=-(.445+.3*run)*limb*swing-.32*knee+side*(lunge*.29+.1*fall);
    bend(p,n,vec2(.466,.01),knee*(1.-smoothstep(.421,.537,p.y)));
    bend(p,n,vec2(.843,0.),hip);
    float foot=1.-smoothstep(.08,.25,position.y);
    bend(p,n,vec2(.09,.015),-foot*(knee+hip)*(.71-.31*run));
    p.y+=.022*foot*limb*max(0.,side*cos(phase));
    p.x*=1.+(build-1.)*.55;
    p.x+=side*(1.-smoothstep(.03,.81,position.y))*(.036+.067*grab+.179*fall);
    p.z+=.02*sin(seed)*side;
    twist(p,n,-.12*cadence*walk);
  } else {
    if(bone>3.5) {
      // One leading arm reaches while the opposite hangs and then catches up.
      float lead=.5+.5*side*sin(seed+age*.68);
      float stretch=.5+.26*lead+.14*sin(clock*2.1+side)+.14*run;
      float reach=mix(.22+stretch+.23*lead-.22*limb*swing,1.70+.29*lunge,grab);
      float elbow=mix(.45+.21*side*sin(clock*2.7)+.27*run,.56+.23*lunge,grab);
      if(attendant){
        // Wave the cloth as the other hand comes up, before lunging.
        reach+=(-.48+.31*sin(clock*4.7+side)+run*.35)*(1.-grab);
        elbow+=.19*(1.-grab);
      }
      // Raise the hands and hammer down at the instant durability drops.
      float windup=smoothstep(.06,.4,bite)*(1.-smoothstep(.43,.6,bite));
      float strike=smoothstep(.43,.60,bite)*(1.-smoothstep(.61,.93,bite));
      reach+=slam*(windup*.63-strike*.41);
      elbow+=slam*(windup*.24-strike*.38);
      float spread=side*(.13+.08*sin(clock*1.7+side)+grab*(.24-.39*lunge));
      bend(p,n,vec2(.805,.03),(.61-.42*grab)*(1.-smoothstep(.749,.85,p.y)));
      bend(p,n,vec2(1.077,0.),-elbow*(1.-smoothstep(1.014,1.15,position.y)));
      roll(p,n,vec2(side*.209,1.325),spread+.65*side*fall);
      bend(p,n,vec2(1.325,0.),-reach*alive+.12*fall);
      p.x+=side*.21*(build-1.);
      p.z=mix(p.z,.02+.035*side,smoothstep(.69,1.,fall));
    } else if(bone>.5) {
      if(region>5.5 && region<6.5 && (style==2. || (style==6. && mod(id,3.)==1.))) {
        p=vec3(0.,1.61,0.);
      }
      if(region>6.5&&region<7.5) {
        if(woman<.5 || style==7.) p=vec3(0.,1.6,0.);
        else p.x+=sin(age*6.+phase)*.018*(1.-smoothstep(1.34,1.59,p.y));
      }
      if(attendant && region>5.5 && region<7.5) {
        p.y=min(p.y,1.66);
        p.xz*=.95;
      }
      if(region>4.5 && region<5.5){
        float chin=(1.-smoothstep(1.498,1.519,p.y))*smoothstep(.039,.096,p.z);
        p.y-=.038*jaw*chin;
        p.z-=.009*jaw*chin;
      }
      p.x*=mix(1.,build,.37);
      float neck=.19*alive+.09*twitch+.18*lunge-.24*hurt;
      roll(p,n,vec2(0.,1.49),(.16*sin(seed)+.08*twitch)*alive+.27*fall);
      twist(p,n,(-.137*cadence*move+.152*twitch)*(1.-grab)+.28*hurt);
      bend(p,n,vec2(1.492,.01),neck-lean);
      p.z+=.025+.023*lunge;
    } else {
      p.x*=build;
      p.z*=.98+.27*bulk;
      p.z+=bulk*.039*sin((p.y-.84)*5.5);
    }
    float rib=bone>.5?1.:smoothstep(.839,1.31,p.y);
    twist(p,n,rib*(.15*cadence*walk+.045*sin(clock*2.51))*(1.-lunge));
    roll(p,n,vec2(0.,.863),drift*rib);
    bend(p,n,vec2(.856,0.),lean*(bone>.5?1.:smoothstep(.815,1.,p.y)));
  }
  p.y+=.005*sin(clock*3.)*alive + move*(.018*cos(phase*2.)-.012+.024*run)-.035*lunge-.102*fold;
  p.x+=.023*cos(phase)*walk;
  if(rag){
    float u=rest.x,v=rest.y;
    float flutter=clock*8.4-5.2*v+1.4*u;
    float folds=7.6*u+v*1.9+.42*sin(flutter);
    float trail=.62*run*walk;
    p.x+=u*(.015+.105*sqrt(v)) + v*(-.068+.046*sin(flutter*.73));
    p.y-=v*(.36-.08*trail+.027*cos(u*4.)+.012*abs(u));
    p.z+=v*(.056*sin(flutter)-.36*trail)+(.007+v*.015)*sin(folds);
    n=normalize(vec3(-1.11*cos(folds),-trail,1.));
  }
  if(dead>0.) {
    roll(p,n,vec2(0.,.048),.16*sin(seed)*fall);
    bend(p,n,vec2(.017,0.),-1.558*fall);
    p.y+=.13*fall+.035*bulk*fall;
    if(impact>.5){
      float flight=clamp(dead/.58,0.,1.);
      p.y+=1.78*flight*(1.-flight);
      p.x+=sin(seed)*.28*fold;
    }
    p.y=max(.002,p.y);
  }
  if(region>8.5 && !attendant) p=vec3(0.);
  vec4 w=instanceMatrix*vec4(p,1.);
  pos=w.xyz; N=mat3(instanceMatrix)*n;
  look=vec4(region,id,style,kind);
  skin=vec4(hurt,dead,jaw,bone);
  gl_Position=projectionMatrix*viewMatrix*w;
}
`

const shade = `
uniform vec3 sun,haze,pulsoTinte;
uniform float day,night,gold,rain,clouds;
uniform vec4 pulsoLuz;
uniform sampler2D portraits, outfits, streetLight;
uniform vec4 streetFrame;
uniform mat4 lightVP;
uniform highp sampler2DShadow sunlightDepth;
varying vec3 pos,N,rest;
varying vec4 look,skin;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  // Interpolation can otherwise send even-numbered IDs into the next atlas row.
  float part=look.x,id=floor(look.y+.5),style=floor(look.z+.5),kind=look.w;
  float hurt=skin.x, dead=skin.y, jaw=skin.z, bone=skin.w;
  if(dead>1.55 && hash(floor(gl_FragCoord.xy))<smoothstep(1.55,2.4,dead)) discard;
  vec3 n=normalize(N), view=cameraPosition-pos;
  float d=max(.01,length(view));
  view/=d;
  vec2 surface=vec2(rest.x+.51*rest.z,rest.y-.38*rest.z);
  vec2 seed=surface+vec2(id*.425,id*.219);
  float dirt=noise(seed*18.)*.61+noise(seed*61.)*.39;
  float grain=hash(floor(seed*646.))-.5;
  vec3 al,glow=vec3(0.);
  if(part<1.5){
    bool back=rest.z<-.035;
    float cx=mod(style,4.)*.25 + (back?.179:.078);
    float cy=style>3.5?.5:0.;
    float h=rest.y;
    float sleeve=bone>3.5 ? 1.:0.;
    // Use the front and back of each outfit separately. Keep the UVs on
    // the model's bind pose so the texture follows its moving shoulders.
    float x=sleeve>.5?sign(rest.x)*(.221+.75*(abs(rest.x)-.219)):rest.x;
    float dx=x*(back?-.126:.126);
    float y=part<.5?.497-(h-.851)*.591:.91-(h-.1)*.54;
    if(sleeve>.5)y=.349-(h-1.055)*.507;
    vec2 uv=vec2(cx+clamp(dx,-.032,.032),1.-cy-y*.5);
    al=texture2D(outfits,uv).rgb;
    vec3 wash=mix(vec3(.72,.84,.82),vec3(1.07,.899,.71),hash(vec2(id,4.)));
    if(kind>1.5)wash*=vec3(1.15,.71,.62);
    if(kind>.5&&kind<1.5)wash*=vec3(.81,1.06,.89);
    al*=wash*(.87+.23*dirt);
    al=mix(al,vec3(.145,.121,.087),.55*smoothstep(.5,.82,dirt));
    if(part<.5){
      float x=rest.x+.2*rest.z;
      float rip=sin(132.*(rest.y-.23*x)+dirt*3.+id)+.13*sin(seed.x*97.);
      float cut=smoothstep(.52,.72,dirt)*smoothstep(.56,.97,rip);
      al=mix(al,vec3(.071,.059,.047),cut);
      float edge=smoothstep(.73,.96,rip)*smoothstep(.51,.61,dirt);
      al+=vec3(.12,.093,.064)*edge*(1.-cut);
      al*=.72+.28*smoothstep(.823,.937,rest.y);
      if(kind>2.5){
        // Abraded orange vest, dark sleeves, two fluorescent braces and
        // a retroreflective band around the waist. They catch the headlights.
        if(sleeve>.5) {
          al=mix(al,vec3(.062,.066,.078),.71);
        } else {
          float across=abs(rest.x);
          float zip=1.-smoothstep(.004,.008,across);
          float braces=abs(across-.116-.044*(h-1.1));
          float trim=min(abs(h-1.01),abs(h-1.092));
          if(h>1.05) trim=min(trim,braces);
          float tape=1.-smoothstep(.026,.03,trim);
          float silver=1.-smoothstep(.012,.016,trim);
          vec3 orange=vec3(.958,.238,.035);
          vec3 highvis=mix(vec3(.98,.884,.087),vec3(.808,.863,.849),silver);
          vec3 vest=mix(orange,highvis,tape);
          if(!back) vest=mix(vest,vec3(.075,.061,.05),zip);
          if(abs(h-.928)<.006 && abs(across-.087)<.064) vest*=.45;
          if(!back && abs(rest.x-.069)<.03 && abs(h-1.193)<.027) vest=vec3(.071,.077,.08);
          float intact=(1.-.68*cut)*(1.-.34*dirt);
          al=mix(al,vest*intact,.89);
          glow+=highvis*tape*(.08+.27*night)*intact;
          glow+=vec3(.83,.19,.009)*.062*intact;
        }
      }else if(kind>1.5 && rest.y>1.19 && rest.y<1.24) al=mix(al,vec3(.68,.52,.17),.66);
    }
  }else if(part<3.5){
    al=part>2.5?vec3(.39,.35,.29):vec3(.143,.12,.108);
    al*=.68+.55*dirt;
  }else if(part<5.5){
    al=mix(vec3(.49,.465,.365),vec3(.72,.725,.623),hash(vec2(style,1.)));
    if(part>4.5 && rest.z>.011){
      float woman=mod(style,2.);
      float f=mod(floor(style*.5)+floor(id/8.),4.);
      vec2 uv=vec2(.5+rest.x/.153,(rest.y-1.478)/.159);
      vec2 fc=vec2((f+clamp(uv.x,.008,.992))*.25,((1.-woman)+clamp(uv.y,.012,.99))*.5);
      vec3 face=texture2D(portraits,fc).rgb;
      float l=dot(face,vec3(.28,.55,.17));
      vec3 infected=mix(face,vec3(l),.78)*vec3(.934,1.04,.874);
      float front=smoothstep(.027,.092,rest.z);
      al=mix(al, infected,front);
      vec2 eye=vec2(abs(rest.x)-.037,rest.y-1.596);
      float socket=1.-smoothstep(.012,.039,length(eye*vec2(.84,1.23)));
      float nasal=1.-smoothstep(.004,.039,abs(rest.y-1.529));
      float cheek=1.-smoothstep(.015,.038,length(vec2(abs(rest.x)-.058,rest.y-1.539)));
      al*=1.-socket*.85-cheek*.37;
      al=mix(al,vec3(.19,.155,.174),.32*nasal);
      // Luminous eyes have separate sockets, sclera, iris and catch-light.
      float px=clamp(d*.00053,.0008,.012);
      float iris = length(eye*vec2(.89,1.31));
      float r=.007+px*.84;
      float mask=1.-smoothstep(r-px*.49,r+px,iris);
      float shine=1.-smoothstep(.001,.004,length(eye-vec2(-.001,.002)));
      vec3 amber=mix(vec3(1.,.443,.028),vec3(1.,.197,.04),step(1.5,kind));
      if(kind>2.5) amber=vec3(1.55,.027,.01);
      glow=(amber*(mask*1.42+socket*.28)+vec3(1.,.84,.43)*shine)*(1.-smoothstep(0.,.28,dead));
      vec2 lip=vec2(rest.x/.039,(rest.y-1.51)/(.005+.007*jaw));
      float mouth=length(lip);
      al=mix(al,vec3(.179,.111,.102),.88*(1.-smoothstep(.97,1.44,mouth)));
      if(mouth<1.){
        float tooth=abs(fract(rest.x*125.+.18)-.5);
        float gaps=1.-smoothstep(.33,.47,tooth);
        float row=smoothstep(.23,.47,abs(lip.y))*(1.-smoothstep(.72,.96,mouth));
        al=mix(vec3(.05,.027,.034),vec3(.78,.706,.515),row*gaps*(.68+.28*dirt));
      }
    }
    al*=.7+.51*dirt;
    al=mix(al,vec3(.189,.169,.141),.39*smoothstep(.565,.71,dirt));
    al*=.59+.41*smoothstep(1.425,1.52,rest.y+step(rest.y,1.25));
  } else if(part<7.5){
    al=mix(vec3(.07,.051,.049),vec3(.285,.243,.182),hash(vec2(id,8.)));
    al*=.72+.63*noise(seed*vec2(284.,27.));
  } else if(part<8.5) al=vec3(.121,.127,.135);
  else if(part<9.5) {
    float seams=abs(sin(3.*atan(rest.x,rest.z)));
    al=vec3(.73,.054,.027)*(.72+.27*dirt)*(.66+.34*smoothstep(.01,.059,seams));
    if(rest.z>.077 && abs(rest.x)<.034 && abs(rest.y-1.692)<.012) al=vec3(.89,.82,.65);
  }else{
    float hem=1.-smoothstep(.007,.012,abs(rest.y-.928));
    al=mix(vec3(.891,.036,.014),vec3(.948,.711,.55),hem)*(.73+.38*dirt);
    glow+=vec3(.079,.002,.001);
  }
  al+=grain*(.07-.052*smoothstep(2.,12.,d));
  float direct=max(0.,dot(n,sun));
  vec3 q=(lightVP*vec4(pos+n*.155,1.)).xyz*.5+.5;
  float lit=max(abs(q.x-.5),abs(q.y-.5))<.498?texture(sunlightDepth,q):.78;
  float overcast=max(rain,clouds);
  vec3 sky=mix(vec3(.747,.795,.838),vec3(.32,.403,.505),night);
  vec3 ambient=sky*(.79+.21*n.y);
  vec3 sunlight=mix(vec3(.54,.53,.495),vec3(.89,.59,.337),gold);
  vec4 street=texture2D(streetLight,(pos.xz-streetFrame.xy)/streetFrame.zw+.5);
  vec3 bounce=(street.r*vec3(.63,.492,.29)+street.a*vec3(.71,.41,.16))*(night+gold*.17);
  vec3 col=al*(ambient+bounce+sunlight*day*lit*direct*(1.-overcast*.85));
  float rim=pow(1.-max(0.,dot(n,view)),3.);
  col+=vec3(.126,.193,.173)*rim*(.54+night*.4+rain*.41);
  col+=vec3(.46,.38,.25)*lit*day*pow(max(0.,dot(reflect(-sun,n),view)),21.)*(.12+rain*.63);
  if(pulsoLuz.w>0.){
    vec3 ray=pulsoLuz.xyz-pos;
    float dist=dot(ray,ray)+.05;
    col+=pulsoTinte*(.33+.37*night)*pulsoLuz.w*(.18+.81*max(0.,dot(n,ray)*inversesqrt(dist)))/(.75+dist);
  }
  col+=glow+hurt*vec3(.29,.107,.032);
  col*=.53+.47*smoothstep(.025,.27,pos.y);
  gl_FragColor=vec4(mix(col,haze,smoothstep(35.,220.,d)),1.);
}
`

function contact() {
  return new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    attribute vec4 extra;
    varying vec2 uvShadow;
    varying float strength;
    uniform float day;
    uniform vec3 sun;
    void main(){
      float fall=smoothstep(.04,.81,extra.w*(1.+.55*step(11.,extra.z)));
      vec2 p=position.xy;
      uvShadow=p;
      strength=(1.-smoothstep(1.55,2.4,extra.w))*(.42+.22*day);
      vec3 pts=vec3(p.x*(.493+.057*extra.y),.0,-p.y*(.495+.695*fall)-.818*fall);
      vec4 w=instanceMatrix*vec4(pts,1.);
      w.y=.058;
      w.xz-=sun.xz*.145*day*(1.-fall);
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    varying vec2 uvShadow;
    varying float strength;
    void main(){
      float r=dot(uvShadow,uvShadow);
      gl_FragColor=vec4(.029,.025,.034,strength*(1.-smoothstep(.01,.965,r)));
    }`,
  })
}
const capacity = 112
function pool(geometry, material, layer) {
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  mesh.name = 'Horda'
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.layers.set(layer)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (const a of ['gait', 'extra'])
    geometry.setAttribute(
      a,
      new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage),
    )
  scene.add(mesh)
  return mesh
}
function insert(mesh, m, q, state) {
  const i = mesh.count++
  mesh.setMatrixAt(i, m)
  const { gait, extra } = mesh.geometry.attributes
  gait.setXYZW(
    i,
    state.phase,
    state.speed,
    (q.carId != null || q.carStrike ? -1 : 1) * (q.bite || 0),
    state.age,
  )
  extra.setXYZW(i, q.id, q.kind || 0, q.runOver ? 11 : q.hurt || 0, q.dead || 0)
}
export function infectados() {
  let layers
  const poses = new Map(),
    m = new T.Matrix4(),
    vp = new T.Matrix4(),
    view = new T.Frustum(),
    bounds = new T.Sphere(new T.Vector3(), 3.25),
    large = new T.Vector3().setScalar(escalaTrapito)
  let frame = 0
  function clear() {
    poses.clear()
    for (const mesh of layers || []) {
      mesh.count = 0
      mesh.visible = false
    }
  }
  function warm() {
    if (!layers) {
      const mat = new T.ShaderMaterial({
        uniforms: { ...u, portraits: { value: textures.person }, outfits: { value: textures.clothes } },
        vertexShader: pose,
        fragmentShader: shade,
        side: T.DoubleSide,
      })
      // Reflection pass includes layer 1. Static shadow baking excludes it,
      // so no frozen silhouettes remain on the ground after the wave.
      layers = [
        pool(body(true), mat, 1),
        pool(body(false), mat, 1),
        pool(new T.PlaneGeometry(2, 2), contact(), 2),
      ]
    }
    return layers
  }
  function tick(dt, list, singleView = false) {
    if (!list.length) return clear()
    if (!layers) warm()
    ++frame
    for (const mesh of layers) mesh.count = 0
    const eye = camera.position
    if (singleView) {
      camera.updateMatrixWorld()
      view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    }
    let count = 0
    for (const q of list) {
      if (q.dead >= 2.4 || count >= capacity) continue
      count++
      let s = poses.get(q.id)
      // Derive the stride from the distance actually displayed. A duplicate
      // network snapshot, a collision or a relocation must not add steps.
      const distance = s ? Math.hypot(q.x - s.x, q.z - s.z) : 0
      const travelStep = distance > 0.001 && distance <= Math.min(2.5, dt * 18) ? distance : 0
      const speed = dt > 0 ? Math.min(11, travelStep / dt) : 0
      if (!s) {
        s = { phase: q.id * 2.39996, age: 0, speed, near: false }
        poses.set(q.id, s)
      }
      s.frame = frame
      s.x = q.x
      s.z = q.z
      if (!q.dead) s.age += dt
      s.speed += (speed - s.speed) * (1 - Math.exp(-14 * dt))
      if (!q.dead) s.phase += (travelStep * 6.283185) / (1.37 + Math.min(1, s.speed / 5) * 0.91)
      const dx = q.x - eye.x,
        dz = q.z - eye.z
      const radius = (lightProfile ? 8 : 13) + (s.near ? 1 : 0)
      s.near = dx * dx + dz * dz < radius * radius
      const travel = q.runOver ? 2.25 * (1 - Math.exp(-q.dead * 5)) : 0
      const x = q.x + travel * Math.sin(q.a)
      const y = 0.05 + alturaLanus(q.x, q.z)
      const z = q.z + travel * Math.cos(q.a)
      // Advance the pose even off screen. Cull only the expensive skinned
      // geometry, with enough padding for the largest body, fall and shadow.
      if (singleView) {
        bounds.center.set(x, y + 0.9, z)
        if (!view.intersectsSphere(bounds)) continue
      }
      m.makeRotationY(q.a || 0).setPosition(x, y, z)
      if (q.kind === TRAPITO) m.scale(large)
      insert(layers[s.near ? 0 : 1], m, q, s)
      insert(layers[2], m, q, s)
    }
    for (const [id, s] of poses) if (s.frame !== frame) poses.delete(id)
    for (const mesh of layers) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      const { gait, extra } = mesh.geometry.attributes
      mesh.instanceMatrix.needsUpdate = gait.needsUpdate = extra.needsUpdate = true
    }
  }
  return { tick, clear, warm }
}
