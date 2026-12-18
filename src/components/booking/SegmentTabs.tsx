import clsx from 'clsx';
import type { ItinerarySegment } from '../../types/api';

interface SegmentTabsProps {
  segments: ItinerarySegment[];
  active: number;
  onChange: (index: number) => void;
  badge?: (index: number) => React.ReactNode;
  /** Teks kecil setelah rute, mis. nama kabin. */
  sublabel?: (index: number) => string | undefined;
}

const SegmentTabs: React.FC<SegmentTabsProps> = ({
  segments,
  active,
  onChange,
  badge,
  sublabel,
}) => {
  if (segments.length < 2) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" role="tablist">
      {segments.map((s, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={active === i}
          onClick={() => onChange(i)}
          className={clsx(
            'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
            active === i
              ? 'bg-primary text-white shadow-sm'
              : 'border border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink',
          )}
        >
          {s.departure_airport_code} → {s.arrival_airport_code}
          {sublabel?.(i) && (
            <span
              className={clsx(
                'text-xs font-medium',
                active === i ? 'text-white/80' : 'text-slate-400',
              )}
            >
              · {sublabel(i)}
            </span>
          )}
          {badge?.(i)}
        </button>
      ))}
    </div>
  );
};

export default SegmentTabs;
