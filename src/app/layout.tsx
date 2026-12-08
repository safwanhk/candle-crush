import type { Metadata } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { WorldProvider } from "@/context/WorldContext";
import "./globals.css";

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

export const metadata: Metadata = {
  title: {
    default: "CASTORIA",
    template: "%s · CASTORIA",
  },
  description:
    "A meme-coin reality show inside a living building. Fictional entertainment — never financial advice.",
  applicationName: "CASTORIA",
  icons: {
    icon: "/castoria-logo.png",
    apple: "/castoria-logo.png",
  },
  openGraph: {
    title: "CASTORIA",
    description:
      "A meme-coin reality show inside a living building. Fictional entertainment — never financial advice.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CASTORIA",
    description:
      "A meme-coin reality show inside a living building. Fictional entertainment — never financial advice.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${hanken.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg font-sans text-text">
        <WorldProvider>
          <AppShell>{children}</AppShell>
        </WorldProvider>
      </body>
    </html>
  );
}
