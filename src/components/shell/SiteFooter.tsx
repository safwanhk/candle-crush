import Image from "next/image";
import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/building", label: "Floors" },
  { href: "/characters", label: "Characters" },
  { href: "/rules", label: "Studio" },
  { href: "/enter", label: "Enter" },
] as const;

export function SiteFooter({
  siteName = "CASTORIA",
  disclaimer = "Fictional entertainment. Never financial advice.",
}: {
  siteName?: string;
  disclaimer?: string;
}) {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="site-footer__inner">
        <div className="site-footer__mark">
          <Image
            src="/castoria-logo.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 object-cover"
            aria-hidden
          />
          <div>
            <div className="site-footer__wordmark">{siteName}</div>
            <div className="site-footer__tag">3D Floors &amp; Environments</div>
          </div>
        </div>
        <nav className="site-footer__nav" aria-label="Footer">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="site-footer__disclaimer">{disclaimer}</p>
      </div>
    </footer>
  );
}
