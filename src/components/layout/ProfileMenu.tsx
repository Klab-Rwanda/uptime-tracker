import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ChevronUp, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const ProfileMenu = ({ collapsed = false }: { collapsed?: boolean }) => {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const displayName = user?.name || user?.email || 'Account';
  const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U';

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => popupRef.current?.querySelector<HTMLElement>('a, button')?.focus());
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target) && !popupRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(260, window.innerWidth - 24);
      const height = popupRef.current?.offsetHeight ?? 176;
      const isDesktopCollapsed = collapsed && window.innerWidth >= 1024;
      const left = isDesktopCollapsed ? Math.min(rect.right + 8, window.innerWidth - width - 12) : Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
      const preferredTop = isDesktopCollapsed ? rect.top + rect.height / 2 - height / 2 : rect.top - height - 8;
      const top = Math.max(12, Math.min(preferredTop, window.innerHeight - height - 12));
      setPosition({ left, top });
    };
    requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => { window.removeEventListener('resize', updatePosition); window.removeEventListener('scroll', updatePosition, true); };
  }, [open, collapsed]);

  const logout = () => {
    setOpen(false);
    if (window.confirm('Sign out of PulseMonitor?')) void signOut();
  };

  return (
    <div className={`profile-menu-root ${collapsed ? 'is-collapsed' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`profile-trigger ${collapsed ? 'profile-trigger-collapsed' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={collapsed ? `Account menu for ${displayName}` : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <span className={`min-w-0 flex-1 text-left ${collapsed ? 'lg:hidden' : ''}`}><span className="block truncate text-sm font-semibold">{displayName}</span><span className="block truncate text-xs opacity-70">{user?.email}</span></span>
        <ChevronUp size={16} className={`shrink-0 transition-transform ${collapsed ? 'lg:hidden' : ''} ${open ? '' : 'rotate-180'}`} />
      </button>
      {open && createPortal(
        <div ref={popupRef} className="profile-popover profile-popover-portal" style={{ left: position.left, top: position.top }} role="group" aria-label="Account menu">
          <div className="profile-popover-identity"><strong className="block truncate">{displayName}</strong><span className="block truncate text-xs opacity-70">{user?.email}</span></div>
          <Link to="/settings" onClick={() => setOpen(false)}><Settings size={16} />Settings</Link>
          <div className="profile-popover-divider" />
          <button type="button" onClick={logout} className="profile-logout"><LogOut size={16} />Sign out</button>
        </div>, document.body
      )}
    </div>
  );
};
