/** Shared FPS walk pose — Villa3D writes, CharacterMarkers reads. */
export type WalkPose = {
  floor: 0 | 1 | 2 | 3;
  x: number;
  z: number;
};

export const walkPoseRef: { current: WalkPose | null } = { current: null };
