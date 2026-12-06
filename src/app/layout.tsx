import type { Metadata } from "next";
import { Geist, Geist_Mono, Kalam } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { WorldProvider } from "@/context/WorldContext";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

const kalam = Kalam({
  variable: "--font-kalam",
  subsets: ["latin"],
  weight: ["400", "700"],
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
      className={`${geist.variable} ${geistMono.variable} ${kalam.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg font-sans text-text">
        <WorldProvider>
          <AppShell>{children}</AppShell>
        </WorldProvider>
      </body>
    </html>
  );
}
