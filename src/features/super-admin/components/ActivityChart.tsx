import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { axisMax } from '../utils/charts';

export interface ActivityColumn {
  key: string;
  /** Full label for the readout and table, e.g. "Dec 3, 2:00 PM – 3:00 PM". */
  label: string;
  /** Short label for the axis. */
  tick: string;
  /** One value per series, in the same order. */
  values: number[];
}

interface ActivityChartProps<P extends string> {
  title: string;
  summary: string;
  /** `color` is a Tailwind background class pair. Stacked charts draw the first series on the baseline. */
  series: { label: string; color: string }[];
  columns: ActivityColumn[];
  stacked?: boolean;
  columnNoun: string;
  periods: { value: P; label: string }[];
  period: P;
  onPeriodChange: (period: P) => void;
  busy: boolean;
  children?: ReactNode;
}

/** Columns over time with one or more series, a readout, a legend and a table view. */
export const ActivityChart = <P extends string>({
  title,
  summary,
  series,
  columns,
  stacked = false,
  columnNoun,
  periods,
  period,
  onPeriodChange,
  busy,
  children,
}: ActivityChartProps<P>) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const count = columns.length;
  const active = selected !== null && selected < count ? selected : null;
  const heights = columns.map((column) => (stacked ? column.values.reduce((a, b) => a + b, 0) : Math.max(0, ...column.values)));
  const max = axisMax(Math.max(0, ...heights));

  // On narrow screens the plot scrolls sideways; start at the newest end.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [count, showTable]);

  const pointAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setSelected(Math.min(count - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * count))));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const from = active ?? count - 1;
    const next = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(Math.min(count - 1, Math.max(0, next)));
  };

  return (
    <div aria-busy={busy}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{summary}</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900" role="group" aria-label={`${title}: period`}>
          {periods.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={period === item.value}
              onClick={() => {
                setSelected(null);
                onPeriodChange(item.value);
              }}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                  period === item.value
                  ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-400 dark:text-gray-900'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {children}

      <div className={busy ? 'opacity-60' : ''}>
        {showTable ? (
          <div className="mt-5 max-h-64 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 dark:text-gray-400">
                  <th scope="col" className="py-1.5 text-left font-medium">
                    {columnNoun}
                  </th>
                  {series.map((item) => (
                    <th key={item.label} scope="col" className="py-1.5 pl-4 text-right font-medium">
                      {item.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-700 dark:text-gray-300">
                {[...columns].reverse().map((column) => (
                  <tr key={column.key}>
                    <td className="py-1.5">{column.label}</td>
                    {column.values.map((value, i) => (
                      <td key={series[i].label} className="py-1.5 pl-4 text-right tabular-nums">
                        {value.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <p className="mt-4 min-h-[2.5rem] text-sm text-gray-500 dark:text-gray-400 sm:min-h-[1.25rem]" aria-live="polite">
              {active === null ? (
                'Point at a column to see its numbers.'
              ) : (
                <>
                  {columns[active].label}:{' '}
                  {columns[active].values.map((value, i) => (
                    <span key={series[i].label}>
                      {i > 0 && ', '}
                      <strong className="font-semibold tabular-nums text-gray-900 dark:text-white">{value.toLocaleString()}</strong>{' '}
                      {series[i].label.toLowerCase()}
                    </span>
                  ))}
                </>
              )}
            </p>
            <div className="mt-3 flex gap-2">
              <div className="flex h-56 flex-col justify-between text-right text-xs tabular-nums text-gray-500 dark:text-gray-400" aria-hidden="true">
                {[max, max / 2, 0].map((tick) => (
                  <span key={tick} className="-my-2 leading-4">
                    {tick.toLocaleString()}
                  </span>
                ))}
              </div>
              <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
                <div style={{ minWidth: count * (stacked ? 4 : 8) }}>
                  <div
                    role="application"
                    tabIndex={0}
                    aria-label={`${title}. ${summary}. Use the left and right arrow keys to read each ${columnNoun.toLowerCase()}.`}
                    onPointerMove={pointAt}
                    onPointerDown={pointAt}
                    onPointerLeave={() => setSelected(null)}
                    onKeyDown={onKeyDown}
                    onBlur={() => setSelected(null)}
                    className="relative flex h-56 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                  >
                    <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-gray-200 dark:border-gray-700" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-gray-200 dark:border-gray-700" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-gray-400 dark:border-gray-500" />
                    {columns.map((column, i) => (
                      <div
                        key={column.key}
                        data-column
                        className={`relative flex h-full min-w-0 flex-1 ${
                          stacked ? 'flex-col-reverse items-center px-px' : `items-end justify-center gap-px ${count > 60 ? 'px-[1.5px]' : 'px-1'}`
                        } ${active === i ? 'bg-gray-100 dark:bg-gray-700/60' : ''}`}
                      >
                        {column.values.map((value, j) => {
                          // Stacked: only the top segment is rounded, and a thin gap separates segments.
                          const top = !stacked || column.values.slice(j + 1).every((other) => other === 0);
                          const gap = stacked && j > 0 && column.values[j - 1] > 0;
                          // Side by side, an empty series keeps its place so every bar has the same width.
                          return value > 0 || !stacked ? (
                            <span
                              key={series[j].label}
                              className={`max-w-[24px] shrink-0 ${stacked ? 'w-full' : 'min-w-0 flex-1'} ${series[j].color} ${
                                top ? (count > 60 ? 'rounded-t-sm' : 'rounded-t') : ''
                              } ${gap ? 'border-b border-white dark:border-gray-800' : ''}`}
                              // A small count next to a huge one must still be visible.
                              style={{ height: value > 0 ? `max(3px, ${(value / max) * 100}%)` : 0 }}
                            />
                          ) : null;
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex text-xs text-gray-500 dark:text-gray-400" aria-hidden="true">
                    {[0, 1 / 3, 2 / 3].map((at) => (
                      <span key={at} className="flex-1 whitespace-nowrap">
                        {columns[Math.round(count * at)]?.tick}
                      </span>
                    ))}
                    <span>{columnNoun === 'Day' ? 'Today' : 'Now'}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ul className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300" aria-label="Legend">
            {series.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${item.color}`} />
                {item.label}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setShowTable((value) => !value)} className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            {showTable ? 'Show chart' : 'Show as table'}
          </button>
        </div>
      </div>
    </div>
  );
};
