import { PI, T, groups, scene, u } from "./engine.js";

// Facing north, +x is to the viewer's left. Draw the profile in window
// coordinates before converting to the building's north-facing steelwork.
const perfilEvita = [
  [
    0.013,
    "0.27,.45 .309,.431 .318,.401 .303,.37 .306,.319 .333,.249 .368,.192 .417,.138 .477,.098 .539,.075 .619,.067 .696,.081 .758,.106 .818,.151 .871,.209 .905,.272 .923,.339 .906,.405 .874,.439",
  ],
  [
    0.012,
    "0.27,.45 .255,.458 .236,.474 .235,.49 .252,.502 .286,.499 .314,.507 .311,.521 .32,.534 .344,.536 .369,.563 .343,.575 .349,.593 .365,.618 .384,.632 .385,.664 .406,.701 .44,.718 .484,.716 .515,.696 .544,.664 .542,.703 .58,.731 .617,.736 .679,.722 .729,.688 .758,.647 .775,.599",
  ],
  [0.009, "0.285,.476 .31,.467 .334,.468 .347,.476 .343,.495 .322,.503"],
  [
    0.009,
    "0.335,.54 .363,.537 .396,.545 .41,.564 .404,.582 .394,.592 .366,.588",
  ],
  [0.01, "0.336,.556 .372,.551 .398,.557 .405,.566 .38,.569 .35,.575"],
  [0.009, "0.375,.613 .396,.611 .416,.603 .43,.585"],
  [
    0.012,
    "0.32,.355 .335,.307 .356,.285 .385,.278 .418,.288 .444,.308 .429,.322 .405,.304 .376,.299 .35,.309 .328,.341",
  ],
  [
    0.01,
    "0.336,.347 .355,.327 .387,.323 .425,.339 .401,.355 .37,.363 .352,.359 .336,.347",
  ],
  [0.016, "0.373,.327 .379,.35 .391,.344 .388,.329"],
  [0.008, "0.369,.379 .389,.38 .407,.373"],
  [
    0.01,
    "0.448,.128 .48,.147 .503,.174 .524,.207 .567,.215 .601,.23 .63,.251 .656,.29 .677,.327 .697,.343 .724,.328 .748,.295 .783,.276 .809,.279",
  ],
  [
    0.011,
    "0.766,.552 .753,.503 .777,.459 .803,.448 .824,.454 .841,.476 .837,.507 .82,.551 .804,.583 .788,.597 .768,.588 .766,.552",
  ],
  [
    0.008,
    "0.779,.525 .789,.495 .808,.482 .824,.489 .82,.51 .808,.525 .797,.54 .794,.572",
  ],
  [
    0.009,
    "0.806,.578 .807,.613 .792,.632 .771,.624 .765,.605 .775,.59 .79,.591 .807,.613",
  ],
  [
    0.011,
    "0.841,.468 .861,.429 .885,.414 .912,.423 .939,.447 .958,.488 .969,.527 .961,.563 .974,.598 .961,.631 .937,.651 .938,.682 .915,.71 .886,.706 .865,.68 .827,.685 .801,.657 .806,.62",
  ],
  [
    0.006,
    "0.873,.448 .896,.442 .914,.468 .915,.5 .934,.515 .94,.545 .927,.574 .908,.567 .894,.545 .88,.527 .879,.504 .864,.492 .873,.448",
  ],
  [0.007, "0.894,.478 .901,.489 .894,.509 .915,.527 .917,.549 .903,.553"],
  [
    0.007,
    "0.839,.51 .865,.512 .861,.549 .836,.572 .829,.599 .851,.612 .879,.608 .893,.619 .871,.649 .846,.669 .827,.651",
  ],
  [
    0.008,
    "0.931,.572 .946,.592 .939,.618 .924,.625 .907,.614 .894,.589 .887,.563",
  ],
  [
    0.007,
    "0.901,.643 .918,.649 .914,.673 .888,.691 .871,.662 .883,.641 .901,.643",
  ],
  [
    0.012,
    "0.545,.703 .526,.75 .5,.794 .473,.835 .436,.869 .397,.905 .352,.946 .309,.969",
  ],
  [
    0.012,
    "0.728,.693 .707,.735 .67,.774 .628,.823 .582,.886 .526,.952 .503,.978",
  ],
  [
    0.01,
    "0.647,.792 .682,.797 .675,.831 .716,.84 .752,.846 .73,.875 .687,.912 .638,.95 .606,.98",
  ],
  [
    0.012,
    "0.816,.665 .823,.699 .886,.733 .93,.765 .944,.801 .977,.821 .977,.845 .933,.861 .882,.876",
  ],
  [
    0.01,
    "0.913,.752 .87,.79 .851,.827 .843,.865 .867,.899 .915,.919 .949,.951 .952,.976",
  ],
  [0.008, "0.844,.709 .805,.753 .787,.793 .774,.848"],
  [0.008, "0.841,.883 .841,.923 .822,.974"],
  [
    0.011,
    "0.349,.763 .319,.764 .281,.757 .256,.747 .235,.727 .231,.703 .236,.65 .224,.591 .218,.552 .2,.515 .172,.486 .139,.469 .102,.463 .064,.468 .032,.485 .023,.506",
  ],
  [
    0.012,
    "0.024,.517 .072,.511 .11,.513 .156,.521 .181,.535 .194,.557 .194,.595 .184,.624 .186,.656 .177,.688 .142,.711 .102,.718 .061,.71 .026,.693",
  ],
  [0.012, "0.05,.718 .051,.857 .061,.882 .08,.889 .101,.882 .11,.859 .11,.718"],
  [0.01, "0.055,.877 .053,.941 .037,.961 .03,.976"],
];

