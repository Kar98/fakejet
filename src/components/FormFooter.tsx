import type { FieldErrors } from "@/lib/types";
import type { PromoCodeState } from "./useQuoteSubmit";
import { PROMO_CODE_MAX_LENGTH } from "@/lib/validation";

interface Props {
  errors: FieldErrors;
  submitting: boolean;
  promo: PromoCodeState;
}

export default function FormFooter({ errors, submitting, promo }: Props) {
  return (
    <>
      {errors.form && (
        <p id="form-error" className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <div className="actions">
        {promo.open ? (
          <div className="promo-code">
            <input
              id="promo-code"
              name="promo-code"
              type="text"
              aria-label="Promo code"
              placeholder="Promo code"
              autoComplete="off"
              autoFocus
              maxLength={PROMO_CODE_MAX_LENGTH}
              aria-invalid={errors["promo-code"] ? true : undefined}
              aria-describedby={errors["promo-code"] ? "promo-code-error" : undefined}
              value={promo.code}
              onChange={(e) => promo.setCode(e.target.value)}
            />
            {errors["promo-code"] && (
              <p id="promo-code-error" className="error" role="alert">
                {errors["promo-code"]}
              </p>
            )}
          </div>
        ) : (
          <button id="add-promo-code" type="button" className="button secondary" onClick={() => promo.setOpen(true)}>
            Add Promo Code
          </button>
        )}
        <button id="show-quote" type="submit" className="button" disabled={submitting}>
          {submitting ? "Getting your quote…" : "Get my quote"}
        </button>
      </div>
    </>
  );
}
