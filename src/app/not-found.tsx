import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 py-16">
      <div className="max-w-[420px] text-center">
        <p className="font-mono text-[11px] tracking-[0.14em] text-faint uppercase">
          404
        </p>
        <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.03em]">
          Lost in the villa
        </h1>
        <p className="mt-3 text-[14px] text-dim">
          That corridor doesn’t exist. Head back to The Villa before someone
          asks you on a date.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-[11px] bg-accent px-4 text-[13px] font-semibold text-[#1a0905]"
        >
          Back to The Villa
        </Link>
      </div>
    </div>
  );
}
