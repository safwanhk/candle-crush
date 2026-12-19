"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GawxClashIllustration } from "@/components/art/GawxIllustrations";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { ShimmerButton } from "@/components/ui/shimmer-button";

export function HomeClash() {
  const router = useRouter();

  return (
    <section className="relative z-[2] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <BlurFade delay={0.05}>
        <div className="relative mx-auto max-w-[980px] overflow-hidden rounded-[16px] border border-[rgba(60,60,250,0.28)] bg-[linear-gradient(135deg,rgba(60,60,250,0.16),rgba(5,5,8,0.85)_55%,rgba(20,241,149,0.08))] px-7 py-10 max-[980px]:px-5 max-[980px]:py-8">
          <BorderBeam
            size={140}
            duration={11}
            colorFrom="#9945FF"
            colorTo="#14F195"
            borderWidth={1.5}
          />
          <div className="grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="label m-0 mb-3 text-[var(--accent-hover)]">Coin Clash</p>
              <h2 className="font-display m-0 max-w-[18ch] text-[clamp(1.85rem,4.5vw,2.75rem)] font-semibold tracking-[-0.035em]">
                Confrontation floor. Alliances rewrite the afterglow.
              </h2>
              <p className="mt-4 mb-7 max-w-[48ch] text-[14px] leading-relaxed text-[var(--dim)]">
                When legends collide, the house records it. Watch live clashes, track
                couples, and follow who leaves together.
              </p>
              <div className="flex flex-wrap gap-3">
                <ShimmerButton
                  className="h-11 px-6 text-[13px]"
                  background="var(--castoria-blue)"
                  borderRadius="6px"
                  shimmerColor="#c8cbff"
                  onClick={() => router.push("/clash")}
                >
                  Open Coin Clash
                </ShimmerButton>
                <Link
                  href="/couples"
                  className="inline-flex h-11 items-center border border-[rgba(255,255,255,0.12)] bg-[rgba(12,12,20,0.45)] px-5 text-[13px] font-medium backdrop-blur-sm transition-colors hover:border-[rgba(60,60,250,0.4)]"
                >
                  See alliances
                </Link>
              </div>
            </div>
            <div className="flex justify-center md:justify-end">
              <GawxClashIllustration className="w-full max-w-[320px] drop-shadow-[0_18px_40px_rgba(153,69,255,0.3)]" />
            </div>
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
