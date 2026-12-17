import { useState } from 'react';
import clsx from 'clsx';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';

import type { FlightFacets } from '../../types/api';
import { formatDuration } from '../../utils/format';
import {
  countActiveFilters,
  createDefaultFilters,
  type FlightFilterState,
} from '../../utils/flight-filters';

// Supaya import lama `type FlightFilterState` dari komponen ini tetap jalan.
export type { FlightFilterState } from '../../utils/flight-filters';

interface Props {
  facets: FlightFacets | undefined | null;
  filters: FlightFilterState;
  onChange: (filters: FlightFilterState) => void;
  resultCount: number;
  totalCount: number;
}

type CheckKey = 'stops' | 'departureTime' | 'arrivalTime';

const TIME_LABELS: Record<string, string> = {
  '00-06': '00:00 - 06:00',
  '06-12': '06:00 - 12:00',
  '12-18': '12:00 - 18:00',
  '18-24': '18:00 - 24:00',
};

const timeLabel = (value: string) => TIME_LABELS[value] ?? value;

const stopLabel = (value: string) =>
  value === '0' ? 'Non-stop' : `${value} stop${value === '1' ? '' : 's'}`;

const formatPrice = (value: number, currency = 'IDR') =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);

/** Langkah slider yang enak dipakai: sekitar 50 langkah, dibulatkan ke 1/2/5 × 10^n. */
const niceStep = (min: number, max: number) => {
  const span = max - min;
  if (span <= 0) return 1;
  const raw = span / 50;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const base = raw / pow;
  const nice = base < 1.5 ? 1 : base < 3.5 ? 2 : base < 7.5 ? 5 : 10;
  return Math.max(1, nice * pow);
};

/* ============================================================
   RANGE SLIDER
============================================================ */

interface RangeSliderProps {
  title: string;
  hint?: string;
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  format: (value: number) => string;
  onChange: (next: { min: number; max: number }) => void;
}

const RangeSlider: React.FC<RangeSliderProps> = ({
  title,
  hint,
  min,
  max,
  valueMin,
  valueMax,
  format,
  onChange,
}) => {
  // Semua penerbangan punya nilai yang sama: tidak ada yang bisa difilter.
  if (max <= min) return null;

  const step = niceStep(min, max);

  const changeMin = (raw: number) =>
    onChange({ min: Math.min(raw, valueMax), max: valueMax });

  const changeMax = (raw: number) => {
    // Slider tidak selalu bisa mencapai `max` persis; mentok kanan = batas facet.
    const snapped = max - raw < step ? max : raw;
    onChange({ min: valueMin, max: Math.max(snapped, valueMin) });
  };

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold text-ink">{title}</h4>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>

      <p className="text-sm font-medium tabular-nums text-ink">
        {format(valueMin)} – {format(valueMax)}
      </p>

      <div className="space-y-2">
        <label className="flex items-center gap-3 text-xs text-muted">
          <span className="w-8 shrink-0">Min</span>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={valueMin}
            onChange={(e) => changeMin(Number(e.target.value))}
            aria-label={`${title}, minimum`}
            className="w-full accent-primary"
          />
        </label>

        <label className="flex items-center gap-3 text-xs text-muted">
          <span className="w-8 shrink-0">Max</span>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={valueMax}
            onChange={(e) => changeMax(Number(e.target.value))}
            aria-label={`${title}, maximum`}
            className="w-full accent-primary"
          />
        </label>
      </div>
    </div>
  );
};

/* ============================================================
   CHECKBOX GROUP
============================================================ */

interface CheckGroupProps {
  title: string;
  items: FlightFacets['stops'];
  selected: string[];
  currency: string;
  label: (value: string) => string;
  onToggle: (value: string) => void;
}

