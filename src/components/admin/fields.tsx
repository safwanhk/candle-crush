"use client";

import type { ReactNode } from "react";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="font-mono text-[10px] tracking-[0.12em] text-faint uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-[11px] border border-line2 bg-[#100e0c] px-3.5 py-2.5 text-[16px] text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_rgba(255,92,57,0.12)] sm:text-[13.5px]";

export const areaClass = `${inputClass} min-h-[96px] resize-y leading-relaxed`;

export function TextInput(
  props: React.InputHTMLAttributes<HTMLInputElement>,
) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea {...props} className={`${areaClass} ${props.className ?? ""}`} />
  );
}

export function Select(
  props: React.SelectHTMLAttributes<HTMLSelectElement>,
) {
  return (
    <select {...props} className={`${inputClass} ${props.className ?? ""}`} />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-line bg-[#100e0c] px-4 py-3 text-left transition-colors hover:border-line2"
    >
      <span className="text-[13.5px] text-dim">{label}</span>
      <span
        className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-line2"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-full bg-text shadow-sm transition-transform ${
            checked ? "translate-x-[18px]" : ""
          }`}
        />
      </span>
    </button>
  );
}

export function SectionCard({
  title,
  hint,
  children,
  actions,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[16px] border border-line bg-panel shadow-[0_18px_50px_rgba(0,0,0,0.22)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-[linear-gradient(180deg,rgba(255,255,255,0.025),transparent)] px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h2 className="m-0 text-[16px] font-medium tracking-[-0.02em] text-text sm:text-[17px]">
            {title}
          </h2>
          {hint ? <p className="mt-1 text-[12.5px] text-dim">{hint}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

export function DangerBtn(
  props: React.ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return (
    <button
      {...props}
      className={`rounded-[10px] border border-[rgba(255,92,57,0.35)] bg-[rgba(255,92,57,0.08)] px-3 py-1.5 text-[12px] font-medium text-accent transition-colors hover:bg-[rgba(255,92,57,0.14)] ${props.className ?? ""}`}
    />
  );
}

export function GhostBtn(
  props: React.ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return (
    <button
      {...props}
      className={`rounded-[10px] border border-line2 bg-[#100e0c] px-3 py-1.5 text-[12px] font-medium text-dim transition-colors hover:border-faint hover:text-text ${props.className ?? ""}`}
    />
  );
}
