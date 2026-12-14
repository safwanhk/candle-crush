"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { CHARACTER_LOGOS, characterLogoSrc } from "@/data/logos";
import type { Character } from "@/lib/types";

export type BeanMotion = "idle" | "walk" | "fight" | "talk";

function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function preferReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ── Shared geometry pool ─────────────────────────────────────────── */
const GEO = {
  torso: new THREE.CapsuleGeometry(0.24, 0.22, 8, 16),
  hood: new THREE.BoxGeometry(0.56, 0.12, 0.38),
  pouch: new THREE.BoxGeometry(0.34, 0.14, 0.08),
  neck: new THREE.CylinderGeometry(0.08, 0.1, 0.08, 10),
  arm: new THREE.CapsuleGeometry(0.055, 0.22, 4, 8),
  hand: new THREE.SphereGeometry(0.06, 10, 8),
  thigh: new THREE.CapsuleGeometry(0.078, 0.16, 5, 10),
  shin: new THREE.CapsuleGeometry(0.062, 0.12, 5, 10),
  shoe: new THREE.BoxGeometry(0.14, 0.08, 0.22),
  boot: new THREE.BoxGeometry(0.15, 0.14, 0.24),
  head: new THREE.SphereGeometry(0.4, 32, 24),
  snout: new THREE.SphereGeometry(0.18, 14, 12),
  earDog: new THREE.SphereGeometry(0.12, 10, 8),
  earCat: new THREE.ConeGeometry(0.095, 0.2, 6),
  eye: new THREE.SphereGeometry(0.055, 10, 8),
  pupil: new THREE.SphereGeometry(0.026, 8, 6),
  nose: new THREE.SphereGeometry(0.04, 8, 6),
  mouthO: new THREE.TorusGeometry(0.085, 0.032, 8, 16),
  brow: new THREE.BoxGeometry(0.12, 0.028, 0.03),
  coin: new THREE.CylinderGeometry(0.2, 0.2, 0.045, 24),
  coinFace: new THREE.CircleGeometry(0.17, 24),
  arrowShaft: new THREE.BoxGeometry(0.09, 0.4, 0.055),
  arrowHead: new THREE.ConeGeometry(0.14, 0.2, 4),
  bat: new THREE.CylinderGeometry(0.04, 0.06, 0.8, 10),
  batTip: new THREE.SphereGeometry(0.07, 10, 8),
  axeHandle: new THREE.CylinderGeometry(0.028, 0.032, 0.6, 8),
  axeBlade: new THREE.BoxGeometry(0.24, 0.2, 0.045),
  mug: new THREE.CylinderGeometry(0.08, 0.07, 0.14, 12),
  mugHandle: new THREE.TorusGeometry(0.045, 0.014, 6, 12, Math.PI),
  megaphone: new THREE.CylinderGeometry(0.045, 0.14, 0.26, 12),
  bone: new THREE.CapsuleGeometry(0.045, 0.32, 4, 8),
  boneKnob: new THREE.SphereGeometry(0.08, 10, 8),
  board: new THREE.BoxGeometry(0.2, 0.045, 0.6),
  wheel: new THREE.CylinderGeometry(0.04, 0.04, 0.045, 10),
  binoc: new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10),
  backpack: new THREE.BoxGeometry(0.3, 0.3, 0.15),
  cape: new THREE.BoxGeometry(0.66, 0.42, 0.09),
  helmet: new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
  horn: new THREE.ConeGeometry(0.055, 0.26, 6),
  cap: new THREE.CylinderGeometry(0.32, 0.34, 0.11, 16),
  brim: new THREE.CylinderGeometry(0.42, 0.42, 0.022, 20),
  bucket: new THREE.CylinderGeometry(0.38, 0.34, 0.2, 16),
  shadeLens: new THREE.SphereGeometry(0.08, 12, 10),
  shadeBridge: new THREE.BoxGeometry(0.12, 0.028, 0.03),
  tie: new THREE.BoxGeometry(0.08, 0.3, 0.045),
  suit: new THREE.CapsuleGeometry(0.26, 0.24, 8, 16),
  jagged: new THREE.ConeGeometry(0.16, 0.55, 3),
  shadow: new THREE.CircleGeometry(0.34, 18),
};

const _wp = new THREE.Vector3();

const MATS = new Map<string, THREE.MeshPhysicalMaterial>();

