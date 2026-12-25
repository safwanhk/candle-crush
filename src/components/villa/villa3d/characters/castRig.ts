import * as THREE from "three";

/**
 * Shared coin-head skeleton + skinned body.
 * Rest pose: standing, arms and legs straight down, facing +Z, soles on y = 0.
 * Side 0 is -X, side 1 is +X.
 */
export const RIG = {
  height: 1.78,
  hipY: 0.8,
  hipX: 0.095,
  thigh: 0.37,
  shin: 0.35,
  ankle: 0.08,
  heel: 0.06,
  ball: 0.13,
  shoulderX: 0.205,
  shoulderY: 1.165,
  upperArm: 0.25,
  foreArm: 0.23,
  neckY: 1.23,
  headY: 1.26,
  /** Coin centre above the head joint */
  coinY: 0.27,
  coinScale: 0.785,
} as const;

/** What the motion system needs to know about a body */
export type Proportions = {
  hipY: number;
  hipX: number;
  thigh: number;
  shin: number;
  /** Ankle height, and how far heel and ball sit behind and in front of it */
  ankle: number;
  heel: number;
  ball: number;
  /** Step length against the coin-head body */
  stride: number;
  /** Half the distance between the feet while walking and running */
  trackWalk: number;
  trackRun: number;
  /** Half the distance between the feet in a boxing guard */
  guardX: number;
  toeOut: number;
  /** Heel-to-toe roll, 1 = full */
  footRoll: number;
  /** Extra angle that keeps the arms off a wide body */
  splay: number;
  /** How far elbows bend, 1 = full */
  fold: number;
  /**
   * Set for short bodies whose feet cannot reach the floor from a chair:
   * how high the hips rest above the seat while the legs dangle.
   */
  seatRise?: number;
};

export const COIN_BODY: Proportions = {
  hipY: RIG.hipY,
  hipX: RIG.hipX,
  thigh: RIG.thigh,
  shin: RIG.shin,
  ankle: RIG.ankle,
  heel: RIG.heel,
  ball: RIG.ball,
  stride: 1,
  trackWalk: 0.075,
  trackRun: 0.045,
  guardX: 0.15,
  toeOut: 0.14,
  footRoll: 1,
  splay: 0,
  fold: 1,
};

const BONE_NAMES = [
  "root",
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  "clav0",
  "upperArm0",
  "foreArm0",
  "hand0",
  "thigh0",
  "shin0",
  "foot0",
  "toe0",
  "clav1",
  "upperArm1",
  "foreArm1",
  "hand1",
  "thigh1",
  "shin1",
  "foot1",
  "toe1",
] as const;

export type BoneName = (typeof BONE_NAMES)[number];
export type CastBones = Record<BoneName, THREE.Bone>;

const BONE_INDEX = Object.fromEntries(
  BONE_NAMES.map((n, i) => [n, i]),
) as Record<BoneName, number>;

export type CastSkeleton = {
  bones: CastBones;
  skeleton: THREE.Skeleton;
};

export function createCastSkeleton(): CastSkeleton {
  const bones = {} as CastBones;
  const add = (
    name: BoneName,
    parent: BoneName | null,
    x: number,
    y: number,
    z: number,
  ) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    bones[name] = b;
    if (parent) bones[parent].add(b);
  };

  add("root", null, 0, 0, 0);
  add("hips", "root", 0, RIG.hipY, 0);
  add("spine", "hips", 0, 0.1, 0);
  add("chest", "spine", 0, 0.16, 0);
  add("neck", "chest", 0, RIG.neckY - 1.06, 0);
  add("head", "neck", 0, RIG.headY - RIG.neckY, 0);
  for (const i of [0, 1] as const) {
    const s = i === 0 ? -1 : 1;
    add(`clav${i}`, "chest", s * 0.055, RIG.shoulderY - 1.06, 0);
    add(`upperArm${i}`, `clav${i}`, s * (RIG.shoulderX - 0.055), 0, 0);
    add(`foreArm${i}`, `upperArm${i}`, 0, -RIG.upperArm, 0);
    add(`hand${i}`, `foreArm${i}`, 0, -RIG.foreArm, 0);
    add(`thigh${i}`, "hips", s * RIG.hipX, 0, 0);
    add(`shin${i}`, `thigh${i}`, 0, -RIG.thigh, 0);
    add(`foot${i}`, `shin${i}`, 0, -RIG.shin, 0);
    add(`toe${i}`, `foot${i}`, 0, -0.055, RIG.ball);
  }

  bones.root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONE_NAMES.map((n) => bones[n]));
  return { bones, skeleton };
}

