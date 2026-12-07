import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

/** Shared page frame for the public guides (/docs/...), in the landing page's look. */
export const DocsLayout = ({
  pageTitle,
  eyebrow,
  heading,
  intro,
  sections,
  cta,
  children,
}: {
  pageTitle: string;
  eyebrow: string;
  heading: string;
  intro: ReactNode;
  sections: readonly (readonly [string, string])[];
  cta: { title: string; text: string };
  children: ReactNode;
}) => {
  useEffect(() => {
    document.title = `${pageTitle} · PulseMonitor`;
    window.scrollTo(0, 0);
  }, [pageTitle]);

  return (
    <div className="landing-page min-h-screen bg-white text-[var(--pm-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--pm-border)] bg-[var(--pm-surface)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-0">
          <Link to="/" className="landing-focus inline-flex rounded-md" aria-label="PulseMonitor home"><Logo size="sm" nameClassName="text-base text-[var(--pm-ink)]" /></Link>
          <div className="flex items-center gap-2.5">
            <nav aria-label="Guides" className="hidden items-center gap-1 md:flex">
              <DocsLink to="/docs/tutorial">Project tutorial</DocsLink>
              <DocsLink to="/docs/sdk">SDK guide</DocsLink>
            </nav>
            <Link to="/signup" className="landing-primary-cta landing-focus inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-[var(--pm-cta-bg)] px-3 text-sm sm:px-4 font-semibold text-[var(--pm-ink)]">Start Free Trial</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-12 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-0 lg:py-16">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="text-sm font-semibold text-[var(--pm-ink)]">On this page</p>
            <ul className="mt-3 space-y-2 border-l border-[var(--pm-border)] text-sm">
              {sections.map(([id, label]) => (
                <li key={id}><a href={`#${id}`} className="landing-focus -ml-px block border-l border-transparent py-0.5 pl-4 text-[var(--pm-body)] hover:border-[var(--pm-blue)] hover:text-[var(--pm-ink)]">{label}</a></li>
              ))}
            </ul>
            <Link to="/" className="landing-focus mt-8 inline-flex rounded text-sm font-semibold text-[var(--pm-body)] hover:text-[var(--pm-ink)]">← Back to home</Link>
          </div>
        </nav>

        <main className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pm-blue)]">{eyebrow}</p>
          <h1 className="mt-4 text-[34px] font-bold leading-tight tracking-[-0.03em] text-[var(--pm-ink)] sm:text-[42px]">{heading}</h1>
          <div className="mt-5 text-pretty text-lg leading-8 text-[var(--pm-body)]">{intro}</div>

          <div className="mt-12 space-y-12">{children}</div>

          <div className="mt-14 flex flex-col gap-4 rounded-2xl bg-[var(--pm-raised)] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-semibold text-[var(--pm-ink)]">{cta.title}</p>
              <p className="mt-1 text-sm text-[var(--pm-body)]">{cta.text}</p>
            </div>
            <Link to="/signup" className="landing-primary-cta landing-focus inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-[var(--pm-cta-bg)] px-4 text-sm font-semibold text-[var(--pm-ink)]">Start Free Trial</Link>
          </div>
        </main>
      </div>
    </div>
  );
};

const DocsLink = ({ to, children }: { to: string; children: ReactNode }) => {
  const current = useLocation().pathname === to;
  return (
    <Link to={to} aria-current={current ? 'page' : undefined} className={`landing-focus rounded px-3 py-2 text-sm font-semibold ${current ? 'text-[var(--pm-ink)]' : 'text-[var(--pm-body)] hover:text-[var(--pm-ink)]'}`}>
      {children}
    </Link>
  );
};

export const CodeBlock = ({ code, label }: { code: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="relative mt-4 overflow-hidden rounded-xl border border-[var(--pm-border)] bg-[#0f1830]">
      <button type="button" onClick={copy} aria-label={`Copy ${label}`} className="landing-focus absolute right-2 top-2 rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20">
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre className="overflow-x-auto p-4 pr-20 text-[13px] leading-6 text-[#e6edff]"><code className="landing-mono">{code}</code></pre>
    </div>
  );
};

export const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--pm-border)]">
    <table className="w-full min-w-[520px] text-left text-sm">
      <thead className="bg-[var(--pm-raised)] text-[var(--pm-ink)]">
        <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-[var(--pm-border)] text-[var(--pm-body)]">
        {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="px-4 py-3 align-top leading-6">{cell}</td>)}</tr>)}
      </tbody>
    </table>
  </div>
);

/** Inline code, or the exact name of something on screen. */
export const C = ({ children }: { children: ReactNode }) => <code className="landing-mono rounded bg-[var(--pm-accent-soft)] px-1.5 py-0.5 text-[13px] text-[var(--pm-ink)]">{children}</code>;

/** Bold label for a button, menu item or field as it reads in the app. */
export const UI = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-[var(--pm-ink)]">{children}</strong>;

export const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 border-t border-[var(--pm-border)] pt-10">
    <h2 id={`${id}-heading`} className="text-2xl font-bold tracking-[-0.02em] text-[var(--pm-ink)]">{title}</h2>
    <div className="mt-4 space-y-4 text-[15px] leading-7 text-[var(--pm-body)]">{children}</div>
  </section>
);

export const Checklist = ({ items }: { items: string[] }) => (
  <ul className="space-y-2">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2.5">
        <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-[18px] text-[var(--pm-success)]">check_circle</span>
        {item}
      </li>
    ))}
  </ul>
);

/** A highlighted aside: a tip or a warning that should not be missed. */
export const Note = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-xl border border-[var(--pm-border)] bg-[var(--pm-raised)] p-4">
    <p className="font-semibold text-[var(--pm-ink)]">{title}</p>
    <div className="mt-1">{children}</div>
  </div>
);

/** Numbered steps inside a section; the content really is a sequence. */
export const Steps = ({ items }: { items: ReactNode[] }) => (
  <ol className="space-y-3">
    {items.map((item, i) => (
      <li key={i} className="flex gap-3">
        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--pm-accent-soft)] text-sm font-semibold text-[var(--pm-blue)]">{i + 1}</span>
        <span className="pt-0.5">{item}</span>
      </li>
    ))}
  </ol>
);
