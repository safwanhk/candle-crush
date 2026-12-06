import type { Metadata } from "next";
import { DM_Mono, Syne } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { WorldProvider } from "@/context/WorldContext";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  preload: true,
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "CANDLE CRUSH",
    template: "%s · CANDLE CRUSH",
  },
  description:
    "A meme-coin reality show inside a living building. Fictional entertainment — never financial advice.",
  applicationName: "CANDLE CRUSH",
  openGraph: {
    title: "CANDLE CRUSH",
    description:
      "A meme-coin reality show inside a living building. Fictional entertainment — never financial advice.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CANDLE CRUSH",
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
      className={`${syne.variable} ${dmMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg text-text">
        <WorldProvider>
          <AppShell>{children}</AppShell>
        </WorldProvider>
      </body>
    </html>
  );
}
