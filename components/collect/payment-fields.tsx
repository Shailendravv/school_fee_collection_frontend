import { FormField } from "@/components/form-field";
import type { CounterMode } from "@/lib/api/collections";
import { usesCheque, usesReference, type DetailErrors, type Details } from "@/lib/checkout";
import { MODE_LABELS } from "@/lib/labels";

const MODES: CounterMode[] = ["cash", "upi", "cheque", "dd", "card"];

interface PaymentFieldsProps {
  details: Details;
  errors: DetailErrors;
  disabled: boolean;
  onChange: (details: Details) => void;
}

export function PaymentFields({ details, errors, disabled, onChange }: PaymentFieldsProps) {
  const set = (field: keyof Details) => (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...details, [field]: event.target.value });
  const paper = details.mode === "dd" ? "DD" : "Cheque";

  return (
    <fieldset disabled={disabled} className="grid gap-4 [&_input]:scroll-mb-48">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Payment mode</legend>
        <div className="flex flex-wrap gap-2">
          {MODES.map((mode) => (
            <label
              key={mode}
              className="flex min-h-11 cursor-pointer items-center rounded-md border px-4 outline-ring has-checked:border-primary has-checked:bg-primary/10 has-checked:font-medium has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="payment-mode"
                className="sr-only"
                checked={details.mode === mode}
                onChange={() => onChange({ ...details, mode })}
              />
              {MODE_LABELS[mode]}
            </label>
          ))}
        </div>
      </fieldset>
      {usesReference(details.mode) ? (
        <FormField
          id="reference"
          label={`${MODE_LABELS[details.mode]} reference`}
          autoComplete="off"
          maxLength={100}
          value={details.reference}
          onChange={set("reference")}
          error={errors.reference}
        />
      ) : null}
      {usesCheque(details.mode) ? (
        <>
          <FormField
            id="cheque-number"
            label={`${paper} number`}
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={details.number}
            onChange={set("number")}
            error={errors.number}
          />
          <FormField
            id="cheque-bank"
            label="Bank"
            autoComplete="off"
            maxLength={100}
            value={details.bank}
            onChange={set("bank")}
            error={errors.bank}
          />
          <FormField
            id="cheque-date"
            label={`${paper} date`}
            type="date"
            value={details.date}
            onChange={set("date")}
            error={errors.date}
          />
        </>
      ) : null}
    </fieldset>
  );
}
