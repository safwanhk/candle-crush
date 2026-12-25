import * as THREE from "three";
import {
  type CastBones,
  COIN_BODY,
  type Proportions,
} from "@/components/villa/villa3d/characters/castRig";

/** What the character is physically doing right now */
export type CastState =
  | "IDLE"
  | "WALKING"
  | "RUNNING"
  | "TURNING"
  | "LOOKING"
  | "INTERACTING"
  | "SITTING"
  | "STANDING";

/** What the simulation asks for; the state machine decides how to get there */
export type CastActivity =
  | "idle"
  | "talk"
  | "fight"
  | "sit"
  /** Shouting with both arms */
  | "rage"
  /** Arms up, bouncing */
  | "cheer"
  /** Beaten: head and arms hanging */
  | "slump"
  | "dance"
  /** Hands on the controls of a machine */
  | "play";

export type CastInput = {
  /** Ground position in the parent's space */
  x: number;
  z: number;
  yaw: number;
  activity: CastActivity;
  /** Talking: true while this character holds the floor, false while listening */
  speaking?: boolean;
  /**
   * Seat surface height, used with activity "sit". Stand with the seat
   * directly behind: feet stay put and the hips travel back onto it.
   */
  seatY?: number;
  /** On a seat while doing something else, such as talking */
  seated?: boolean;
  /** Distance from the hips to the front edge of the seat */
  ledge?: number;
  /** Boxing gloves stay on between rounds */
  gloves?: boolean;
  /** World-space yaw to look toward, null for free glances */
  lookYaw?: number | null;
  /** Being carried (elevator): keep the feet with the body, never step */
  carried?: boolean;
};

export type CastOutput = {
  state: CastState;
  speed: number;
  punch: [number, number];
};

const TAU = Math.PI * 2;
const RUN_AT = 1.65;
/** How far the hips travel back from standing to seated */
export const SIT_BACK = 0.34;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const lerp = THREE.MathUtils.lerp;
const damp = THREE.MathUtils.damp;
const frac = (v: number) => v - Math.floor(v);

export function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Step length that keeps full-length legs inside their reach at a given speed */
function stepLength(v: number) {
  const walk = 0.25 + 0.26 * Math.min(v, 1.25);
  const run = 0.27 + 0.25 * v;
  return lerp(walk, run, smooth((v - 1.3) / 0.7));
}

type Foot = {
  planted: boolean;
  /** Flat ankle position on the ground, and foot heading */
  x: number;
  z: number;
  yaw: number;
  /** Swing progress and where it started */
  u: number;
  sx: number;
  sy: number;
  sz: number;
  syaw: number;
  spitch: number;
  /** Solved ankle for this frame */
  ax: number;
  ay: number;
  az: number;
  ayaw: number;
  pitch: number;
  /** True when this plant began during a walking cycle */
  rolled: boolean;
};

const newFoot = (rig: Proportions): Foot => ({
  planted: true,
  x: 0,
  z: 0,
  yaw: 0,
  u: 0,
  sx: 0,
  sy: rig.ankle,
  sz: 0,
  syaw: 0,
  spitch: 0,
  ax: 0,
  ay: rig.ankle,
  az: 0,
  ayaw: 0,
  pitch: 0,
  rolled: false,
});

/** Ankle offset (forward, up) while the foot rolls heel -> flat -> toe */
function rollOffset(
  RIG: Proportions,
  p: number,
  strike: number,
  off: number,
) {
  if (p < 0.15) {
    const a = strike * (1 - p / 0.15);
    return {
      f: -RIG.heel + RIG.heel * Math.cos(a) - RIG.ankle * Math.sin(a),
      y: RIG.ankle * Math.cos(a) + RIG.heel * Math.sin(a),
      pitch: -a,
    };
  }
  if (p > 0.6) {
    const a = off * ((p - 0.6) / 0.4) ** 1.5;
    return {
      f: RIG.ball - RIG.ball * Math.cos(a) + RIG.ankle * Math.sin(a),
      y: RIG.ankle * Math.cos(a) + RIG.ball * Math.sin(a),
      pitch: a,
    };
  }
  return { f: 0, y: RIG.ankle, pitch: 0 };
}

/** Upper-body pose targets; every value is damped so states blend */
type Pose = {
  lean: number;
  twist: number;
  roll: number;
  headX: number;
  headY: number;
  headZ: number;
  armX: [number, number];
  armY: [number, number];
  armZ: [number, number];
  elbow: [number, number];
  handX: [number, number];
  breath: number;
};

const newPose = (): Pose => ({
  lean: 0,
  twist: 0,
  roll: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  armX: [0, 0],
  armY: [0, 0],
  armZ: [-0.09, 0.09],
  elbow: [-0.2, -0.2],
  handX: [0, 0],
  breath: 0,
});

