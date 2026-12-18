import Skeleton from '../animations/Skeleton';

const SearchFormLoading: React.FC = () => {
  return (
    <div className="card shadow-xl shadow-slate-900/10 overflow-hidden">

      {/* TRIP TYPE */}
      <div className="flex items-center gap-1.5 px-5 pt-5">
        <Skeleton className="h-7 w-18 rounded-sm" />
        <Skeleton className="h-7 w-22.5 rounded-sm" />
      </div>

      {/* AIRPORT */}
      <div className="
        p-4 sm:p-5
        grid grid-cols-1 sm:grid-cols-2
        lg:grid-cols-[1fr_auto_1fr]
        gap-3 lg:gap-4
        items-end
      ">
        {/* From */}
        <div className="space-y-2">
          <Skeleton className="h-3 w-12" />

          <div className="field-shell">
            <Skeleton className="h-4 w-4 shrink-0 rounded" />

            <div className="flex-1 min-w-0 space-y-2">
              <Skeleton className="h-4 w-28 max-w-full" />
              <Skeleton className="h-3 w-36 max-w-full" />
            </div>

            <Skeleton className="h-3 w-3 shrink-0 rounded" />
          </div>
        </div>

        {/* Swap */}
        <div className="hidden lg:flex items-center justify-center">
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>

        {/* To */}
        <div className="space-y-2">
          <Skeleton className="h-3 w-8" />

          <div className="field-shell">
            <Skeleton className="h-4 w-4 shrink-0 rounded" />

            <div className="flex-1 min-w-0 space-y-2">
              <Skeleton className="h-4 w-28 max-w-full" />
              <Skeleton className="h-3 w-36 max-w-full" />
            </div>

            <Skeleton className="h-3 w-3 shrink-0 rounded" />
          </div>
        </div>
      </div>

      {/* PERFORATION */}
      <div className="ticket-perforation mx-5" />

      {/* DATE + PASSENGER + CABIN + SEARCH */}
      <div className="
        p-4 sm:p-5
        grid grid-cols-1 sm:grid-cols-2
        lg:grid-cols-[1fr_1fr_1fr_1fr_auto]
        gap-3 lg:gap-2
        items-stretch
        *:min-w-0
        *:min-h-14
      ">
        {/* Departure */}
        <div className="field-shell">
          <Skeleton className="h-4 w-4 shrink-0 rounded" />

          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-28 max-w-full" />
          </div>
        </div>

        {/* Return */}
        <div className="field-shell">
          <Skeleton className="h-4 w-4 shrink-0 rounded" />

          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-4 w-28 max-w-full" />
          </div>
        </div>

        {/* Passenger */}
        <div className="field-shell">
          <Skeleton className="h-4 w-4 shrink-0 rounded" />

          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-24 max-w-full" />
          </div>

          <Skeleton className="h-3 w-3 shrink-0 rounded" />
        </div>

        {/* Cabin Class */}
        <div className="field-shell">
          <Skeleton className="h-4 w-4 shrink-0 rounded" />

          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-20 max-w-full" />
          </div>

          <Skeleton className="h-3 w-3 shrink-0 rounded" />
        </div>

        {/* Search */}
        <Skeleton
          className="
            h-14 w-full rounded-sm
            sm:col-span-2
            lg:col-span-1
          "
        />
      </div>
    </div>
  );
};

export default SearchFormLoading;