const peloEvita = [
  "0.524,.108 .58,.096 .626,.099 .676,.11",
  "0.492,.125 .548,.118 .594,.109 .662,.114 .723,.127",
  "0.53,.144 .579,.134 .632,.13 .692,.142 .765,.154",
  "0.519,.163 .56,.162 .611,.15 .671,.156 .73,.162 .798,.183",
  "0.543,.18 .59,.178 .642,.168 .696,.177 .75,.189 .835,.222",
  "0.579,.197 .611,.193 .652,.186 .698,.194 .755,.205 .795,.225 .86,.249",
  "0.623,.219 .667,.212 .704,.217 .753,.224 .805,.248 .881,.273",
  "0.655,.239 .708,.236 .755,.236 .808,.268 .887,.291",
  "0.682,.261 .725,.254 .789,.265 .842,.287 .896,.309",
  "0.692,.28 .734,.272 .78,.279 .833,.299 .893,.326",
  "0.709,.302 .76,.287 .81,.305 .854,.326 .903,.351",
  "0.731,.319 .776,.312 .817,.325 .857,.346 .896,.372",
  "0.748,.342 .791,.341 .824,.352 .871,.366 .887,.387",
  "0.739,.369 .792,.367 .83,.375 .858,.392 .869,.411",
  "0.746,.392 .775,.391 .818,.391 .853,.411 .846,.435",
  "0.752,.420 .786,.416 .812,.417 .832,.439",
  "0.765,.439 .795,.433 .819,.447",
];

function footprints({ x, z, width, depth }) {
  return [
    [x - width / 2, z - depth / 2],
    [x - width / 2, z + depth / 2],
    [x + width / 2, z + depth / 2],
    [x + width / 2, z - depth / 2],
  ];
}
export const hitoLotes = ({ mop, uade }) =>
  [mop, uade].filter(Boolean).map(footprints);

function outline(ctx, volume, height, name) {
  const corners = footprints(volume);
  ctx.map.buildings.push([corners, height, name]);
  for (let i = 0; i < corners.length; i++)
    ctx.barrier(...corners[i], ...corners[(i + 1) % corners.length], 0.06);
}