const _qi = new THREE.Quaternion();
const _qHips = new THREE.Quaternion();
const _qT = new THREE.Quaternion();
const _qS = new THREE.Quaternion();
const _qF = new THREE.Quaternion();
const _e = new THREE.Euler();
const _hip = new THREE.Vector3();
const _ank = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _hang = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();

/** Orientation whose -Y runs along `down` and whose +Z stays near `front` */
function limbQuat(
  out: THREE.Quaternion,
  down: THREE.Vector3,
  front: THREE.Vector3,
) {
  _y.copy(down).negate();
  _z.copy(front).addScaledVector(_y, -front.dot(_y)).normalize();
  _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(_m);
}

/** Boxing punch envelope: snap out, brief hold, retract */
function punchCurve(u: number, start: number, peak: number, hold: number, end: number) {
  if (u <= start || u >= end) return 0;
  if (u < peak) return 1 - (1 - (u - start) / (peak - start)) ** 3;
  if (u <= hold) return 1;
  return 1 - ((u - hold) / (end - hold)) ** 2;
}

export class CastMotion {
  readonly out: CastOutput = { state: "IDLE", speed: 0, punch: [0, 0] };

  private feet: [Foot, Foot];
  private readonly rig: Proportions;
  private phase = 0;
  private walking = false;
  private runMix = 0;
  private ready = false;
  private px = 0;
  private pz = 0;
  private vx = 0;
  private vz = 0;
  private yaw = 0;
  private yawRate = 0;
  private t = 0;
  private hipY: number;
  private sit = 0;
  private seatY = 0.5;
  private amp = 0;
  private shiftX = 0;
  private weightSide = 1;
  private weightAt = 0;
  private lookAt = 0;
  private look = 0;
  private lookPitch = 0;
  private pose = newPose();
  private readonly seed: number;
  private readonly stance: 1 | -1;

  constructor(seed: number, rig: Proportions = COIN_BODY) {
    this.seed = seed;
    this.rig = rig;
    this.feet = [newFoot(rig), newFoot(rig)];
    this.hipY = rig.hipY - 0.02;
    this.stance = seed % 2 === 0 ? 1 : -1;
    this.t = (seed % 1000) / 37;
  }

  private rand(k: number) {
    return frac(Math.sin((this.seed % 9973) * 12.9898 + k * 78.233) * 43758.5453);
  }

  /** Where foot i belongs when standing still */
  private neutral(i: 0 | 1, x: number, z: number, yaw: number, activity: CastActivity) {
    const RIG = this.rig;
    const s = i === 0 ? -1 : 1;
    let side = s * (RIG.hipX + 0.012);
    let fwd = 0;
    let toe = s * RIG.toeOut;
    if (activity === "fight") {
      side = s * RIG.guardX;
      fwd = -s * this.stance * 0.15;
      toe = s * (RIG.toeOut + 0.16);
    } else if (activity === "dance" || activity === "rage") {
      side = s * (RIG.hipX + 0.05);
    } else if (activity === "sit") {
      side = s * (RIG.hipX + 0.025);
      fwd = 0.03;
    }
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    return {
      x: x + cos * side + sin * fwd,
      z: z - sin * side + cos * fwd,
      yaw: yaw + toe,
    };
  }

  private resetFeet(input: CastInput) {
    for (const i of [0, 1] as const) {
      const n = this.neutral(i, input.x, input.z, input.yaw, input.activity);
      const f = this.feet[i];
      Object.assign(f, newFoot(this.rig), n, { ax: n.x, az: n.z, ayaw: n.yaw });
    }
    this.walking = false;
  }

  private lift(f: Foot) {
    f.planted = false;
    f.u = 0;
    f.sx = f.ax;
    f.sy = f.ay;
    f.sz = f.az;
    f.syaw = f.ayaw;
    f.spitch = f.pitch;
  }

