import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface DateRange { startDate: string; endDate: string }

const asLocalDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addDays = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
const addMonths = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth() + count, 1);
const mondayIndex = (date: Date) => (date.getDay() + 6) % 7;
const formatDay = (date: Date) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(date);
const formatRange = (range: DateRange) => {
  if (!range.startDate && !range.endDate) return '';
  const start = range.startDate ? asLocalDate(range.startDate) : null;
  const end = range.endDate ? asLocalDate(range.endDate) : null;
  if (start && !end) return `${formatDay(start)} ${start.getFullYear()}`;
  if (!start && end) return formatDay(end);
  if (!start || !end) return '';
  if (start.getFullYear() !== end.getFullYear()) return `${formatDay(start)} ${start.getFullYear()} – ${formatDay(end)} ${end.getFullYear()}`;
  return `${formatDay(start)} – ${formatDay(end)} ${end.getFullYear()}`;
};

const monthTitle = (date: Date) => new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date);

export const DateRangePicker = ({ value, onApply, label = 'Select date range', disableFuture = true }: {
  value: DateRange;
  onApply: (range: DateRange) => void;
  label?: string;
  disableFuture?: boolean;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(value.startDate ? asLocalDate(value.startDate) : new Date()));
  const [activeDate, setActiveDate] = useState(() => value.startDate || dateKey(new Date()));
  const [position, setPosition] = useState({ top: 0, left: 12, width: 656 });
  const todayKey = dateKey(new Date());
  const valueText = formatRange(value);
  const weekdays = useMemo(() => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], []);

  const positionPopup = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(656, window.innerWidth - 24);
    const height = popupRef.current?.offsetHeight ?? 520;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const top = rect.bottom + height + 8 <= window.innerHeight ? rect.bottom + 8 : Math.max(12, Math.min(rect.top - height - 8, window.innerHeight - height - 12));
    setPosition({ top, left, width });
  };

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => popupRef.current?.querySelector<HTMLButtonElement>(`button[data-date="${activeDate}"]`)?.focus());
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !rootRef.current?.contains(target) && !popupRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
    };
    const reposition = () => positionPopup();
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    requestAnimationFrame(reposition);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, activeDate, viewMonth]);

  useEffect(() => { if (open) positionPopup(); }, [open, viewMonth]);

  const openPicker = () => {
    setDraft(value);
    const initial = value.startDate ? asLocalDate(value.startDate) : new Date();
    setViewMonth(startOfMonth(initial));
    setActiveDate(value.startDate || todayKey);
    setOpen(true);
  };
  const apply = () => {
    onApply(draft);
    setOpen(false);
    triggerRef.current?.focus();
  };
  const cancel = () => { setOpen(false); triggerRef.current?.focus(); };
  const chooseDate = (key: string) => {
    setActiveDate(key);
    setDraft((current) => {
      if (!current.startDate || current.endDate) return { startDate: key, endDate: '' };
      if (key < current.startDate) return { startDate: key, endDate: current.startDate };
      return { ...current, endDate: key };
    });
  };
  const preset = (name: string) => {
    const now = new Date();
    const today = dateKey(now);
    let start = today;
    let end = today;
    if (name === 'Yesterday') start = end = dateKey(addDays(now, -1));
    if (name === 'Last 7 days') start = dateKey(addDays(now, -6));
    if (name === 'Last 30 days') start = dateKey(addDays(now, -29));
    if (name === 'This month') start = dateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    setDraft({ startDate: start, endDate: end });
    setActiveDate(start);
    setViewMonth(startOfMonth(asLocalDate(start)));
  };
  const moveFocus = (key: string) => {
    setActiveDate(key);
    const date = asLocalDate(key);
    if (date.getMonth() !== viewMonth.getMonth() || date.getFullYear() !== viewMonth.getFullYear()) setViewMonth(startOfMonth(date));
    requestAnimationFrame(() => popupRef.current?.querySelector<HTMLButtonElement>(`button[data-date="${key}"]`)?.focus());
  };
  const onDayKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, date: Date) => {
    let target: Date | null = null;
    if (event.key === 'ArrowLeft') target = addDays(date, -1);
    if (event.key === 'ArrowRight') target = addDays(date, 1);
    if (event.key === 'ArrowUp') target = addDays(date, -7);
    if (event.key === 'ArrowDown') target = addDays(date, 7);
    if (event.key === 'Home') target = addDays(date, -mondayIndex(date));
    if (event.key === 'End') target = addDays(date, 6 - mondayIndex(date));
    if (target) { event.preventDefault(); if (disableFuture && dateKey(target) > todayKey) target = asLocalDate(todayKey); moveFocus(dateKey(target)); }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); chooseDate(dateKey(date)); }
  };

  const renderMonth = (month: Date, monthIndex: number) => {
    const gridStart = addDays(month, -mondayIndex(month));
    return <section className={`date-picker-month date-picker-month-${monthIndex}`} aria-label={monthTitle(month)} key={month.toISOString()}>
      <div className="date-picker-month-title">
        {monthIndex === 0 && <button type="button" aria-label="Previous month" onClick={() => setViewMonth((current) => addMonths(current, -1))}><ChevronLeft size={17} /></button>}
        <strong>{monthTitle(month)}</strong>
        {monthIndex === 0 && <button type="button" className="date-picker-next-mobile" aria-label="Next month" onClick={() => setViewMonth((current) => addMonths(current, 1))}><ChevronRight size={17} /></button>}
        {monthIndex === 1 && <button type="button" aria-label="Next month" onClick={() => setViewMonth((current) => addMonths(current, 1))}><ChevronRight size={17} /></button>}
      </div>
      <div className="date-picker-grid" role="grid" aria-label={monthTitle(month)}>
        {weekdays.map((day) => <span className="date-picker-weekday" role="columnheader" key={day}>{day}</span>)}
        {Array.from({ length: 42 }, (_, index) => {
          const date = addDays(gridStart, index);
          const key = dateKey(date);
          const inMonth = date.getMonth() === month.getMonth();
          const selected = key === draft.startDate || key === draft.endDate;
          const between = Boolean(draft.startDate && draft.endDate && key > draft.startDate && key < draft.endDate);
          const disabled = disableFuture && key > todayKey;
          return <button key={key} data-date={key} type="button" role="gridcell" aria-label={new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)} aria-selected={selected} tabIndex={key === activeDate ? 0 : -1} disabled={disabled} className={`date-picker-day ${!inMonth ? 'outside-month' : ''} ${selected ? 'selected' : ''} ${between ? 'between' : ''} ${key === todayKey ? 'today' : ''}`} onClick={() => chooseDate(key)} onKeyDown={(event) => onDayKeyDown(event, date)}>{date.getDate()}</button>;
        })}
      </div>
    </section>;
  };

  return <div className="date-range-root" ref={rootRef}>
    <div className="date-range-trigger-row">
      <button ref={triggerRef} type="button" className="date-range-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? setOpen(false) : openPicker()}>
        <CalendarDays size={17} aria-hidden="true" /><span>{valueText || label}</span>
      </button>
      {valueText && <button type="button" className="date-range-clear" aria-label="Clear date range" title="Clear date range" onClick={() => { setDraft({ startDate: '', endDate: '' }); setOpen(true); }}><X size={16} /></button>}
    </div>
    {open && createPortal(<div ref={popupRef} className="date-range-popover" role="dialog" aria-label="Choose date range" style={{ position: 'fixed', top: position.top, left: position.left, width: position.width, visibility: position.top === 0 ? 'hidden' : 'visible' }}>
      <div className="date-range-presets" aria-label="Date range presets">{['Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'This month'].map((name) => <button type="button" key={name} onClick={() => preset(name)}>{name}</button>)}</div>
      <div className="date-range-calendars">{renderMonth(viewMonth, 0)}{renderMonth(addMonths(viewMonth, 1), 1)}</div>
      <div className="date-range-footer"><button type="button" className="date-range-footer-clear" onClick={() => setDraft({ startDate: '', endDate: '' })}>Clear</button><span className="date-range-footer-spacer" /><button type="button" onClick={cancel}>Cancel</button><button type="button" className="date-range-apply" onClick={apply}>Apply</button></div>
    </div>, document.body)}
  </div>;
};
