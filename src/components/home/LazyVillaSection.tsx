"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const VillaStage = dynamic(
  () =>
    import("@/components/villa/VillaStage").then((m) => m.VillaStage),
  {
    ssr: false,
    loading: () => <VillaPlaceholder label="Loading villa…" />,
  },
);

const Confessionals = dynamic(
  () =>
    import("@/components/feed/Confessionals").then((m) => m.Confessionals),
  { ssr: false },
);

function VillaPlaceholder({ label }: { label: string }) {
  return (
    <div className="grid h-full place-items-center bg-[radial-gradient(ellipse_at_40%_30%,rgba(153,69,255,0.25),transparent_55%),#08060f] text-[13px] text-[var(--dim)]">
      {label}
    </div>
  );
}

/**
 * Load villa once it nears the viewport (keeps first paint light),
 * then keep it mounted so the design doesn't pop in/out.
 */
export function LazyVillaSection() {
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setReady(true);
          io.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id="villa"
      className="lounge relative mx-3 mb-6 overflow-hidden rounded-[12px] border border-[rgba(60,60,250,0.22)] shadow-[0_24px_80px_rgba(60,60,250,0.16),0_8px_32px_rgba(0,0,0,0.45)] max-[980px]:mx-2 max-[980px]:mb-4"
      style={{ height: "min(880px, calc(100dvh - var(--top) - 24px))" }}
    >
      <div className="pointer-events-none absolute inset-0 z-[4] rounded-[inherit] ring-1 ring-inset ring-[rgba(255,255,255,0.06)]" />
      {ready ? (
        <div className="grid h-full grid-cols-[1fr_380px] max-[980px]:grid-cols-1">
          <VillaStage />
          <Confessionals />
        </div>
      ) : (
        <VillaPlaceholder label="Scroll to enter the villa…" />
      )}
    </section>
  );
}