/* ------------------------------------------------------------------ */
/* Body geometry: smooth lofts, skin weights blended across each joint */
/* ------------------------------------------------------------------ */

type Tone = "jacket" | "trouser" | "skin" | "shoe" | "gold" | "accent" | "shell";
type Weight = [BoneName, number];
type Ring = {
  c: [number, number, number];
  /** Radius along the loft's U and V axes */
  ru: number;
  rv: number;
  w: Weight[];
  tone: Tone;
};

type Buffers = {
  pos: number[];
  skinIndex: number[];
  skinWeight: number[];
  tone: Tone[];
  index: number[];
};

const UP_AXES = {
  u: new THREE.Vector3(1, 0, 0),
  v: new THREE.Vector3(0, 0, 1),
};
const FWD_AXES = {
  u: new THREE.Vector3(1, 0, 0),
  v: new THREE.Vector3(0, 1, 0),
};

function pushVertex(
  out: Buffers,
  x: number,
  y: number,
  z: number,
  w: Weight[],
  tone: Tone,
) {
  out.pos.push(x, y, z);
  const total = w.reduce((s, e) => s + e[1], 0) || 1;
  for (let k = 0; k < 4; k++) {
    const e = w[k];
    out.skinIndex.push(e ? BONE_INDEX[e[0]] : 0);
    out.skinWeight.push(e ? e[1] / total : 0);
  }
  out.tone.push(tone);
}

/** Skin a run of rings into a closed tube. `floorY` flattens soles. */
function loft(
  out: Buffers,
  rings: Ring[],
  axes: { u: THREE.Vector3; v: THREE.Vector3 },
  segs: number,
  opts: { square?: number; floorY?: number } = {},
) {
  const base = out.pos.length / 3;
  const e = opts.square ?? 1;
  const n = rings.length;
  const cols = segs + 1;
  for (const r of rings) {
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const cu = Math.cos(a);
      const sv = Math.sin(a);
      const u = Math.sign(cu) * Math.abs(cu) ** e * r.ru;
      const v = Math.sign(sv) * Math.abs(sv) ** e * r.rv;
      const x = r.c[0] + axes.u.x * u + axes.v.x * v;
      let y = r.c[1] + axes.u.y * u + axes.v.y * v;
      const z = r.c[2] + axes.u.z * u + axes.v.z * v;
      if (opts.floorY != null) y = Math.max(opts.floorY, y);
      pushVertex(out, x, y, z, r.w, r.tone);
    }
  }
  // Winding follows the loft direction relative to U x V
  const dir = new THREE.Vector3(
    rings[n - 1].c[0] - rings[0].c[0],
    rings[n - 1].c[1] - rings[0].c[1],
    rings[n - 1].c[2] - rings[0].c[2],
  );
  const flip = dir.dot(new THREE.Vector3().crossVectors(axes.u, axes.v)) < 0;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = base + i * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (flip) out.index.push(a, c, b, b, c, d);
      else out.index.push(a, b, c, b, d, c);
    }
  }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Blend weights along a chain of bones given the joint heights between them. */
function chainWeights(
  y: number,
  chain: BoneName[],
  joints: number[],
  blend: number,
): Weight[] {
  let rest = 1;
  const out: Weight[] = [];
  for (let i = 0; i < joints.length; i++) {
    const below = 1 - smooth(joints[i] - blend, joints[i] + blend, y);
    const own = rest * (1 - below);
    if (own > 0.001) out.push([chain[i], own]);
    rest *= below;
  }
  if (rest > 0.001) out.push([chain[chain.length - 1], rest]);
  return out.slice(0, 4);
}

