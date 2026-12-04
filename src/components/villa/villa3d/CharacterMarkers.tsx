"use client";

import { Html } from "@react-three/drei";
import { useMemo, useState } from "react";
import { useWorld } from "@/context/WorldContext";
import { COMMONS_WORLD, VENUES, wx, wz } from "@/data/venues";
import type { Character } from "@/lib/types";

/** Place characters inside their venue / commons using stable offsets */
export function characterWorld(c: Character): [number, number, number] {
  let h = 0;
  for (let i = 0; i < c.id.length; i++) h = (h * 31 + c.id.charCodeAt(i)) | 0;
  const fx = 0.22 + ((Math.abs(h) % 55) / 55) * 0.56;
  const fz = 0.28 + ((Math.abs(h >> 8) % 55) / 55) * 0.48;

  if (c.room === "commons") {
    const { x0, x1, z0, z1 } = COMMONS_WORLD;
    const u = typeof c.x === "number" && c.x <= 1 ? c.x : fx;
    const v = typeof c.y === "number" && c.y <= 1 ? c.y : fz;
    return [x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * v];
  }

  const venue = VENUES.find((v) => v.id === c.room) ?? VENUES[0];
  const x0 = wx(venue.x);
  const x1 = wx(venue.x + venue.w);
  const z0 = wz(venue.y);
  const z1 = wz(venue.y + venue.h);
  const x = x0 + (x1 - x0) * fx;
  const z = z0 + (z1 - z0) * fz;
  return [x, 0, z];
}

function BeanMesh({ character }: { character: Character }) {
  return (
    <group>
      <mesh position={[0, 0.52, 0]} scale={[0.9, 1.05, 0.82]} castShadow>
        <sphereGeometry args={[0.31, 22, 22]} />
        <meshStandardMaterial color={character.color} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.48, 0.1]} scale={[0.72, 0.78, 0.55]}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshStandardMaterial color={character.accent} transparent opacity={0.32} />
      </mesh>
      <mesh position={[-0.09, 0.58, 0.24]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#0b0908" />
      </mesh>
      <mesh position={[0.09, 0.58, 0.24]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#0b0908" />
      </mesh>
      <mesh position={[-0.12, 0.52, 0.22]}>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshStandardMaterial color="#ff8fab" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0.12, 0.52, 0.22]}>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshStandardMaterial color="#ff8fab" transparent opacity={0.55} />
      </mesh>
      <mesh position={[-0.09, 0.12, 0]} castShadow>
        <capsuleGeometry args={[0.045, 0.14, 4, 8]} />
        <meshStandardMaterial color={character.accent} />
      </mesh>
      <mesh position={[0.09, 0.12, 0]} castShadow>
        <capsuleGeometry args={[0.045, 0.14, 4, 8]} />
        <meshStandardMaterial color={character.accent} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial
          color="#ff5c39"
          emissive="#ff5c39"
          emissiveIntensity={1.1}
        />
      </mesh>
    </group>
  );
}

function DateTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 1.1, 12]} />
        <meshStandardMaterial color="#2a2420" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.04, 28]} />
        <meshStandardMaterial color="#d9d2c6" roughness={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.13, 1.18, 0.05]}>
          <cylinderGeometry args={[0.03, 0.018, 0.14, 12]} />
          <meshStandardMaterial
            color="#7a1430"
            transparent
            opacity={0.85}
            roughness={0.1}
          />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.85, 1.05, 64]} />
        <meshBasicMaterial
          color="#ff4f7b"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function CharacterMarkers() {
  const { zoneCharacters, openCharacter, liveDates } = useWorld();
  const [speechId, setSpeechId] = useState<string | null>("pepe");
  const onDate = useMemo(
    () => new Set(liveDates.flatMap((d) => [d.a, d.b])),
    [liveDates],
  );

  const dateTables = useMemo(() => {
    return liveDates.map((d) => {
      const a = zoneCharacters.find((c) => c.id === d.a);
      const b = zoneCharacters.find((c) => c.id === d.b);
      if (!a || !b) return null;
      const [ax, , az] = characterWorld(a);
      const [bx, , bz] = characterWorld(b);
      return {
        key: d.id,
        pos: [(ax + bx) / 2, 0, (az + bz) / 2] as [number, number, number],
      };
    }).filter(Boolean) as { key: string; pos: [number, number, number] }[];
  }, [liveDates, zoneCharacters]);

  return (
    <group>
      {dateTables.map((t) => (
        <DateTable key={t.key} position={t.pos} />
      ))}
      {zoneCharacters.map((c) => {
        const [x, , z] = characterWorld(c);
        const show = speechId === c.id;
        const dating = onDate.has(c.id);
        return (
          <group key={c.id} position={[x, 0, z]}>
            <BeanMesh character={c} />
            {dating && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <ringGeometry args={[0.3, 0.36, 48]} />
                <meshBasicMaterial
                  color={c.color}
                  transparent
                  opacity={0.55}
                  depthWrite={false}
                />
              </mesh>
            )}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
              <circleGeometry args={[0.28, 20]} />
              <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} />
            </mesh>
            <Html position={[0, 1.2, 0]} center distanceFactor={11} style={{ pointerEvents: "auto" }}>
              <button
                type="button"
                className="flex flex-col items-center border-0 bg-transparent p-0"
                onClick={() => {
                  setSpeechId(c.id);
                  openCharacter(c.id);
                }}
                onMouseEnter={() => setSpeechId(c.id)}
              >
                {show && (
                  <div
                    className="mb-1.5 w-[190px] rounded-2xl border bg-[rgba(12,10,9,0.94)] px-3 py-2 text-left text-[11px] leading-snug text-[#f4efe8]"
                    style={{ borderColor: dating ? "rgba(255,79,123,.5)" : c.color }}
                  >
                    <div
                      className="mb-1 font-mono text-[9px] tracking-wider uppercase"
                      style={{ color: c.color }}
                    >
                      {c.name}
                      {dating ? " ♥" : ""}
                    </div>
                    {c.tagline}
                  </div>
                )}
                <div className="whitespace-nowrap text-[11.5px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.95)]">
                  {c.name}
                  {dating ? (
                    <span className="ml-1 text-[#ff4f7b]">♥</span>
                  ) : null}
                </div>
                <div className="font-mono text-[9.5px] tracking-wide text-white/50">
                  {c.ticker}
                </div>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
