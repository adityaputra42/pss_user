import type { ContactInput, PassengerFormInput, PassengerType } from '../../types/api';
import { PASSENGER_TYPE_LABELS } from '../../types/api';
import StepFooter from './StepFooter';

interface PassengerStepProps {
  passengers: PassengerFormInput[];
  contact: ContactInput;
  onChangePassenger: (index: number, patch: Partial<PassengerFormInput>) => void;
  onChangeContact: (patch: Partial<ContactInput>) => void;
  onNext: () => void;
}

const genders: { code: string; label: string }[] = [
  { code: 'M', label: 'Male' },
  { code: 'F', label: 'Female' },
];

const titlesByType: Record<string, string[]> = {
  ADT: ['Mr.', 'Mrs.', 'Ms.'],
  CHD: ['Mstr.', 'Miss'],
};

const labelClass =
  'block text-[11px] font-medium text-muted uppercase tracking-wide';
const inputClass = 'input-field font-medium w-full';

/** Satu kotak field: tinggi seragam, sama seperti di SearchForm. */
const Field: React.FC<{
  label: string;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div className="field-shell min-h-16">
    <div className="flex-1 min-w-0">
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  </div>
);

const PassengerStep: React.FC<PassengerStepProps> = ({
  passengers,
  contact,
  onChangePassenger,
  onChangeContact,
  onNext,
}) => {
  const adults = passengers
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => p.passenger_type === 'ADT');

  const adultLabel = (adult: PassengerFormInput, index: number) => {
    const name = `${adult.first_name ?? ''} ${adult.last_name ?? ''}`.trim();
    const adultNumber = adults.findIndex((a) => a.index === index) + 1;
    return name || `Adult ${adultNumber} (name not filled yet)`;
  };

  const isAdultTakenByOtherInfant = (
    adultIndex: number,
    currentInfantIndex: number,
  ) =>
    passengers.some(
      (o, oi) =>
        oi !== currentInfantIndex &&
        o.passenger_type === 'INF' &&
        o.associated_adult_index === adultIndex,
    );

  const infantsValid = passengers.every((p) => {
    if (p.passenger_type !== 'INF') return true;
    const idx = p.associated_adult_index;
    return (
      idx !== undefined &&
      passengers[idx]?.passenger_type === 'ADT' &&
      !isAdultTakenByOtherInfant(idx, passengers.indexOf(p))
    );
  });

  const titlesValid = passengers.every((p) => {
    const allowed = titlesByType[p.passenger_type];
    if (!allowed) return true;
    return !p.title || allowed.includes(p.title);
  });

  const isComplete =
    contact.full_name.trim() &&
    contact.phone.trim() &&
    contact.email?.trim() &&
    passengers.every((p) => p.first_name.trim() && p.birth_date && p.gender) &&
    infantsValid &&
    titlesValid;

  return (
    <div className="w-full space-y-4">
      {/* ================= CONTACT ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="font-display font-bold mb-1">Contact details</h3>
        <p className="text-xs text-muted mb-5">
          We'll send your booking code and payment link here -- this is also
          how you'll find your booking again, since nothing is saved to an
          account.
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.4fr_1fr]">
          <Field label="Full name">
            <input
              className={inputClass}
              value={contact.full_name}
              onChange={(e) => onChangeContact({ full_name: e.target.value })}
              placeholder="As on your ID"
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              className={inputClass}
              value={contact.email ?? ''}
              onChange={(e) => onChangeContact({ email: e.target.value })}
              placeholder="you@example.com"
            />
          </Field>

          <Field label="Phone">
            <input
              className={inputClass}
              value={contact.phone}
              onChange={(e) => onChangeContact({ phone: e.target.value })}
              placeholder="+62..."
            />
          </Field>
        </div>
      </div>

      {/* ================= PASSENGERS ================= */}
      {passengers.map((p, i) => {
        const isInfant = p.passenger_type === 'INF';
        const titleOptions = titlesByType[p.passenger_type] ?? [];
        const showTitle = titleOptions.length > 0;

        return (
          <div key={i} className="card p-5 md:p-6">
            <h3 className="font-display font-bold mb-4">
              Passenger {i + 1}{' '}
              <span className="font-normal text-muted text-sm">
                — {PASSENGER_TYPE_LABELS[p.passenger_type as PassengerType]}
              </span>
            </h3>

            <div className="space-y-3">
              {/* Baris 1: [Title] + First name + Last name */}
              <div
                className={`grid grid-cols-1 gap-3 ${
                  showTitle ? 'md:grid-cols-[9rem_1fr_1fr]' : 'md:grid-cols-2'
                }`}
              >
                {showTitle && (
                  <Field label="Title">
                    <select
                      className={inputClass}
                      value={
                        titleOptions.includes(p.title ?? '') ? (p.title ?? '') : ''
                      }
                      onChange={(e) =>
                        onChangePassenger(i, {
                          title: e.target.value || undefined,
                        })
                      }
                    >
                      <option value="">Select</option>
                      {titleOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                <Field label="First name">
                  <input
                    className={inputClass}
                    value={p.first_name}
                    onChange={(e) =>
                      onChangePassenger(i, { first_name: e.target.value })
                    }
                  />
                </Field>

                <Field label="Last name">
                  <input
                    className={inputClass}
                    value={p.last_name ?? ''}
                    onChange={(e) =>
                      onChangePassenger(i, { last_name: e.target.value })
                    }
                  />
                </Field>
              </div>

              {/* Baris 2: Date of birth + Gender (+ Accompanying adult untuk infant) */}
              <div
                className={`grid grid-cols-1 gap-3 ${
                  isInfant ? 'md:grid-cols-3' : 'md:grid-cols-2'
                }`}
              >
                <Field label="Date of birth">
                  <input
                    type="date"
                    className={inputClass}
                    value={p.birth_date ?? ''}
                    onChange={(e) =>
                      onChangePassenger(i, { birth_date: e.target.value })
                    }
                  />
                </Field>

                <Field label="Gender">
                  <select
                    className={inputClass}
                    value={p.gender ?? ''}
                    onChange={(e) =>
                      onChangePassenger(i, { gender: e.target.value })
                    }
                  >
                    <option value="">Select</option>
                    {genders.map((g) => (
                      <option key={g.code} value={g.code}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </Field>

                {isInfant && (
                  <Field label="Accompanying adult">
                    <select
                      className={inputClass}
                      value={p.associated_adult_index ?? ''}
                      onChange={(e) =>
                        onChangePassenger(i, {
                          associated_adult_index:
                            e.target.value === ''
                              ? undefined
                              : Number(e.target.value),
                        })
                      }
                    >
                      <option value="">Select adult</option>
                      {adults.map(({ p: adult, index }) => (
                        <option
                          key={index}
                          value={index}
                          disabled={isAdultTakenByOtherInfant(index, i)}
                        >
                          {adultLabel(adult, index)}
                          {isAdultTakenByOtherInfant(index, i)
                            ? ' (already has an infant)'
                            : ''}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>
            </div>
          </div>
        );
      })}

    <StepFooter
  onNext={onNext}
  nextLabel="Continue to seat selection"
  nextDisabled={!isComplete}
  hint={!isComplete ? 'Fill in all contact and passenger details to continue' : undefined}
/>
    </div>
  );
};

export default PassengerStep;
