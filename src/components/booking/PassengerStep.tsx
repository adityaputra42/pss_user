import type { ContactInput, PassengerFormInput, PassengerType } from '../../types/api';
import { PASSENGER_TYPE_LABELS } from '../../types/api';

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
  "ADT": ['Mr.', 'Mrs.', 'Ms.'],
  "CHD": ['Mstr.', 'Miss'],
};

const labelClass = 'block text-[11px] font-medium text-muted uppercase tracking-wide';
const inputClass = 'input-field font-medium w-full';

const PassengerStep: React.FC<PassengerStepProps> = ({ passengers, contact, onChangePassenger, onChangeContact, onNext }) => {

  const adults = passengers
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => p.passenger_type === "ADT");

  const adultLabel = (adult: PassengerFormInput, index: number) => {
    const name = `${adult.first_name ?? ''} ${adult.last_name ?? ''}`.trim();
    const adultNumber = adults.findIndex((a) => a.index === index) + 1;
    return name || `Adult ${adultNumber} (name not filled yet)`;
  };

  const isAdultTakenByOtherInfant = (adultIndex: number, currentInfantIndex: number) =>
    passengers.some(
      (o, oi) =>
        oi !== currentInfantIndex &&
        o.passenger_type === "INF" &&
        o.associated_adult_index === adultIndex
    );

  const infantsValid = passengers.every((p) => {
    if (p.passenger_type !== "INF") return true;
    const idx = p.associated_adult_index;
    return (
      idx !== undefined &&
      passengers[idx]?.passenger_type === "ADT" &&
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
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Contact */}
      <div className="card p-6 md:p-10">
        <h3 className="font-display font-bold mb-1">Contact details</h3>
        <p className="text-xs text-muted mb-5">
          We'll send your booking code and payment link here -- this is also how you'll find your booking again, since nothing is saved to an account.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="field-shell md:col-span-4">
            <div className="flex-1">
              <label className={labelClass}>Full name</label>
              <input
                className={inputClass}
                value={contact.full_name}
                onChange={(e) => onChangeContact({ full_name: e.target.value })}
                placeholder="As on your ID"
              />
            </div>
          </div>
          <div className="field-shell md:col-span-5">
            <div className="flex-1">
              <label className={labelClass}>Email</label>
              <input
                type="email"
                className={inputClass}
                value={contact.email ?? ''}
                onChange={(e) => onChangeContact({ email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div className="field-shell md:col-span-3">
            <div className="flex-1">
              <label className={labelClass}>Phone</label>
              <input
                className={inputClass}
                value={contact.phone}
                onChange={(e) => onChangeContact({ phone: e.target.value })}
                placeholder="+62..."
              />
            </div>
          </div>
        </div>
      </div>

      {/* Passengers */}
      {passengers.map((p, i) => {
        const isInfant = p.passenger_type === "INF";
        const titleOptions = titlesByType[p.passenger_type] ?? [];
        const showTitle = titleOptions.length > 0;
        const nameSpan = isInfant ? 'md:col-span-4' : 'md:col-span-5';

        return (
          <div key={i} className="card p-6 md:p-10">
            <h3 className="font-display font-bold mb-1">
              Passenger {i + 1}{' '}
              <span className="font-normal text-muted text-sm">— {PASSENGER_TYPE_LABELS[p.passenger_type as PassengerType]}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-4">
              {showTitle && (
                <div className="field-shell md:col-span-2">
                  <div className="flex-1">
                    <label className={labelClass}>Title</label>
                    <select
                      className={inputClass}
                      value={titleOptions.includes(p.title ?? '') ? (p.title ?? '') : ''}
                      onChange={(e) => onChangePassenger(i, { title: e.target.value || undefined })}
                    >
                      <option value="">Select</option>
                      {titleOptions.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}



              <div className={`field-shell ${nameSpan}`}>
                <div className="flex-1">
                  <label className={labelClass}>First name</label>
                  <input
                    className={inputClass}
                    value={p.first_name}
                    onChange={(e) => onChangePassenger(i, { first_name: e.target.value })}
                  />
                </div>
              </div>

              <div className={`field-shell ${nameSpan}`}>
                <div className="flex-1">
                  <label className={labelClass}>Last name</label>
                  <input
                    className={inputClass}
                    value={p.last_name ?? ''}
                    onChange={(e) => onChangePassenger(i, { last_name: e.target.value })}
                  />
                </div>
              </div>
              <div className="field-shell md:col-span-4">
                <div className="flex-1">
                  <label className={labelClass}>Date of birth</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={p.birth_date ?? ''}
                    onChange={(e) => onChangePassenger(i, { birth_date: e.target.value })}
                  />
                </div>
              </div>

              {/* Baris 2: 6 + 6 */}


              <div className="field-shell md:col-span-6">
                <div className="flex-1">
                  <label className={labelClass}>Gender</label>
                  <select
                    className={inputClass}
                    value={p.gender ?? ''}
                    onChange={(e) => onChangePassenger(i, { gender: e.target.value })}
                  >
                    <option value="">Select</option>
                    {genders.map((g) => (
                      <option key={g.code} value={g.code}>{g.label}</option>
                    ))}
                  </select>
                </div>
              </div>

                {isInfant && (
                <div className="field-shell md:col-span-6">
                  <div className="flex-1">
                    <label className={labelClass}>Accompanying adult</label>
                    <select
                      className={inputClass}
                      value={p.associated_adult_index ?? ''}
                      onChange={(e) =>
                        onChangePassenger(i, {
                          associated_adult_index: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                    >
                      <option value="">Select adult</option>
                      {adults.map(({ p: adult, index }) => (
                        <option key={index} value={index} disabled={isAdultTakenByOtherInfant(index, i)}>
                          {adultLabel(adult, index)}
                          {isAdultTakenByOtherInfant(index, i) ? ' (already has an infant)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="flex justify-end">
        <button onClick={onNext} disabled={!isComplete} className="btn-primary px-10 py-3.5 text-sm">
          Continue to seat selection
        </button>
      </div>
    </div>
  );
};

export default PassengerStep;