  update(input: CastInput, bones: CastBones, dt: number): CastOutput {
    if (dt <= 0) return this.out;
    const RIG = this.rig;
    const reach = (RIG.thigh + RIG.shin) * 0.992;
    this.t += dt;
    const t = this.t;

    if (!this.ready) {
      this.ready = true;
      this.px = input.x;
      this.pz = input.z;
      this.yaw = input.yaw;
      this.resetFeet(input);
    }

    /* ---- Measured body motion ---- */
    let dx = input.x - this.px;
    let dz = input.z - this.pz;
    const jumped = Math.hypot(dx, dz) > 0.9;
    if (jumped || input.carried) {
      // Relocated or carried: feet travel with the body
      for (const f of this.feet) {
        f.x += dx;
        f.z += dz;
        f.ax += dx;
        f.az += dz;
        f.sx += dx;
        f.sz += dz;
      }
      dx = 0;
      dz = 0;
      if (jumped) this.resetFeet(input);
    }
    this.px = input.x;
    this.pz = input.z;
    this.vx = damp(this.vx, dx / dt, 16, dt);
    this.vz = damp(this.vz, dz / dt, 16, dt);
    const speed = Math.hypot(this.vx, this.vz);
    const dyaw = wrapAngle(input.yaw - this.yaw);
    this.yaw = input.yaw;
    this.yawRate = damp(this.yawRate, dyaw / dt, 12, dt);
    const yaw = this.yaw;

    /* ---- State machine ---- */
    const wantSit = input.activity === "sit" || !!input.seated;
    if (wantSit) this.seatY = input.seatY ?? 0.5;
    const sitGoal = wantSit && speed < 0.15 ? 1 : 0;
    this.sit = clamp01(this.sit + Math.sign(sitGoal - this.sit) * Math.min(Math.abs(sitGoal - this.sit), dt / 1.05));
    const wasWalking = this.walking;
    // Boxers shuffle with short corrective steps instead of a walk cycle
    this.walking =
      input.activity !== "fight" && (wasWalking ? speed > 0.07 : speed > 0.13);
    if (this.walking !== wasWalking) {
      // A foot caught mid-air starts a fresh swing from where it is
      for (const f of this.feet) if (!f.planted) this.lift(f);
    }
    this.runMix = damp(this.runMix, speed > RUN_AT ? 1 : 0, 6, dt);

    if (t > this.lookAt) {
      const k = Math.floor(t * 3);
      const glance = this.rand(k) > 0.35;
      this.look = glance ? (this.rand(k + 7) - 0.5) * 1.5 : 0;
      this.lookPitch = glance ? (this.rand(k + 13) - 0.45) * 0.22 : 0;
      this.lookAt = t + 1.6 + this.rand(k + 3) * 3.2;
    }

    let state: CastState;
    if (wantSit || this.sit > 0.001) {
      state = sitGoal ? "SITTING" : "STANDING";
    } else if (this.walking) {
      state = speed > RUN_AT ? "RUNNING" : "WALKING";
    } else if (input.activity !== "idle" && input.activity !== "sit") {
      state = "INTERACTING";
    } else if (Math.abs(this.yawRate) > 0.5) {
      state = "TURNING";
    } else {
      state = Math.abs(this.look) > 0.3 ? "LOOKING" : "IDLE";
    }
    this.out.state = state;
    this.out.speed = speed;

    /* ---- Footfall planning ---- */
    const run = this.runMix;
    const duty = lerp(0.6, 0.36, run);
    const cadence = speed / Math.max(0.2, stepLength(speed) * RIG.stride);
    const cycle = Math.max(0.2, cadence / 2);
    const strike = lerp(0.31, 0.12, run) * smooth(speed / 0.9) * RIG.footRoll;
    const off = lerp(0.7, 0.78, run) * smooth(speed / 0.9) * RIG.footRoll;

    if (this.walking && !input.carried) {
      if (this.amp === 0) {
        // Starting: the airborne or rear foot leads
        const f0 = this.feet[0];
        const f1 = this.feet[1];
        const ux = this.vx / (speed || 1);
        const uz = this.vz / (speed || 1);
        const behind = (f: Foot) => (f.x - input.x) * ux + (f.z - input.z) * uz;
        const lead = !f0.planted ? 0 : !f1.planted ? 1 : behind(f0) <= behind(f1) ? 0 : 1;
        const lf = this.feet[lead];
        const u = lf.planted ? 0 : lf.u;
        this.phase = frac(duty + u * (1 - duty) + 0.0001 - lead * 0.5);
      }
      this.phase = frac(this.phase + cycle * dt);
    }
    this.amp = this.walking ? Math.min(1, this.amp + dt * 5) : 0;

    for (const i of [0, 1] as const) {
      const f = this.feet[i];
      const p = frac(this.phase + i * 0.5);
      let goal = this.neutral(i, input.x, input.z, yaw, input.activity);
      let landing = { f: 0, y: RIG.ankle as number, pitch: 0 };

      if (this.walking) {
        const s = i === 0 ? -1 : 1;
        const stanceT = duty / cycle;
        const swingLeft = (1 - f.u) * ((1 - duty) / cycle);
        // Turn-aware prediction of where the body will be mid-stance
        const ahead = swingLeft + stanceT * 0.5;
        const bend = clamp(this.yawRate * ahead * 0.5, -0.6, 0.6);
        const c = Math.cos(bend);
        const sn = Math.sin(bend);
        const pvx = this.vx * c + this.vz * sn;
        const pvz = this.vz * c - this.vx * sn;
        const fy = yaw + clamp(this.yawRate * ahead, -0.8, 0.8);
        const lat = s * lerp(RIG.trackWalk, RIG.trackRun, run);
        goal = {
          x: input.x + pvx * ahead + Math.cos(fy) * lat,
          z: input.z + pvz * ahead - Math.sin(fy) * lat,
          yaw: fy + s * RIG.toeOut * 0.64,
        };
        landing = rollOffset(RIG, 0, strike, off);
        if (f.planted && p >= duty) this.lift(f);
      } else if (f.planted && !input.carried) {
        // Standing: take a small corrective step when the stance is wrong
        const other = this.feet[1 - i];
        const err = Math.hypot(f.x - goal.x, f.z - goal.z);
        const yerr = Math.abs(wrapAngle(f.yaw - goal.yaw));
        const oErrN = this.neutral((1 - i) as 0 | 1, input.x, input.z, yaw, input.activity);
        const oErr =
          Math.hypot(other.x - oErrN.x, other.z - oErrN.z) +
          Math.abs(wrapAngle(other.yaw - oErrN.yaw)) * 0.2;
        if (
          other.planted &&
          (err > 0.075 || yerr > 0.42) &&
          err + yerr * 0.2 >= oErr
        ) {
          this.lift(f);
        }
      }

      if (!f.planted) {
        if (this.walking) {
          const u = p >= duty ? (p - duty) / (1 - duty) : 1;
          f.u = Math.max(f.u, u);
        } else {
          f.u = Math.min(1, f.u + dt / (input.activity === "fight" ? 0.22 : 0.34));
        }
        const e = smooth(f.u);
        const gx = goal.x + Math.sin(goal.yaw) * landing.f;
        const gz = goal.z + Math.cos(goal.yaw) * landing.f;
        const travel = Math.hypot(gx - f.sx, gz - f.sz);
        const height =
          lerp(0.045, 0.15, run) * clamp(travel / 0.45, 0.45, 1.15);
        f.ax = lerp(f.sx, gx, e);
        f.az = lerp(f.sz, gz, e);
        f.ay = lerp(f.sy, landing.y, e) + Math.sin(Math.PI * f.u) * height;
        f.ayaw = f.syaw + wrapAngle(goal.yaw - f.syaw) * e;
        f.pitch =
          lerp(f.spitch, landing.pitch, smooth(f.u * 1.25)) +
          Math.sin(Math.PI * f.u) * 0.12 * run;
        // Neither heel nor ball may dip below the floor while swinging
        const tilt = Math.abs(f.pitch);
        f.ay = Math.max(
          f.ay,
          RIG.ankle * Math.cos(tilt) +
            (f.pitch > 0 ? RIG.ball : RIG.heel) * Math.sin(tilt),
        );
        if (f.u >= 1) {
          f.planted = true;
          f.x = goal.x;
          f.z = goal.z;
          f.yaw = goal.yaw;
          f.rolled = this.walking;
        }
      }
      if (f.planted) {
        let r = { f: 0, y: RIG.ankle as number, pitch: 0 };
        if (this.walking && p < duty) {
          const q = p / duty;
          r = rollOffset(RIG, f.rolled ? q : Math.max(q, 0.16), strike, off);
        } else if (Math.abs(f.pitch) > 0.002) {
          // Stopped mid-roll: settle the foot flat about the same contact point
          const a = damp(f.pitch, 0, 14, dt);
          r =
            a >= 0
              ? {
                  f: RIG.ball - RIG.ball * Math.cos(a) + RIG.ankle * Math.sin(a),
                  y: RIG.ankle * Math.cos(a) + RIG.ball * Math.sin(a),
                  pitch: a,
                }
              : {
                  f: -RIG.heel + RIG.heel * Math.cos(-a) - RIG.ankle * Math.sin(-a),
                  y: RIG.ankle * Math.cos(-a) + RIG.heel * Math.sin(-a),
                  pitch: a,
                };
        }
        f.ax = f.x + Math.sin(f.yaw) * r.f;
        f.az = f.z + Math.cos(f.yaw) * r.f;
        f.ay = r.y;
        f.ayaw = f.yaw;
        f.pitch = r.pitch;
      }
    }

    /* ---- Pelvis ---- */
    const gait = this.walking ? smooth(this.amp) * smooth(speed / 0.8) : 0;
    const mid = this.phase - duty * 0.5;
    const bob =
      Math.cos(2 * TAU * mid) * lerp(0.016, -0.035, run) * gait;
    const fight = input.activity === "fight" && !this.walking ? 1 : input.activity === "fight" ? 0.8 : 0;
    if (t > this.weightAt) {
      this.weightSide *= -1;
      this.weightAt = t + 3.5 + this.rand(Math.floor(t)) * 4;
    }
    const wantShift = this.walking
      ? -Math.cos(TAU * mid) * 0.024 * gait * (1 - run * 0.5)
      : fight
        ? Math.sin(t * 4.2) * 0.022
        : input.activity === "dance"
          ? Math.sin(t * 5.2) * 0.05
          : this.weightSide * 0.028 * (1 - this.sit);
    this.shiftX = damp(
      this.shiftX,
      wantShift,
      this.walking || input.activity === "dance" ? 18 : 2.6,
      dt,
    );
    // Knees pump under strong feelings
    const pump = this.walking
      ? 0
      : input.activity === "cheer"
        ? 0.075 * (1 - Math.abs(Math.sin(t * 5.5)))
        : input.activity === "rage"
          ? 0.04 * (1 - Math.abs(Math.sin(t * 8)))
          : input.activity === "dance"
            ? 0.05 * (0.5 + 0.5 * Math.cos(t * 10.4))
            : input.activity === "slump"
              ? 0.05
              : 0;

    const base =
      RIG.hipY -
      lerp(0.02, lerp(0.038, 0.07, run), gait) -
      fight * (0.075 - Math.abs(Math.sin(t * 4.2)) * 0.022) +
      bob -
      pump;
    const sitE = smooth(this.sit);
    // Short bodies hop up and let their legs dangle; tall ones lower themselves
    const perch = RIG.seatRise != null;
    let hipY = lerp(base, this.seatY + (RIG.seatRise ?? 0.095), sitE);
    if (perch) hipY += Math.sin(Math.PI * this.sit) * 0.16;
    // Hips lead backwards before they drop, as when lowering onto a chair
    const hipZ = -SIT_BACK * smooth(this.sit * 1.25);

    const hipYaw =
      Math.cos(TAU * this.phase) * lerp(0.1, 0.17, run) * gait +
      fight * this.stance * 0.35;
    const hipRoll = this.walking
      ? -Math.cos(TAU * mid) * 0.045 * gait
      : (this.shiftX / 0.028) * 0.03 * (1 - this.sit) * (1 - fight);

    _qHips.setFromEuler(_e.set(sitE * -0.1 + run * gait * 0.06, hipYaw, hipRoll));

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    // Never ask a leg to reach further than it is long
    for (const i of [0, 1] as const) {
      const f = this.feet[i];
      _hip.set((i === 0 ? -1 : 1) * RIG.hipX, 0, 0).applyQuaternion(_qHips);
      const wx = f.ax - input.x;
      const wz = f.az - input.z;
      const lx = wx * cos - wz * sin - (_hip.x + this.shiftX);
      const lz = wx * sin + wz * cos - (_hip.z + hipZ);
      const h2 = reach * reach - lx * lx - lz * lz;
      const top = f.ay + Math.sqrt(Math.max(0.04, h2)) - _hip.y;
      if (top < hipY && !(perch && this.sit > 0)) hipY = top;
    }
    // Drop immediately when a leg needs it, rise smoothly
    this.hipY = hipY < this.hipY ? hipY : damp(this.hipY, hipY, 22, dt);

    bones.root.rotation.y = 0;
    bones.hips.position.set(this.shiftX, this.hipY, hipZ);
    bones.hips.quaternion.copy(_qHips);

    /* ---- Legs: two-bone IK onto the planned feet ---- */
    for (const i of [0, 1] as const) {
      const f = this.feet[i];
      const s = i === 0 ? -1 : 1;
      _hip
        .set(s * RIG.hipX, 0, 0)
        .applyQuaternion(_qHips)
        .add(bones.hips.position);
      const wx = f.ax - input.x;
      const wz = f.az - input.z;
      _ank.set(wx * cos - wz * sin, f.ay, wx * sin + wz * cos);
      // Legs hang over a chair's edge, or stretch out along a deep sofa
      const deep = clamp01(((input.ledge ?? 0.2) - RIG.thigh) / 0.1);
      if (perch && sitE > 0) {
        const swing =
          0.18 + deep * 1.12 + Math.sin(t * 2.1 + i * 2.4) * 0.12 * (1 - deep * 0.7);
        _hang.set(
          s * (RIG.hipX + 0.02),
          _hip.y - 0.02 - Math.cos(swing) * RIG.shin,
          _hip.z + RIG.thigh * 0.95 + Math.sin(swing) * RIG.shin * 0.95,
        );
        _ank.lerp(_hang, sitE);
      }
      _dir.subVectors(_ank, _hip);
      const d = clamp(_dir.length(), 0.12, reach);
      _dir.normalize();
      const rel = wrapAngle(f.ayaw - yaw);
      const kneeYaw = clamp(rel * 0.6, -0.7, 0.7) + s * 0.05 * (1 + this.sit * 2);
      _pole.set(Math.sin(kneeYaw), 0, Math.cos(kneeYaw));
      _x.copy(_pole).addScaledVector(_dir, -_pole.dot(_dir)).normalize();
      const cosA = clamp(
        (RIG.thigh ** 2 + d * d - RIG.shin ** 2) / (2 * RIG.thigh * d),
        -1,
        1,
      );
      const a = Math.acos(cosA);
      _knee.copy(_dir).multiplyScalar(Math.cos(a)).addScaledVector(_x, Math.sin(a));

      // When the thigh nears horizontal, keep its front facing up-and-forward
      _pole.y = Math.max(0, _knee.z) * 0.9;
      const thighDir = _knee.clone();
      limbQuat(_qT, thighDir, _pole);
      _knee.multiplyScalar(RIG.thigh).add(_hip);
      _dir.multiplyScalar(d).add(_hip).sub(_knee).normalize();
      _pole.set(Math.sin(kneeYaw), 0, Math.cos(kneeYaw));
      if (_dir.z < -0.3) _pole.y = _dir.z * 0.6;
      limbQuat(_qS, _dir, _pole);
      const flex = perch ? lerp(f.pitch, -0.12 - deep * 0.95, sitE) : f.pitch;
      _qF.setFromEuler(_e.set(flex, rel, 0, "YXZ"));
      _e.order = "XYZ";

      _qi.copy(_qHips).invert();
      bones[`thigh${i}`].quaternion.copy(_qi).multiply(_qT);
      _qi.copy(_qT).invert();
      bones[`shin${i}`].quaternion.copy(_qi).multiply(_qS);
      _qi.copy(_qS).invert();
      bones[`foot${i}`].quaternion.copy(_qi).multiply(_qF);
      bones[`toe${i}`].rotation.x =
        -Math.max(0, f.pitch);
    }

    this.upperBody(input, bones, dt, { gait, run, hipYaw, hipRoll, fight, sitE });
    return this.out;
  }

