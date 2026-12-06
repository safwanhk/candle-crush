"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { mat, glowMat } from "@/components/villa/villa3d/textures";
import {
  ESCALATOR_LINKS,
  ESCALATOR_RUN,
  ESCALATOR_WIDTH,
  ESCALATOR_X,
  escalatorPoint,
  linkEnds,
  type EscalatorLink,
} from "@/components/villa/villa3d/escalators";
import { floorY } from "@/components/villa/villa3d/floorWalk";

const STEP_COUNT = 12;
const HANDRAIL_H = 1.08;
const GLASS_H = 0.95;
const RAIL_R = 0.055;
const SKIRT_OUT = 0.15;

const trussMat = mat("#2a2c2f", { roughness: 0.38, metalness: 0.72 });
const skirtMat = mat("#141516", { roughness: 0.55, metalness: 0.35 });
const alumMat = mat("#a8aeb6", { roughness: 0.28, metalness: 0.9 });
const stepMat = mat("#2a2c30", { roughness: 0.45, metalness: 0.58 });
const riserMat = mat("#1c1e21", { roughness: 0.55, metalness: 0.4 });
const handrailMat = mat("#0a0a0c", { roughness: 0.4, metalness: 0.15 });
const landingMat = mat("#1a1c20", { roughness: 0.45, metalness: 0.5 });

/** Clear glass balustrade — standard transparent (fast + reliable) */
const glassMat = new THREE.MeshStandardMaterial({
  color: "#c8daf0",
  roughness: 0.08,
  metalness: 0.12,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  envMapIntensity: 1.4,
  side: THREE.DoubleSide,
});

function EscalatorRun({ link }: { link: EscalatorLink }) {
  const { z0, z1, y0, y1 } = linkEnds(link);
  const midZ = (z0 + z1) / 2;
  const midY = (y0 + y1) / 2;
  const runLen = Math.hypot(z1 - z0, y1 - y0);
  const pitch = Math.atan2(y1 - y0, z1 - z0);
  const halfW = ESCALATOR_WIDTH * 0.5;
  const glassX = halfW + 0.03;

  const yellow = useMemo(() => glowMat("#ffd000", 2.2), []);
  const led = useMemo(() => glowMat("#ffd8a8", 2.8), []);
  const arrow = useMemo(() => glowMat("#2dff6a", 3.2), []);

  return (
    <group>
      {/* Truss undercarriage */}
      <mesh
        position={[ESCALATOR_X, midY - 0.02, midZ]}
        rotation={[pitch, 0, 0]}
        material={trussMat}
      >
        <boxGeometry args={[ESCALATOR_WIDTH + 0.28, 0.28, runLen + 0.6]} />
      </mesh>

      {/* Side skirts + brushed aluminum kick */}
      {([-1, 1] as const).map((side) => (
        <group key={`skirt-${side}`}>
          <mesh
            position={[
              ESCALATOR_X + side * (halfW + SKIRT_OUT * 0.5),
              midY + 0.3,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={skirtMat}
          >
            <boxGeometry args={[SKIRT_OUT, 0.62, runLen + 0.45]} />
          </mesh>
          <mesh
            position={[
              ESCALATOR_X + side * (halfW + SKIRT_OUT * 0.5),
              midY + 0.06,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={alumMat}
          >
            <boxGeometry args={[SKIRT_OUT * 0.95, 0.12, runLen + 0.4]} />
          </mesh>
        </group>
      ))}

      {/* Level steps with yellow nose strips (real escalator tread orientation) */}
      {Array.from({ length: STEP_COUNT }).map((_, i) => {
        const t = (i + 0.5) / STEP_COUNT;
        const p = escalatorPoint(link, t);
        const treadD = 0.4;
        const treadH = 0.07;
        const rise = (y1 - y0) / STEP_COUNT;
        return (
          <group key={`step-${i}`} position={[p.x, p.y + 0.1, p.z]}>
            <mesh material={stepMat} position={[0, treadH * 0.5, 0]}>
              <boxGeometry args={[ESCALATOR_WIDTH * 0.88, treadH, treadD]} />
            </mesh>
            <mesh
              material={riserMat}
              position={[0, -rise * 0.35, treadD * 0.42]}
            >
              <boxGeometry args={[ESCALATOR_WIDTH * 0.88, rise * 0.85, 0.035]} />
            </mesh>
            {/* Yellow safety nose */}
            <mesh material={yellow} position={[0, treadH + 0.008, -treadD * 0.42]}>
              <boxGeometry args={[ESCALATOR_WIDTH * 0.86, 0.018, 0.055]} />
            </mesh>
          </group>
        );
      })}

      {/* Glass balustrades */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`glass-${side}`}
          position={[
            ESCALATOR_X + side * glassX,
            midY + HANDRAIL_H * 0.5,
            midZ,
          ]}
          rotation={[pitch, 0, 0]}
          material={glassMat}
        >
          <boxGeometry args={[0.032, GLASS_H, runLen + 0.2]} />
        </mesh>
      ))}

      {/* Warm LED strips inside glass */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`led-${side}`}
          position={[
            ESCALATOR_X + side * (halfW - 0.05),
            midY + 0.24,
            midZ,
          ]}
          rotation={[pitch, 0, 0]}
          material={led}
        >
          <boxGeometry args={[0.035, 0.04, runLen * 0.97]} />
        </mesh>
      ))}

      {/* Thick black handrail belt */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`rail-${side}`}
          position={[
            ESCALATOR_X + side * glassX,
            midY + HANDRAIL_H,
            midZ,
          ]}
          rotation={[pitch, 0, 0]}
          material={handrailMat}
        >
          <boxGeometry args={[RAIL_R * 2.4, RAIL_R * 2.6, runLen + 0.2]} />
        </mesh>
      ))}

      {/* Bottom landing */}
      <Landing x={ESCALATOR_X} y={y0} z={z0 - 0.58} arrow={arrow} showArrows />
      {([-1, 1] as const).map((side) => (
        <HandrailLoop
          key={`loop-bot-${side}`}
          x={ESCALATOR_X + side * glassX}
          y={y0 + HANDRAIL_H}
          z={z0}
          toward={-1}
        />
      ))}

      {/* Top landing */}
      <Landing
        x={ESCALATOR_X}
        y={y1}
        z={z1 + 0.58}
        arrow={arrow}
        showArrows={false}
      />
      {([-1, 1] as const).map((side) => (
        <HandrailLoop
          key={`loop-top-${side}`}
          x={ESCALATOR_X + side * glassX}
          y={y1 + HANDRAIL_H}
          z={z1}
          toward={1}
        />
      ))}
    </group>
  );
}