function vinyl(color: string, opts?: { metal?: boolean; rough?: number; emit?: number }) {
  const metal = opts?.metal ?? false;
  const rough = opts?.rough ?? (metal ? 0.35 : 0.58);
  const emit = opts?.emit ?? 0;
  const key = `${color.toLowerCase()}:${metal ? 1 : 0}:${rough}:${emit}`;
  let m = MATS.get(key);
  if (m) return m;
  m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: metal ? Math.min(rough, 0.32) : Math.min(rough, 0.28),
    metalness: metal ? 0.55 : 0.04,
    clearcoat: metal ? 0.45 : 0.95,
    clearcoatRoughness: metal ? 0.18 : 0.08,
    sheen: metal ? 0.16 : 0.55,
    sheenRoughness: 0.32,
    sheenColor: new THREE.Color("#f0eeff"),
    emissive: emit > 0 ? color : "#000000",
    emissiveIntensity: emit,
    envMapIntensity: metal ? 1.4 : 1.35,
  });
  MATS.set(key, m);
  return m;
}

const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: "#020204",
  transparent: true,
  opacity: 0.52,
  depthWrite: false,
});

const WHITE = vinyl("#f5f5f5", { rough: 0.55 });
const BLACK = vinyl("#1e1e1e", { rough: 0.7 });
const SKIN = vinyl("#f2d6c2", { rough: 0.65, emit: 0.02 });
const WOOD = vinyl("#8b5a2b", { rough: 0.75 });
const GOLD = vinyl("#f0b45a", { metal: true, emit: 0.08 });
const FUR = vinyl("#6b4423", { rough: 0.85 });
const CREAM = vinyl("#f5e8c7", { rough: 0.6, emit: 0.03 });
const BROWN = vinyl("#8b5e3c", { rough: 0.7 });

type HeadKind = "shiba" | "frog" | "cat" | "human";
type PropKind =
  | "goldCoin"
  | "greenArrow"
  | "redBadge"
  | "bat"
  | "axe"
  | "mug"
  | "none"
  | "megaphone"
  | "bone"
  | "skateboard"
  | "binoculars"
  | "stonksArrow";
type HatKind = "none" | "viking" | "shades" | "cap" | "bucket";
type ShoeKind = "sneaker" | "boot" | "dress";

type Kit = {
  head: HeadKind;
  fur: string;
  hoodie: string;
  pants: string;
  shoe: ShoeKind;
  shoeColor: string;
  prop: PropKind;
  hat: HatKind;
  cape?: boolean;
  suit?: boolean;
  tie?: string;
  backpack?: boolean;
  armsCrossed?: boolean;
  scale?: number;
  snout?: number;
  earTilt?: number;
  mouthO?: boolean;
  wink?: boolean;
  fierce?: boolean;
};

/** Vinyl-toy kits aligned to the meme mascot lineup reference */
const KITS: Record<string, Kit> = {
  doge: {
    head: "shiba",
    fur: "#e59a3c",
    hoodie: "#1a1a1e",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f0c14a",
    prop: "goldCoin",
    hat: "none",
  },
  pepe: {
    head: "frog",
    fur: "#2f9e4a",
    hoodie: "#121218",
    pants: "#1a1a22",
    shoe: "sneaker",
    shoeColor: "#f4f4f4",
    prop: "greenArrow",
    hat: "none",
    snout: 1.15,
  },
  shib: {
    head: "shiba",
    fur: "#d08a3a",
    hoodie: "#dc2626",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f5f5f5",
    prop: "redBadge",
    hat: "none",
    fierce: true,
  },
  bonk: {
    head: "shiba",
    fur: "#f0a83a",
    hoodie: "#ea7a1c",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f5f5f5",
    prop: "bat",
    hat: "none",
    wink: true,
  },
  floki: {
    head: "shiba",
    fur: "#e0903a",
    hoodie: "#2c241c",
    pants: "#1e1814",
    shoe: "boot",
    shoeColor: "#3a2a1c",
    prop: "axe",
    hat: "viking",
    cape: true,
  },
  wojak: {
    head: "human",
    fur: "#f0d4c0",
    hoodie: "#141418",
    pants: "#141418",
    shoe: "sneaker",
    shoeColor: "#f5f5f5",
    prop: "mug",
    hat: "none",
  },
  mog: {
    head: "cat",
    fur: "#f5c518",
    hoodie: "#1a1c32",
    pants: "#12121a",
    shoe: "sneaker",
    shoeColor: "#f5f5f5",
    prop: "none",
    hat: "shades",
    armsCrossed: true,
  },
  popcat: {
    head: "cat",
    fur: "#d2b48c",
    hoodie: "#f2e6d8",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f5f5f5",
    prop: "megaphone",
    hat: "none",
    mouthO: true,
  },
  neiro: {
    head: "shiba",
    fur: "#e8a04a",
    hoodie: "#c4a882",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f4f4f4",
    prop: "bone",
    hat: "none",
    wink: true,
  },
  brett: {
    head: "frog",
    fur: "#3b82f6",
    hoodie: "#1e3a8a",
    pants: "#1a1a22",
    shoe: "sneaker",
    shoeColor: "#60a5fa",
    prop: "skateboard",
    hat: "cap",
  },
  andy: {
    head: "frog",
    fur: "#3d9e4a",
    hoodie: "#1a3a28",
    pants: "#1a1a1e",
    shoe: "sneaker",
    shoeColor: "#f5d000",
    prop: "binoculars",
    hat: "bucket",
  },
  spx: {
    head: "human",
    fur: "#e8c8b0",
    hoodie: "#0c0c10",
    pants: "#0c0c10",
    shoe: "dress",
    shoeColor: "#0c0c10",
    prop: "stonksArrow",
    hat: "shades",
    suit: true,
    tie: "#ef4444",
    scale: 1.12,
  },
};

