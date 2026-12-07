interface LogoProps {
  size?: 'sm' | 'md';
  className?: string;
  nameClassName?: string;
  showName?: boolean;
}

/** PulseMonitor's shared blue pulse mark and wordmark. */
export const Logo = ({ size = 'md', className = '', nameClassName = '', showName = true }: LogoProps) => (
  <span className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}>
    <span className={`pulsemonitor-logo-mark workspace-brand-mark inline-flex shrink-0 items-center justify-center rounded-[8px] bg-[#1670f5] text-white shadow-[0_8px_20px_rgba(22,112,245,.22)] ${size === 'sm' ? 'h-9 w-9' : 'h-10 w-10'}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={size === 'sm' ? 'h-5 w-5' : 'h-[22px] w-[22px]'}>
        <path d="M2 12h4l3-7 4 14 3-7h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    {showName && <span className={`pulsemonitor-wordmark font-bold tracking-tight ${nameClassName}`}>PulseMonitor</span>}
  </span>
);
