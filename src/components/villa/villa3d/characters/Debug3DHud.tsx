"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

/** HUD when `?debug3d=1` — FPS + tip for Character3D wireframe. */
export function Debug3DHud() {
  const [fps, setFps] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const frames = useRef(0);
  const acc = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    setEnabled(q.get("debug3d") === "1");
  }, []);

  useFrame((_, dt) => {
    if (!enabled) return;
    frames.current += 1;
    acc.current += dt;
    if (acc.current >= 0.4) {
      setFps(Math.round(frames.current / acc.current));
      frames.current = 0;
      acc.current = 0;
    }
  });

  if (!enabled) return null;

  return (
    <Html fullscreen style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "fixed",
          left: 12,
          bottom: 12,
          zIndex: 40,
          padding: "8px 10px",
          fontFamily: "ui-monospace, monospace",
          fontSize: 11,
          lineHeight: 1.45,
          color: "#c4c4d6",
          background: "rgba(5,5,8,0.78)",
          border: "1px solid #2a2a3e",
        }}
      >
        <div>debug3d · fps {fps || "—"}</div>
        <div>Wojak GLB · ~60k tris · meshopt</div>
        <div>Alt+W wireframe on character</div>
      </div>
    </Html>
  );
}

export function useDebug3dQuery() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setOn(new URLSearchParams(window.location.search).get("debug3d") === "1");
  }, []);
  return on;
}