function M({
  geo,
  position,
  rotation,
  scale,
  material,
}: {
  geo: THREE.BufferGeometry;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  material: THREE.Material;
}) {
  return (
    <mesh
      geometry={geo}
      position={position}
      rotation={rotation}
      scale={scale}
      material={material}
      castShadow
      receiveShadow
    />
  );
}

function ShibaHead({
  fur,
  fierce,
  wink,
}: {
  fur: string;
  fierce?: boolean;
  wink?: boolean;
}) {
  const furM = useMemo(() => vinyl(fur, { rough: 0.68, emit: 0.03 }), [fur]);
  const cream = CREAM;
  return (
    <group position={[0, 1.18, 0]}>
      <M geo={GEO.head} material={furM} />
      <M
        geo={GEO.snout}
        position={[0, -0.08, 0.26]}
        scale={[1.05, 0.85, 1.1]}
        material={cream}
      />
      <M geo={GEO.nose} position={[0, -0.04, 0.44]} material={BLACK} />
      <M
        geo={GEO.earDog}
        position={[-0.26, 0.3, -0.02]}
        scale={[0.85, 1.35, 0.55]}
        rotation={[0.15, 0, -0.35]}
        material={furM}
      />
      <M
        geo={GEO.earDog}
        position={[0.26, 0.3, -0.02]}
        scale={[0.85, 1.35, 0.55]}
        rotation={[0.15, 0, 0.35]}
        material={furM}
      />
      <M geo={GEO.eye} position={[-0.13, 0.07, 0.32]} material={WHITE} />
      {wink ? (
        <M
          geo={GEO.brow}
          position={[0.13, 0.07, 0.34]}
          scale={[0.7, 0.6, 1]}
          material={BLACK}
        />
      ) : (
        <M geo={GEO.eye} position={[0.13, 0.07, 0.32]} material={WHITE} />
      )}
      <M geo={GEO.pupil} position={[-0.13, 0.07, 0.37]} material={BLACK} />
      {!wink && (
        <M geo={GEO.pupil} position={[0.13, 0.07, 0.37]} material={BLACK} />
      )}
      {fierce && (
        <>
          <M
            geo={GEO.brow}
            position={[-0.14, 0.16, 0.32]}
            rotation={[0, 0, 0.35]}
            material={BLACK}
          />
          <M
            geo={GEO.brow}
            position={[0.14, 0.16, 0.32]}
            rotation={[0, 0, -0.35]}
            material={BLACK}
          />
        </>
      )}
    </group>
  );
}

