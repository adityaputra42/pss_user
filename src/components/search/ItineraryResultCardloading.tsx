import Skeleton from '../animations/Skeleton';

const ItineraryResultCardLoading: React.FC = () => {
  return (
    <div className="card overflow-hidden">

      {/* ================= HEADER ================= */}
      <div className="p-5">

        {/* Date, Flight Number, Fare */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>

        {/* ================= FLIGHT INFO ================= */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">

          {/* Route */}
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">

            {/* Departure */}
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-6 w-12" />
              <Skeleton className="h-3 w-28 max-w-full" />
            </div>

            {/* Duration */}
            <div className="flex min-w-24 flex-1 flex-col items-center">
              <Skeleton className="h-3 w-16" />

              <div className="my-2 flex w-full items-center">
                <Skeleton className="h-1.5 w-1.5 shrink-0 rounded-full" />
                <Skeleton className="h-0.5 flex-1" />
                <Skeleton className="mx-1.5 h-4 w-4 shrink-0 rounded-full" />
                <Skeleton className="h-0.5 flex-1" />
                <Skeleton className="h-1.5 w-1.5 shrink-0 rounded-full" />
              </div>

              <Skeleton className="h-3 w-12" />
            </div>

            {/* Arrival */}
            <div className="min-w-0 text-right sm:text-left space-y-2">
              <Skeleton className="ml-auto sm:ml-0 h-7 w-16" />
              <Skeleton className="ml-auto sm:ml-0 h-6 w-12" />
              <Skeleton className="ml-auto sm:ml-0 h-3 w-28 max-w-full" />
            </div>

          </div>

          {/* ================= PRICE ================= */}
          <div className="
            flex items-center justify-between gap-4
            border-t border-slate-100 pt-4
            sm:justify-end
            sm:border-l sm:border-t-0
            sm:pl-6 sm:pt-0
          ">
            <div className="space-y-2 sm:text-right">
              <Skeleton className="h-3 w-12 sm:ml-auto" />
              <Skeleton className="h-6 w-32 sm:ml-auto" />
              <Skeleton className="h-3 w-28 sm:ml-auto" />
            </div>

            {/* Select Fare */}
            <Skeleton className="h-9 w-28 shrink-0 rounded-full" />
          </div>

        </div>
      </div>
    </div>
  );
};

export default ItineraryResultCardLoading;
