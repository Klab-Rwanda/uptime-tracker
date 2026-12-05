import { useState } from 'react';
import type { MonitorUptime, UptimePeriod } from '../../../services/monitoringApi';
import { formatResponseTime } from '../utils/platform.utils';
import { PERIODS, UPTIME_LEVELS, bucketLabel, formatUptime, uptimeLevel, type UptimeLevel } from '../utils/uptime.utils';
import { EmptyState } from '../../../components/ui/Feedback';

const Stat = ({ label, value, hint, valueClass = '' }: { label: string; value: string; hint?: string; valueClass?: string }) => (
  <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/50">
    <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
    <p className={`mt-1 text-2xl font-semibold tabular-nums text-gray-900 dark:text-white ${valueClass}`}>{value}</p>
    {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
  </div>
);

const LEGEND_ORDER: UptimeLevel[] = ['good', 'warning', 'serious', 'critical', 'none'];

/**
 * Uptime for one platform: headline totals, then one column per hour (24h)
 * or day (7d/30d) colored by health level, with tooltip, legend and table.
 */
export const UptimeChart = ({ uptime, period }: { uptime: MonitorUptime; period: UptimePeriod }) => {
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const periodInfo = PERIODS.find((p) => p.value === period) ?? PERIODS[0];

  if (uptime.uptime_percent === null) {
    return (
      <EmptyState
        title={`No checks in the last ${periodInfo.label}`}
        message="Uptime appears once this platform has been checked. Checks during maintenance aren't counted."
      />
    );
  }

  const overall = uptimeLevel(uptime.uptime_percent, uptime.checks);
  const activeBucket = active !== null ? uptime.buckets[active] : null;
  const usedLevels = new Set(uptime.buckets.map((b) => uptimeLevel(b.uptime_percent, b.checks)));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Uptime"
          value={formatUptime(uptime.uptime_percent)}
          hint={`Last ${periodInfo.label} · ${UPTIME_LEVELS[overall].label.toLowerCase()}`}
          valueClass={UPTIME_LEVELS[overall].text}
        />
        <Stat label="Checks" value={uptime.checks.toLocaleString()} />
        <Stat label="Failed checks" value={uptime.down.toLocaleString()} />
        <Stat label="Avg. response" value={formatResponseTime(uptime.avg_response_time_ms)} />
      </div>

      {uptime.buckets.length > 0 && (
        <div>
          <div className="relative">
            {/* Tooltip */}
            {activeBucket && active !== null && (
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-full z-10 mb-2 w-52 -translate-x-1/2 rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-800"
                style={{
                  left: `clamp(6.5rem, ${((active + 0.5) / uptime.buckets.length) * 100}%, calc(100% - 6.5rem))`,
                }}
              >
                <p className="font-medium text-gray-900 dark:text-white">{bucketLabel(activeBucket, period)}</p>
                <dl className="mt-1.5 space-y-0.5 text-gray-600 dark:text-gray-300">
                  <div className="flex justify-between gap-2">
                    <dt>Uptime</dt>
                    <dd className="font-medium tabular-nums text-gray-900 dark:text-white">{formatUptime(activeBucket.uptime_percent)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Checks / failed</dt>
                    <dd className="tabular-nums">{activeBucket.checks} / {activeBucket.down}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Avg. response</dt>
                    <dd className="tabular-nums">{formatResponseTime(activeBucket.avg_response_time_ms)}</dd>
                  </div>
                </dl>
                <p className="mt-1.5 flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <span className={`h-2 w-2 rounded-sm ${UPTIME_LEVELS[uptimeLevel(activeBucket.uptime_percent, activeBucket.checks)].fill}`} />
                  {UPTIME_LEVELS[uptimeLevel(activeBucket.uptime_percent, activeBucket.checks)].label}
                </p>
              </div>
            )}

            {/* One column per bucket; 2px surface gap; square at the baseline, 4px rounded top. */}
            <div
              className="flex h-56 items-end justify-between gap-[2px]"
              role="group"
              aria-label={`Uptime per ${periodInfo.bucketNoun}, oldest to newest. Use arrow keys to inspect.`}
              onMouseLeave={() => setActive(null)}
            >
              {uptime.buckets.map((bucket, index) => {
                const level = uptimeLevel(bucket.uptime_percent, bucket.checks);
                return (
                  <button
                    key={bucket.start}
                    type="button"
                    className="group flex h-full max-w-[24px] flex-1 items-end focus:outline-none"
                    aria-label={`${bucketLabel(bucket, period)}: ${formatUptime(bucket.uptime_percent)} uptime, ${UPTIME_LEVELS[level].label}`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    onKeyDown={(e) => {
                      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                      if (!step) return;
                      e.preventDefault();
                      const next = e.currentTarget.parentElement?.children[index + step] as HTMLElement | undefined;
                      next?.focus();
                    }}
                  >
                    <span
                      className={`block h-full w-full rounded-t-[4px] transition-opacity group-focus-visible:ring-2 group-focus-visible:ring-indigo-500 group-focus-visible:ring-offset-2 dark:group-focus-visible:ring-offset-gray-800 ${
                        UPTIME_LEVELS[level].fill
                      } ${active !== null && active !== index ? 'opacity-60' : ''}`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="border-t border-[#c2c2c2] dark:border-[#474747]" />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{period === '24h' ? '24 hours ago' : `${uptime.buckets.length} days ago`}</span>
            <span>{period === '24h' ? 'Now' : 'Today'}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300" aria-label="Legend">
              {LEGEND_ORDER.filter((level) => usedLevels.has(level) || level === 'good').map((level) => (
                <li key={level} className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-sm ${UPTIME_LEVELS[level].fill}`} />
                  {UPTIME_LEVELS[level].label}
                  <span className="text-gray-400">({UPTIME_LEVELS[level].range})</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              aria-expanded={showTable}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              {showTable ? 'Hide table' : 'Show as table'}
            </button>
          </div>

          {showTable && (
            <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {[periodInfo.bucketNoun === 'hour' ? 'Hour' : 'Day', 'Uptime', 'Checks', 'Failed', 'Avg. response'].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2 text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400 ${i ? 'text-right' : 'text-left'}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-700 dark:bg-gray-800">
                  {[...uptime.buckets].reverse().map((b) => (
                    <tr key={b.start}>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-900 dark:text-gray-100">{bucketLabel(b, period)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-900 dark:text-gray-100">{formatUptime(b.uptime_percent)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600 dark:text-gray-300">{b.checks}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600 dark:text-gray-300">{b.down}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600 dark:text-gray-300">{formatResponseTime(b.avg_response_time_ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