const CheckGroup: React.FC<CheckGroupProps> = ({
  title,
  items,
  selected,
  currency,
  label,
  onToggle,
}) => {
  // Kurang dari dua opsi yang punya hasil = tidak ada yang bisa dipilih.
  if (items.filter((item) => item.count > 0).length < 2) return null;

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-ink">{title}</h4>

      <ul className="space-y-2.5">
        {items.map((item) => {
          const checked = selected.includes(item.value);
          // Opsi kosong dikunci, kecuali sedang tercentang (supaya bisa dilepas).
          const disabled = item.count === 0 && !checked;

          return (
            <li key={item.value}>
              <label
                className={clsx(
                  'flex items-start justify-between gap-3 text-sm',
                  disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
                )}
              >
                <span className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => onToggle(item.value)}
                    className="mt-0.5 h-4 w-4 rounded accent-primary"
                  />
                  <span>
                    <span className="block text-slate-700">
                      {label(item.value)}
                    </span>
                    {item.min_price && (
                      <span className="block text-xs text-muted">
                        from {formatPrice(Number(item.min_price), currency)}
                      </span>
                    )}
                  </span>
                </span>

                <span className="text-xs text-muted">{item.count}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/* ============================================================
   FILTER
============================================================ */

const sectionClass = 'space-y-3 border-b border-slate-100 pb-5 last:border-0 last:pb-0';

const FlightFacetFilter: React.FC<Props> = ({
  facets,
  filters,
  onChange,
  resultCount,
  totalCount,
}) => {
  const [open, setOpen] = useState(false);

  if (!facets) return null;

  const currency = facets.price?.currency ?? 'IDR';
  const activeCount = countActiveFilters(filters, facets);

  const toggle = (key: CheckKey, value: string) => {
    const current = filters[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next });
  };

  return (
    <aside className="card h-fit w-full lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
      {/* Header (di mobile jadi tombol buka/tutup) */}
      <div className="flex items-center justify-between gap-3 p-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex items-center gap-2 lg:pointer-events-none"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <h3 className="font-display font-bold">Filters</h3>
          {activeCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">
              {activeCount}
            </span>
          )}
          <ChevronDown
            className={clsx(
              'h-4 w-4 transition-transform lg:hidden',
              open && 'rotate-180',
            )}
          />
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange(createDefaultFilters(facets))}
            className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div
        className={clsx(
          'space-y-5 border-t border-slate-100 p-5',
          open ? 'block' : 'hidden',
          'lg:block',
        )}
      >
        <p className="text-sm text-muted">
          Showing{' '}
          <span className="font-bold text-ink">{resultCount}</span> of{' '}
          {totalCount} flight{totalCount === 1 ? '' : 's'}
        </p>

        <div className={sectionClass}>
          <CheckGroup
            title="Stops"
            items={facets.stops}
            selected={filters.stops}
            currency={currency}
            label={stopLabel}
            onToggle={(v) => toggle('stops', v)}
          />
        </div>

        <div className={sectionClass}>
          <CheckGroup
            title="Departure time"
            items={facets.departure_time}
            selected={filters.departureTime}
            currency={currency}
            label={timeLabel}
            onToggle={(v) => toggle('departureTime', v)}
          />
        </div>

        <div className={sectionClass}>
          <CheckGroup
            title="Arrival time"
            items={facets.arrival_time}
            selected={filters.arrivalTime}
            currency={currency}
            label={timeLabel}
            onToggle={(v) => toggle('arrivalTime', v)}
          />
        </div>

        <div className={sectionClass}>
          <RangeSlider
            title="Price"
            hint="Cheapest fare per adult"
            min={Number(facets.price?.min ?? 0)}
            max={Number(facets.price?.max ?? 0)}
            valueMin={filters.priceMin}
            valueMax={filters.priceMax}
            format={(v) => formatPrice(v, currency)}
            onChange={({ min, max }) =>
              onChange({ ...filters, priceMin: min, priceMax: max })
            }
          />
        </div>

        <div className={sectionClass}>
          <RangeSlider
            title="Flight duration"
            min={facets.duration?.min_minutes ?? 0}
            max={facets.duration?.max_minutes ?? 0}
            valueMin={filters.durationMin}
            valueMax={filters.durationMax}
            format={formatDuration}
            onChange={({ min, max }) =>
              onChange({ ...filters, durationMin: min, durationMax: max })
            }
          />
        </div>
      </div>
    </aside>
  );
};

export default FlightFacetFilter;
