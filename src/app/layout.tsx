import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader, Syne } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { WorldProvider } from "@/context/WorldContext";
import { getPublishedWorld } from "@/lib/contentStore";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: true,
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: true,
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

const siteDescription =
  "CASTORIA, 3D Floors & Environments. A meme-coin reality show inside a living building. Fictional entertainment, never financial advice.";

export const metadata: Metadata = {
  metadataBase: new URL("https://castoria.app"),
  title: {
    default: "CASTORIA · 3D Floors & Environments",
    template: "%s · CASTORIA",
  },
  description: siteDescription,
  applicationName: "CASTORIA",
  keywords: [
    "CASTORIA",
    "3D Floors",
    "Environments",
    "architecture",
    "meme coin",
    "reality show",
    "interactive building",
  ],
  icons: {
    icon: "/castoria-logo.png",
    apple: "/castoria-logo.png",
  },
  openGraph: {
    title: "CASTORIA · 3D Floors & Environments",
    description: siteDescription,
    type: "website",
    siteName: "CASTORIA",
    images: [
      {
        url: "/castoria-logo.png",
        width: 512,
        height: 512,
        alt: "CASTORIA blue cube mark",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "CASTORIA · 3D Floors & Environments",
    description: siteDescription,
    images: ["/castoria-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: "#050508",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const published = await getPublishedWorld();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "CASTORIA",
    alternateName: "CASTORIA · 3D Floors & Environments",
    description: siteDescription,
    url: "https://castoria.app",
  };

  return (
    <html
      lang="en"
      className={`${syne.variable} ${hanken.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg font-sans text-text">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <WorldProvider published={published}>
          <AppShell>{children}</AppShell>
        </WorldProvider>
      </body>
    </html>
  );
}
