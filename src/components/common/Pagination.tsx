import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  total: number;
  limit: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}

const Pagination: React.FC<PaginationProps> = ({
  page,
  total,
  limit,
  onChange,
  disabled,
}) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);

  return (
    <nav
      aria-label="Pagination"
      className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4"
    >
      <p className="text-xs text-muted tabular-nums">
        {from}–{to} of {total}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={disabled || page <= 1}
          className="btn-secondary h-9 w-9 p-0! disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="min-w-20 text-center text-xs text-muted tabular-nums">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          aria-label="Next page"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={disabled || page >= totalPages}
          className="btn-secondary h-9 w-9 p-0! disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