function buildBody(out: Buffers) {
  // Torso, crotch to neck
  const torsoChain: BoneName[] = ["neck", "chest", "spine", "hips"];
  const torsoJoints = [1.215, 1.05, 0.9];
  const torso: [number, number, number, number, Tone][] = [
    // y, halfWidth, halfDepth, zOffset, tone
    [0.705, 0.002, 0.002, 0, "trouser"],
    [0.71, 0.06, 0.055, 0, "trouser"],
    [0.735, 0.115, 0.092, -0.004, "trouser"],
    [0.785, 0.146, 0.108, -0.008, "trouser"],
    [0.835, 0.143, 0.104, -0.005, "trouser"],
    [0.868, 0.134, 0.098, 0, "trouser"],
    [0.872, 0.139, 0.102, 0, "gold"],
    [0.892, 0.138, 0.101, 0, "gold"],
    [0.896, 0.136, 0.1, 0, "jacket"],
    [0.95, 0.133, 0.096, 0.002, "jacket"],
    [1.01, 0.146, 0.104, 0.006, "jacket"],
    [1.07, 0.163, 0.112, 0.008, "jacket"],
    [1.125, 0.174, 0.112, 0.004, "jacket"],
    [1.17, 0.168, 0.1, 0, "jacket"],
    [1.205, 0.13, 0.084, -0.004, "jacket"],
    [1.226, 0.086, 0.07, -0.004, "jacket"],
    [1.236, 0.06, 0.058, 0, "skin"],
    [1.3, 0.055, 0.054, 0, "skin"],
  ];
  loft(
    out,
    torso.map(([y, ru, rv, z, tone]) => ({
      c: [0, y, z],
      ru,
      rv,
      tone,
      w: chainWeights(y, torsoChain, torsoJoints, 0.075),
    })),
    UP_AXES,
    22,
    { square: 0.92 },
  );

  for (const i of [0, 1] as const) {
    const s = i === 0 ? -1 : 1;
    const X = s * RIG.shoulderX;
    const S = RIG.shoulderY;
    const elbow = S - RIG.upperArm;
    const wrist = elbow - RIG.foreArm;

    // Sleeve
    const arm: [number, number, number, Tone][] = [
      [S + 0.052, 0.004, 0.004, "jacket"],
      [S + 0.046, 0.03, 0.032, "jacket"],
      [S + 0.026, 0.05, 0.054, "jacket"],
      [S - 0.006, 0.058, 0.064, "jacket"],
      [S - 0.06, 0.055, 0.06, "jacket"],
      [S - 0.13, 0.05, 0.054, "jacket"],
      [elbow + 0.045, 0.045, 0.047, "jacket"],
      [elbow, 0.043, 0.046, "jacket"],
      [elbow - 0.045, 0.044, 0.047, "jacket"],
      [elbow - 0.11, 0.041, 0.044, "jacket"],
      [wrist + 0.035, 0.036, 0.039, "jacket"],
      [wrist + 0.03, 0.04, 0.043, "accent"],
      [wrist + 0.006, 0.039, 0.042, "accent"],
      [wrist + 0.004, 0.026, 0.03, "skin"],
    ];
    const armChain: BoneName[] = [
      `clav${i}`,
      `upperArm${i}`,
      `foreArm${i}`,
      `hand${i}`,
    ];
    const armW = (y: number) =>
      chainWeights(y, armChain, [S + 0.075, elbow, wrist - 0.01], 0.04);
    loft(
      out,
      arm.map(([y, ru, rv, tone]) => ({
        c: [X, y, 0],
        ru,
        rv,
        tone,
        w: armW(y),
      })),
      UP_AXES,
      14,
    );

    // Hand: palm facing the thigh, relaxed curled fingers, thumb forward
    const H: Weight[] = [[`hand${i}`, 1]];
    const hand: [number, number, number, number][] = [
      // y, halfThickness(x), halfWidth(z), z offset
      [wrist + 0.012, 0.024, 0.027, 0],
      [wrist - 0.02, 0.025, 0.034, 0.002],
      [wrist - 0.055, 0.026, 0.042, 0.006],
      [wrist - 0.09, 0.025, 0.04, 0.008],
      [wrist - 0.122, 0.024, 0.035, 0.01],
      [wrist - 0.148, 0.021, 0.027, 0.012],
      [wrist - 0.16, 0.003, 0.004, 0.013],
    ];
    loft(
      out,
      hand.map(([y, ru, rv, z], k) => ({
        c: [X - s * Math.max(0, k - 2) * 0.006, y, z],
        ru,
        rv,
        tone: "skin" as Tone,
        w: H,
      })),
      UP_AXES,
      12,
      { square: 0.85 },
    );
    const thumb: [number, number, number][] = [
      [wrist - 0.022, 0.03, 0.013],
      [wrist - 0.045, 0.047, 0.015],
      [wrist - 0.072, 0.056, 0.014],
      [wrist - 0.092, 0.058, 0.01],
      [wrist - 0.098, 0.058, 0.002],
    ];
    loft(
      out,
      thumb.map(([y, z, r]) => ({
        c: [X - s * 0.008, y, z],
        ru: r,
        rv: r,
        tone: "skin" as Tone,
        w: H,
      })),
      UP_AXES,
      8,
    );

    // Trouser leg
    const LX = s * RIG.hipX;
    const knee = RIG.hipY - RIG.thigh;
    const leg: [number, number, number, number, Tone][] = [
      [0.835, 0.03, 0.04, -0.004, "trouser"],
      [0.815, 0.062, 0.08, -0.006, "trouser"],
      [0.77, 0.077, 0.092, -0.006, "trouser"],
      [0.7, 0.078, 0.09, -0.003, "trouser"],
      [0.61, 0.071, 0.08, 0.002, "trouser"],
      [0.51, 0.062, 0.068, 0.005, "trouser"],
      [knee + 0.04, 0.057, 0.062, 0.006, "trouser"],
      [knee, 0.055, 0.061, 0.006, "trouser"],
      [knee - 0.045, 0.054, 0.061, 0, "trouser"],
      [0.31, 0.054, 0.063, -0.008, "trouser"],
      [0.22, 0.049, 0.056, -0.006, "trouser"],
      [0.135, 0.046, 0.052, 0, "trouser"],
      [0.105, 0.048, 0.055, 0.002, "trouser"],
      [0.1, 0.034, 0.04, 0.002, "trouser"],
    ];
    const legChain: BoneName[] = ["hips", `thigh${i}`, `shin${i}`, `foot${i}`];
    loft(
      out,
      leg.map(([y, ru, rv, z, tone]) => ({
        c: [LX, y, z],
        ru,
        rv,
        tone,
        w: chainWeights(y, legChain, [0.825, knee, 0.075], 0.05),
      })),
      UP_AXES,
      16,
    );

    // Sneaker, heel to toe, plus a coloured sole band
    const footW = (z: number): Weight[] => {
      const t = smooth(RIG.ball - 0.03, RIG.ball + 0.03, z);
      return t <= 0.001
        ? [[`foot${i}`, 1]]
        : t >= 0.999
          ? [[`toe${i}`, 1]]
          : [
              [`foot${i}`, 1 - t],
              [`toe${i}`, t],
            ];
    };
    const upper: [number, number, number, number][] = [
      // z, halfWidth, halfHeight, centreY
      [-0.07, 0.004, 0.004, 0.05],
      [-0.066, 0.03, 0.036, 0.052],
      [-0.045, 0.045, 0.056, 0.057],
      [0, 0.049, 0.065, 0.06],
      [0.045, 0.05, 0.056, 0.053],
      [0.09, 0.053, 0.044, 0.046],
      [0.13, 0.055, 0.037, 0.042],
      [0.17, 0.05, 0.031, 0.038],
      [0.195, 0.036, 0.022, 0.034],
      [0.205, 0.004, 0.004, 0.03],
    ];
    loft(
      out,
      upper.map(([z, ru, rv, y]) => ({
        c: [LX, y, z],
        ru,
        rv,
        tone: "shoe" as Tone,
        w: footW(z),
      })),
      FWD_AXES,
      14,
      { square: 0.85, floorY: 0.012 },
    );
    const sole: [number, number][] = [
      [-0.076, 0.004],
      [-0.072, 0.034],
      [-0.05, 0.049],
      [0.04, 0.053],
      [0.13, 0.059],
      [0.175, 0.053],
      [0.202, 0.036],
      [0.21, 0.004],
    ];
    loft(
      out,
      sole.map(([z, ru]) => ({
        c: [LX, 0.0115, z],
        ru,
        rv: 0.0115,
        tone: "accent" as Tone,
        w: footW(z),
      })),
      FWD_AXES,
      12,
      { square: 0.4, floorY: 0 },
    );
  }
}

