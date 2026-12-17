import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Package, Minus, Plus } from 'lucide-react';

import type {
  CatalogItem,
  ItinerarySegment,
  SelectedAncillary,
} from '../../types/api';
import { ancillariesApi } from '../../services/api-services';
import { formatMoney } from '../../utils/format';
import Skeleton from '../animations/Skeleton';
import SegmentTabs from './SegmentTabs';
import StepFooter from './StepFooter';

interface ExtrasStepProps {
  segments: ItinerarySegment[];
  selections: SelectedAncillary[];
  onChange: (selections: SelectedAncillary[]) => void;
  onBack: () => void;
  onNext: () => void;
}

const ExtrasStep: React.FC<ExtrasStepProps> = ({
  segments,
  selections,
  onChange,
  onBack,
  onNext,
}) => {
  const [activeSegment, setActiveSegment] = useState(0);
  const [catalogByFlight, setCatalogByFlight] = useState<
    Map<number, CatalogItem[]>
  >(new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);

    const flightIds = [...new Set(segments.map((s) => s.flight_id))];
    Promise.all(
      flightIds.map((id) =>
        ancillariesApi.getFlightCatalog(id).then((items) => [id, items] as const),
      ),
    )
      .then((pairs) => {
        if (!cancelled) setCatalogByFlight(new Map(pairs));
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [segments, reloadKey]);

  const seg = segments[activeSegment];
  const catalog = catalogByFlight.get(seg?.flight_id) ?? [];

  const qtyFor = (ancillaryId: number) =>
    selections.find(
      (s) => s.flightId === seg.flight_id && s.ancillaryId === ancillaryId,
    )?.quantity ?? 0;

  const setQty = (item: CatalogItem, qty: number) => {
    const capped = Math.max(0, Math.min(qty, item.AvailableQuantity ?? qty));
    const next = selections.filter(
      (s) => !(s.flightId === seg.flight_id && s.ancillaryId === item.ID),
    );
    if (capped > 0) {
      next.push({
        flightId: seg.flight_id,
        ancillaryId: item.ID,
        quantity: capped,
        name: item.Name,
        unitPrice: item.CurrentPrice ?? '0',
        currency: item.Currency ?? 'IDR',
      });
    }
    onChange(next);
  };

  const totalSelectedCount = selections.reduce((sum, s) => sum + s.quantity, 0);
  const extrasTotal = selections.reduce(
    (sum, s) => sum + Number(s.unitPrice) * s.quantity,
    0,
  );
  const extrasCurrency = selections[0]?.currency ?? 'IDR';

  return (
    <div className="space-y-5">
      <SegmentTabs
        segments={segments}
        active={activeSegment}
        onChange={setActiveSegment}
        badge={(i) => {
          const count = selections.filter(
            (sel) => sel.flightId === segments[i].flight_id,
          ).length;
          if (count === 0) return null;
          return (
            <span
              className={clsx(
                'flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px]',
                activeSegment === i ? 'bg-white/25' : 'bg-primary/15 text-primary',
              )}
            >
              {count}
            </span>
          );
        }}
      />

      <div className="card p-5 md:p-6">
        <div className="mb-1 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Package className="h-4 w-4" />
          </span>
          <h3 className="font-display font-bold">
            Add extras{' '}
            {segments.length > 1 && (
              <span className="text-sm font-normal text-muted">
                for {seg?.departure_airport_code} → {seg?.arrival_airport_code}
              </span>
            )}
          </h3>
        </div>
        <p className="mb-5 text-xs text-muted">
          Optional -- only what's actually offered on this specific flight shows
          up here. Applied to your booking as a whole rather than to one
          passenger, and billed together with your flight on the next step.
        </p>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-rose-100 bg-rose-50 p-5 text-center">
            <p className="text-sm text-rose-700">
              Couldn't load the extras for this flight.
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="btn-secondary mt-3 px-4 py-2 text-sm"
            >
              Try again
            </button>
          </div>
        ) : catalog.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
              <Package className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold">No extras on this flight</p>
            <p className="text-xs text-muted">
              Nothing to add here -- you can continue to review.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {catalog.map((item) => {
              const qty = qtyFor(item.ID);
              const maxed =
                item.AvailableQuantity != null && qty >= item.AvailableQuantity;
              const currency = item.Currency ?? 'IDR';

              return (
                <li
                  key={item.ID}
                  className={clsx(
                    'flex items-center justify-between gap-4 rounded-xl border-2 p-4 transition-colors',
                    qty > 0
                      ? 'border-primary bg-primary-soft'
                      : 'border-slate-200 bg-white',
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.Name}</div>
                    {item.Description && (
                      <div className="mt-0.5 text-xs text-muted">
                        {item.Description}
                      </div>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs">
                      {item.CurrentPrice && (
                        <span className="font-semibold text-primary">
                          {formatMoney(item.CurrentPrice, currency)} each
                        </span>
                      )}
                      {item.AvailableQuantity != null && (
                        <span className="text-muted">
                          · {item.AvailableQuantity} left
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.Name}`}
                        onClick={() => setQty(item, qty - 1)}
                        disabled={qty === 0}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white transition-colors hover:border-primary hover:text-primary disabled:opacity-30"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add one ${item.Name}`}
                        onClick={() => setQty(item, qty + 1)}
                        disabled={maxed}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white transition-colors hover:border-primary hover:text-primary disabled:opacity-30"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {qty > 0 && item.CurrentPrice && (
                      <span className="text-xs font-semibold text-ink">
                        {formatMoney(Number(item.CurrentPrice) * qty, currency)}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <StepFooter
        onBack={onBack}
        onNext={onNext}
        nextLabel="Continue to review"
        hint={
          totalSelectedCount > 0
            ? `${totalSelectedCount} extra${totalSelectedCount > 1 ? 's' : ''} · ${formatMoney(extrasTotal, extrasCurrency)}`
            : undefined
        }
      />
    </div>
  );
};

export default ExtrasStep;
