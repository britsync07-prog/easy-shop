import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Layers2 } from "lucide-react";

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  activePath: "/privacy" | "/terms" | "/data-deletion";
  children: ReactNode;
}

const legalLinks = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/data-deletion", label: "Data Deletion" },
] as const;

export function LegalPageShell({
  title,
  subtitle,
  lastUpdated,
  activePath,
  children,
}: LegalPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--app-bg)] text-[var(--text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-default)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-semibold tracking-tight"
            aria-label="Easy Shop home"
          >
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[var(--coastal-1)] text-white">
              <Layers2 size={18} aria-hidden="true" />
            </span>
            <span className="text-base">easy shop.</span>
          </Link>

          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap items-center gap-1 text-[13px] sm:gap-2"
          >
            {legalLinks.map((item) => {
              const isActive = item.href === activePath;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "rounded-md bg-[var(--coastal-25)] px-2.5 py-1.5 font-medium text-[var(--coastal-2)]"
                      : "rounded-md px-2.5 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text)]"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[var(--coastal-2)] hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Easy Shop
        </Link>
        <article className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 shadow-[var(--shadow-surface)] sm:p-10">
          <header className="border-b border-[var(--border-default)] pb-7">
            <h1>{title}</h1>
            <p className="mt-3 max-w-2xl text-[var(--text-secondary)]">
              {subtitle}
            </p>
            <p className="mt-4 text-xs text-[var(--text-tertiary)]">
              Last updated: {lastUpdated}
            </p>
          </header>
          <div className="mt-8 space-y-8 text-[15px] leading-7 text-[var(--text-secondary)] [&_a]:font-medium [&_a]:text-[var(--coastal-2)] [&_a:hover]:underline [&_code]:rounded [&_code]:bg-[var(--surface-secondary)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-[var(--text)] [&_h2]:mb-3 [&_h2]:text-[var(--text)] [&_h2]:text-xl [&_h2]:font-semibold [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
            {children}
          </div>
        </article>
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-[var(--text-tertiary)] sm:px-6">
          <span>Easy Shop</span>
          <nav
            aria-label="Legal footer navigation"
            className="flex flex-wrap gap-x-4 gap-y-1"
          >
            {legalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[var(--text)] hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
