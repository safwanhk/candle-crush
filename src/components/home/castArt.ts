export type CastArt = { src: string; width: number; height: number };

const figure = (id: string, width: number): CastArt => ({
  src: `/home/cast3d/${id}.webp`,
  width,
  height: 640,
});

/**
 * Full-body cutouts with their real pixel sizes. The ones from `figure` are
 * rendered from blender/castoria-cast.blend and share one floor and scale.
 */
export const CAST_ART: Record<string, CastArt> = {
  andy: figure("andy", 388),
  bonk: figure("bonk", 519),
  brett: figure("brett", 388),
  doge: figure("doge", 389),
  floki: figure("floki", 391),
  mog: figure("mog", 389),
  neiro: figure("neiro", 258),
  pepe: figure("pepe", 389),
  popcat: figure("popcat", 291),
  shib: figure("shib", 389),
  spx: figure("spx", 416),
  wojak: figure("wojak", 389),
  pistacio: { src: "/home/cast/pistacio.webp", width: 181, height: 309 },
};
