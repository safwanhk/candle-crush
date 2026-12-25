import * as THREE from "three";
import {
  type BoneName,
  type CastBones,
  type Proportions,
} from "@/components/villa/villa3d/characters/castRig";

/**
 * Rest pose of the Blender-made cast (blender/characters/export_walk.py):
 * standing with the arms held out, facing +Z, soles on y = 0. Side 1 is +X.
 */
export type ToyBody = Proportions & {
  shoulder: [number, number];
  upperArm: number;
  foreArm: number;
  /** Angle of the modelled arms away from straight down */
  armAngle: number;
  neckY: number;
  headY: number;
  capeY: number;
  tail: [number, number, number];
};

const LEGS = {
  hipX: 0.14,
  ankle: 0.12,
  heel: 0.13,
  ball: 0.17,
  stride: 0.62,
  trackWalk: 0.135,
  trackRun: 0.12,
  guardX: 0.2,
  toeOut: 0.02,
  footRoll: 0.55,
  seatRise: 0.1,
};

const PLUSH: ToyBody = {
  ...LEGS,
  hipY: 0.56,
  thigh: 0.22,
  shin: 0.22,
  splay: 0.4,
  fold: 0.72,
  shoulder: [0.19, 0.985],
  upperArm: 0.2,
  foreArm: 0.188,
  armAngle: 0.727,
  neckY: 1.05,
  headY: 1.12,
  capeY: 1.05,
  tail: [0, 0.6, -0.17],
};

/** SPX is a coin on long limbs */
const COIN: ToyBody = {
  ...LEGS,
  hipY: 0.67,
  thigh: 0.28,
  shin: 0.27,
  stride: 0.74,
  splay: 0.34,
  fold: 0.8,
  shoulder: [0.35, 1],
  upperArm: 0.13,
  foreArm: 0.161,
  armAngle: 0.602,
  neckY: 1.05,
  headY: 1.12,
  capeY: 1.1,
  tail: [0, 0.6, -0.17],
};

export const toyBody = (id: string): ToyBody => (id === "spx" ? COIN : PLUSH);

export type ToyBones = CastBones &
  Record<"cape" | "tail" | "prop", THREE.Bone>;

/**
 * Bones in the order the model lists them. The bind pose matches the mesh;
 * CastMotion then takes over with the arms measured from straight down.
 */
export function createToySkeleton(order: string[], b: ToyBody) {
  const bones = {} as Record<string, THREE.Bone>;
  const add = (
    name: BoneName | "cape" | "tail" | "prop",
    parent: string | null,
    x: number,
    y: number,
    z: number,
  ) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    bones[name] = bone;
    if (parent) bones[parent].add(bone);
  };
  const spineY = b.hipY + 0.1;
  const chestY = spineY + 0.14;
  add("root", null, 0, 0, 0);
  add("hips", "root", 0, b.hipY, 0);
  add("spine", "hips", 0, 0.1, 0);
  add("chest", "spine", 0, 0.14, 0);
  add("neck", "chest", 0, b.neckY - chestY, 0);
  add("head", "neck", 0, b.headY - b.neckY, 0);
  add("cape", "chest", 0, b.capeY - chestY, -0.16);
  add("tail", "hips", b.tail[0], b.tail[1] - b.hipY, b.tail[2]);
  for (const i of [0, 1] as const) {
    const s = i === 0 ? -1 : 1;
    add(`clav${i}`, "chest", s * 0.06, b.shoulder[1] - chestY, 0);
    add(`upperArm${i}`, `clav${i}`, s * (b.shoulder[0] - 0.06), 0, 0);
    add(`foreArm${i}`, `upperArm${i}`, 0, -b.upperArm, 0);
    add(`hand${i}`, `foreArm${i}`, 0, -b.foreArm, 0);
    add(`thigh${i}`, "hips", s * b.hipX, 0, 0);
    add(`shin${i}`, `thigh${i}`, 0, -b.thigh, 0);
    add(`foot${i}`, `shin${i}`, 0, -b.shin, 0);
    add(`toe${i}`, `foot${i}`, 0, 0.05 - b.ankle, b.ball);
    bones[`upperArm${i}`].rotation.z = s * b.armAngle;
  }
  add("prop", "hand0", 0, -0.09, 0);

  bones.root.updateMatrixWorld(true);
  // Skeleton reads the bind pose from the bones as they stand now
  const skeleton = new THREE.Skeleton(order.map((n) => bones[n]));
  return { bones: bones as unknown as ToyBones, skeleton };
}

/** Sitting characters: one body that hops, with a head and a tail */
export const SITTERS: Record<
  string,
  { neck: number; tail: [number, number, number]; hop: number }
> = {
  neiro: { neck: 0.88, tail: [-0.02, 0.15, -0.28], hop: 0.5 },
  popcat: { neck: 0.62, tail: [0.04, 0.1, -0.17], hop: 0.42 },
};

export function createSitterSkeleton(order: string[], id: string) {
  const s = SITTERS[id];
  const hips = new THREE.Bone();
  const head = new THREE.Bone();
  const tail = new THREE.Bone();
  head.position.y = s.neck;
  tail.position.set(...s.tail);
  hips.add(head, tail);
  hips.updateMatrixWorld(true);
  const by: Record<string, THREE.Bone> = { head, tail };
  return {
    bones: { hips, head, tail },
    skeleton: new THREE.Skeleton(order.map((n) => by[n] ?? hips)),
  };
}

/** Boxing gloves were sized for the slimmer coin-head hands */
export const GLOVE_FIT = 1.8;
