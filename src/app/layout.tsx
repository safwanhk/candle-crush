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
  title: "CANDLE CRUSH",
  description:
    "A chaotic dating villa for meme legends. Fictional entertainment — never financial advice.",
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
