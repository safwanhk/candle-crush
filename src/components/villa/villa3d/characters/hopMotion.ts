import * as THREE from "three";
import {
  SIT_BACK,
  type CastInput,
  type CastOutput,
  wrapAngle,
} from "@/components/villa/villa3d/characters/castMotion";

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;
const smooth = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};

type SitterBones = Record<"hips" | "head" | "tail", THREE.Bone>;

/** Share of each hop spent on the ground, squashing and springing */
const GROUND = 0.34;

/**
 * Movement for characters modelled sitting down. They travel in small hops:
 * on the ground the body stays put while the simulation glides on, and the
 * jump catches it up, so nobody slides across the floor.
 */
export class HopMotion {
  readonly out: CastOutput = { state: "IDLE", speed: 0, punch: [0, 0] };
  private phase = 0;
  private hopping = false;
  private ready = false;
  private px = 0;
  private pz = 0;
  private yaw = 0;
  private speed = 0;
  private yawRate = 0;
  private t: number;
  private lookAt = 0;
  private look = 0;
  private headX = 0;
  private headY = 0;
  private headZ = 0;
  private lean = 0;
  private slide = 0;
  private sit = 0;
  private seatY = 0.5;

  constructor(
    private readonly seed: number,
    private readonly hop: number,
  ) {
    this.t = (seed % 1000) / 37;
  }

  update(input: CastInput, bones: SitterBones, dt: number): CastOutput {
    if (dt <= 0) return this.out;
    this.t += dt;
    const t = this.t;
    if (!this.ready) {
      this.ready = true;
      this.px = input.x;
      this.pz = input.z;
      this.yaw = input.yaw;
    }
    const moved = Math.hypot(input.x - this.px, input.z - this.pz);
    const carried = input.carried || moved > 0.9;
    this.px = input.x;
    this.pz = input.z;
    this.speed = damp(this.speed, carried ? 0 : moved / dt, 14, dt);
    this.yawRate = damp(this.yawRate, wrapAngle(input.yaw - this.yaw) / dt, 12, dt);
    this.yaw = input.yaw;

    const fight = input.activity === "fight";
    const act = input.activity;
    const talk = act === "talk" || act === "rage";
    const lively = act === "rage" || act === "cheer" || act === "dance";
    const seated = act === "sit" || !!input.seated;
    if (seated) this.seatY = input.seatY ?? 0.5;
    this.sit = clamp(this.sit + (seated ? dt : -dt) / 0.7, 0, 1);
    const moving = this.speed > 0.1;
    const turning = Math.abs(this.yawRate) > 0.45;
    const want =
      !input.carried && !seated && (moving || turning || fight || lively);

    // A hop always finishes: legs never stop in mid-air
    const length = this.hop * (0.7 + 0.3 * clamp(this.speed, 0, 2));
    const rate = clamp(this.speed / length, fight ? 1.5 : act === "dance" ? 1.66 : 1.9, 3.6);
    if (want && !this.hopping) {
      this.hopping = true;
      this.phase = 0;
    }
    if (this.hopping) {
      const next = this.phase + rate * dt;
      if (next >= 1 && !want) this.hopping = false;
      this.phase = next >= 1 ? (want ? next % 1 : 0) : next;
    }

    const p = this.phase;
    const air = this.hopping ? clamp((p - GROUND) / (1 - GROUND), 0, 1) : 0;
    const grounded = this.hopping && p < GROUND ? p / GROUND : 0;
    const height = moving
      ? 0.1 + 0.07 * clamp(this.speed, 0, 2)
      : fight
        ? 0.07
        : 0.05;
    const arc = 4 * air * (1 - air);

    // Wind-up squash on the ground, stretch in the air
    const squash =
      Math.sin(Math.PI * grounded) * (moving || fight ? 0.12 : 0.06) -
      arc * 0.045;
    const breath = this.hopping ? 0 : Math.sin(t * 1.9) * 0.008;
    const lunge = fight ? Math.max(0, Math.sin(t * 3.3 + this.seed)) ** 4 : 0;

    const stride = moving ? this.speed / rate : 0;
    const offset = !this.hopping
      ? 0
      : p < GROUND
        ? (GROUND / 2 - p) * stride
        : (smooth(air) - 0.5) * GROUND * stride;
    this.slide = damp(this.slide, offset, 40, dt);

    const { hips, head, tail } = bones;
    // One jump carries them up onto a seat
    const up = smooth(this.sit);
    hips.position.set(
      0,
      arc * height + up * this.seatY + Math.sin(Math.PI * this.sit) * 0.22,
      this.slide + lunge * 0.12 - up * SIT_BACK,
    );
    hips.scale.set(1 + squash * 0.55, 1 - squash + breath, 1 + squash * 0.55);
    const tilt = this.hopping && moving ? Math.cos(Math.PI * air) * -0.1 * (air > 0 ? 1 : 0) + 0.05 : 0;
    this.lean = damp(this.lean, tilt + lunge * 0.24 + (fight ? 0.06 : 0), 14, dt);
    hips.rotation.set(
      this.lean,
      0,
      moving ? clamp(-this.yawRate * this.speed * 0.03, -0.1, 0.1) : act === "dance"
          ? Math.sin(t * 5.2) * 0.16
          : Math.sin(t * 0.8) * 0.01,
    );

    if (t > this.lookAt) {
      const r = (k: number) => {
        const v = Math.sin((this.seed % 9973) * 12.9898 + (Math.floor(t * 3) + k) * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      this.look = r(0) > 0.35 ? (r(7) - 0.5) * 1.1 : 0;
      this.lookAt = t + 1.6 + r(3) * 3.2;
    }
    let hx = this.hopping ? arc * 0.1 - grounded * 0.06 : 0;
    let hy = moving ? clamp(this.yawRate * 0.2, -0.4, 0.4) : this.look;
    let hz = 0;
    if (talk) {
      hy *= 0.15;
      if (input.speaking) {
        hx = Math.sin(t * 7.2) * 0.07 - 0.03;
        hz = Math.sin(t * 2.6) * 0.08;
      } else {
        hz = this.seed % 2 ? 0.1 : -0.1;
      }
    }
    if (act === "play") {
      hx = 0.08 + Math.sin(t * 9) * 0.04;
      hz = Math.sin(t * 2.7) * 0.12;
      hy *= 0.2;
    }
    if (act === "slump") hx = 0.3;
    if (fight) hy = Math.sin(t * 2.1) * 0.12;
    if (input.lookYaw != null) {
      hy = clamp(wrapAngle(input.lookYaw - this.yaw), -0.8, 0.8);
    }
    this.headX = damp(this.headX, hx - this.lean * 0.5, 9, dt);
    this.headY = damp(this.headY, hy, 5, dt);
    this.headZ = damp(this.headZ, hz, 6, dt);
    head.rotation.set(this.headX, this.headY, this.headZ);
    // Talking pops the head like the meme
    const pop = talk && input.speaking ? Math.max(0, Math.sin(t * 7.2)) * 0.05 : 0;
    head.scale.setScalar(1 + pop);
    tail.rotation.set(arc * -0.3, Math.sin(t * (talk || moving ? 9 : 3.2)) * 0.22, 0);

    this.out.speed = this.speed;
    this.out.state = moving
      ? "WALKING"
      : fight || talk
        ? "INTERACTING"
        : turning
          ? "TURNING"
          : "IDLE";
    this.out.punch[0] = lunge;
    return this.out;
  }
}
