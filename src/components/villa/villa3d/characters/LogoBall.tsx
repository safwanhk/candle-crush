"use client";

import { useFrame } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import { champagneGold } from "@/components/villa/villa3d/materials";
import { useWorld } from "@/context/WorldContext";
import { CHARACTER_LOGOS } from "@/data/logos";
import type { Character } from "@/lib/types";

const _wp = new THREE.Vector3();
const TEX_CACHE = new Map<string, THREE.Texture>();
const CACHE_TAG = "coin-face-v5";

/**
 * Bake a razor-sharp planar circular meme-coin face texture (zero UV distortion):
 * crisp 512x512 circular dial, logo scaled to 90% with clean contrast and no dark vignette.
 */
function loadRoundLogo(src: string): Promise<THREE.Texture> {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  const key = `${CACHE_TAG}:${src}`;
  const hit = TEX_CACHE.get(key);
  if (hit) return Promise.resolve(hit);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tmp = document.createElement("canvas");
      tmp.width = img.naturalWidth || img.width;
      tmp.height = img.naturalHeight || img.height;
      const tctx = tmp.getContext("2d", { willReadFrequently: true });
      if (!tctx) {
        reject(new Error("no 2d"));
        return;
      }
      tctx.drawImage(img, 0, 0);
      const { data, width: w, height: h } = tctx.getImageData(
        0,
        0,
        tmp.width,
        tmp.height,
      );

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      let found = false;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (data[i + 3] > 20 && lum > 16) {
            found = true;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (!found) {
        minX = 0;
        minY = 0;
        maxX = w - 1;
        maxY = h - 1;
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const size = 512;
      const half = size / 2;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("no 2d out"));
        return;
      }

      // Clean bright-slate dial backing so transparent logos pop with zero murky center
      const bg = ctx.createRadialGradient(
        half,
        half * 0.9,
        size * 0.05,
        half,
        half,
        half,
      );
      bg.addColorStop(0, "#232842");
      bg.addColorStop(0.78, "#15192c");
      bg.addColorStop(1, "#0d101e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Clip inside circular face dial and draw crisp 90%-scale meme coin artwork
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, size * 0.485, 0, Math.PI * 2);
      ctx.clip();

      const maxDraw = size * 0.9;
      const scale = Math.min(maxDraw / bw, maxDraw / bh);
      const dw = bw * scale;
      const dh = bh * scale;
      ctx.drawImage(
        tmp,
        minX,
        minY,
        bw,
        bh,
        (size - dw) / 2,
        (size - dh) / 2,
        dw,
        dh,
      );
      ctx.restore();

      // Subtle crisp champagne-gold outer watch-dial hairline
      ctx.beginPath();
      ctx.arc(half, half, size * 0.486, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(230, 195, 122, 0.75)";
      ctx.lineWidth = size * 0.01;
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      TEX_CACHE.set(key, tex);
      resolve(tex);
    };
    img.onerror = () => reject(new Error("logo load " + src));
    img.src = src;
  });
}

/**
 * Bespoke Sculpted Coin-Pod Helmet (LatheGeometry rotated +90° around X so +Y -> +Z):
 * - Back pole strictly at z = -0.220
 * - Smooth glossy ceramic dome curving forward to r = 0.332 at z = -0.010
 * - Precision-tapered housing side to crisp machined shoulder at z = +0.160 (r = 0.310)
 * - Chamfered lip to strictly FLAT unobstructed display seat at z = +0.185 (r = 0..0.295)
 */
function buildCoinHeadGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const domeSteps = 12;
  const domeMaxR = 0.332;
  const domeCenterZ = -0.01;
  const domeDepthZ = 0.21; // back pole at -0.01 - 0.21 = -0.220

  for (let i = 0; i <= domeSteps; i++) {
    const theta = (i / domeSteps) * (Math.PI / 2);
    const r = i === 0 ? 0 : domeMaxR * Math.sin(theta);
    const z = domeCenterZ - domeDepthZ * Math.cos(theta);
    pts.push(new THREE.Vector2(r, z));
  }

  // Sculpted cylindrical-tapered side housing -> machined shoulder -> flat front seat
  pts.push(new THREE.Vector2(0.33, 0.04));
  pts.push(new THREE.Vector2(0.324, 0.1));
  pts.push(new THREE.Vector2(0.316, 0.145));
  pts.push(new THREE.Vector2(0.31, 0.16)); // crisp machined shoulder
  pts.push(new THREE.Vector2(0.3, 0.176)); // outer chamfer
  pts.push(new THREE.Vector2(0.295, 0.185)); // flat front display rim
  pts.push(new THREE.Vector2(0.0, 0.185)); // flat front display center

  const geo = new THREE.LatheGeometry(pts, 48);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shallow sapphire crystal watch dome baked with +Z protrusion (rim at z = 0, apex at z = +0.0275).
 */
function buildFaceDomeGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(
    0.276,
    32,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.5,
  );
  geo.rotateX(Math.PI / 2);
  geo.scale(1, 1, 0.1);
  geo.computeVertexNormals();
  return geo;
}

function buildTorsoGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.02),
    new THREE.Vector2(0.15, -0.015),
    new THREE.Vector2(0.188, 0.025),
    new THREE.Vector2(0.218, 0.09),
    new THREE.Vector2(0.23, 0.165),
    new THREE.Vector2(0.205, 0.22),
    new THREE.Vector2(0.145, 0.26),
    new THREE.Vector2(0.0, 0.26),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/** Module-level shared geometries: zero per-instance allocations */
