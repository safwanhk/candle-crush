import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 py-16">
      <div className="max-w-[420px] text-center">
        <Image
          src="/castoria-logo.png"
          alt=""
          width={56}
          height={56}
          className="mx-auto h-14 w-14 object-cover opacity-90"
          aria-hidden
        />
        <p className="label mt-6">404</p>
        <h1 className="font-display mt-3 text-[32px] font-semibold tracking-[-0.03em]">
          Floor not found
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
          That corridor doesn&apos;t exist in the Castoria tower. Return to the
          lobby or step back into The Villa.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/building"
            className="inline-flex h-10 items-center bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-ink)]"
          >
            Tower lobby
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center border border-[var(--line2)] px-4 text-[13px] font-medium text-[var(--dim)]"
          >
            The Villa
          </Link>
        </div>
      </div>
    </div>
  );
}