/** Rigidly attach a plain geometry to one bone, in that bone's rest space. */
function appendRigid(
  out: Buffers,
  geo: THREE.BufferGeometry,
  bone: BoneName,
  matrix: THREE.Matrix4,
  tone: Tone,
) {
  const base = out.pos.length / 3;
  const g = geo.clone().applyMatrix4(matrix);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    pushVertex(out, p.getX(i), p.getY(i), p.getZ(i), [[bone, 1]], tone);
  }
  const idx = g.index;
  if (idx) {
    for (let i = 0; i < idx.count; i++) out.index.push(base + idx.getX(i));
  } else {
    for (let i = 0; i < p.count; i++) out.index.push(base + i);
  }
  g.dispose();
}

export type HeadStyle = 0 | 1 | 2 | 3;

/** Coin housing profile, matching the original coin-pod silhouette */
function coinShell(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const th = (i / 10) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        i === 0 ? 0 : 0.332 * Math.sin(th),
        -0.01 - 0.21 * Math.cos(th),
      ),
    );
  }
  for (const [r, z] of [
    [0.33, 0.04],
    [0.324, 0.1],
    [0.31, 0.16],
    [0.295, 0.185],
    [0, 0.185],
  ]) {
    pts.push(new THREE.Vector2(r, z));
  }
  const g = new THREE.LatheGeometry(pts, 36);
  g.rotateX(Math.PI / 2);
  return g;
}

