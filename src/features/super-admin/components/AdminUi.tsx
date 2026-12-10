import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cardClass } from '../../../components/ui/styles';

/** "Super admin / Organizations" above a page title. */
export const Breadcrumb = ({ current }: { current: string }) => (
  <nav aria-label="Breadcrumb" className="mb-2 text-sm">
    <ol className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
      <li><Link to="/admin" className="hover:text-indigo-600 dark:hover:text-indigo-400">Super admin</Link></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page" className="font-medium text-gray-900 dark:text-white">{current}</li>
    </ol>
  </nav>
);

const PILL = {
  green: 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/30 dark:text-green-300 dark:ring-green-400/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-400/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-400/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-900/40 dark:text-indigo-300 dark:ring-indigo-400/20',
  gray: 'bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-700/50 dark:text-gray-300 dark:ring-gray-400/20',
};
const DOT = { green: 'bg-green-500', red: 'bg-red-500', amber: 'bg-amber-500', indigo: 'bg-indigo-500', gray: 'bg-gray-400' };

/** A status pill with a dot, e.g. "• Active". */
export const StatusPill = ({ tone, children }: { tone: keyof typeof PILL; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${PILL[tone]}`}>
    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />
    {children}
  </span>
);

/** A notice above the summary, with one action. Tone red for problems, amber for things to review. */
export const NoticeBanner = ({ tone, children, action }: { tone: 'red' | 'amber'; children: ReactNode; action?: ReactNode }) => (
  <div
    role="status"
    className={`mb-6 flex flex-col gap-3 rounded-xl border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
      tone === 'red'
        ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
        : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-900/40 dark:text-amber-200'
    }`}
  >
    <p className="flex items-start gap-3 text-sm">
      <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${tone === 'red' ? 'bg-red-500' : 'bg-amber-500'}`} />
      <span>{children}</span>
    </p>
    {action}
  </div>
);

/** A headline number card. */
export const SummaryCard = ({ label, tag, value, unit, children, to }: {
  label: string;
  tag?: ReactNode;
  value: ReactNode;
  unit?: string;
  children?: ReactNode;
  to?: string;
}) => {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
        {tag}
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="text-[28px] font-bold leading-9 tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</span>
        {unit && <span className="text-sm text-gray-500 dark:text-gray-400">{unit}</span>}
      </p>
      {children && <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">{children}</div>}
    </>
  );
  const className = `${cardClass} flex flex-col p-5`;
  return to ? <Link to={to} className={`${className} transition hover:border-indigo-300 dark:hover:border-indigo-700`}>{body}</Link> : <div className={className}>{body}</div>;
};

/** A split bar, e.g. active (green) vs suspended (red), with a legend under it. */
export const SegmentBar = ({ segments }: { segments: { label: string; value: number; color: string; text: string }[] }) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return (
    <>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700" aria-hidden="true">
        {total > 0 && segments.filter((s) => s.value > 0).map((s) => <span key={s.label} className={s.color} style={{ width: `${(s.value / total) * 100}%` }} />)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {segments.map((s) => (
          <span key={s.label}><span className={`font-semibold ${s.text}`}>{s.value.toLocaleString()}</span> {s.label}</span>
        ))}
      </p>
    </>
  );
};

/** The table's card, with a title row like "All organizations · 24". */
export const TableCard = ({ title, count, children, filters }: { title: string; count?: number; children: ReactNode; filters: ReactNode }) => (
  <section className={`${cardClass} p-4 sm:p-6`} aria-label={title}>
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <h2 className="text-base font-semibold text-gray-900 dark:text-white">
        {title}
        {count !== undefined && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-gray-600 dark:bg-gray-700 dark:text-gray-300">{count.toLocaleString()}</span>}
      </h2>
      {filters}
    </div>
    {children}
  </section>
);

/** Round initial for a person or organization. */
export const Initial = ({ name }: { name: string }) => (
  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
    {name.trim().charAt(0) || '?'}
  </span>
);
