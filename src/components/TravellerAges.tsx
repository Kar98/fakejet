import type { FieldErrors } from "@/lib/types";
import { MAX_TRAVELLERS, travellerAgeId } from "@/lib/validation";

interface Props {
  /** One entry per traveller, as typed. Always has at least one. */
  ages: string[];
  onChange: (ages: string[]) => void;
  errors: FieldErrors;
}

/** Drawn rather than typed as "+" and "−", whose height in the button depends on the font. */
function Icon({ path }: { path: string }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** An age box per traveller, with buttons to add a traveller and to remove the last one added. */
export default function TravellerAges({ ages, onChange, errors }: Props) {
  // The boxes are too narrow for a message each, so each different message is shown once under them all.
  const messages = [...new Set(ages.map((_, i) => errors[travellerAgeId(i)]).filter(Boolean))];
  const errorId = `${travellerAgeId(0)}-error`;

  return (
    <div className="field" role="group" aria-label="Travellers">
      <div className="traveller-label">
        <label htmlFor={travellerAgeId(0)}>Age of traveller</label>
        <button
          id="add-traveller"
          type="button"
          className="round-button"
          aria-label="Add traveller"
          disabled={ages.length >= MAX_TRAVELLERS}
          onClick={() => onChange([...ages, ""])}
        >
          <Icon path="M5 0v10M0 5h10" />
        </button>
        {ages.length > 1 && (
          <button
            id="remove-traveller"
            type="button"
            className="round-button"
            aria-label="Remove traveller"
            onClick={() => onChange(ages.slice(0, -1))}
          >
            <Icon path="M0 5h10" />
          </button>
        )}
      </div>
      <div className="traveller-ages">
        {ages.map((age, i) => {
          const id = travellerAgeId(i);
          return (
            <input
              key={id}
              id={id}
              name={id}
              type="text"
              inputMode="numeric"
              aria-label={i > 0 ? `Age of traveller ${i + 1}` : undefined}
              aria-invalid={errors[id] ? true : undefined}
              aria-describedby={errors[id] ? errorId : undefined}
              value={age}
              onChange={(e) => onChange(ages.map((a, j) => (j === i ? e.target.value : a)))}
            />
          );
        })}
      </div>
      {messages.length > 0 && (
        <div id={errorId} role="alert">
          {messages.map((m) => (
            <p key={m} className="error">
              {m}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
