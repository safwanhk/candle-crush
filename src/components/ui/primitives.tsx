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
      ? "border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-30"
      : variant === "secondary"
        ? "border border-[var(--line2)] bg-[var(--panel)] text-[var(--dim)] hover:text-[var(--chalk)] disabled:opacity-30"
        : variant === "danger"
          ? "border border-[var(--danger)] bg-[var(--danger)] text-[var(--chalk)] disabled:opacity-30"
          : "text-[var(--dim)] hover:bg-[var(--panel)] hover:text-[var(--chalk)] disabled:opacity-30";
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center px-4 text-[13px] font-medium transition-colors ${styles} ${className}`}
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
    <div className="mx-auto max-w-[420px] border border-[var(--line)] bg-[var(--panel)] px-6 py-10 text-center">
      <h3 className="font-display m-0 text-[17px] font-semibold">{title}</h3>
      {body ? (
        <p className="mt-2 mb-0 text-[14px] text-[var(--dim)]">{body}</p>
      ) : null}
      {action ? (
        <Link
          href={action.href}
          className="mt-5 inline-flex h-10 items-center bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-ink)]"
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
    <div className="fixed inset-0 z-50 grid place-items-center p-5 anim-fade">
      <button
        type="button"
        className="absolute inset-0 bg-black/72"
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
    <div className="border border-[var(--line)] bg-[var(--panel)] px-4 py-5">
      <div
        className={`font-display text-[24px] font-semibold tracking-[-0.04em] sm:text-[30px] ${
          accent ? "text-accent" : "text-text"
        }`}
      >
        {value}
      </div>
      <div className="mt-1.5 text-[11px] tracking-[0.08em] text-faint uppercase">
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
      className="h-10 w-full border border-[var(--line2)] bg-[var(--panel)] px-3.5 text-[14px] text-text outline-none placeholder:text-faint focus:border-accent sm:text-[13px]"
    />
  );
}