function FrogHead({ fur }: { fur: string }) {
  const skin = useMemo(() => vinyl(fur, { rough: 0.55, emit: 0.04 }), [fur]);
  return (
    <group position={[0, 1.16, 0]}>
      <M geo={GEO.head} scale={[1.05, 0.92, 1.05]} material={skin} />
      <M
        geo={GEO.snout}
        position={[0, -0.1, 0.24]}
        scale={[1.2, 0.7, 1]}
        material={skin}
      />
      <M
        geo={GEO.eye}
        position={[-0.16, 0.2, 0.26]}
        scale={1.45}
        material={WHITE}
      />
      <M
        geo={GEO.eye}
        position={[0.16, 0.2, 0.26]}
        scale={1.45}
        material={WHITE}
      />
      <M
        geo={GEO.pupil}
        position={[-0.16, 0.2, 0.33]}
        scale={1.2}
        material={BLACK}
      />
      <M
        geo={GEO.pupil}
        position={[0.16, 0.2, 0.33]}
        scale={1.2}
        material={BLACK}
      />
      <M
        geo={GEO.brow}
        position={[0, -0.16, 0.38]}
        scale={[1.8, 0.7, 0.8]}
        material={vinyl("#f08a3c", { rough: 0.45 })}
      />
    </group>
  );
}

function CatHead({
  fur,
  mouthO,
}: {
  fur: string;
  mouthO?: boolean;
}) {
  const furM = useMemo(() => vinyl(fur, { rough: 0.6, emit: 0.03 }), [fur]);
  return (
    <group position={[0, 1.18, 0]}>
      <M geo={GEO.head} scale={[1, 0.95, 0.95]} material={furM} />
      <M
        geo={GEO.snout}
        position={[0, -0.1, 0.26]}
        scale={[0.85, 0.7, 0.9]}
        material={CREAM}
      />
      <M geo={GEO.nose} position={[0, -0.05, 0.4]} scale={0.7} material={BLACK} />
      <M
        geo={GEO.earCat}
        position={[-0.22, 0.32, 0]}
        rotation={[0.1, 0, 0.4]}
        material={furM}
      />
      <M
        geo={GEO.earCat}
        position={[0.22, 0.32, 0]}
        rotation={[0.1, 0, -0.4]}
        material={furM}
      />
      <M geo={GEO.eye} position={[-0.13, 0.06, 0.32]} scale={[1, 1.15, 1]} material={WHITE} />
      <M geo={GEO.eye} position={[0.13, 0.06, 0.32]} scale={[1, 1.15, 1]} material={WHITE} />
      <M geo={GEO.pupil} position={[-0.13, 0.06, 0.37]} scale={[0.7, 1.3, 0.7]} material={BLACK} />
      <M geo={GEO.pupil} position={[0.13, 0.06, 0.37]} scale={[0.7, 1.3, 0.7]} material={BLACK} />
      {mouthO ? (
        <M
          geo={GEO.mouthO}
          position={[0, -0.16, 0.34]}
          rotation={[Math.PI / 2, 0, 0]}
          material={BLACK}
        />
      ) : (
        <M
          geo={GEO.brow}
          position={[0, -0.14, 0.36]}
          scale={[0.6, 0.4, 1]}
          material={BLACK}
        />
      )}
    </group>
  );
}

function HumanHead({ pale }: { pale?: boolean }) {
  const skin = pale ? SKIN : vinyl("#e8c4a8", { rough: 0.65 });
  return (
    <group position={[0, 1.18, 0]}>
      <M geo={GEO.head} scale={[0.95, 1.05, 0.95]} material={skin} />
      <M geo={GEO.eye} position={[-0.12, 0.07, 0.32]} material={WHITE} />
      <M geo={GEO.eye} position={[0.12, 0.07, 0.32]} material={WHITE} />
      <M geo={GEO.pupil} position={[-0.12, 0.06, 0.37]} material={BLACK} />
      <M geo={GEO.pupil} position={[0.12, 0.06, 0.37]} material={BLACK} />
      <M
        geo={GEO.brow}
        position={[-0.12, 0.16, 0.32]}
        rotation={[0, 0, 0.2]}
        scale={[0.9, 0.7, 1]}
        material={BLACK}
      />
      <M
        geo={GEO.brow}
        position={[0.12, 0.16, 0.32]}
        rotation={[0, 0, -0.2]}
        scale={[0.9, 0.7, 1]}
        material={BLACK}
      />
      <M
        geo={GEO.brow}
        position={[0, -0.12, 0.34]}
        scale={[0.55, 0.35, 1]}
        material={BLACK}
      />
      <M geo={GEO.brow} position={[0, 0.28, 0.22]} scale={[1.3, 0.45, 1]} material={BLACK} />
      <M geo={GEO.brow} position={[0, 0.22, 0.28]} scale={[1.15, 0.4, 1]} material={BLACK} />
      <M geo={GEO.brow} position={[0, 0.16, 0.32]} scale={[0.9, 0.35, 1]} material={BLACK} />
    </group>
  );
}