function drawMural(g, x, y, z, w, h) {
  const steel = 0x4b3029,
    edge = 0x603b2b;
  const point = ([u, v], offset = 0) => [
    x + (0.5 - u) * w,
    y + (1 - v) * h,
    z + offset,
  ];
  const smooth = (p) => {
    const points = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[Math.max(0, i - 2)],
        b = p[i - 1],
        c = p[i],
        d = p[Math.min(i + 1, p.length - 1)];
      const n = Math.max(
        2,
        Math.ceil(Math.hypot((c[0] - b[0]) * w, (c[1] - b[1]) * h) / 0.55),
      );
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          t2 = t * t,
          t3 = t2 * t;
        points.push(
          b.map(
            (v, j) =>
              (2 * v +
                (c[j] - a[j]) * t +
                (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t2 +
                (d[j] - a[j] + 3 * (v - c[j])) * t3) *
              0.5,
          ),
        );
      }
    }
    return points;
  };
  const rail = (p, width) => {
    let prev;
    for (let i = 0; i < p.length; i++) {
      const a = point(p[Math.max(0, i - 1)]),
        b = point(p[Math.min(i + 1, p.length - 1)]);
      const c = point(p[i]),
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d < 0.001) continue;
      const r = width * w * 0.64,
        dx = ((a[1] - b[1]) * r) / d,
        dy = ((b[0] - a[0]) * r) / d;
      const next = [
        [c[0] + dx, c[1] + dy, z],
        [c[0] - dx, c[1] - dy, z],
      ];
      if (prev) {
        g.face(
          [prev[0], next[0], next[1], prev[1]],
          steel,
          5.6,
          undefined,
          [0, 0, -1],
        );
        const back = ([X, Y]) => [X, Y, z + 0.16];
        g.face([prev[0], back(prev[0]), back(next[0]), next[0]], edge);
        g.face([next[1], back(next[1]), back(prev[1]), prev[1]], edge);
      }
      prev = next;
    }
  };
  const coords = (s) => s.split(" ").map((pt) => pt.split(",").map(Number));
  for (const [thickness, path] of perfilEvita)
    rail(smooth(coords(path)), thickness);
  for (const path of peloEvita) rail(smooth(coords(path)), 0.006);
  for (let i = 0; i < 8; i++) {
    const v = 0.551 + i * 0.0175,
      u = 0.167 - Math.max(0, i - 4) * 0.009;
    rail(
      smooth([
        [0.022, v],
        [0.083, v + 0.011],
        [u, v + 0.009],
        [u + 0.022, v + 0.001],
      ]),
      0.009,
    );
  }
  for (const f of [-1, 1]) {
    g.box(x + (f * w) / 2, y + h / 2, z + 0.052, 0.18, h, 0.27, steel, 0, 5.6);
    g.box(
      x,
      y + ((f + 1) * h) / 2,
      z + 0.052,
      w + 0.18,
      0.18,
      0.27,
      steel,
      0,
      5.6,
    );
  }
}

