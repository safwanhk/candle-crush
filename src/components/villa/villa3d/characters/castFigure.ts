import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CastMotion,
  type CastInput,
  type CastOutput,
} from "@/components/villa/villa3d/characters/castMotion";
import {
  createCastGeometry,
  createCastSkeleton,
  RIG,
  type CastSkeleton,
  type HeadStyle,
} from "@/components/villa/villa3d/characters/castRig";
import { champagneGold } from "@/components/villa/villa3d/materials";

export function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** One satin material for the whole cast; tones come from vertex colours */
const BODY_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.5,
  metalness: 0.08,
  envMapIntensity: 1.15,
});

const FIGHT_RIM = new THREE.Color("#FF4D6D");
const GLOVE_TINT = new THREE.Color("#c81d4e");

let shared: {
  face: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
  halo: THREE.BufferGeometry;
  orbit: THREE.BufferGeometry;
  glove: THREE.BufferGeometry;
} | null = null;

function sharedGeo() {
  if (shared) return shared;
  const front = new THREE.CircleGeometry(0.282, 40).translate(0, 0, 0.19);
  const back = new THREE.CircleGeometry(0.152, 28)
    .rotateY(Math.PI)
    .translate(0, 0, -0.2485);
  const glove = new THREE.SphereGeometry(0.085, 16, 14);
  glove.scale(0.92, 1.15, 1.05);
  shared = {
    face: mergeGeometries([front, back]),
    rim: new THREE.RingGeometry(0.265, 0.276, 40).translate(0, 0, 0.192),
    halo: new THREE.TorusGeometry(0.2, 0.012, 8, 32),
    orbit: new THREE.TorusGeometry(0.315, 0.0085, 8, 40),
    glove,
  };
  return shared;
}

/** What the villa needs from any figure it moves around */
export interface VillaFigure {
  readonly group: THREE.Group;
  update(input: CastInput, dt: number): CastOutput;
  dispose(): void;
}

/** A complete cast member: skeleton, skinned body, coin face, movement. */
export class CastFigure implements VillaFigure {
  readonly group = new THREE.Group();
  readonly motion: CastMotion;
  private readonly rig: CastSkeleton;
  private readonly body: THREE.SkinnedMesh;
  private readonly faceMat: THREE.MeshStandardMaterial;
  private readonly glowMat: THREE.MeshStandardMaterial;
  private readonly gloveMat: THREE.MeshStandardMaterial;
  private readonly gloves: THREE.Mesh[] = [];
  private readonly orbits: THREE.Mesh[] = [];
  private readonly accent: THREE.Color;
  private halo: THREE.Mesh | null = null;
  private t = 0;

  constructor(seed: number, accentHex: string) {
    const geo = sharedGeo();
    const style = (seed % 4) as HeadStyle;
    this.accent = new THREE.Color(accentHex);
    this.motion = new CastMotion(seed);
    this.rig = createCastSkeleton();
    this.group.add(this.rig.bones.root);

    this.body = new THREE.SkinnedMesh(
      createCastGeometry(style, accentHex),
      BODY_MAT,
    );
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.body.bind(this.rig.skeleton, new THREE.Matrix4());
    // Generous fixed bounds: covers every pose without per-frame skinning on the CPU
    this.body.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0.9, 0),
      1.35,
    );
    this.group.add(this.body);

    this.faceMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.03,
    });
    this.glowMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.6,
      roughness: 0.3,
      toneMapped: false,
    });
    this.gloveMat = new THREE.MeshStandardMaterial({
      color: this.accent.clone().lerp(GLOVE_TINT, 0.6),
      roughness: 0.35,
      metalness: 0.05,
    });

    const coin = new THREE.Group();
    coin.position.y = RIG.coinY;
    coin.scale.setScalar(RIG.coinScale);
    this.rig.bones.head.add(coin);
    coin.add(new THREE.Mesh(geo.face, this.faceMat));
    coin.add(new THREE.Mesh(geo.rim, this.glowMat));

    if (style === 0) {
      this.halo = new THREE.Mesh(geo.halo, this.glowMat);
      this.halo.position.set(0, 0.4, -0.02);
      this.halo.rotation.set(Math.PI / 2 + 0.16, 0, 0.08);
      coin.add(this.halo);
    }
    if (style === 3) {
      for (const [i, m] of [this.glowMat, champagneGold].entries()) {
        const ring = new THREE.Mesh(geo.orbit, m);
        ring.position.set(0, 0.34, -0.02);
        ring.rotation.set(
          Math.PI / 2 + (i ? -0.3 : 0.3),
          i ? -0.18 : 0.18,
          0,
        );
        coin.add(ring);
        this.orbits.push(ring);
      }
    }

    for (const bone of [this.rig.bones.hand0, this.rig.bones.hand1]) {
      const g = new THREE.Mesh(geo.glove, this.gloveMat);
      g.position.set(0, -0.075, 0.006);
      g.visible = false;
      bone.add(g);
      this.gloves.push(g);
    }
  }

  setFace(tex: THREE.Texture) {
    const m = this.faceMat;
    m.map = tex;
    m.emissiveMap = tex;
    m.color.set("#ffffff");
    m.emissive.set("#ffffff");
    m.emissiveIntensity = 0.45;
    m.needsUpdate = true;
  }

  update(input: CastInput, dt: number): CastOutput {
    this.t += dt;
    const out = this.motion.update(input, this.rig.bones, dt);
    this.group.rotation.y = input.yaw;

    const fighting = input.activity === "fight" || !!input.gloves;
    for (const [i, g] of this.gloves.entries()) {
      g.visible = fighting;
      g.scale.setScalar(1 + out.punch[i] * 0.08);
    }
    const k = Math.min(1, dt * 8);
    const rim = fighting ? FIGHT_RIM : this.accent;
    this.glowMat.color.lerp(rim, k);
    this.glowMat.emissive.lerp(rim, k);
    this.glowMat.emissiveIntensity =
      1.5 +
      (input.activity === "talk" && input.speaking
        ? 0.35 + Math.sin(this.t * 8) * 0.25
        : 0);
    if (this.halo) this.halo.position.y = 0.4 + Math.sin(this.t * 1.8) * 0.012;
    if (this.orbits.length) {
      this.orbits[0].rotation.z += dt * 0.7;
      this.orbits[1].rotation.z -= dt * 0.55;
    }
    return out;
  }

  dispose() {
    this.body.geometry.dispose();
    this.rig.skeleton.dispose();
    this.faceMat.dispose();
    this.glowMat.dispose();
    this.gloveMat.dispose();
  }
}