function HatBits({ kind, accent }: { kind: HatKind; accent: string }) {
  const accentM = useMemo(() => vinyl(accent, { rough: 0.55 }), [accent]);
  const gold = GOLD;
  const shade = useMemo(
    () =>
      vinyl("#111118", {
        metal: true,
        rough: 0.2,
        emit: 0.15,
      }),
    [],
  );
  if (kind === "viking") {
    return (
      <group position={[0, 1.36, 0]}>
        <M geo={GEO.helmet} material={vinyl("#3a3a42", { metal: true, rough: 0.4 })} />
        <M
          geo={GEO.horn}
          position={[-0.32, 0.2, 0]}
          rotation={[0, 0, 0.85]}
          material={CREAM}
        />
        <M
          geo={GEO.horn}
          position={[0.32, 0.2, 0]}
          rotation={[0, 0, -0.85]}
          material={CREAM}
        />
        <M
          geo={GEO.horn}
          position={[-0.32, 0.2, 0]}
          rotation={[0, 0, 0.85]}
          scale={0.55}
          material={gold}
        />
      </group>
    );
  }
  if (kind === "shades") {
    return (
      <group position={[0, 1.22, 0.34]}>
        <M
          geo={GEO.shadeLens}
          position={[-0.1, 0, 0]}
          scale={[1.1, 0.75, 0.45]}
          material={shade}
        />
        <M
          geo={GEO.shadeLens}
          position={[0.1, 0, 0]}
          scale={[1.1, 0.75, 0.45]}
          material={shade}
        />
        <M geo={GEO.shadeBridge} material={BLACK} />
      </group>
    );
  }
  if (kind === "cap") {
    return (
      <group position={[0.1, 1.42, 0.02]} rotation={[0.1, 0.6, 0.15]}>
        <M geo={GEO.cap} material={accentM} />
        <M geo={GEO.brim} position={[0.14, -0.02, 0.12]} material={accentM} />
      </group>
    );
  }
  if (kind === "bucket") {
    return (
      <group position={[0, 1.44, 0]}>
        <M geo={GEO.bucket} material={vinyl("#fcd34d", { rough: 0.7 })} />
        <M geo={GEO.brim} position={[0, -0.09, 0]} scale={1.05} material={vinyl("#fcd34d", { rough: 0.7 })} />
      </group>
    );
  }
  return null;
}