function headMatrix(
  p: [number, number, number],
  r: [number, number, number] = [0, 0, 0],
  scale = 1,
) {
  const local = new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    new THREE.Vector3(scale, scale, scale),
  );
  const head = new THREE.Matrix4().compose(
    new THREE.Vector3(0, RIG.headY + RIG.coinY, 0),
    new THREE.Quaternion(),
    new THREE.Vector3(RIG.coinScale, RIG.coinScale, RIG.coinScale),
  );
  return head.multiply(local);
}

function buildHead(out: Buffers, style: HeadStyle) {
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Matrix4,
    tone: Tone,
  ) => {
    appendRigid(out, g, "head", m, tone);
    g.dispose();
  };
  add(coinShell(), headMatrix([0, 0, 0]), "shell");
  add(
    new THREE.TorusGeometry(0.298, 0.026, 12, 40),
    headMatrix([0, 0, 0.185]),
    "accent",
  );
  add(
    new THREE.TorusGeometry(0.282, 0.008, 8, 40),
    headMatrix([0, 0, 0.196]),
    "gold",
  );
  // Back-of-head coin crest
  add(
    new THREE.CylinderGeometry(0.17, 0.18, 0.05, 28),
    headMatrix([0, 0, -0.222], [Math.PI / 2, 0, 0]),
    "shell",
  );
  add(
    new THREE.TorusGeometry(0.16, 0.014, 10, 32),
    headMatrix([0, 0, -0.247]),
    "accent",
  );

  // Chest seam and trim carried over from the original figure
  for (const [w, h, z, tone] of [
    [0.036, 0.12, 0.117, "gold"],
    [0.014, 0.096, 0.122, "accent"],
  ] as const) {
    const box = new THREE.BoxGeometry(w, h, 0.014);
    appendRigid(
      out,
      box,
      "chest",
      new THREE.Matrix4().makeTranslation(0, 1.09, z),
      tone,
    );
    box.dispose();
  }

  if (style === 1) {
    for (const s of [-1, 1]) {
      const p: [number, number, number] = [s * 0.275, 0.285, -0.03];
      add(
        new THREE.CylinderGeometry(0.086, 0.086, 0.048, 22),
        headMatrix(p, [Math.PI / 2, 0, 0]),
        "shell",
      );
      add(
        new THREE.TorusGeometry(0.086, 0.011, 8, 22),
        headMatrix([p[0], p[1], p[2] + 0.024]),
        "accent",
      );
    }
  }
  if (style === 2) {
    add(
      new THREE.TorusGeometry(0.155, 0.013, 8, 28),
      headMatrix([0, 0.31, -0.02], [Math.PI / 2, 0, 0]),
      "gold",
    );
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      add(
        new THREE.ConeGeometry(k === 0 ? 0.034 : 0.028, k === 0 ? 0.13 : 0.1, 6),
        headMatrix([
          Math.sin(a) * 0.15,
          0.31 + (k === 0 ? 0.065 : 0.05),
          -0.02 + Math.cos(a) * 0.15,
        ]),
        "gold",
      );
    }
  }
}