  private upperBody(
    input: CastInput,
    bones: CastBones,
    dt: number,
    g: {
      gait: number;
      run: number;
      hipYaw: number;
      hipRoll: number;
      fight: number;
      sitE: number;
    },
  ) {
    const t = this.t;
    const to = newPose();
    const swing = Math.cos(TAU * this.phase);
    const { gait, run } = g;
    this.out.punch[0] = 0;
    this.out.punch[1] = 0;
    let armRate = 11;
    /** 0..1 per arm: a straight punch pulls a wide arm in front of the body */
    const straight: [number, number] = [0, 0];

    // Quiet life: breathing, tiny sway, loose arms
    to.breath = Math.sin(t * 1.75);
    to.lean = 0.02 + to.breath * 0.006;
    const loose = Math.sin(t * 0.9 + 1) * 0.025;
    to.armX = [0.02 + loose, 0.02 - loose];
    to.elbow = [-0.24 + loose, -0.24 - loose];
    to.headY = this.look;
    to.headX = this.lookPitch;
    to.twist = this.look * 0.18;

    if (gait > 0) {
      const a = lerp(0.36, 0.78, run) * gait;
      to.armX = [
        lerp(to.armX[0], swing * a - run * 0.1, gait),
        lerp(to.armX[1], -swing * a - run * 0.1, gait),
      ];
      // Elbows close as the arm comes forward
      to.elbow = [
        lerp(to.elbow[0], lerp(-0.34 + swing * 0.2, -1.5 + swing * 0.22, run), gait),
        lerp(to.elbow[1], lerp(-0.34 - swing * 0.2, -1.5 - swing * 0.22, run), gait),
      ];
      to.armZ = [-0.08 - run * 0.08, 0.08 + run * 0.08];
      to.lean += lerp(0.045, 0.17, run) * gait;
      to.twist = -g.hipYaw * 0.9;
      to.headY = clamp(this.yawRate * 0.22, -0.5, 0.5) + this.look * 0.35;
      to.headX = -to.lean * 0.6 + this.lookPitch * 0.3;
      // Bank gently into turns
      to.roll = clamp(-this.yawRate * this.out.speed * 0.02, -0.08, 0.08);
      armRate = 20;
    } else if (Math.abs(this.yawRate) > 0.3 && !g.fight) {
      // Head and chest lead a turn on the spot
      to.headY = clamp(this.yawRate * 0.28, -0.6, 0.6);
      to.twist = clamp(this.yawRate * 0.1, -0.22, 0.22);
    }

    if (g.sitE > 0) {
      const mid = Math.sin(Math.PI * this.sit);
      to.lean += mid * 0.5 + g.sitE * 0.02;
      to.headX -= mid * 0.22;
      for (const i of [0, 1] as const) {
        to.armX[i] = lerp(to.armX[i], 0.04, g.sitE);
        to.elbow[i] = lerp(to.elbow[i], -1.28, g.sitE);
        to.armZ[i] = (i === 0 ? -1 : 1) * lerp(0.09, 0.07, g.sitE);
      }
    }

    if (input.activity === "talk") {
      const k = 1 - gait * 0.75;
      if (input.speaking) {
        // Gesture in phrases: one hand leads, then rests, then the other
        const phrase = Math.floor(t / 1.9);
        const u = frac(t / 1.9);
        const env = Math.sin(Math.PI * smooth(u)) ** 0.8;
        const lead = this.rand(phrase) > 0.5 ? 1 : 0;
        const both = this.rand(phrase + 5) > 0.62;
        const beat = Math.sin(t * 7.2) * 0.09;
        for (const i of [0, 1] as const) {
          const w = (i === lead ? 1 : both ? 0.85 : 0.18) * env * k;
          const s = i === 0 ? -1 : 1;
          to.armX[i] = lerp(to.armX[i], -0.5 + beat, w);
          to.armZ[i] = lerp(to.armZ[i], s * (0.2 + this.rand(phrase + i) * 0.22), w);
          to.elbow[i] = lerp(to.elbow[i], -1.35 + beat * 1.6, w);
          to.handX[i] = -0.25 * w;
        }
        to.headX = Math.sin(t * 3.4) * 0.045;
        to.headZ = Math.sin(t * 1.3) * 0.05;
        to.twist += (lead ? 1 : -1) * 0.07 * env;
      } else {
        // Listening: still body, occasional nod, slight head tilt
        const nod = Math.max(0, Math.sin(t * 0.85)) ** 6;
        to.headX = Math.sin(t * 6.5) * 0.1 * nod;
        to.headZ = 0.07 * this.stance;
        to.armX = [-0.1, -0.1];
        const bend = lerp(-0.42, -1.1, g.sitE);
        to.elbow = [bend, bend];
      }
      to.headY *= 0.15;
    }

    if (gait < 0.4) this.moods(input.activity, to);
    if (input.activity === "rage" || input.activity === "dance") armRate = 20;

    if (input.lookYaw != null) {
      to.headY = clamp(wrapAngle(input.lookYaw - this.yaw), -1, 1);
      to.headX = 0;
    }

    if (g.fight) {
      armRate = 26;
      const st = this.stance;
      // Orthodox (+1) leads with side 0, southpaw with side 1
      const lead = st === 1 ? 0 : 1;
      const rear = 1 - lead;
      const sgn = (i: number) => (i === 0 ? -1 : 1);
      to.lean = 0.17;
      to.twist = -g.hipYaw * 0.35;
      to.headY = -g.hipYaw * 0.65;
      to.headX = 0.02;
      to.armX = [-0.72, -0.72];
      to.elbow = [-2.05, -2.05];
      to.armZ = [0.1, -0.1];

      const beatLen = 0.95;
      const c = t / beatLen;
      const beat = ((Math.floor(c) % 5) + 5) % 5;
      const u = frac(c);
      if (beat === 0 || beat === 1) {
        const i = beat === 0 ? lead : rear;
        const p = punchCurve(u, 0.08, 0.32, 0.4, 0.78);
        to.armX[i] = lerp(-0.72, -1.52, p);
        to.elbow[i] = lerp(-2.05, -0.12, p);
        straight[i] = p;
        to.armZ[i] = lerp(to.armZ[i], 0, p);
        to.twist += sgn(i) * -1 * p * (beat === 0 ? 0.22 : 0.55) * -1;
        to.lean += p * 0.08;
        this.out.punch[i as 0 | 1] = p;
      } else if (beat === 2) {
        const p = punchCurve(u, 0.1, 0.36, 0.44, 0.82);
        to.armX[lead] = lerp(-0.72, -1.4, p);
        to.armY[lead] = -sgn(lead) * p * 0.8;
        to.elbow[lead] = lerp(-2.05, -1.35, p);
        to.twist += sgn(lead) * p * 0.5;
        this.out.punch[lead as 0 | 1] = p;
      } else if (beat === 3) {
        const slip = Math.sin(Math.PI * smooth(u));
        to.roll = st * slip * 0.24;
        to.lean += slip * 0.16;
      }
    }

    // Wide bodies carry their arms further out and cannot fold them as far
    for (const i of [0, 1] as const) {
      const s = i === 0 ? -1 : 1;
      to.armZ[i] += s * this.rig.splay * (1 - straight[i]);
      to.elbow[i] *= this.rig.fold;
    }

    const p = this.pose;
    const d = (a: number, b: number, r: number) => damp(a, b, r, dt);
    p.lean = d(p.lean, to.lean, 8);
    p.twist = d(p.twist, to.twist, gait > 0 || g.fight ? 18 : 5);
    p.roll = d(p.roll, to.roll, 7);
    p.headX = d(p.headX, to.headX, 6);
    p.headY = d(p.headY, to.headY, 4.5);
    p.headZ = d(p.headZ, to.headZ, 4);
    p.breath = to.breath;
    for (const i of [0, 1] as const) {
      p.armX[i] = d(p.armX[i], to.armX[i], armRate);
      p.armY[i] = d(p.armY[i], to.armY[i], armRate);
      p.armZ[i] = d(p.armZ[i], to.armZ[i], armRate);
      p.elbow[i] = d(p.elbow[i], to.elbow[i], armRate);
      p.handX[i] = d(p.handX[i], to.handX[i], armRate);
    }

    // Spine undoes pelvis tilt so the chest and head stay level
    bones.spine.rotation.set(p.lean * 0.45 + g.sitE * 0.1, p.twist * 0.45 - g.hipYaw * 0.5, p.roll * 0.5 - g.hipRoll * 0.6);
    bones.chest.rotation.set(p.lean * 0.55, p.twist * 0.55 - g.hipYaw * 0.5, p.roll * 0.5 - g.hipRoll * 0.4);
    const breathe = 1 + p.breath * 0.011;
    bones.chest.scale.set(breathe, 1, breathe);
    bones.neck.rotation.set(p.headX * 0.35 - p.lean * 0.4, p.headY * 0.35 - p.twist * 0.5, p.headZ * 0.4 - p.roll * 0.5);
    bones.head.rotation.set(p.headX * 0.65 - p.lean * 0.4, p.headY * 0.65 - p.twist * 0.5, p.headZ * 0.6 - p.roll * 0.4);
    for (const i of [0, 1] as const) {
      const s = i === 0 ? -1 : 1;
      bones[`clav${i}`].rotation.set(0, 0, s * (p.breath * 0.012 + Math.max(0, -p.armX[i] - 0.6) * 0.12));
      bones[`upperArm${i}`].rotation.set(p.armX[i], p.armY[i], p.armZ[i]);
      bones[`foreArm${i}`].rotation.set(p.elbow[i], 0, 0);
      bones[`hand${i}`].rotation.set(p.handX[i], 0, s * -0.05);
    }
  }