function PropMesh({
  kind,
  logoMat,
}: {
  kind: PropKind;
  logoMat?: THREE.Material;
}) {
  const green = useMemo(() => vinyl("#22c55e", { emit: 0.12 }), []);
  const red = useMemo(() => vinyl("#ef4444", { emit: 0.1 }), []);
  if (kind === "goldCoin") {
    return (
      <group position={[0.12, -0.05, 0.12]} rotation={[0.3, 0.4, 0.2]}>
        <M geo={GEO.coin} rotation={[Math.PI / 2, 0, 0]} material={GOLD} />
        {logoMat ? (
          <mesh
            geometry={GEO.coinFace}
            position={[0, 0, 0.025]}
            material={logoMat}
          />
        ) : (
          <M geo={GEO.coinFace} position={[0, 0, 0.025]} material={CREAM} />
        )}
      </group>
    );
  }
  if (kind === "greenArrow") {
    return (
      <group position={[0.08, 0.05, 0.08]} rotation={[0.2, 0, -0.3]}>
        <M geo={GEO.arrowShaft} material={green} />
        <M geo={GEO.arrowHead} position={[0, 0.26, 0]} material={green} />
      </group>
    );
  }
  if (kind === "redBadge") {
    return (
      <group position={[0.12, -0.02, 0.1]} rotation={[0.2, -0.3, 0]}>
        <M geo={GEO.coin} rotation={[Math.PI / 2, 0, 0]} material={red} />
        <M geo={GEO.coinFace} position={[0, 0, 0.025]} material={WHITE} />
      </group>
    );
  }
  if (kind === "bat") {
    return (
      <group position={[0.05, 0.15, -0.05]} rotation={[0.4, 0.2, 1.1]}>
        <M geo={GEO.bat} material={WOOD} />
        <M geo={GEO.batTip} position={[0, 0.38, 0]} material={WOOD} />
      </group>
    );
  }
  if (kind === "axe") {
    return (
      <group position={[0.08, 0.1, 0.05]} rotation={[0.15, 0, 0.4]}>
        <M geo={GEO.axeHandle} material={WOOD} />
        <M
          geo={GEO.axeBlade}
          position={[-0.12, 0.2, 0]}
          rotation={[0, 0, 0.4]}
          material={vinyl("#9aa3ad", { metal: true })}
        />
        <M
          geo={GEO.axeBlade}
          position={[0.12, 0.2, 0]}
          rotation={[0, 0, -0.4]}
          material={vinyl("#9aa3ad", { metal: true })}
        />
      </group>
    );
  }
  if (kind === "mug") {
    return (
      <group position={[0.1, -0.05, 0.1]}>
        <M geo={GEO.mug} material={WHITE} />
        <M
          geo={GEO.mugHandle}
          position={[0.07, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={WHITE}
        />
      </group>
    );
  }
  if (kind === "megaphone") {
    return (
      <group position={[0.12, 0, 0.1]} rotation={[0, 0, -1.1]}>
        <M geo={GEO.megaphone} material={red} />
        <M
          geo={GEO.coin}
          position={[0, -0.12, 0]}
          scale={0.45}
          rotation={[Math.PI / 2, 0, 0]}
          material={WHITE}
        />
      </group>
    );
  }
  if (kind === "bone") {
    return (
      <group position={[0.1, 0, 0.08]} rotation={[0.5, 0.4, 0.8]}>
        <M geo={GEO.bone} material={WHITE} />
        <M geo={GEO.boneKnob} position={[0, 0.18, 0]} material={WHITE} />
        <M geo={GEO.boneKnob} position={[0, -0.18, 0]} material={WHITE} />
      </group>
    );
  }
  if (kind === "skateboard") {
    const blue = vinyl("#2563eb", { emit: 0.05 });
    return (
      <group position={[0.22, -0.55, 0.05]} rotation={[0, 0.3, 0.15]}>
        <M geo={GEO.board} material={blue} />
        <M
          geo={GEO.wheel}
          position={[-0.05, -0.04, 0.18]}
          rotation={[0, 0, Math.PI / 2]}
          material={BLACK}
        />
        <M
          geo={GEO.wheel}
          position={[0.05, -0.04, 0.18]}
          rotation={[0, 0, Math.PI / 2]}
          material={BLACK}
        />
        <M
          geo={GEO.wheel}
          position={[-0.05, -0.04, -0.18]}
          rotation={[0, 0, Math.PI / 2]}
          material={BLACK}
        />
        <M
          geo={GEO.wheel}
          position={[0.05, -0.04, -0.18]}
          rotation={[0, 0, Math.PI / 2]}
          material={BLACK}
        />
      </group>
    );
  }
  if (kind === "binoculars") {
    return (
      <group position={[0.1, 0.02, 0.12]} rotation={[0.3, 0.2, 0]}>
        <M geo={GEO.binoc} position={[-0.045, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={BLACK} />
        <M geo={GEO.binoc} position={[0.045, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={BLACK} />
        <M
          geo={GEO.shadeBridge}
          position={[0, 0, 0]}
          scale={[1.2, 1, 1]}
          material={BLACK}
        />
      </group>
    );
  }
  if (kind === "stonksArrow") {
    return (
      <group position={[-0.35, 0.35, -0.15]} rotation={[0, 0, -0.55]}>
        <M geo={GEO.jagged} material={red} />
        <M
          geo={GEO.arrowShaft}
          position={[0, -0.35, 0]}
          scale={[1.4, 1.2, 1]}
          material={red}
        />
      </group>
    );
  }
  return null;
}

function CastHead({ kit }: { kit: Kit }) {
  if (kit.head === "shiba")
    return <ShibaHead fur={kit.fur} fierce={kit.fierce} wink={kit.wink} />;
  if (kit.head === "frog") return <FrogHead fur={kit.fur} />;
  if (kit.head === "cat") return <CatHead fur={kit.fur} mouthO={kit.mouthO} />;
  return <HumanHead pale />;
}

/**
 * Vinyl-toy cast mascot. Distinct head + outfit + one signature prop.
 * Feet plant at y = 0. Root only yaws.
 */
export function BeanAvatar({
  character,
  walkRef,
  motionRef,
  facingYawRef,
}: {
  character: Character;
  /** @deprecated prefer motionRef */
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
}) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);

  const kit = KITS[character.id] ?? KITS.doge;

  const logoSrc =
    characterLogoSrc(character.id) ?? CHARACTER_LOGOS.doge ?? "/logos/doge.png";
  const texture = useTexture(logoSrc);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 6;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;

  const logoMat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  }, [texture]);

  const hoodieM = useMemo(
    () => vinyl(kit.hoodie, { rough: 0.68, emit: 0.04 }),
    [kit.hoodie],
  );
  const pantsM = useMemo(() => vinyl(kit.pants, { rough: 0.72 }), [kit.pants]);
  const shoeM = useMemo(
    () => vinyl(kit.shoeColor, { rough: 0.55 }),
    [kit.shoeColor],
  );
  const skinM = useMemo(() => vinyl(kit.fur, { rough: 0.65 }), [kit.fur]);
  const phase = useMemo(() => (hashId(character.id) % 100) / 15, [character.id]);
  const reduced = useMemo(() => preferReducedMotion(), []);
  // Orbit camera sits far out — punch the vinyl cast so silhouettes still read
  const scale = (kit.scale ?? 1) * 1.52;

  useFrame(({ camera, clock }) => {
    const g = root.current;
    if (!g) return;

    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");

    g.getWorldPosition(_wp);
    const camDist = camera.position.distanceTo(_wp);
    if (camDist > 42 && motion === "idle") {
      const camYaw = Math.atan2(
        camera.position.x - _wp.x,
        camera.position.z - _wp.z,
      );
      let dy = camYaw - g.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * 0.08;
      return;
    }

    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );

    const moving = motion === "walk" || motion === "fight";
    const faceYaw = facingYawRef?.current;
    // Body keeps the direction they are walking. Only the head glances at you.
    const targetYaw = typeof faceYaw === "number" ? faceYaw : camYaw;

    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.55 : 0.16);

    if (face.current) {
      let fdy = camYaw - g.rotation.y;
      while (fdy > Math.PI) fdy -= Math.PI * 2;
      while (fdy < -Math.PI) fdy += Math.PI * 2;
      const localY = THREE.MathUtils.clamp(fdy * 0.28, -0.4, 0.4);
      face.current.rotation.y += (localY - face.current.rotation.y) * 0.12;
    }

    const damp = reduced ? 0.25 : 1;
    const t = clock.elapsedTime;
    const breathe = Math.sin(t * 2.1 + phase) * 0.012 * damp;

    if (torso.current) {
      const lean =
        motion === "walk"
          ? 0.08 * damp
          : motion === "fight"
            ? 0.12 * damp
            : motion === "talk"
              ? 0.04 * damp
              : 0.02 * damp;
      torso.current.rotation.x += (lean - torso.current.rotation.x) * 0.18;
      torso.current.position.y = breathe;
    }

    const crossed = !!kit.armsCrossed && motion === "idle";
    const stepping = motion === "walk" || motion === "fight";
    const cycle =
      t * (motion === "fight" ? 11 : motion === "walk" ? 8.4 : 2.4) + phase;
    const s = Math.sin(cycle);
    const stride = stepping ? 0.82 * damp : motion === "talk" ? 0.16 * damp : 0.05 * damp;
    const punch =
      motion === "fight" ? Math.max(0, Math.sin(cycle)) * 0.55 * damp : 0;

    // +Z is forward. Negative X rotation steps the foot forward.
    if (legL.current) {
      legL.current.rotation.x = -s * stride;
      legL.current.position.y = 0.48 + Math.max(0, s) * 0.05 * (stepping ? 1 : 0);
    }
    if (legR.current) {
      legR.current.rotation.x = s * stride;
      legR.current.position.y = 0.48 + Math.max(0, -s) * 0.05 * (stepping ? 1 : 0);
    }
    if (kneeL.current) kneeL.current.rotation.x = Math.max(0, s) * 1.05 * (stepping ? 1 : 0.2);
    if (kneeR.current) kneeR.current.rotation.x = Math.max(0, -s) * 1.05 * (stepping ? 1 : 0.2);

    if (torso.current && stepping) {
      torso.current.position.y = Math.abs(s) * 0.03 * damp + breathe;
    }

    if (armL.current) {
      if (crossed) {
        armL.current.rotation.x += (0.85 - armL.current.rotation.x) * 0.15;
        armL.current.rotation.z += (0.55 - armL.current.rotation.z) * 0.15;
      } else {
        armL.current.rotation.x = s * stride * 0.7 - punch;
        armL.current.rotation.z = 0.12;
      }
    }
    if (armR.current) {
      if (crossed) {
        armR.current.rotation.x += (0.85 - armR.current.rotation.x) * 0.15;
        armR.current.rotation.z += (-0.55 - armR.current.rotation.z) * 0.15;
      } else {
        armR.current.rotation.x =
          -s * stride * 0.7 + (motion === "talk" ? 0.35 * damp : 0);
        armR.current.rotation.z = -0.12;
      }
    }
  });

  const shoeGeo = kit.shoe === "boot" ? GEO.boot : GEO.shoe;
  const torsoGeo = kit.suit ? GEO.suit : GEO.torso;

  let propNode: ReactNode = null;
  if (kit.prop === "skateboard" || kit.prop === "stonksArrow") {
    propNode = (
      <group>
        <PropMesh kind={kit.prop} logoMat={logoMat} />
      </group>
    );
  }

  return (
    <group ref={root} scale={scale}>
      <group ref={torso}>
        <M
          geo={torsoGeo}
          position={[0, 0.62, 0]}
          material={hoodieM}
        />
        {!kit.suit && (
          <M geo={GEO.hood} position={[0, 0.8, 0.02]} material={hoodieM} />
        )}
        {!kit.suit && (
          <M geo={GEO.pouch} position={[0, 0.52, 0.18]} material={hoodieM} />
        )}
        {kit.suit && kit.tie && (
          <M
            geo={GEO.tie}
            position={[0, 0.62, 0.2]}
            material={vinyl(kit.tie, { emit: 0.08 })}
          />
        )}
        <M geo={GEO.neck} position={[0, 0.88, 0]} material={skinM} />

        {kit.cape && (
          <M
            geo={GEO.cape}
            position={[0, 0.62, -0.2]}
            rotation={[0.25, 0, 0]}
            material={FUR}
          />
        )}
        {kit.backpack && (
          <M
            geo={GEO.backpack}
            position={[0, 0.68, -0.22]}
            material={BROWN}
          />
        )}

        <group ref={face}>
          <CastHead kit={kit} />
          <HatBits kind={kit.hat} accent={character.accent} />
        </group>

        <group ref={armL} position={[-0.32, 0.74, 0]}>
          <M geo={GEO.arm} position={[0, -0.16, 0]} material={hoodieM} />
          <M geo={GEO.hand} position={[0, -0.32, 0.02]} material={skinM} />
        </group>
        <group ref={armR} position={[0.32, 0.74, 0]}>
          <M geo={GEO.arm} position={[0, -0.16, 0]} material={hoodieM} />
          <M geo={GEO.hand} position={[0, -0.32, 0.02]} material={skinM} />
          {kit.prop !== "skateboard" &&
            kit.prop !== "stonksArrow" &&
            kit.prop !== "none" && (
              <group position={[0, -0.32, 0.04]}>
                <PropMesh
                  kind={kit.prop}
                  logoMat={
                    kit.prop === "goldCoin" || kit.prop === "redBadge"
                      ? logoMat
                      : undefined
                  }
                />
              </group>
            )}
        </group>

        {propNode}
      </group>

      <group ref={legL} position={[-0.12, 0.48, 0]}>
        <M geo={GEO.thigh} position={[0, -0.13, 0]} material={pantsM} />
        <group ref={kneeL} position={[0, -0.26, 0]}>
          <M geo={GEO.shin} position={[0, -0.1, 0]} material={pantsM} />
          <M
            geo={shoeGeo}
            position={[0, kit.shoe === "boot" ? -0.2 : -0.22, 0.05]}
            material={shoeM}
          />
        </group>
      </group>
      <group ref={legR} position={[0.12, 0.48, 0]}>
        <M geo={GEO.thigh} position={[0, -0.13, 0]} material={pantsM} />
        <group ref={kneeR} position={[0, -0.26, 0]}>
          <M geo={GEO.shin} position={[0, -0.1, 0]} material={pantsM} />
          <M
            geo={shoeGeo}
            position={[0, kit.shoe === "boot" ? -0.2 : -0.22, 0.05]}
            material={shoeM}
          />
        </group>
      </group>

      <mesh
        geometry={GEO.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        scale={[1.22, 1, 1.14]}
        material={SHADOW_MAT}
      />
    </group>
  );
}

export function preloadBeanLogos() {
  const urls = Object.keys(CHARACTER_LOGOS).map(
    (id) => characterLogoSrc(id) ?? CHARACTER_LOGOS[id],
  );
  useTexture.preload(urls.filter(Boolean) as string[]);
}
