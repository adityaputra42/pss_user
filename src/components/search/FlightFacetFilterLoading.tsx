import Skeleton from '../animations/Skeleton';

const FlightFacetFilterLoading: React.FC = () => {
  return (
    <div className="card w-full space-y-6 p-5">

      {/* Filter Header */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-4 w-12" />
      </div>

      {/* Stops */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />

        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100" />

      {/* Airlines */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />

        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100" />

      {/* Departure Time */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />

        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Price Range */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />

        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>

        <Skeleton className="h-2 w-full rounded-full" />

        <div className="flex justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Duration */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-2 w-full rounded-full" />
      </div>

    </div>
  );
};

export default FlightFacetFilterLoading;
