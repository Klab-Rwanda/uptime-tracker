import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';

export const SidebarNavItem = ({ label, path, icon: Icon, end, onNavigate, collapsed, badge }: {
  label: string;
  path: string;
  icon: React.ElementType;
  end?: boolean;
  onNavigate: () => void;
  collapsed: boolean;
  /** Optional count after the label, e.g. 12 organizations. `alert` shows it in red. */
  badge?: { value: number; alert?: boolean; label: string };
}) => {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [tooltip, setTooltip] = useState<{ left: number; top: number } | null>(null);
  const showTooltip = () => {
    if (!collapsed || window.innerWidth < 1024 || !linkRef.current) return;
    const rect = linkRef.current.getBoundingClientRect();
    setTooltip({ left: rect.right + 8, top: rect.top + rect.height / 2 });
  };
  return <>
    <NavLink
      ref={linkRef}
      to={path}
      end={end}
      onClick={onNavigate}
      onMouseEnter={showTooltip}
      onMouseLeave={() => setTooltip(null)}
      onFocus={showTooltip}
      onBlur={() => setTooltip(null)}
      className={({ isActive }) => `relative flex h-11 items-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${collapsed ? 'w-full gap-3 px-4 lg:mx-auto lg:w-11 lg:justify-center lg:gap-0 lg:px-0' : 'w-full gap-3 px-4'} ${isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-gray-700 hover:bg-gray-50 hover:text-indigo-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-indigo-400'}`}
      aria-label={collapsed ? label : undefined}
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      {collapsed ? <span className="lg:hidden">{label}</span> : <span>{label}</span>}
      {badge && badge.value > 0 && (
        <span
          aria-label={badge.label}
          className={`ml-auto min-w-[1.25rem] rounded-full px-1.5 text-center text-xs font-semibold tabular-nums ${badge.alert ? 'bg-red-600 text-white' : 'text-gray-500 dark:text-gray-400'} ${collapsed ? 'lg:absolute lg:right-0.5 lg:top-0.5 lg:ml-0 lg:min-w-[1rem] lg:px-1 lg:text-[10px]' : ''} ${collapsed && !badge.alert ? 'lg:hidden' : ''}`}
        >
          {badge.value > 999 ? '999+' : badge.value}
        </span>
      )}
    </NavLink>
    {tooltip && createPortal(<span className="sidebar-tooltip-portal" role="tooltip" style={{ left: tooltip.left, top: tooltip.top }}>{label}</span>, document.body)}
  </>;
};
