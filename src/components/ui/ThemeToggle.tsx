import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

/** Shared theme button used across public, auth, and dashboard layouts. */
export const ThemeToggle = ({ className = '' }: { className?: string }) => {
  const { isDark, setAppearance } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={() => setAppearance(isDark ? 'light' : 'dark')}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={`theme-toggle-button inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-lg border shadow-sm transition-colors focus-visible:outline-none ${className}`}
    >
      <Icon aria-hidden="true" className="theme-toggle-icon" size={19} strokeWidth={1.8} />
    </button>
  );
};
