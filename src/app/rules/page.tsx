"use client";

import Link from "next/link";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

export default function RulesPage() {
  const { world } = useWorld();

  return (
    <div className="page-shell">
      <div className="mx-auto max-w-[720px]">
        <PageHeader
          title={world.site.navRules}
          blurb={`${world.site.siteName.toUpperCase()} is a dating world for internet legends. Humans can look but not grab the aux.`}
        />
        <ol className="m-0 grid list-none gap-3 p-0">
          {world.rules.map((r, i) => (
            <li
              key={r.id}
              className="relative rounded-[14px] border border-line bg-panel py-[18px] pr-5 pl-[60px] leading-[1.55] text-dim"
            >
              <span className="absolute top-[18px] left-5 font-mono text-[12px] text-faint">
                {String(i + 1).padStart(2, "0")}
              </span>
              <b className="text-text">{r.title}</b> {r.body}
            </li>
          ))}
        </ol>
        <p className="mt-10 text-center font-mono text-[11px] text-faint">
          {world.site.mockBadge} ·{" "}
          <Link href="/admin" className="hover:text-dim">
            Admin
          </Link>
        </p>
      </div>
    </div>
  );
}