function illuminateMural(g, x, y, north, w, h) {
  // One additive plane sits between the stone and the steel rails. Night
  // controls its brightness while depth testing preserves the dark profile.
  const geometry = new T.PlaneGeometry(w + 2.4, h + 1.65);
  geometry.translate(x, y + h / 2, north - 0.48);
  geometry.computeBoundingSphere();
  const material = new T.ShaderMaterial({
    uniforms: { night: u.night, rain: u.rain },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 glowUV;
      varying vec3 surface;
      void main(){
        glowUV=uv;
        surface=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float night,rain;
      varying vec2 glowUV;
      varying vec3 surface;
      void main(){
        float trim=(1.-smoothstep(.44,.497,abs(glowUV.x-.5)))
          *smoothstep(.016,.07,glowUV.y)*(1.-smoothstep(.91,.999,glowUV.y));
        float bottom=exp(-1.45*glowUV.y);
        float lamps=.75+.25*pow(.5+.5*cos((glowUV.x-.5)*25.13),2.);
        float d=distance(cameraPosition,surface);
        float air=exp(-d*d*(.0000035+.000022*rain)-d*(.0008+.00165*rain));
        gl_FragColor=vec4(.74,.59,.39,night*trim*(.19+.29*bottom)*lamps*air);
      }
    `,
  });
  const glow = new T.Mesh(geometry, material);
  glow.layers.set(1); // The lighting plane stays out of the depth-map pass.
  glow.matrixAutoUpdate = glow.matrixWorldAutoUpdate = false;
  scene.add(glow);
  groups.push([glow, 580]);
  for (const s of [-0.34, 0, 0.34]) {
    const X = x + s * w;
    g.box(X, y - 0.44, north - 0.34, 0.72, 0.18, 0.63, 0x564737);
    g.box(X, y - 0.35, north - 0.53, 0.62, 0.055, 0.28, 0x9f7850, 0, 2);
  }
}

function exMop(ctx, volume) {
  const { x, z, width: w, depth: d, height: h = 86 } = volume;
  const g = ctx.batch("solid", x, z, 580);
  const stone = 0xcfc6b3,
    light = 0xd8cfbd,
    shadow = 0xa1a097,
    frame = 0xbdbbb0;
  const top = h - 5.5;
  const north = z - d / 2 + 0.22,
    south = z + d / 2 - 0.22;
  outline(ctx, volume, h, "Ex Ministerio de Obras Públicas");
  g.box(x, 0.18, z, w + 0.66, 0.36, d + 0.68, 0x8c8275);
  g.box(x, top / 2, z, w - 0.44, top, d - 0.44, stone);
  g.box(x, (h + top) / 2, z - d * 0.06, w * 0.57, h - top, d * 0.53, stone);
  g.box(x, h + 0.26, z - d * 0.06, w * 0.58, 0.52, d * 0.54, shadow);
  for (const y of [1.5, 5.4, 9.12, top - 4.9, top - 0.42])
    g.box(x, y, z, w + 0.23, y > 10 ? 0.56 : 0.24, d + 0.25, light);
  for (const s of [-1, 1]) {
    for (const Z of [north - 0.15, south + 0.15])
      g.box(
        x + s * (w / 2 - 0.67),
        top * 0.545,
        Z,
        0.77,
        top * 0.892,
        0.31,
        light,
      );
    const X = x + s * (w / 2 - 0.1);
    const bays = Math.floor(d / 3.75);
    for (let k = 1; k < bays; k++) {
      const Z = z - d / 2 + (d * k) / bays;
      g.box(X, top * 0.547, Z - 0.98, 0.29, top * 0.897, 0.37, light);
      for (let floor = 0, y = 7.55; y < top - 4; y += 3.45, floor++) {
        const shade = [0x647178, 0x515c60, 0x88969b, 0x7a807e][
          (k + floor * 7) % 4
        ];
        g.box(X + s * 0.019, y, Z, 0.15, 2.11, 1.91, frame);
        g.box(
          X + s * 0.119,
          y + 0.015,
          Z,
          0.16,
          1.84,
          1.65,
          shade,
          0,
          (floor * 7 + k * 11) % 19 === 3 ? 2 : 3,
        );
        g.box(X + s * 0.21, y - 0.36, Z, 0.16, 0.09, 1.71, frame);
        if ((k * 5 + floor) % 8 === 0)
          g.box(X + s * 0.27, y - 1.14, Z + 0.4, 0.43, 0.41, 0.72, 0x898b86);
      }
    }
  }
  for (const s of [-1, 1]) {
    const Z = s < 0 ? north : south;
    const bays = Math.ceil(w / 3.45);
    const period = (w - 1.7) / bays;
    for (let k = 0; k < bays; k++) {
      const X = x - w / 2 + 0.85 + period * (k + 0.5);
      g.box(X, 2.05, Z + s * 0.12, period * 0.64, 3.38, 0.34, 0x6c6c62);
      g.box(X, 2.04, Z + s * 0.3, period * 0.48, 3.04, 0.12, 0x383e42, 0, 3);
      for (let floor = 0, y = 7.55; y < top - 4; y += 3.45, floor++) {
        const behindMural = s < 0 && y > top - 34 && Math.abs(X - x) < 12;
        const shade = behindMural
          ? [0x92938b, 0x999c95, 0xa1a098][(k + floor) % 3]
          : [0x8c9291, 0x626b70, 0x828d92, 0x93908a][(k + floor * 3) % 4];
        g.box(X, y, Z + s * 0.055, period * 0.61, 2.38, 0.23, light);
        g.box(
          X,
          y + 0.05,
          Z + s * 0.181,
          period * 0.49,
          2.08,
          0.065,
          shade,
          0,
          (floor + k * 5) % 9 === 1 ? 2 : 3,
        );
        g.box(X, y, Z + s * 0.23, 0.065, 2.12, 0.09, frame);
        g.box(X, y - 1.14, Z + s * 0.29, period * 0.65, 0.125, 0.48, light);
      }
    }
  }
  const muralWidth = Math.min(24, w * 0.88);
  const muralHeight = 31 * (muralWidth / 24);
  drawMural(
    g,
    x,
    top - 2.53 - muralHeight,
    north - 0.58,
    muralWidth,
    muralHeight,
  );
  illuminateMural(
    g,
    x,
    top - 2.53 - muralHeight,
    north,
    muralWidth,
    muralHeight,
  );
  ctx.label(
    "M O P",
    x,
    4.38,
    north - 0.32,
    5.1,
    0.64,
    PI,
    "#9b9184",
    "#e2d4bb",
    0,
  );
  // Visible transformer penthouse, communications mast, and bracing.
  g.box(
    x + w * 0.31,
    top + 1.35,
    z + d * 0.23,
    w * 0.21,
    2.7,
    d * 0.28,
    shadow,
  );
  const mz = z + d * 0.05,
    mx = x + w * 0.18;
  const metal = [0x8b392d, 0xbfb7ad];
  for (let i = 0; i < 9; i++) {
    const m = h + 0.4 + i * 2.05,
      r = 1.36 - i * 0.103,
      c = metal[i % 2];
    for (const j of [-1, 1]) {
      g.box(mx + (j * r) / 2, m + 1.035, mz + r / 2, 0.085, 2.07, 0.085, c);
      g.box(mx + (j * r) / 2, m + 1.035, mz - r / 2, 0.085, 2.07, 0.085, c);
      g.box(mx + (j * r) / 2, m + 0.02, mz, 0.073, 0.078, r, c);
      g.box(mx, m + 0.02, mz + (j * r) / 2, r, 0.078, 0.073, c);
      g.face(
        [
          [mx - r / 2, m, mz + (j * r) / 2],
          [mx - r / 2 + 0.075, m, mz + (j * r) / 2],
          [mx + r / 2, m + 2.05, mz + (j * r) / 2],
          [mx + r / 2 - 0.075, m + 2.05, mz + (j * r) / 2],
        ],
        c,
      );
    }
  }
  g.box(mx, h + 19.65, mz, 0.09, 2, 0.09, 0xc9b8ae);
  g.box(mx, h + 20.65, mz, 0.16, 0.12, 0.16, 0xe63122, 0, 4);
}

function campus(ctx, volume) {
  const { x, z, width: w, depth: d, height: h = 28.8 } = volume;
  const g = ctx.batch("solid", x, z);
  const concrete = 0xa7a7a0,
    paint = 0x2b383e,
    aluminum = 0x8c999e;
  const east = x + w / 2,
    west = x - w / 2;
  const near = z - d / 2,
    far = z + d / 2;
  const split = z + d * 0.12,
    recess = Math.min(2.46, w * 0.12);
  const courtWidth = (split - near) * 0.7,
    courtZ = near + (split - near) * 0.51;
  const portalW = Math.min(courtWidth, 20);
  const glazed = (X, Z, length, top, turn, side = 1, entry = false) => {
    const cols = Math.max(5, Math.ceil(length / 2.25));
    const spacing = length / cols;
    const tip = (t, toward = 0) =>
      turn === 0 ? [X + toward * side, Z + t] : [X + t, Z + toward * side];
    function box(t, y, width, height, depth, color, toward = 0, fx = 0) {
      const [x, z] = tip(t, toward);
      g.box(x, y, z, width, height, depth, color, turn === 0 ? PI / 2 : 0, fx);
    }
    const floor = (top - 5.5) / 6;
    const panels = [
      0x547784, 0x426372, 0x647b85, 0x65858e, 0x344957, 0x7d9299, 0x638796,
    ];
    const setBack = (t) => entry && Math.abs(Z + t - courtZ) < portalW / 2;
    box(0, (top + 5.5) / 2, length, top - 5.5, 0.21, 0x374249);
    for (let col = 0; col < cols; col++) {
      const t = -length / 2 + (col + 0.5) * spacing;
      for (let j = 0; j < 7; j++) {
        const height = j ? floor : 5.5,
          y = !j ? 2.75 : 5.5 + floor * (j - 0.5);
        const tint =
          panels[(col * 17 + j * 5 + Math.floor(length)) % panels.length];
        const inset = !j && setBack(t) ? recess : 0;
        box(
          t,
          y,
          spacing - 0.048,
          height - 0.058,
          0.105,
          tint,
          0.15 - inset,
          3,
        );
        if (inset) box(t, y, spacing, height, 0.14, paint, -inset - 0.06);
        if (j) {
          box(t, y - height / 2 + 0.21, spacing, 0.37, 0.098, 0x354958, 0.224);
          if ((col * 11 + j * 13) % 7 === 1)
            box(
              t,
              y + height * 0.17,
              spacing * 0.72,
              0.075,
              0.049,
              0xadc0bd,
              0.23,
              2,
            );
        }
        if ((col + 1) % 4 === 0)
          box(
            t,
            y + height / 2 - 0.13,
            spacing - 0.22,
            0.043,
            0.041,
            0xaebcbf,
            0.229,
          );
      }
    }
    for (let j = 0; j <= cols; j++) {
      const t = -length / 2 + j * spacing;
      box(t, (top + 5.5) / 2, 0.047, top - 5.5, 0.116, aluminum, 0.242);
      box(
        t,
        2.75,
        0.047,
        5.5,
        0.116,
        aluminum,
        setBack(t) ? 0.242 - recess : 0.242,
      );
    }
    for (let j = 0; j <= 6; j++)
      box(0, 5.5 + floor * j, length, 0.09, 0.106, aluminum, 0.242);
    box(0, top - 0.24, length + 0.067, 0.51, 0.37, paint, 0.19);
  };
  outline(ctx, volume, h, "UADE · Campus Buenos Aires");
  g.box(
    x - (recess + 0.26) / 2,
    (h - 2) / 2,
    z,
    w - recess - 0.53,
    h - 2,
    d - 0.22,
    paint,
  );
  g.box(
    x - 0.98,
    (h + 3.5) / 2,
    (near + split) / 2,
    w - 2.23,
    h - 7.5,
    split - near - 0.25,
    paint,
  );
  glazed(east - 0.15, (near + split) / 2, split - near, h, 0, 1, true);
  glazed(east - 0.82, (far + split) / 2, far - split, h - 2.6, 0);
  glazed(west + 0.18, (near + far) / 2, d, h - 2.1, 0, -1);
  glazed(x, near + 0.1, w - 0.2, h, PI / 2, -1);
  glazed(x, far - 0.1, w - 0.2, h - 2.6, PI / 2);
  g.box(
    x - w * 0.03,
    h + 0.075,
    (near + split) / 2,
    w * 0.93,
    0.23,
    split - near,
    0x6e777b,
  );
  g.box(
    x - w * 0.145,
    h + 1.25,
    (near + split) / 2,
    w * 0.35,
    2.05,
    (split - near) * 0.33,
    0x646d6c,
  );
  const L = far - split;
  g.box(x - 0.74, h - 2.47, (split + far) / 2, w * 0.93, 0.24, L, 0x71777a);
  // La Nave has a protruding concrete frame above the recessed main entrance.
  const canopy = Math.min(2.35, recess),
    portalX = east + canopy * 0.22;
  g.box(
    east + 0.03,
    5.22,
    courtZ,
    canopy * 1.58,
    0.55,
    portalW + 2.15,
    concrete,
  );
  for (const s of [-1, 1]) {
    const Z = courtZ + s * (portalW / 2 + 0.32);
    g.box(portalX, (h - 0.87) / 2, Z, 0.81, h - 0.87, 0.8, concrete);
    ctx.barrier(portalX, Z, portalX, Z, 0.52);
    g.box(east + 0.066, h - 1.3, Z, 0.41, 0.34, 0.91, 0xbdc0b9);
  }
  g.box(portalX, h - 0.82, courtZ, 0.83, 0.7, portalW + 1.43, concrete);
  g.box(east + 0.15, 3.76, courtZ, 0.38, 0.9, portalW * 0.94, 0x3d4445);
  ctx.label(
    "757",
    east + 0.358,
    3.72,
    courtZ,
    2.9,
    0.62,
    PI / 2,
    "#3d4445",
    "#f1f2ef",
    1,
  );
  ctx.label(
    "UADE",
    east + 0.254,
    7.02,
    courtZ,
    9.1,
    1.91,
    PI / 2,
    "#182638",
    "#eff7f7",
    2,
  );
  ctx.label(
    "UNIVERSIDAD ARGENTINA DE LA EMPRESA",
    east + 0.254,
    5.84,
    courtZ,
    14.8,
    0.44,
    PI / 2,
    "#25353e",
    "#e4edec",
    1,
  );
  ctx.label(
    "UADE",
    x - w * 0.22,
    h - 2.48,
    near - 0.2,
    7.4,
    1.51,
    PI,
    "#24354a",
    "#f1f8fb",
    2,
  );
  g.box(east + 0.61, 0.115, courtZ, 1.31, 0.23, portalW + 1.81, 0x939a99);
  g.box(east + 0.72, 0.032, courtZ, 1.58, 0.064, portalW + 2.07, 0x838987);
  for (let j = -3; j <= 3; j++) {
    const Z = courtZ + (j * (portalW - 1.5)) / 7;
    g.box(east + 0.25 - recess, 1.63, Z, 0.085, 3.19, 0.11, 0x69716f);
    g.box(east + 0.305 - recess, 1.39, Z + 0.33, 0.095, 0.035, 0.28, 0xced6d5);
    g.box(east + 0.56, 4.915, Z, 0.22, 0.055, 0.22, 0xf9f4de, 0, 4);
  }
}

export function buildHitosSur(ctx, { mop, uade }) {
  if (mop) exMop(ctx, mop);
  if (uade) campus(ctx, uade);
}
