import { ChevronLeft, Loader2 } from 'lucide-react';
import BounceButton from '../animations/BounceButton';

interface StepFooterProps {
  onBack?: () => void;
  backLabel?: string;
  backDisabled?: boolean;
  onNext: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  /** Penjelasan singkat kenapa tombol lanjut belum aktif, atau info tambahan. */
  hint?: string;
}

const StepFooter: React.FC<StepFooterProps> = ({
  onBack,
  backLabel = 'Back',
  backDisabled,
  onNext,
  nextLabel,
  nextDisabled,
  loading,
  loadingLabel = 'Please wait…',
  hint,
}) => (
  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
    {onBack && (
      <button
        type="button"
        onClick={onBack}
        disabled={backDisabled || loading}
        className="btn-secondary px-6 py-3 text-sm"
      >
        <ChevronLeft className="h-4 w-4" /> {backLabel}
      </button>
    )}

    <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row sm:items-center sm:gap-4">
      {hint && <p className="text-xs text-muted sm:text-right">{hint}</p>}

      <BounceButton
        type="button"
        onClick={onNext}
        disabled={nextDisabled || loading}
        className="btn-primary px-8 py-3 text-sm"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {loading ? loadingLabel : nextLabel}
      </BounceButton>
    </div>
  </div>
);

export default StepFooter;