type SharedGeo = {
  position: THREE.BufferAttribute;
  normal: THREE.BufferAttribute;
  skinIndex: THREE.BufferAttribute;
  skinWeight: THREE.BufferAttribute;
  index: THREE.BufferAttribute;
  tone: Tone[];
};

const SHARED = new Map<HeadStyle, SharedGeo>();

/** Weld seam normals so lofts have no visible split line */
function weldNormals(g: THREE.BufferGeometry) {
  g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const map = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    const l = map.get(key);
    if (l) l.push(i);
    else map.set(key, [i]);
  }
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (const l of map.values()) {
    if (l.length < 2) continue;
    a.set(0, 0, 0);
    for (const i of l) a.add(b.fromBufferAttribute(n, i));
    // Keep genuinely hard edges (coin rims) hard
    b.fromBufferAttribute(n, l[0]);
    if (a.lengthSq() < 1e-8) continue;
    a.normalize();
    if (a.dot(b) < 0.8) continue;
    for (const i of l) n.setXYZ(i, a.x, a.y, a.z);
  }
}

function sharedGeo(style: HeadStyle): SharedGeo {
  const hit = SHARED.get(style);
  if (hit) return hit;
  const out: Buffers = {
    pos: [],
    skinIndex: [],
    skinWeight: [],
    tone: [],
    index: [],
  };
  buildBody(out);
  buildHead(out, style);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out.pos, 3));
  g.setIndex(out.index);
  weldNormals(g);
  const shared: SharedGeo = {
    position: g.attributes.position as THREE.BufferAttribute,
    normal: g.attributes.normal as THREE.BufferAttribute,
    skinIndex: new THREE.Uint16BufferAttribute(out.skinIndex, 4),
    skinWeight: new THREE.Float32BufferAttribute(out.skinWeight, 4),
    index: g.index as THREE.BufferAttribute,
    tone: out.tone,
  };
  SHARED.set(style, shared);
  return shared;
}

const BASE_TONES: Record<Exclude<Tone, "accent" | "jacket">, string> = {
  trouser: "#1b1e30",
  skin: "#10121f",
  shoe: "#e4e2ee",
  gold: "#d9b26a",
  shell: "#10121f",
};

/**
 * Body geometry for one character: shape and skinning are shared across the
 * cast, only the colour attribute is unique.
 */
export function createCastGeometry(
  style: HeadStyle,
  accentHex: string,
): THREE.BufferGeometry {
  const s = sharedGeo(style);
  const accent = new THREE.Color(accentHex);
  const jacket = new THREE.Color("#2b3050").lerp(accent, 0.2);
  const palette: Record<Tone, THREE.Color> = {
    trouser: new THREE.Color(BASE_TONES.trouser),
    skin: new THREE.Color(BASE_TONES.skin),
    shoe: new THREE.Color(BASE_TONES.shoe),
    gold: new THREE.Color(BASE_TONES.gold),
    shell: new THREE.Color(BASE_TONES.shell),
    accent,
    jacket,
  };
  const col = new Float32Array(s.tone.length * 3);
  s.tone.forEach((t, i) => palette[t].toArray(col, i * 3));

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", s.position);
  g.setAttribute("normal", s.normal);
  g.setAttribute("skinIndex", s.skinIndex);
  g.setAttribute("skinWeight", s.skinWeight);
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(s.index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.35);
  return g;
}
