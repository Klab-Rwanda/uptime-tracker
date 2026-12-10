/** Button inside a NoticeBanner. */
export const bannerButton = (tone: 'red' | 'amber') =>
  `inline-flex shrink-0 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
    tone === 'red' ? 'bg-red-600 hover:bg-red-700 focus-visible:ring-red-500' : 'bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500'
  }`;

/** "2 h ago", "3 d ago", or the date when older than a month. */
export const relativeTime = (iso: string | null, now = Date.now()) => {
  if (!iso) return null;
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  if (minutes < 43_200) return `${Math.floor(minutes / 1440)} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
};
