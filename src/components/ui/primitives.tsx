"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const styles =
    variant === "primary"
      ? "border-2 border-[var(--ink)] bg-[var(--flamingo)] text-[var(--accent-ink)] shadow-[var(--shadow-hard-sm)] hover:bg-[var(--accent-hover)] disabled:opacity-30"
      : variant === "secondary"
        ? "border-2 border-[var(--ink)] bg-[var(--panel)] text-[var(--dim)] shadow-[var(--shadow-hard-sm)] hover:text-[var(--chalk)] disabled:opacity-30"
        : variant === "danger"
          ? "border-2 border-[var(--ink)] bg-[var(--candle-down)] text-[var(--chalk)] shadow-[var(--shadow-hard-sm)] disabled:opacity-30"
          : "text-[var(--dim)] hover:bg-[var(--panel)] hover:text-[var(--chalk)] disabled:opacity-30";
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center rounded-[var(--radius-chip)] px-4 text-[13px] font-bold transition-colors ${styles} ${className}`}
    />
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-[420px] rounded-[var(--radius-panel)] border-2 border-[var(--ink)] bg-[var(--panel)] px-6 py-10 text-center shadow-[var(--shadow-hard)]">
      <h3 className="m-0 text-[17px] font-bold">{title}</h3>
      {body ? (
        <p className="mt-2 mb-0 text-[14px] text-[var(--dim)]">{body}</p>
      ) : null}
      {action ? (
        <Link
          href={action.href}
          className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-chip)] border-2 border-[var(--ink)] bg-[var(--flamingo)] px-4 text-[13px] font-bold text-[var(--accent-ink)] shadow-[var(--shadow-hard-sm)]"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function ModalFrame({
  open,
  onClose,
  labelledBy,
  children,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  children: ReactNode;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const focusable = panel?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-20 grid place-items-center p-5 anim-fade">
      <button
        type="button"
        className="absolute inset-0 bg-black/72 backdrop-blur-[3px]"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? titleId}
        className={`anim-pop relative outline-none ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

export function MetricTile({
  value,
  label,
  accent,
}: {
  value: string | number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-[14px] border border-line bg-[#100e0c] px-4 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <div
        className={`text-[24px] font-medium tracking-[-0.04em] sm:text-[30px] ${
          accent ? "text-accent" : "text-text"
        }`}
      >
        {value}
      </div>
      <div className="mt-1.5 font-mono text-[10px] tracking-[0.08em] text-faint uppercase sm:text-[11px]">
        {label}
      </div>
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-[11px] border border-line2 bg-[#100e0c] px-3.5 text-[14px] text-text outline-none placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_rgba(255,92,57,0.12)] sm:text-[13px]"
    />
  );
}