const GEO = {
  pelvis: new THREE.SphereGeometry(0.168, 20, 14),
  torso: buildTorsoGeometry(),
  chestSeam: new THREE.CapsuleGeometry(0.012, 0.13, 6, 12),
  chestTrim: new THREE.BoxGeometry(0.056, 0.165, 0.022),
  beltRing: new THREE.TorusGeometry(0.195, 0.013, 10, 32),
  collar: new THREE.TorusGeometry(0.148, 0.023, 12, 32),
  // Bespoke Sculpted Coin-Pod Helmet + Machined Dual-Step Luxury Watch-Dial Face
  head: buildCoinHeadGeometry(),
  faceDisc: new THREE.CircleGeometry(0.282, 48),
  faceBezel: new THREE.TorusGeometry(0.298, 0.026, 16, 48),
  faceGoldTrim: new THREE.TorusGeometry(0.282, 0.008, 12, 48),
  faceHalo: new THREE.RingGeometry(0.267, 0.276, 48),
  faceDome: buildFaceDomeGeometry(),
  backBoss: new THREE.CylinderGeometry(0.296, 0.312, 0.088, 36),
  // Articulated 2-segment human arms + hands + boxing gloves + impact sparks
  shoulderJoint: new THREE.SphereGeometry(0.048, 12, 12),
  upperArm: new THREE.CapsuleGeometry(0.044, 0.095, 8, 16),
  elbowJoint: new THREE.SphereGeometry(0.042, 10, 10),
  forearm: new THREE.CapsuleGeometry(0.04, 0.095, 8, 16),
  armCuff: new THREE.TorusGeometry(0.042, 0.009, 10, 20),
  handFist: new THREE.SphereGeometry(0.052, 12, 12),
  boxingGlove: new THREE.SphereGeometry(0.076, 14, 14),
  gloveWristTape: new THREE.CylinderGeometry(0.046, 0.042, 0.054, 16),
  impactSpark: new THREE.OctahedronGeometry(0.092, 0),
  // Articulated 2-segment human legs + designer sneakers
  thigh: new THREE.CapsuleGeometry(0.05, 0.075, 8, 16),
  kneeJoint: new THREE.SphereGeometry(0.045, 10, 10),
  shin: new THREE.CapsuleGeometry(0.044, 0.075, 8, 16),
  sneaker: new THREE.CapsuleGeometry(0.043, 0.068, 8, 16),
  soleTrim: new THREE.TorusGeometry(0.05, 0.0085, 8, 20),
  // Archetype 0: Floating Neon Halo
  haloRing: new THREE.TorusGeometry(0.23, 0.013, 12, 40),
  // Archetype 1: Bearbrick-Style Twin Metallic Ear-Pods
  earShell: new THREE.CylinderGeometry(0.086, 0.086, 0.048, 24),
  earRim: new THREE.TorusGeometry(0.086, 0.011, 10, 24),
  earCore: new THREE.CircleGeometry(0.046, 20),
  // Archetype 2: 3-Point Champagne-Gold Architectural Crown Crest
  crownBase: new THREE.TorusGeometry(0.155, 0.011, 10, 32),
  crownSpireMain: new THREE.ConeGeometry(0.032, 0.115, 4),
  crownSpireSide: new THREE.ConeGeometry(0.026, 0.088, 4),
  crownGem: new THREE.OctahedronGeometry(0.016, 0),
  // Archetype 3: Dual Criss-Crossing Orbital Energy Rings
  orbitalRing: new THREE.TorusGeometry(0.315, 0.0085, 10, 48),
};

/** Shared anodized glossy obsidian ceramic body shell */
const OBSIDIAN_CERAMIC_MAT = new THREE.MeshPhysicalMaterial({
  color: "#0d0f1d",
  roughness: 0.15,
  metalness: 0.26,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
  envMapIntensity: 1.45,
});

/** Shared deep-anodized dark housing behind the back coin medallion */
const DIAL_HOUSING_MAT = new THREE.MeshPhysicalMaterial({
  color: "#070811",
  roughness: 0.24,
  metalness: 0.65,
  clearcoat: 0.6,
  envMapIntensity: 1.2,
});

/** Ultra-clean subtle sapphire watch-crystal specular dome (opacity <= 0.09) */
const SAPPHIRE_DOME_MAT = new THREE.MeshPhysicalMaterial({
  color: "#f2f6ff",
  roughness: 0.03,
  metalness: 0.04,
  clearcoat: 1.0,
  clearcoatRoughness: 0.02,
  transparent: true,
  opacity: 0.075,
  depthWrite: false,
  envMapIntensity: 1.8,
});

const FIGHT_RIM_COLOR = new THREE.Color("#FF4D6D");
const GLOVE_CRIMSON_TINT = new THREE.Color("#c81d4e");

/** Shared golden-emerald impact spark material (toneMapped: false for arcade-luxury pop) */
const IMPACT_SPARK_MAT = new THREE.MeshStandardMaterial({
  color: "#ffd166",
  emissive: "#57f2a8",
  emissiveIntensity: 3.4,
  roughness: 0.1,
  metalness: 0.2,
  toneMapped: false,
});

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Snappy boxer punch envelope: fast snap out -> brief peak extension -> crisp retraction to high guard */
function punchCurve(
  u: number,
  start = 0.08,
  peak = 0.32,
  hold = 0.42,
  end = 0.74,
): number {
  if (u <= start || u >= end) return 0;
  if (u < peak) {
    const p = (u - start) / (peak - start);
    return 1 - (1 - p) * (1 - p) * (1 - p);
  }
  if (u <= hold) return 1;
  const r = (u - hold) / (end - hold);
  return 1 - r * r;
}

/**
 * Luxury Sculpted Designer Vinyl Collectible whose FACE is the crisp meme-coin
 * logo framed inside a machined watch-dial bezel & sapphire crystal dome.
 */
