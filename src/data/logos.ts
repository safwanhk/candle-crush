/** Official coin logos (CoinGecko / coin-logos pack), served from /public/logos. */
export const CHARACTER_LOGOS: Record<string, string> = {
  doge: "/logos/doge.png",
  pepe: "/logos/pepe.png",
  shib: "/logos/shib.png",
  bonk: "/logos/bonk.png",
  floki: "/logos/floki.png",
  wojak: "/logos/wojak.png",
  mog: "/logos/mog.png",
  popcat: "/logos/popcat.png",
  neiro: "/logos/neiro.png",
  brett: "/logos/brett.png",
  pistacio: "/logos/pistacio.png",
  andy: "/logos/andy.png",
  spx: "/logos/spx.png",
};

/** Cache-bust so browsers pick up replaced logo files. */
export const LOGO_VERSION = "castoria-portrait-3";

export function characterLogoSrc(id: string): string | undefined {
  const path = CHARACTER_LOGOS[id];
  if (!path) return undefined;
  return `${path}?v=${LOGO_VERSION}`;
}
