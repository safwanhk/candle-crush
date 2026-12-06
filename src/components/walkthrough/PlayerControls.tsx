"use client";

/* Pointer / keyboard mutation of refs is intentional for FPS controls. */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { FloorSpace } from "@/data/floorSpaces";

const SPEED = 4.2;
const LOOK = 0.0022;
const TOUCH_LOOK = 0.0035;

type Keys = Record<string, boolean>;

export function PlayerControls({
  space,
  enabled,
  onZone,
  moveInput,
}: {
  space: FloorSpace;
  enabled: boolean;
  onZone: (zoneName: string | null) => void;
  /** Mobile / HUD stick: -1..1 */
  moveInput: MutableRefObject<{ x: number; y: number }>;
}) {
  const { camera, gl } = useThree();
  const pos = useRef({ x: space.spawn.x, z: space.spawn.z });
  const yaw = useRef(space.spawn.yaw);
  const pitch = useRef(0);
  const keys = useRef<Keys>({});
  const locked = useRef(false);
  const zoneRef = useRef<string | null>(null);

  // Reset when floor changes
  useEffect(() => {
    pos.current = { x: space.spawn.x, z: space.spawn.z };
    yaw.current = space.spawn.yaw;
    pitch.current = 0;
    camera.position.set(space.spawn.x, space.eye, space.spawn.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = space.spawn.yaw;
    camera.rotation.x = 0;
    zoneRef.current = null;
    onZone(null);
  }, [space, camera, onZone]);

  useEffect(() => {
    if (!enabled) return;
    const el = gl.domElement;
    el.style.touchAction = "none";

    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const onClick = () => {
      if (document.pointerLockElement !== el) {
        el.requestPointerLock?.();
      }
    };
    const onLockChange = () => {
      locked.current = document.pointerLockElement === el;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!locked.current) return;
      yaw.current -= e.movementX * LOOK;
      pitch.current -= e.movementY * LOOK;
      pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current));
    };

    // Touch: right side look, left can drive stick via HUD; also drag anywhere to look
    let touchId: number | null = null;
    let lx = 0;
    let ly = 0;
    const onTouchStart = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!t) return;
      // Prefer right half for look
      if (t.clientX > window.innerWidth * 0.42) {
        touchId = t.identifier;
        lx = t.clientX;
        ly = t.clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchId == null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== touchId) continue;
        const dx = t.clientX - lx;
        const dy = t.clientY - ly;
        lx = t.clientX;
        ly = t.clientY;
        yaw.current -= dx * TOUCH_LOOK;
        pitch.current -= dy * TOUCH_LOOK;
        pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current));
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchId) touchId = null;
      }
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    el.addEventListener("click", onClick);
    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("mousemove", onMouseMove);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      el.removeEventListener("click", onClick);
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      if (document.pointerLockElement === el) document.exitPointerLock?.();
      el.style.touchAction = "";
    };
  }, [enabled, gl]);

  useFrame((_, dt) => {
    if (!enabled) return;
    const k = keys.current;
    let mx = 0;
    let mz = 0;
    if (k.KeyW || k.ArrowUp) mz -= 1;
    if (k.KeyS || k.ArrowDown) mz += 1;
    if (k.KeyA || k.ArrowLeft) mx -= 1;
    if (k.KeyD || k.ArrowRight) mx += 1;
    mx += moveInput.current.x;
    mz += moveInput.current.y;

    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }

    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);
    // Camera looks along -Z in local space with yaw
    const forwardX = -sin;
    const forwardZ = -cos;
    const rightX = cos;
    const rightZ = -sin;

    const step = SPEED * Math.min(dt, 0.05);
    let nx = pos.current.x + (forwardX * -mz + rightX * mx) * step;
    let nz = pos.current.z + (forwardZ * -mz + rightZ * mx) * step;

    const pad = 0.55;
    const maxX = space.halfW - pad;
    const maxZ = space.halfD - pad;
    nx = Math.max(-maxX, Math.min(maxX, nx));
    nz = Math.max(-maxZ, Math.min(maxZ, nz));

    // Soft collision vs props (AABB)
    for (const p of space.props) {
      const hw = p.w / 2 + 0.35;
      const hd = p.d / 2 + 0.35;
      if (Math.abs(nx - p.x) < hw && Math.abs(nz - p.z) < hd) {
        // slide: revert axis that penetrated more
        if (Math.abs(pos.current.x - p.x) >= hw) nx = pos.current.x;
        else if (Math.abs(pos.current.z - p.z) >= hd) nz = pos.current.z;
        else {
          nx = pos.current.x;
          nz = pos.current.z;
        }
      }
    }

    pos.current.x = nx;
    pos.current.z = nz;

    camera.position.set(nx, space.eye, nz);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;

    let found: string | null = null;
    for (const z of space.zones) {
      if (
        Math.abs(nx - z.x) < z.w / 2 &&
        Math.abs(nz - z.z) < z.d / 2
      ) {
        found = z.name;
        break;
      }
    }
    if (found !== zoneRef.current) {
      zoneRef.current = found;
      onZone(found);
    }
  });

  return null;
}
