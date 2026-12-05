import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface FilterOption { value: string; label: string }

export const FilterDropdown = ({ value, options, onChange, label }: {
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  label: string;
}) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(Math.max(0, options.findIndex((option) => option.value === value)));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false); };
    const closeEscape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); } };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeEscape); };
  }, [open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => rootRef.current?.querySelector<HTMLButtonElement>(`[data-option-index="${active}"]`)?.focus());
  }, [open, active]);

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    setActive(index);
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { setActive(Math.max(0, options.findIndex((option) => option.value === value))); setOpen(true); }
      else setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (event.key === 'Home') { event.preventDefault(); setActive(0); setOpen(true); }
    else if (event.key === 'End') { event.preventDefault(); setActive(options.length - 1); setOpen(true); }
    else if (event.key === 'Enter' && open) { event.preventDefault(); choose(active); }
  };

  return <div className="filter-dropdown" ref={rootRef}>
    <button ref={triggerRef} type="button" className="filter-dropdown-trigger" aria-label={label} aria-haspopup="listbox" aria-controls={listId} aria-expanded={open} onClick={() => { setActive(Math.max(0, options.findIndex((option) => option.value === value))); setOpen((state) => !state); }} onKeyDown={onKeyDown}>
      <span className="truncate">{selected?.label}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div id={listId} className="filter-dropdown-options" role="listbox" aria-label={label}>{options.map((option, index) => <button key={option.value} data-option-index={index} type="button" role="option" aria-selected={option.value === value} tabIndex={active === index ? 0 : -1} className={option.value === value ? 'is-selected' : ''} onClick={() => choose(index)} onMouseEnter={() => setActive(index)} onKeyDown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        setActive(next);
        rootRef.current?.querySelector<HTMLButtonElement>(`[data-option-index="${next}"]`)?.focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : options.length - 1;
        setActive(next);
        rootRef.current?.querySelector<HTMLButtonElement>(`[data-option-index="${next}"]`)?.focus();
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(index); }
    }}>{option.label}{option.value === value && <Check size={15} />}</button>)}</div>}
  </div>;
};
