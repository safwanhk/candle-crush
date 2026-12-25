import * as THREE from "three";
import {
  CastMotion,
  type CastInput,
  type CastOutput,
} from "@/components/villa/villa3d/characters/castMotion";
import {
  hashId,
  type VillaFigure,
} from "@/components/villa/villa3d/characters/castFigure";
import { HopMotion } from "@/components/villa/villa3d/characters/hopMotion";
import {
  createSitterSkeleton,
  createToySkeleton,
  GLOVE_FIT,
  SITTERS,
  toyBody,
} from "@/components/villa/villa3d/characters/toyRig";

/**
 * One material for the whole modelled cast: paint comes from vertex colours,
 * roughness and metalness from the UV channel, so each figure is one draw call.
 */
const TOY_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  envMapIntensity: 0.9,
});
TOY_MAT.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vGloss;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGloss = uv;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vGloss;")
    .replace(
      "#include <roughnessmap_fragment>",
      "float roughnessFactor = clamp(vGloss.x, 0.08, 1.0);",
    )
    .replace(
      "#include <metalnessmap_fragment>",
      "float metalnessFactor = vGloss.y;",
    );
};
TOY_MAT.customProgramCacheKey = () => "toy-cast";

const GLOVE_GEO = new THREE.SphereGeometry(0.085, 16, 14).scale(0.95, 1.12, 1.05);
const GLOVE_TINT = new THREE.Color("#c81d4e");

function skinnedMesh(scene: THREE.Object3D): THREE.SkinnedMesh {
  let found: THREE.SkinnedMesh | null = null;
  scene.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) found = o;
  });
  if (!found) throw new Error("Cast model has no skinned mesh");
  return found;
}

/** A Blender-made cast member that walks (or hops), talks and boxes. */
export class ToyFigure implements VillaFigure {
  readonly group = new THREE.Group();
  private readonly skeleton: THREE.Skeleton;
  private readonly drive: (input: CastInput, dt: number) => CastOutput;
  private readonly gloves: THREE.Mesh[] = [];
  private readonly gloveMat: THREE.MeshStandardMaterial;

  constructor(id: string, scene: THREE.Object3D, accentHex: string) {
    const source = skinnedMesh(scene);
    const order = source.skeleton.bones.map((b) => b.name);
    const seed = hashId(id);
    this.gloveMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex).lerp(GLOVE_TINT, 0.9),
      roughness: 0.35,
      metalness: 0.05,
    });

    if (SITTERS[id]) {
      const { bones, skeleton } = createSitterSkeleton(order, id);
      const motion = new HopMotion(seed, SITTERS[id].hop);
      this.skeleton = skeleton;
      this.group.add(bones.hips);
      this.drive = (input, dt) => motion.update(input, bones, dt);
    } else {
      const body = toyBody(id);
      const { bones, skeleton } = createToySkeleton(order, body);
      const motion = new CastMotion(seed, body);
      this.skeleton = skeleton;
      this.group.add(bones.root);
      for (const bone of [bones.hand0, bones.hand1]) {
        const g = new THREE.Mesh(GLOVE_GEO, this.gloveMat);
        g.position.set(0, -0.09, 0.02);
        g.visible = false;
        bone.add(g);
        this.gloves.push(g);
      }
      let t = seed % 10;
      let sway = 0;
      this.drive = (input, dt) => {
        const out = motion.update(input, bones, dt);
        t += dt;
        // Capes trail behind a moving body, tails wag
        sway = THREE.MathUtils.damp(sway, Math.min(out.speed, 2.4), 4, dt);
        bones.cape.rotation.set(
          0.02 + sway * 0.1 + Math.sin(t * (2 + sway * 3)) * (0.012 + sway * 0.03),
          0,
          Math.sin(t * 1.7) * 0.015,
        );
        bones.tail.rotation.y = Math.sin(t * (3 + sway * 4)) * 0.3;
        const fighting = input.activity === "fight" || !!input.gloves;
        for (const [i, g] of this.gloves.entries()) {
          g.visible = fighting;
          g.scale.setScalar(GLOVE_FIT * (1 + out.punch[i] * 0.08));
        }
        // Nobody brings a bat into the ring, or to the table
        const busy = fighting || input.seated || input.activity === "play";
        bones.prop.scale.setScalar(busy ? 0.0001 : 1);
        return out;
      };
    }

    const mesh = new THREE.SkinnedMesh(source.geometry, TOY_MAT);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.bind(this.skeleton, new THREE.Matrix4());
    // Fixed bounds cover every pose without skinning on the CPU
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.35);
    this.group.add(mesh);
  }

  update(input: CastInput, dt: number): CastOutput {
    const out = this.drive(input, dt);
    this.group.rotation.y = input.yaw;
    return out;
  }

  /** The geometry belongs to the model cache and is shared, so it stays */
  dispose() {
    this.skeleton.dispose();
    this.gloveMat.dispose();
  }
}