export function LogoBall({
  character,
  walkRef,
  motionRef,
  facingYawRef,
  showcase = false,
}: {
  character: Character;
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
  showcase?: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Group>(null);
  const orbitalARef = useRef<THREE.Mesh>(null);
  const orbitalBRef = useRef<THREE.Mesh>(null);
  const shoulderLRef = useRef<THREE.Group>(null);
  const shoulderRRef = useRef<THREE.Group>(null);
  const elbowLRef = useRef<THREE.Group>(null);
  const elbowRRef = useRef<THREE.Group>(null);
  const fistLRef = useRef<THREE.Mesh>(null);
  const fistRRef = useRef<THREE.Mesh>(null);
  const gloveLRef = useRef<THREE.Group>(null);
  const gloveRRef = useRef<THREE.Group>(null);
  const sparkLRef = useRef<THREE.Mesh>(null);
  const sparkRRef = useRef<THREE.Mesh>(null);
  const hipLRef = useRef<THREE.Group>(null);
  const hipRRef = useRef<THREE.Group>(null);
  const kneeLRef = useRef<THREE.Group>(null);
  const kneeRRef = useRef<THREE.Group>(null);

  const { openCharacter } = useWorld();
  const idHash = useMemo(() => hashId(character.id), [character.id]);
  const phase = useMemo(() => (idHash % 100) / 15, [idHash]);
  const archetype = idHash % 4;
  // Deterministic orthodox (+1: left lead, right cross) vs southpaw (-1: right lead, left cross)
  const stance = idHash % 2 === 0 ? 1 : -1;
  const accentHex = character.color || "#8b93ff";
  const baseAccentColor = useMemo(() => new THREE.Color(accentHex), [accentHex]);

  const logoSrc = CHARACTER_LOGOS[character.id] ?? "/logos/doge.png";
  const [texture, setTexture] = useState<THREE.Texture | null>(
    () => TEX_CACHE.get(`${CACHE_TAG}:${logoSrc}`) ?? null,
  );

  useEffect(() => {
    let alive = true;
    loadRoundLogo(logoSrc)
      .then((tex) => {
        if (alive) setTexture(tex);
      })
      .catch((err) => {
        if (typeof window !== "undefined") {
          console.warn("[LogoBall] fail", logoSrc, err);
        }
      });
    return () => {
      alive = false;
    };
  }, [logoSrc]);

  const mats = useMemo(() => {
    const bezel = new THREE.MeshPhysicalMaterial({
      color: accentHex,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.5,
      emissive: accentHex,
      emissiveIntensity: 0.35,
      envMapIntensity: 1.6,
    });
    const collar = new THREE.MeshPhysicalMaterial({
      color: accentHex,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.5,
      emissive: accentHex,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.45,
    });
    const halo = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 2.1,
      roughness: 0.18,
      metalness: 0.1,
      toneMapped: false,
    });
    // Sleek glossy boxing leather glove blended with character accent + crimson
    const gloveColor = new THREE.Color(accentHex).lerp(GLOVE_CRIMSON_TINT, 0.45);
    const glove = new THREE.MeshPhysicalMaterial({
      color: gloveColor,
      roughness: 0.2,
      metalness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      emissive: gloveColor,
      emissiveIntensity: 0.14,
      envMapIntensity: 1.5,
    });
    // Self-lit clean face dial so the meme coin artwork stays crystal clear & vibrant at every distance
    const faceDisc = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      color: texture ? "#ffffff" : accentHex,
      emissive: texture ? "#ffffff" : accentHex,
      emissiveIntensity: texture ? 0.45 : 0.65,
      roughness: 0.22,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });
    return { bezel, collar, halo, glove, faceDisc };
  }, [accentHex, texture]);

  useEffect(() => {
    return () => {
      mats.bezel.dispose();
      mats.collar.dispose();
      mats.halo.dispose();
      mats.glove.dispose();
      mats.faceDisc.dispose();
    };
  }, [mats]);

  useFrame(({ camera, clock }, rawDt) => {
    const g = root.current;
    const b = body.current;
    const ub = upperBodyRef.current;
    if (!g || !b || !ub) return;

    const dt = Math.min(rawDt, 0.05);
    const motion: BeanMotion = showcase
      ? "idle"
      : (motionRef?.current ?? (walkRef?.current ? "walk" : "idle"));
    const isFight = motion === "fight";
    const t = clock.elapsedTime + phase;

    // Toggle boxing gloves vs bare fists cleanly in fight mode
    if (gloveLRef.current) gloveLRef.current.visible = isFight;
    if (gloveRRef.current) gloveRRef.current.visible = isFight;
    if (fistLRef.current) fistLRef.current.visible = !isFight;
    if (fistRRef.current) fistRRef.current.visible = !isFight;

    // Yaw orientation: free 360° inspection in showcase, smart facing in Villa
    if (showcase) {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, 0, 8, dt);
    } else {
      const moving = motion === "walk" || isFight;
      g.getWorldPosition(_wp);
      const camYaw = Math.atan2(
        camera.position.x - _wp.x,
        camera.position.z - _wp.z,
      );
      const faceYaw = facingYawRef?.current;
      const targetYaw =
        moving && typeof faceYaw === "number" ? faceYaw : camYaw;

      let dy = targetYaw - g.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * (isFight ? 0.42 : moving ? 0.35 : 0.14);
    }

    // Target pose variables for articulated human body & limbs
    let bodyX = 0;
    let bodyY = 0;
    let upperPitch = 0;
    let upperYaw = 0;
    let upperRoll = 0;
    let upperScaleY = 1;
    let upperScaleXZ = 1;

    let headX = 0;
    let headY = 0;
    let headZ = 0;

    let lShoulderX = 0;
    let rShoulderX = 0;
    let lShoulderY = 0;
    let rShoulderY = 0;
    let lShoulderZ = -0.12;
    let rShoulderZ = 0.12;
    let lShoulderPosZ = 0;
    let rShoulderPosZ = 0;
    let lElbowX = -0.26;
    let rElbowX = -0.26;

    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0.06;
    let rKneeX = 0.06;

    let sparkLVal = 0;
    let sparkRVal = 0;

    if (motion === "walk") {
      // Natural human bipedal stride with knee bend & upper-body counter-rotation
      const cycle = t * 8.8;
      const swing = Math.sin(cycle);
      const cosC = Math.cos(cycle);

      bodyY = Math.abs(cosC) * 0.045;
      upperPitch = 0.08;
      upperYaw = -swing * 0.16;
      upperRoll = -swing * 0.038;

      lHipX = swing * 0.58;
      rHipX = -swing * 0.58;
      // Knee bends backward cleanly during swing phase and extends for heel strike
      lKneeX = Math.max(0, -cosC) * 0.78 + Math.max(0, -swing) * 0.14 + 0.04;
      rKneeX = Math.max(0, cosC) * 0.78 + Math.max(0, swing) * 0.14 + 0.04;

      // Opposite arm swing with natural elbow flexion
      lShoulderX = -swing * 0.52;
      rShoulderX = swing * 0.52;
      lElbowX = -0.45 - Math.max(0, swing) * 0.35;
      rElbowX = -0.45 - Math.max(0, -swing) * 0.35;
      lShoulderZ = -0.1;
      rShoulderZ = 0.1;

      headX = -0.04;
      headY = swing * 0.06;
    } else if (motion === "talk") {
      // Expressive human conversation: gestures, head nods & relaxed weight shift
      bodyX = Math.sin(t * 1.55) * 0.016;
      bodyY = Math.abs(Math.sin(t * 3.8)) * 0.014;
      upperYaw = Math.sin(t * 2.3) * 0.085;
      upperRoll = Math.sin(t * 1.55) * 0.03;

      lShoulderX = -0.36 + Math.sin(t * 5.8) * 0.28;
      rShoulderX = -0.36 + Math.cos(t * 5.8) * 0.28;
      lShoulderZ = -0.24 - Math.sin(t * 2.9) * 0.07;
      rShoulderZ = 0.24 + Math.cos(t * 2.9) * 0.07;
      lElbowX = -1.08 - Math.sin(t * 5.8) * 0.24;
      rElbowX = -1.08 - Math.cos(t * 5.8) * 0.24;

      headX = Math.sin(t * 6.4) * 0.09;
      headY = Math.sin(t * 3.1) * 0.12;
      headZ = Math.sin(t * 2.2) * 0.055;
      lKneeX = 0.08;
      rKneeX = 0.08;
    } else if (isFight) {
      // Real human boxing choreography: orthodox/southpaw stance, footwork bounce, high guard & 4-beat combo
      const bounce = Math.sin(t * 8.5);
      bodyY = -0.025 + Math.abs(bounce) * 0.052;
      bodyX = Math.sin(t * 4.25) * 0.02 * stance;

      // Athletic boxer crouch with staggered stance legs
      lHipX = -0.26 * stance - bounce * 0.07;
      rHipX = 0.26 * stance + bounce * 0.07;
      lKneeX = 0.42 + Math.max(0, bounce) * 0.14;
      rKneeX = 0.42 + Math.max(0, -bounce) * 0.14;

      // Base angled stance + high guard protecting chin/jaw
      upperYaw = stance * 0.32;
      upperPitch = 0.14;
      upperRoll = bounce * 0.045;

      let leadShX = -0.78;
      let leadShY = 0;
      let leadShZ = 0.16 * stance;
      let leadShPosZ = 0.02;
      let leadElX = -1.55;

      let rearShX = -0.78;
      let rearShY = 0;
      let rearShZ = -0.18 * stance;
      let rearShPosZ = 0;
      let rearElX = -1.58;

      // 4-beat realistic boxing combo cycle (staggered per fighter via phase)
      const beatPeriod = 0.82;
      const cycleLen = beatPeriod * 4;
      const cyclePos = ((t % cycleLen) + cycleLen) % cycleLen;
      const beatIdx = Math.floor(cyclePos / beatPeriod);
      const u = (cyclePos % beatPeriod) / beatPeriod;

      let leadSpark = 0;
      let rearSpark = 0;

      if (beatIdx === 0) {
        // Beat 1: Crisp Lead Jab with shoulder pop
        const p = punchCurve(u, 0.06, 0.26, 0.36, 0.66);
        leadShX = -0.78 - p * 0.78;
        leadElX = -1.55 + p * 1.42;
        leadShPosZ = 0.02 + p * 0.1;
        upperYaw += stance * p * 0.24;
        upperPitch += p * 0.04;
        if (p > 0.72) {
          leadSpark = Math.sin(((p - 0.72) / 0.28) * Math.PI);
        }
      } else if (beatIdx === 1) {
        // Beat 2: Explosive Rear Cross with full hip-to-shoulder torque
        const p = punchCurve(u, 0.08, 0.32, 0.42, 0.76);
        rearShX = -0.78 - p * 0.82;
        rearElX = -1.58 + p * 1.46;
        rearShPosZ = p * 0.13;
        upperYaw -= stance * p * 0.88;
        upperPitch += p * 0.08;
        if (p > 0.72) {
          rearSpark = Math.sin(((p - 0.72) / 0.28) * Math.PI);
        }
      } else if (beatIdx === 2) {
        // Beat 3: Sweeping Lead Hook snapping across opponent's guard
        const p = punchCurve(u, 0.1, 0.36, 0.46, 0.8);
        leadShX = -0.78 - p * 0.68;
        leadShZ = stance * (0.16 - p * 0.96);
        leadShY = stance * (-0.28 + p * 1.08);
        leadElX = -1.48;
        leadShPosZ = 0.02 + p * 0.07;
        upperYaw -= stance * p * 0.78;
        upperRoll -= stance * p * 0.1;
        if (p > 0.72) {
          leadSpark = Math.sin(((p - 0.72) / 0.28) * Math.PI);
        }
      } else {
        // Beat 4: Defensive Head Slip & Weave -> Rising Rear Uppercut
        if (u < 0.48) {
          const slip = Math.sin((u / 0.48) * Math.PI);
          upperRoll += stance * slip * 0.26;
          upperPitch += slip * 0.16;
          bodyY -= slip * 0.065;
          leadElX = -1.72;
          rearElX = -1.72;
          headZ = stance * slip * 0.12;
        }
        const up = punchCurve(u, 0.44, 0.68, 0.76, 0.96);
        if (up > 0) {
          rearShX = -0.78 - up * 0.94;
          rearElX = -1.58 + up * 0.42;
          rearShPosZ = up * 0.09;
          upperYaw -= stance * up * 0.56;
          bodyY += up * 0.055;
          if (up > 0.72) {
            rearSpark = Math.sin(((up - 0.72) / 0.28) * Math.PI);
          }
        }
      }

      // Map lead/rear back to physical Left (-X) and Right (+X) arms
      if (stance === 1) {
        lShoulderX = leadShX;
        lShoulderY = leadShY;
        lShoulderZ = leadShZ;
        lShoulderPosZ = leadShPosZ;
        lElbowX = leadElX;
        rShoulderX = rearShX;
        rShoulderY = rearShY;
        rShoulderZ = rearShZ;
        rShoulderPosZ = rearShPosZ;
        rElbowX = rearElX;
        sparkLVal = leadSpark;
        sparkRVal = rearSpark;
      } else {
        rShoulderX = leadShX;
        rShoulderY = leadShY;
        rShoulderZ = leadShZ;
        rShoulderPosZ = leadShPosZ;
        rElbowX = leadElX;
        lShoulderX = rearShX;
        lShoulderY = rearShY;
        lShoulderZ = rearShZ;
        lShoulderPosZ = rearShPosZ;
        lElbowX = rearElX;
        sparkRVal = leadSpark;
        sparkLVal = rearSpark;
      }

      // Keep chin tucked & eyes locked straight at opponent counter-rotating against torso torque
      headX = -0.1;
      headY = -upperYaw * 0.72;
    } else {
      // Idle: alive breathing chest expansion, subtle weight shift, relaxed arm hang & curious glances
      const breath = Math.sin(t * 2.2);
      upperScaleY = 1 + breath * 0.018;
      upperScaleXZ = 1 + breath * 0.012;
      bodyX = Math.sin(t * 0.95) * 0.014;
      upperRoll = Math.sin(t * 0.95) * 0.022;

      const idleSw = Math.sin(t * 1.9) * 0.045;
      lShoulderX = idleSw;
      rShoulderX = -idleSw;
      lElbowX = -0.26 - Math.sin(t * 2.2) * 0.03;
      rElbowX = -0.26 + Math.sin(t * 2.2) * 0.03;

      headX = Math.sin(t * 1.35) * 0.026;
      headY = Math.sin(t * 0.78) * 0.13;
    }

    // Smoothly damp root body & upper-body split
    b.position.x = THREE.MathUtils.damp(b.position.x, bodyX, 10, dt);
    b.position.y = THREE.MathUtils.damp(b.position.y, bodyY, 14, dt);

    ub.rotation.x = THREE.MathUtils.damp(ub.rotation.x, upperPitch, 14, dt);
    ub.rotation.y = THREE.MathUtils.damp(ub.rotation.y, upperYaw, 16, dt);
    ub.rotation.z = THREE.MathUtils.damp(ub.rotation.z, upperRoll, 14, dt);
    const nextUbSy = THREE.MathUtils.damp(ub.scale.y, upperScaleY, 10, dt);
    const nextUbSxz = THREE.MathUtils.damp(ub.scale.x, upperScaleXZ, 10, dt);
    ub.scale.set(nextUbSxz, nextUbSy, nextUbSxz);

    // Head animation
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.damp(
        headRef.current.rotation.x,
        headX,
        12,
        dt,
      );
      headRef.current.rotation.y = THREE.MathUtils.damp(
        headRef.current.rotation.y,
        headY,
        12,
        dt,
      );
      headRef.current.rotation.z = THREE.MathUtils.damp(
        headRef.current.rotation.z,
        headZ,
        12,
        dt,
      );
    }

    // Reactive neon halo rim around the coin face (breathes idle, pulses talk, flashes crimson on fight)
    const targetRimColor = isFight ? FIGHT_RIM_COLOR : baseAccentColor;
    const lerpAlpha = Math.min(1, dt * 10);
    mats.halo.color.lerp(targetRimColor, lerpAlpha);
    mats.halo.emissive.lerp(targetRimColor, lerpAlpha);
    mats.halo.emissiveIntensity = isFight
      ? 2.8 + Math.sin(t * 14) * 0.45
      : motion === "talk"
        ? 2.4 + Math.sin(t * 8.5) * 0.4
        : 1.85 + Math.sin(t * 2.4) * 0.2;

    // Floating halo / crown / orbital animation
    if (crownRef.current) {
      const bobAmp = archetype === 1 ? 0.008 : 0.024;
      crownRef.current.position.y = Math.sin(t * 2.6) * bobAmp;
      if (archetype === 0 || archetype === 2) {
        crownRef.current.rotation.y += dt * (archetype === 0 ? 0.7 : 0.45);
      }
    }
    if (orbitalARef.current && orbitalBRef.current) {
      orbitalARef.current.rotation.z += dt * 1.15;
      orbitalBRef.current.rotation.z -= dt * 0.95;
    }

    // 2-Segment articulated arms (fast crisp response in boxing mode)
    const armSpeed = isFight ? 24 : 14;
    if (shoulderLRef.current && shoulderRRef.current) {
      shoulderLRef.current.rotation.x = THREE.MathUtils.damp(
        shoulderLRef.current.rotation.x,
        lShoulderX,
        armSpeed,
        dt,
      );
      shoulderRRef.current.rotation.x = THREE.MathUtils.damp(
        shoulderRRef.current.rotation.x,
        rShoulderX,
        armSpeed,
        dt,
      );
      shoulderLRef.current.rotation.y = THREE.MathUtils.damp(
        shoulderLRef.current.rotation.y,
        lShoulderY,
        armSpeed,
        dt,
      );
      shoulderRRef.current.rotation.y = THREE.MathUtils.damp(
        shoulderRRef.current.rotation.y,
        rShoulderY,
        armSpeed,
        dt,
      );
      shoulderLRef.current.rotation.z = THREE.MathUtils.damp(
        shoulderLRef.current.rotation.z,
        lShoulderZ,
        armSpeed,
        dt,
      );
      shoulderRRef.current.rotation.z = THREE.MathUtils.damp(
        shoulderRRef.current.rotation.z,
        rShoulderZ,
        armSpeed,
        dt,
      );
      shoulderLRef.current.position.z = THREE.MathUtils.damp(
        shoulderLRef.current.position.z,
        lShoulderPosZ,
        armSpeed,
        dt,
      );
      shoulderRRef.current.position.z = THREE.MathUtils.damp(
        shoulderRRef.current.position.z,
        rShoulderPosZ,
        armSpeed,
        dt,
      );
    }

    if (elbowLRef.current && elbowRRef.current) {
      elbowLRef.current.rotation.x = THREE.MathUtils.damp(
        elbowLRef.current.rotation.x,
        lElbowX,
        armSpeed,
        dt,
      );
      elbowRRef.current.rotation.x = THREE.MathUtils.damp(
        elbowRRef.current.rotation.x,
        rElbowX,
        armSpeed,
        dt,
      );
    }

    // Impact spark pop at peak punch extension
    if (sparkLRef.current) {
      const sL = isFight ? sparkLVal * 1.4 : 0;
      sparkLRef.current.visible = sL > 0.05;
      sparkLRef.current.scale.setScalar(sL);
      if (sL > 0.05) {
        sparkLRef.current.rotation.y += dt * 18;
        sparkLRef.current.rotation.z += dt * 14;
      }
    }
    if (sparkRRef.current) {
      const sR = isFight ? sparkRVal * 1.4 : 0;
      sparkRRef.current.visible = sR > 0.05;
      sparkRRef.current.scale.setScalar(sR);
      if (sR > 0.05) {
        sparkRRef.current.rotation.y -= dt * 18;
        sparkRRef.current.rotation.z -= dt * 14;
      }
    }

    // 2-Segment articulated legs (hips + knees)
    if (hipLRef.current && hipRRef.current) {
      hipLRef.current.rotation.x = THREE.MathUtils.damp(
        hipLRef.current.rotation.x,
        lHipX,
        16,
        dt,
      );
      hipRRef.current.rotation.x = THREE.MathUtils.damp(
        hipRRef.current.rotation.x,
        rHipX,
        16,
        dt,
      );
    }
    if (kneeLRef.current && kneeRRef.current) {
      kneeLRef.current.rotation.x = THREE.MathUtils.damp(
        kneeLRef.current.rotation.x,
        lKneeX,
        18,
        dt,
      );
      kneeRRef.current.rotation.x = THREE.MathUtils.damp(
        kneeRRef.current.rotation.x,
        rKneeX,
        18,
        dt,
      );
    }
  });

  return (
    <group ref={root}>
      <group
        ref={body}
        onClick={(e) => {
          if (showcase) return;
          e.stopPropagation();
          openCharacter(character.id);
        }}
        onPointerOver={() => {
          if (!showcase) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          if (!showcase) document.body.style.cursor = "";
        }}
      >
        {/* Sculpted Obsidian Pelvis Anchor */}
        <mesh
          geometry={GEO.pelvis}
          material={OBSIDIAN_CERAMIC_MAT}
          position={[0, 0.285, 0]}
          scale={[1.08, 0.56, 0.92]}
          castShadow
          receiveShadow
        />

        {/* Independent Upper Body Group (Torso + Collar + Shoulders + Coin-Pod Helmet) */}
        <group ref={upperBodyRef} position={[0, 0.3, 0]}>
          {/* Sleek Sculpted Obsidian Vinyl Torso */}
          <mesh
            geometry={GEO.torso}
            material={OBSIDIAN_CERAMIC_MAT}
            castShadow
            receiveShadow
          />

          {/* Minimalist Luxury Chest Power-Seam + Champagne-Gold Belt Trim */}
          <mesh
            geometry={GEO.chestTrim}
            material={champagneGold}
            position={[0, 0.125, 0.216]}
          />
          <mesh
            geometry={GEO.chestSeam}
            material={mats.halo}
            position={[0, 0.125, 0.228]}
          />
          <mesh
            geometry={GEO.beltRing}
            material={champagneGold}
            position={[0, 0.012, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />

          {/* Anodized Color-Tinted Collar Ring */}
          <mesh
            geometry={GEO.collar}
            material={mats.collar}
            position={[0, 0.26, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          />

          {/* Bespoke Sculpted Coin-Pod Helmet — 100% Unobstructed Meme-Coin Face */}
          <group ref={headRef} position={[0, 0.53, 0]}>
          {/* Glossy Obsidian Ceramic Coin-Pod Shell (z = -0.220 back pole -> z = +0.185 flat face) */}
          <mesh
            geometry={GEO.head}
            material={OBSIDIAN_CERAMIC_MAT}
            castShadow
            receiveShadow
          />

          {/* Hero Front Meme-Coin Watch-Dial Face (all layers strictly >= z = +0.185) */}
          {/* Machined Character-Color Anodized Outer Bezel (z = +0.159..+0.211) */}
          <mesh
            geometry={GEO.faceBezel}
            material={mats.bezel}
            position={[0, 0, 0.185]}
            castShadow
          />
          {/* Razor-Sharp Full-Face Meme Coin Logo (z = +0.190, +0.005 clear of flat shell) */}
          <mesh
            geometry={GEO.faceDisc}
            material={mats.faceDisc}
            position={[0, 0, 0.19]}
          />
          {/* Live Mood-Reactive Neon Chapter Rim (z = +0.192, toneMapped: false) */}
          <mesh
            geometry={GEO.faceHalo}
            material={mats.halo}
            position={[0, 0, 0.192]}
          />
          {/* Brushed Champagne-Gold Inner Watch-Dial Chamfer (z = +0.196) */}
          <mesh
            geometry={GEO.faceGoldTrim}
            material={champagneGold}
            position={[0, 0, 0.196]}
          />
          {/* Ultra-Clean Subtle Sapphire Crystal Specular Dome (z = +0.194 -> apex +0.2216) */}
          <mesh
            geometry={GEO.faceDome}
            material={SAPPHIRE_DOME_MAT}
            position={[0, 0, 0.194]}
          />

          {/* Back-of-Helmet Signature Coin Crest (strictly outside z = -0.220 dome) */}
          <group
            position={[0, 0, -0.235]}
            rotation={[0, Math.PI, 0]}
            scale={0.54}
          >
            {/* Recessed anodized mounting collar seating into the obsidian dome */}
            <mesh
              geometry={GEO.backBoss}
              material={DIAL_HOUSING_MAT}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0, -0.044]}
            />
            <mesh
              geometry={GEO.faceBezel}
              material={mats.bezel}
              position={[0, 0, 0]}
            />
            <mesh
              geometry={GEO.faceDisc}
              material={mats.faceDisc}
              position={[0, 0, 0.005]}
            />
            <mesh
              geometry={GEO.faceHalo}
              material={mats.halo}
              position={[0, 0, 0.008]}
            />
            <mesh
              geometry={GEO.faceGoldTrim}
              material={champagneGold}
              position={[0, 0, 0.01]}
            />
          </group>

          {/* 4 Deterministic Archetype Floating Halo / Crown Variants */}
          <group ref={crownRef}>
            {archetype === 0 && (
              <mesh
                geometry={GEO.haloRing}
                material={mats.halo}
                position={[0, 0.395, -0.02]}
                rotation={[Math.PI / 2 + 0.22, 0, 0.12]}
              />
            )}

            {archetype === 1 && (
              <group>
                <group position={[-0.275, 0.285, -0.03]} rotation={[0, 0, 0.34]}>
                  <mesh
                    geometry={GEO.earShell}
                    material={OBSIDIAN_CERAMIC_MAT}
                    rotation={[Math.PI / 2, 0, 0]}
                    castShadow
                  />
                  <mesh
                    geometry={GEO.earRim}
                    material={mats.bezel}
                    position={[0, 0, 0.024]}
                  />
                  <mesh
                    geometry={GEO.earCore}
                    material={mats.halo}
                    position={[0, 0, 0.027]}
                  />
                  <mesh
                    geometry={GEO.earCore}
                    material={mats.halo}
                    position={[0, 0, -0.027]}
                    rotation={[0, Math.PI, 0]}
                  />
                </group>
                <group position={[0.275, 0.285, -0.03]} rotation={[0, 0, -0.34]}>
                  <mesh
                    geometry={GEO.earShell}
                    material={OBSIDIAN_CERAMIC_MAT}
                    rotation={[Math.PI / 2, 0, 0]}
                    castShadow
                  />
                  <mesh
                    geometry={GEO.earRim}
                    material={mats.bezel}
                    position={[0, 0, 0.024]}
                  />
                  <mesh
                    geometry={GEO.earCore}
                    material={mats.halo}
                    position={[0, 0, 0.027]}
                  />
                  <mesh
                    geometry={GEO.earCore}
                    material={mats.halo}
                    position={[0, 0, -0.027]}
                    rotation={[0, Math.PI, 0]}
                  />
                </group>
              </group>
            )}

            {archetype === 2 && (
              <group position={[0, 0.385, -0.02]}>
                <mesh
                  geometry={GEO.crownBase}
                  material={champagneGold}
                  rotation={[Math.PI / 2, 0, 0]}
                />
                <mesh
                  geometry={GEO.crownSpireMain}
                  material={champagneGold}
                  position={[0, 0.06, 0.145]}
                />
                <mesh
                  geometry={GEO.crownGem}
                  material={mats.halo}
                  position={[0, 0.125, 0.145]}
                />
                <mesh
                  geometry={GEO.crownSpireSide}
                  material={champagneGold}
                  position={[-0.125, 0.045, 0.04]}
                  rotation={[0, 0, 0.22]}
                />
                <mesh
                  geometry={GEO.crownSpireSide}
                  material={champagneGold}
                  position={[0.125, 0.045, 0.04]}
                  rotation={[0, 0, -0.22]}
                />
              </group>
            )}

            {archetype === 3 && (
              <group position={[0, 0.34, -0.02]}>
                <mesh
                  ref={orbitalARef}
                  geometry={GEO.orbitalRing}
                  material={mats.halo}
                  rotation={[Math.PI / 2 + 0.36, 0.2, 0]}
                />
                <mesh
                  ref={orbitalBRef}
                  geometry={GEO.orbitalRing}
                  material={champagneGold}
                  rotation={[Math.PI / 2 - 0.36, -0.2, 0]}
                />
              </group>
            )}
          </group>
        </group>

          {/* Articulated 2-Segment Human Arms (Shoulder -> Upper Arm -> Elbow -> Forearm + Fist / Boxing Glove) */}
          <group ref={shoulderLRef} position={[-0.258, 0.195, 0]}>
            <mesh
              geometry={GEO.shoulderJoint}
              material={OBSIDIAN_CERAMIC_MAT}
              castShadow
            />
            <mesh
              geometry={GEO.upperArm}
              material={OBSIDIAN_CERAMIC_MAT}
              position={[0, -0.075, 0]}
              castShadow
            />
            <group ref={elbowLRef} position={[0, -0.155, 0]}>
              <mesh
                geometry={GEO.elbowJoint}
                material={OBSIDIAN_CERAMIC_MAT}
                castShadow
              />
              <mesh
                geometry={GEO.forearm}
                material={OBSIDIAN_CERAMIC_MAT}
                position={[0, -0.072, 0]}
                castShadow
              />
              <mesh
                geometry={GEO.armCuff}
                material={mats.bezel}
                position={[0, -0.125, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <mesh
                ref={fistLRef}
                geometry={GEO.handFist}
                material={OBSIDIAN_CERAMIC_MAT}
                position={[0, -0.158, 0]}
                castShadow
              />
              {/* Glossy Boxing Glove + Wrist Tape + Impact Spark (visible in fight mode) */}
              <group ref={gloveLRef} position={[0, -0.165, 0.01]} visible={false}>
                <mesh
                  geometry={GEO.gloveWristTape}
                  material={champagneGold}
                  position={[0, 0.052, 0]}
                />
                <mesh
                  geometry={GEO.boxingGlove}
                  material={mats.glove}
                  scale={[0.96, 1.18, 1.06]}
                  castShadow
                />
                <mesh
                  ref={sparkLRef}
                  geometry={GEO.impactSpark}
                  material={IMPACT_SPARK_MAT}
                  position={[0, -0.095, 0.04]}
                  visible={false}
                />
              </group>
            </group>
          </group>

          <group ref={shoulderRRef} position={[0.258, 0.195, 0]}>
            <mesh
              geometry={GEO.shoulderJoint}
              material={OBSIDIAN_CERAMIC_MAT}
              castShadow
            />
            <mesh
              geometry={GEO.upperArm}
              material={OBSIDIAN_CERAMIC_MAT}
              position={[0, -0.075, 0]}
              castShadow
            />
            <group ref={elbowRRef} position={[0, -0.155, 0]}>
              <mesh
                geometry={GEO.elbowJoint}
                material={OBSIDIAN_CERAMIC_MAT}
                castShadow
              />
              <mesh
                geometry={GEO.forearm}
                material={OBSIDIAN_CERAMIC_MAT}
                position={[0, -0.072, 0]}
                castShadow
              />
              <mesh
                geometry={GEO.armCuff}
                material={mats.bezel}
                position={[0, -0.125, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <mesh
                ref={fistRRef}
                geometry={GEO.handFist}
                material={OBSIDIAN_CERAMIC_MAT}
                position={[0, -0.158, 0]}
                castShadow
              />
              {/* Glossy Boxing Glove + Wrist Tape + Impact Spark (visible in fight mode) */}
              <group ref={gloveRRef} position={[0, -0.165, 0.01]} visible={false}>
                <mesh
                  geometry={GEO.gloveWristTape}
                  material={champagneGold}
                  position={[0, 0.052, 0]}
                />
                <mesh
                  geometry={GEO.boxingGlove}
                  material={mats.glove}
                  scale={[0.96, 1.18, 1.06]}
                  castShadow
                />
                <mesh
                  ref={sparkRRef}
                  geometry={GEO.impactSpark}
                  material={IMPACT_SPARK_MAT}
                  position={[0, -0.095, 0.04]}
                  visible={false}
                />
              </group>
            </group>
          </group>
        </group>

        {/* Articulated 2-Segment Human Legs (Hip -> Thigh -> Knee -> Shin + Designer Sneaker grounded at y = 0) */}
        <group ref={hipLRef} position={[-0.105, 0.28, 0]}>
          <mesh
            geometry={GEO.thigh}
            material={OBSIDIAN_CERAMIC_MAT}
            position={[0, -0.06, 0]}
            castShadow
          />
          <group ref={kneeLRef} position={[0, -0.125, 0]}>
            <mesh
              geometry={GEO.kneeJoint}
              material={OBSIDIAN_CERAMIC_MAT}
              castShadow
            />
            <mesh
              geometry={GEO.shin}
              material={OBSIDIAN_CERAMIC_MAT}
              position={[0, -0.058, 0]}
              castShadow
            />
            <group position={[0, -0.112, 0.025]}>
              <mesh
                geometry={GEO.sneaker}
                material={OBSIDIAN_CERAMIC_MAT}
                rotation={[Math.PI / 2, 0, 0]}
                castShadow
                receiveShadow
              />
              <mesh
                geometry={GEO.soleTrim}
                material={mats.collar}
                position={[0, -0.0345, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.92, 1.32, 1]}
              />
            </group>
          </group>
        </group>

        <group ref={hipRRef} position={[0.105, 0.28, 0]}>
          <mesh
            geometry={GEO.thigh}
            material={OBSIDIAN_CERAMIC_MAT}
            position={[0, -0.06, 0]}
            castShadow
          />
          <group ref={kneeRRef} position={[0, -0.125, 0]}>
            <mesh
              geometry={GEO.kneeJoint}
              material={OBSIDIAN_CERAMIC_MAT}
              castShadow
            />
            <mesh
              geometry={GEO.shin}
              material={OBSIDIAN_CERAMIC_MAT}
              position={[0, -0.058, 0]}
              castShadow
            />
            <group position={[0, -0.112, 0.025]}>
              <mesh
                geometry={GEO.sneaker}
                material={OBSIDIAN_CERAMIC_MAT}
                rotation={[Math.PI / 2, 0, 0]}
                castShadow
                receiveShadow
              />
              <mesh
                geometry={GEO.soleTrim}
                material={mats.collar}
                position={[0, -0.0345, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.92, 1.32, 1]}
              />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export function preloadLogoBalls() {
  if (typeof window === "undefined") return;
  for (const src of Object.values(CHARACTER_LOGOS)) {
    void loadRoundLogo(src);
  }
}