  /** Whole-body feelings, laid over the quiet standing pose */
  private moods(activity: CastActivity, to: Pose) {
    const t = this.t;
    if (activity === "rage") {
      // Fists shaking, one arm at a time pointing the blame
      const lead = this.rand(Math.floor(t / 1.3)) > 0.5 ? 1 : 0;
      for (const i of [0, 1] as const) {
        const shake = Math.sin(t * 15 + i * 2) * 0.22;
        to.armX[i] = (i === lead ? -1.75 : -0.95) + shake;
        to.elbow[i] = (i === lead ? -0.55 : -1.5) + shake * 0.8;
        to.armZ[i] = (i === 0 ? -1 : 1) * 0.12;
      }
      to.lean = 0.14 + Math.sin(t * 8) * 0.04;
      to.headX = -0.06 + Math.sin(t * 9) * 0.07;
      to.headY = Math.sin(t * 6.3) * 0.16;
      to.headZ = Math.sin(t * 4.1) * 0.07;
      to.twist = (lead ? 1 : -1) * 0.14;
    } else if (activity === "cheer") {
      for (const i of [0, 1] as const) {
        to.armX[i] = -2.55 + Math.sin(t * 11 + i * 1.4) * 0.22;
        to.elbow[i] = -0.35;
        to.armZ[i] = (i === 0 ? -1 : 1) * 0.1;
      }
      to.lean = -0.05;
      to.headX = -0.16;
      to.headY = 0;
    } else if (activity === "slump") {
      to.lean = 0.3;
      to.headX = 0.38;
      to.headY = Math.sin(t * 1.5) * 0.16;
      to.armX = [-0.25, -0.25];
      to.elbow = [-0.12, -0.12];
    } else if (activity === "dance") {
      const b = t * 5.2;
      for (const i of [0, 1] as const) {
        const up = 0.5 + 0.5 * Math.sin(b + i * Math.PI);
        to.armX[i] = lerp(-0.5, -1.9, up);
        to.elbow[i] = lerp(-1.4, -0.7, up);
      }
      to.twist = Math.sin(b) * 0.24;
      to.roll = Math.sin(b) * 0.09;
      to.headZ = Math.sin(b + 0.5) * 0.12;
      to.headX = Math.abs(Math.sin(b)) * 0.1;
    } else if (activity === "play") {
      const heat = this.rand(Math.floor(t / 2.3));
      for (const i of [0, 1] as const) {
        const tap = Math.sin(t * (11 + i * 3) + i) * 0.1;
        to.armX[i] = -0.85 + tap;
        to.elbow[i] = -0.8 - tap;
        to.armZ[i] = (i === 0 ? 1 : -1) * 0.12;
      }
      to.lean = 0.1 + heat * 0.08;
      to.roll = Math.sin(t * 2.7) * 0.08 * heat;
      to.headX = 0.08;
      to.headY = Math.sin(t * 3.1) * 0.07;
    }
  }

  /** Where each sole currently bears weight; used to measure foot sliding */
  contacts() {
    return this.feet.map((f) => ({
      planted: f.planted,
      x: f.x,
      z: f.z,
      ankle: [f.ax, f.ay, f.az] as [number, number, number],
      pitch: f.pitch,
      yaw: f.ayaw,
    }));
  }
}