function Landing({
  x,
  y,
  z,
  showArrows,
  arrow,
}: {
  x: number;
  y: number;
  z: number;
  showArrows: boolean;
  arrow: THREE.Material;
}) {
  const halfW = ESCALATOR_WIDTH * 0.5;
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.045, 0]} material={landingMat}>
        <boxGeometry args={[ESCALATOR_WIDTH + 0.6, 0.09, 1.25]} />
      </mesh>
      <mesh position={[0, 0.095, showArrows ? 0.38 : -0.38]} material={alumMat}>
        <boxGeometry args={[ESCALATOR_WIDTH * 0.9, 0.022, 0.3]} />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * (halfW + 0.14), 0.32, 0]}
          material={skirtMat}
        >
          <boxGeometry args={[0.18, 0.62, 1.2]} />
        </mesh>
      ))}
      {showArrows &&
        ([-1, 1] as const).map((side) => (
          <group
            key={`arr-${side}`}
            position={[side * (halfW + 0.14), 0.64, -0.12]}
          >
            <mesh material={arrow} position={[0, 0.1, 0]}>
              <boxGeometry args={[0.11, 0.055, 0.13]} />
            </mesh>
            <mesh material={arrow} position={[0, 0.03, 0.025]}>
              <boxGeometry args={[0.08, 0.045, 0.1]} />
            </mesh>
            <mesh material={arrow} position={[0, -0.035, 0.05]}>
              <boxGeometry args={[0.05, 0.035, 0.07]} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

/** U-turn handrail at landings */
function HandrailLoop({
  x,
  y,
  z,
  toward,
}: {
  x: number;
  y: number;
  z: number;
  toward: -1 | 1;
}) {
  const r = 0.4;
  return (
    <group position={[x, y - r, z + toward * 0.02]}>
      <mesh position={[0, r * 0.5, 0]} material={handrailMat}>
        <cylinderGeometry args={[RAIL_R, RAIL_R, r, 10]} />
      </mesh>
      <mesh
        position={[0, 0, toward * r]}
        rotation={[Math.PI / 2, toward > 0 ? 0 : Math.PI, Math.PI / 2]}
        material={handrailMat}
      >
        <torusGeometry args={[r, RAIL_R, 10, 20, Math.PI]} />
      </mesh>
      <mesh
        position={[0, 0, toward * (r * 1.9)]}
        rotation={[Math.PI / 2, 0, 0]}
        material={handrailMat}
      >
        <cylinderGeometry args={[RAIL_R, RAIL_R, r * 0.75, 10]} />
      </mesh>
    </group>
  );
}

function ShaftFrame() {
  const panel = useMemo(
    () => mat("#2a2c30", { roughness: 0.6, metalness: 0.14 }),
    [],
  );
  const seam = useMemo(
    () => mat("#161718", { roughness: 0.7, metalness: 0.08 }),
    [],
  );
  const y0 = floorY(0);
  const yTop = floorY(3) + 2.2;
  const h = yTop - y0;
  const zMid =
    (ESCALATOR_LINKS[0].zStart +
      ESCALATOR_LINKS[2].zStart +
      ESCALATOR_RUN) /
    2;
  const halfW = ESCALATOR_WIDTH * 0.5;

  return (
    <group>
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            position={[ESCALATOR_X + side * (halfW + 0.34), y0 + h / 2, zMid]}
            material={panel}
          >
            <boxGeometry args={[0.16, h, 10]} />
          </mesh>
          {[0.25, 0.5, 0.75].map((t) => (
            <mesh
              key={t}
              position={[
                ESCALATOR_X + side * (halfW + 0.42),
                y0 + h * t,
                zMid,
              ]}
              material={seam}
            >
              <boxGeometry args={[0.02, h * 0.22, 9.6]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function EscalatorBank() {
  return (
    <group>
      <ShaftFrame />
      {ESCALATOR_LINKS.map((link) => (
        <EscalatorRun key={`${link.from}-${link.to}`} link={link} />
      ))}
    </group>
  );
}
