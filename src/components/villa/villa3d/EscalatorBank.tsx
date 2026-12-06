"use client";

/**
 * Professionally modeled stylized escalator bank.
 * Geometry-first: individual treads, skirts, glass, handrail loops, truss.
 */
import { useMemo } from "react";
import * as THREE from "three";
import {
  brushedSteel,
  darkMetal,
  emitGreen,
  emitWarm,
  emitYellow,
  glassBalustrade,
  rubberBlack,
  stepMetal,
  stepRiser,
  paintDark,
  limestone,
} from "@/components/villa/villa3d/materials";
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

const STEP_COUNT = 14;
const HANDRAIL_H = 1.12;
const GLASS_H = 0.98;
const RAIL_R = 0.052;
const SKIRT = 0.16;
const TREAD_D = 0.38;
const TREAD_H = 0.065;

function EscalatorRun({ link }: { link: EscalatorLink }) {
  const { z0, z1, y0, y1 } = linkEnds(link);
  const midZ = (z0 + z1) / 2;
  const midY = (y0 + y1) / 2;
  const runLen = Math.hypot(z1 - z0, y1 - y0);
  const pitch = Math.atan2(y1 - y0, z1 - z0);
  const halfW = ESCALATOR_WIDTH * 0.5;
  const glassX = halfW + 0.04;
  const rise = (y1 - y0) / STEP_COUNT;

  const yellow = useMemo(() => emitYellow(2.35), []);
  const led = useMemo(() => emitWarm(2.9), []);
  const arrow = useMemo(() => emitGreen(3.2), []);
  const groove = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#15171a",
        roughness: 0.65,
        metalness: 0.4,
      }),
    [],
  );

  return (
    <group>
      {/* ——— Structural truss ——— */}
      <mesh
        position={[ESCALATOR_X, midY - 0.06, midZ]}
        rotation={[pitch, 0, 0]}
        material={darkMetal}
      >
        <boxGeometry args={[ESCALATOR_WIDTH + 0.36, 0.34, runLen + 0.7]} />
      </mesh>
      {/* Underside cross braces */}
      {[-0.28, 0, 0.28].map((u, i) => (
        <mesh
          key={`brace-${i}`}
          position={[
            ESCALATOR_X,
            midY - 0.22 + u * 0.08,
            midZ + u * runLen * 0.08,
          ]}
          rotation={[pitch, 0, Math.PI / 5]}
          material={brushedSteel}
        >
          <boxGeometry args={[0.06, 0.06, runLen * 0.55]} />
        </mesh>
      ))}

      {/* ——— Side skirts + aluminum kick + panel divisions ——— */}
      {([-1, 1] as const).map((side) => (
        <group key={`skirt-${side}`}>
          <mesh
            position={[
              ESCALATOR_X + side * (halfW + SKIRT * 0.5),
              midY + 0.32,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={paintDark}
          >
            <boxGeometry args={[SKIRT, 0.68, runLen + 0.5]} />
          </mesh>
          {/* Brushed aluminum lower kick */}
          <mesh
            position={[
              ESCALATOR_X + side * (halfW + SKIRT * 0.5),
              midY + 0.05,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={brushedSteel}
          >
            <boxGeometry args={[SKIRT * 0.96, 0.14, runLen + 0.45]} />
          </mesh>
          {/* Panel seam lines */}
          {[-0.32, -0.1, 0.12, 0.34].map((u, i) => (
            <mesh
              key={`seam-${side}-${i}`}
              position={[
                ESCALATOR_X + side * (halfW + SKIRT * 0.52),
                midY + 0.35,
                midZ + u * runLen * 0.85,
              ]}
              rotation={[pitch, 0, 0]}
              material={darkMetal}
            >
              <boxGeometry args={[0.015, 0.55, 0.02]} />
            </mesh>
          ))}
          {/* Fastener dots */}
          {[-0.25, 0, 0.25].map((u, i) => (
            <mesh
              key={`riv-${side}-${i}`}
              position={[
                ESCALATOR_X + side * (halfW + SKIRT + 0.01),
                midY + 0.45,
                midZ + u * runLen * 0.5,
              ]}
              rotation={[0, 0, Math.PI / 2]}
              material={brushedSteel}
            >
              <cylinderGeometry args={[0.018, 0.018, 0.02, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ——— Individual level steps with grooves + yellow nose ——— */}
      <group>
        {Array.from({ length: STEP_COUNT }).map((_, i) => {
          const t = (i + 0.5) / STEP_COUNT;
          const p = escalatorPoint(link, t);
          return (
            <group key={`step-${i}`} position={[p.x, p.y + 0.1, p.z]}>
              <mesh material={stepMetal} position={[0, TREAD_H * 0.5, 0]}>
                <boxGeometry
                  args={[ESCALATOR_WIDTH * 0.86, TREAD_H, TREAD_D]}
                />
              </mesh>
              {/* Horizontal tread grooves */}
              {[-0.12, -0.04, 0.04, 0.12].map((gz, gi) => (
                <mesh
                  key={gi}
                  material={groove}
                  position={[0, TREAD_H + 0.002, gz]}
                >
                  <boxGeometry
                    args={[ESCALATOR_WIDTH * 0.82, 0.006, 0.028]}
                  />
                </mesh>
              ))}
              <mesh
                material={stepRiser}
                position={[0, -rise * 0.32, TREAD_D * 0.45]}
              >
                <boxGeometry
                  args={[ESCALATOR_WIDTH * 0.86, rise * 0.78, 0.038]}
                />
              </mesh>
              {/* Yellow safety nose */}
              <mesh
                material={yellow}
                position={[0, TREAD_H + 0.01, -TREAD_D * 0.44]}
              >
                <boxGeometry
                  args={[ESCALATOR_WIDTH * 0.84, 0.016, 0.05]}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ——— Glass balustrades + slim metal frames ——— */}
      {([-1, 1] as const).map((side) => (
        <group key={`glass-${side}`}>
          <mesh
            position={[
              ESCALATOR_X + side * glassX,
              midY + HANDRAIL_H * 0.48,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={glassBalustrade}
          >
            <boxGeometry args={[0.03, GLASS_H, runLen + 0.18]} />
          </mesh>
          {/* Top/bottom glass channels */}
          <mesh
            position={[
              ESCALATOR_X + side * glassX,
              midY + HANDRAIL_H * 0.05,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={darkMetal}
          >
            <boxGeometry args={[0.05, 0.04, runLen + 0.22]} />
          </mesh>
          <mesh
            position={[
              ESCALATOR_X + side * glassX,
              midY + HANDRAIL_H * 0.92,
              midZ,
            ]}
            rotation={[pitch, 0, 0]}
            material={darkMetal}
          >
            <boxGeometry args={[0.05, 0.035, runLen + 0.22]} />
          </mesh>
        </group>
      ))}

      {/* Warm LED strips along inner skirt */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`led-${side}`}
          position={[
            ESCALATOR_X + side * (halfW - 0.06),
            midY + 0.26,
            midZ,
          ]}
          rotation={[pitch, 0, 0]}
          material={led}
        >
          <boxGeometry args={[0.032, 0.038, runLen * 0.96]} />
        </mesh>
      ))}

      {/* Thick continuous handrail belt */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`rail-${side}`}
          position={[
            ESCALATOR_X + side * glassX,
            midY + HANDRAIL_H,
            midZ,
          ]}
          rotation={[pitch, 0, 0]}
          material={rubberBlack}
        >
          <boxGeometry args={[RAIL_R * 2.5, RAIL_R * 2.7, runLen + 0.18]} />
        </mesh>
      ))}

      {/* Landings */}
      <Landing
        x={ESCALATOR_X}
        y={y0}
        z={z0 - 0.62}
        arrow={arrow}
        showArrows
      />
      {([-1, 1] as const).map((side) => (
        <HandrailLoop
          key={`loop-bot-${side}`}
          x={ESCALATOR_X + side * glassX}
          y={y0 + HANDRAIL_H}
          z={z0}
          toward={-1}
        />
      ))}

      <Landing
        x={ESCALATOR_X}
        y={y1}
        z={z1 + 0.62}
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
      {/* Landing deck */}
      <mesh position={[0, 0.05, 0]} material={darkMetal}>
        <boxGeometry args={[ESCALATOR_WIDTH + 0.7, 0.1, 1.35]} />
      </mesh>
      {/* Comb plate */}
      <mesh
        position={[0, 0.105, showArrows ? 0.4 : -0.4]}
        material={brushedSteel}
      >
        <boxGeometry args={[ESCALATOR_WIDTH * 0.88, 0.025, 0.32]} />
      </mesh>
      {/* Comb teeth suggestion */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh
          key={i}
          position={[
            -ESCALATOR_WIDTH * 0.38 + i * (ESCALATOR_WIDTH * 0.76) / 8,
            0.118,
            showArrows ? 0.52 : -0.52,
          ]}
          material={darkMetal}
        >
          <boxGeometry args={[0.04, 0.012, 0.1]} />
        </mesh>
      ))}
      {/* Cheek panels */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            position={[side * (halfW + 0.16), 0.36, 0]}
            material={paintDark}
          >
            <boxGeometry args={[0.2, 0.7, 1.3]} />
          </mesh>
          <mesh
            position={[side * (halfW + 0.16), 0.08, 0]}
            material={brushedSteel}
          >
            <boxGeometry args={[0.18, 0.12, 1.25]} />
          </mesh>
        </group>
      ))}
      {showArrows &&
        ([-1, 1] as const).map((side) => (
          <group
            key={`arr-${side}`}
            position={[side * (halfW + 0.16), 0.72, -0.1]}
          >
            <mesh material={arrow} position={[0, 0.1, 0]}>
              <boxGeometry args={[0.12, 0.055, 0.14]} />
            </mesh>
            <mesh material={arrow} position={[0, 0.03, 0.03]}>
              <boxGeometry args={[0.085, 0.045, 0.11]} />
            </mesh>
            <mesh material={arrow} position={[0, -0.03, 0.055]}>
              <boxGeometry args={[0.055, 0.035, 0.075]} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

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
  const r = 0.42;
  return (
    <group position={[x, y - r, z + toward * 0.04]}>
      <mesh position={[0, r * 0.52, 0]} material={rubberBlack}>
        <cylinderGeometry args={[RAIL_R, RAIL_R, r * 1.05, 12]} />
      </mesh>
      <mesh
        position={[0, 0, toward * r]}
        rotation={[Math.PI / 2, toward > 0 ? 0 : Math.PI, Math.PI / 2]}
        material={rubberBlack}
      >
        <torusGeometry args={[r, RAIL_R, 10, 24, Math.PI]} />
      </mesh>
      <mesh
        position={[0, 0, toward * (r * 1.95)]}
        rotation={[Math.PI / 2, 0, 0]}
        material={rubberBlack}
      >
        <cylinderGeometry args={[RAIL_R, RAIL_R, r * 0.8, 12]} />
      </mesh>
    </group>
  );
}

function ShaftFrame() {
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
          {/* Main shaft wall */}
          <mesh
            position={[ESCALATOR_X + side * (halfW + 0.38), y0 + h / 2, zMid]}
            material={paintDark}
          >
            <boxGeometry args={[0.2, h, 10.2]} />
          </mesh>
          {/* Limestone outer cladding strip */}
          <mesh
            position={[ESCALATOR_X + side * (halfW + 0.5), y0 + h / 2, zMid]}
            material={limestone}
          >
            <boxGeometry args={[0.08, h, 10]} />
          </mesh>
          {/* Horizontal panel divisions */}
          {[0.2, 0.4, 0.6, 0.8].map((t) => (
            <mesh
              key={t}
              position={[
                ESCALATOR_X + side * (halfW + 0.55),
                y0 + h * t,
                zMid,
              ]}
              material={darkMetal}
            >
              <boxGeometry args={[0.04, 0.04, 9.8]} />
            </mesh>
          ))}
          {/* Soft wash to read shaft volume */}
          <mesh
            position={[
              ESCALATOR_X + side * (halfW - 0.05),
              y0 + h * 0.45,
              zMid,
            ]}
            material={emitWarm(0.35)}
          >
            <boxGeometry args={[0.04, h * 0.7, 8]} />
          </mesh>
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
