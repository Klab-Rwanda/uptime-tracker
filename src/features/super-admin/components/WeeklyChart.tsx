import { useState } from 'react';
import { axisMax, type WeekCount } from '../utils/charts';

const day = (date: Date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const weekLabel = (week: WeekCount, isCurrent: boolean) => (isCurrent ? `${day(week.start)} – today` : `${day(week.start)} – ${day(week.end)}`);

/** One column per week. The title names the single series, so there's no legend. */
export const WeeklyChart = ({ title, noun, weeks }: { title: string; noun: [string, string]; weeks: WeekCount[] }) => {
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  const max = axisMax(Math.max(...weeks.map((week) => week.count)));
  const last = weeks.length - 1;
  const amount = (count: number) => `${count.toLocaleString()} ${count === 1 ? noun[0] : noun[1]}`;

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {amount(total)} in the last {weeks.length} weeks
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((value) => !value)}
          className="shrink-0 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {showTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {showTable ? (
        <div className="mt-5 max-h-56 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 dark:text-gray-400">
                <th scope="col" className="py-1.5 font-medium">
                  Week
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  {title}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-700 dark:text-gray-300">
              {weeks
                .map((week, i) => (
                  <tr key={week.start.getTime()}>
                    <td className="py-1.5">{weekLabel(week, i === last)}</td>
                    <td className="py-1.5 text-right tabular-nums">{week.count.toLocaleString()}</td>
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 flex gap-2">
          <div className="flex h-40 flex-col justify-between text-right text-xs tabular-nums text-gray-500 dark:text-gray-400" aria-hidden="true">
            {[max, max / 2, 0].map((tick) => (
              <span key={tick} className="-my-2 leading-4">
                {tick.toLocaleString()}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-40" onMouseLeave={() => setActive(null)}>
              <div className="absolute inset-x-0 top-0 border-t border-gray-200 dark:border-gray-700" />
              <div className="absolute inset-x-0 top-1/2 border-t border-gray-200 dark:border-gray-700" />
              <div className="absolute inset-x-0 bottom-0 border-t border-gray-400 dark:border-gray-500" />
              <ul className="absolute inset-0 flex" aria-label={`${title} per week, oldest first`}>
                {weeks.map((week, i) => (
                  <li key={week.start.getTime()} className="flex-1">
                    {/* The whole slot is the hover target, not just the painted bar. */}
                    <button
                      type="button"
                      aria-label={`${weekLabel(week, i === last)}: ${amount(week.count)}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className="flex h-full w-full cursor-default items-end justify-center px-px focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <span
                        className={`w-full max-w-[24px] rounded-t bg-indigo-600 dark:bg-indigo-400 ${active !== null && active !== i ? 'opacity-50' : ''}`}
                        style={{ height: `${(week.count / max) * 100}%` }}
                      />
                    </button>
                  </li>
                ))}
              </ul>
              {active !== null && (
                <div
                  className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-gray-600 dark:bg-gray-900"
                  style={{ left: `clamp(4.5rem, ${((active + 0.5) / weeks.length) * 100}%, calc(100% - 4.5rem))` }}
                >
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{amount(weeks[active].count)}</p>
                  <p className="text-gray-500 dark:text-gray-400">{weekLabel(weeks[active], active === last)}</p>
                </div>
              )}
            </div>
            <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-gray-400" aria-hidden="true">
              <span>{day(weeks[0].start)}</span>
              <span>This week</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
