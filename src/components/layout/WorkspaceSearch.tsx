import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Search, Server } from 'lucide-react';
import { useApiData } from '../../hooks/useApiData';
import { dashboardService } from '../../features/client/services/dashboardService';

type Result = { key: string; label: string; detail: string; to: string; kind: 'monitor' | 'project' | 'all' };

const MAX_PER_KIND = 5;

/**
 * Search box in the workspace top bar. Matches monitors and projects as you
 * type, and offers to search the full monitor, project or incident lists.
 * Press "/" anywhere to jump to it.
 */
export const WorkspaceSearch = () => {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [wanted, setWanted] = useState(false);

  // Loaded the first time the box is used, not on every page.
  const { data } = useApiData(() => dashboardService.getDashboard(1), [], { enabled: wanted });

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const q = term.trim();
  const results = useMemo<Result[]>(() => {
    if (!q) return [];
    const needle = q.toLowerCase();
    const monitors = (data?.monitors ?? [])
      .filter((m) => m.name.toLowerCase().includes(needle) || m.target.toLowerCase().includes(needle))
      .slice(0, MAX_PER_KIND)
      .map<Result>((m) => ({ key: `m-${m.id}`, label: m.name, detail: m.target, to: `/monitor/${m.id}`, kind: 'monitor' }));
    const projects = (data?.projects ?? [])
      .filter((p) => p.name.toLowerCase().includes(needle))
      .slice(0, MAX_PER_KIND)
      .map<Result>((p) => ({ key: `p-${p.id}`, label: p.name, detail: `${p.total_monitors} monitor${p.total_monitors === 1 ? '' : 's'}`, to: `/projects/${p.id}`, kind: 'project' }));
    const encoded = encodeURIComponent(q);
    return [
      ...monitors,
      ...projects,
      { key: 'all-monitors', label: `Search all monitors for “${q}”`, detail: '', to: `/monitor?q=${encoded}`, kind: 'all' },
      { key: 'all-projects', label: `Search all projects for “${q}”`, detail: '', to: `/projects?q=${encoded}`, kind: 'all' },
      { key: 'all-incidents', label: `Search incidents for “${q}”`, detail: '', to: `/incidents?q=${encoded}`, kind: 'all' },
    ];
  }, [q, data]);

  useEffect(() => setActive(0), [q]);

  const go = (result: Result | undefined) => {
    if (!result) return;
    navigate(result.to);
    setTerm('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (results.length) setActive((i) => (i + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(results[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showList = open && results.length > 0;

  return (
    <div className="relative hidden w-full max-w-sm md:block">
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <label htmlFor={`${listId}-input`} className="sr-only">Search monitors, projects and incidents</label>
      <input
        ref={inputRef}
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={term}
        onChange={(event) => {
          setTerm(event.target.value);
          setWanted(true);
          setOpen(true);
        }}
        onFocus={() => {
          setWanted(true);
          setOpen(true);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        placeholder="Search monitors, projects…"
        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-indigo-900/40"
      />
      {!term && (
        <kbd aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-gray-200 bg-white px-1.5 text-[11px] font-medium text-gray-400 dark:border-gray-600 dark:bg-gray-800">/</kbd>
      )}
      {showList && (
        <ul id={listId} role="listbox" aria-label="Search results" className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-gray-700 dark:bg-gray-800">
          {results.map((result, i) => (
            <li
              key={result.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(event) => {
                event.preventDefault(); // keep focus so the click lands
                go(result);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ${i === active ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-200'} ${result.kind === 'all' && results[i - 1]?.kind !== 'all' && i > 0 ? 'mt-1 border-t border-gray-100 pt-2.5 dark:border-gray-700' : ''}`}
            >
              {result.kind === 'monitor' ? <Server size={15} aria-hidden="true" className="shrink-0 text-gray-400" /> : result.kind === 'project' ? <Briefcase size={15} aria-hidden="true" className="shrink-0 text-gray-400" /> : <Search size={15} aria-hidden="true" className="shrink-0 text-gray-400" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{result.label}</span>
                {result.detail && <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{result.detail}</span>}
              </span>
              {result.kind !== 'all' && <span className="shrink-0 text-xs capitalize text-gray-400">{result.kind}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
