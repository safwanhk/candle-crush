/** Full-body cutouts in public/home/cast, with their real pixel sizes. */
export const CAST_ART: Record<string, readonly [width: number, height: number]> = {
  bonk: [124, 247],
  brett: [134, 252],
  doge: [146, 250],
  floki: [141, 242],
  mog: [124, 249],
  neiro: [130, 252],
  pepe: [143, 246],
  pistacio: [181, 309],
  popcat: [143, 245],
  shib: [122, 246],
  spx: [146, 251],
  wojak: [122, 245],
};

export const CROPPED_LEFT = new Set(["bonk", "brett", "floki", "neiro", "popcat", "shib", "spx"]);
