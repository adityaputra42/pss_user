import { Fragment } from 'react';
import Skeleton from '../animations/Skeleton';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const ROWS = Array.from({ length: 12 }, (_, i) => i + 1);

const CELL = 'w-8 h-8 sm:w-9 sm:h-9 shrink-0';
const AISLE = 'w-3 sm:w-5 shrink-0';

const SeatMapLoading: React.FC = () => {
  return (
    <div>
      {/* Legend */}
      <ul className="mb-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {[1, 2, 3, 4, 5].map((item) => (
          <li key={item} className="flex items-center gap-1.5">
            <Skeleton className="h-5 w-5 rounded-md" />
            <Skeleton className="h-3 w-14 rounded" />
          </li>
        ))}
      </ul>

      {/* Aircraft body */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto w-fit rounded-t-[15rem] rounded-b-3xl border-2 border-slate-200 bg-slate-50/70 px-4 pb-6 pt-12 sm:px-8">

          {/* Aircraft header */}
          <div className="mb-4 flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-28 rounded" />
          </div>

          <div className="flex flex-col gap-1 sm:gap-1.5">

            {/* Column letters */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="w-6 shrink-0" />

              {LETTERS.map((letter, i) => (
                <Fragment key={letter}>
                  <div className="w-8 shrink-0 sm:w-9">
                    <Skeleton className="mx-auto h-3 w-3 rounded" />
                  </div>

                  {i === 2 && <span className={AISLE} />}
                </Fragment>
              ))}
            </div>

            {/* Seat rows */}
            {ROWS.map((row) => (
              <div
                key={row}
                className="flex items-center gap-1 sm:gap-1.5"
              >
                {/* Row number */}
                <div className="w-6 shrink-0 flex justify-end">
                  <Skeleton className="h-3 w-3 rounded" />
                </div>

                {LETTERS.map((letter, i) => (
                  <Fragment key={letter}>
                    <Skeleton
                      className={`${CELL} rounded-md`}
                    />

                    {i === 2 && <span className={AISLE} />}
                  </Fragment>
                ))}
              </div>
            ))}

          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatMapLoading;
