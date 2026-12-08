import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { amountError, type DueLine, type Picked } from "@/lib/checkout";
import { formatDate, formatMoney, formatMonth } from "@/lib/format";

interface DuesChecklistProps {
  lines: DueLine[];
  picked: Picked;
  disabled: boolean;
  onChange: (picked: Picked) => void;
}

export function DuesChecklist({ lines, picked, disabled, onChange }: DuesChecklistProps) {
  const toggle = (line: DueLine, on: boolean) => {
    const next = { ...picked };
    if (on) next[line.invoice_line_id] = line.outstanding;
    else delete next[line.invoice_line_id];
    onChange(next);
  };
  const selectAll = () =>
    onChange(Object.fromEntries(lines.map((line) => [line.invoice_line_id, line.outstanding])));

  return (
    <Card>
      <CardContent>
        <fieldset disabled={disabled}>
          <legend className="sr-only">Dues to pay, oldest first</legend>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Dues</h2>
            <Button type="button" variant="outline" onClick={selectAll}>
              Select all dues
            </Button>
          </div>
          <ul className="mt-3 divide-y border-t">
            {lines.map((line, index) => (
              <Row
                key={line.invoice_line_id}
                // The search box has just gone, so the keyboard continues here.
                autoFocus={index === 0}
                line={line}
                typed={picked[line.invoice_line_id]}
                onToggle={(on) => toggle(line, on)}
                onType={(value) => onChange({ ...picked, [line.invoice_line_id]: value })}
              />
            ))}
          </ul>
        </fieldset>
      </CardContent>
    </Card>
  );
}

interface RowProps {
  line: DueLine;
  autoFocus: boolean;
  /** Undefined while the line is not ticked. */
  typed: string | undefined;
  onToggle: (on: boolean) => void;
  onType: (value: string) => void;
}

function Row({ line, autoFocus, typed, onToggle, onType }: RowProps) {
  const name = `${line.description}, ${formatMonth(line.period_key)}`;
  const id = `line-${line.invoice_line_id}`;
  const error = typed === undefined ? undefined : amountError(line, typed);
  return (
    <li className="grid gap-2 py-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          autoFocus={autoFocus}
          className="size-5 shrink-0 scroll-mb-48 accent-primary outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
          checked={typed !== undefined}
          onChange={(event) => onToggle(event.target.checked)}
        />
        <span className="grow">
          <span className="block">{name}</span>
          {line.overdue_days > 0 ? (
            <Badge variant="destructive">
              {`Overdue ${line.overdue_days} ${line.overdue_days === 1 ? "day" : "days"}`}
            </Badge>
          ) : (
            <span className="text-sm text-muted-foreground">{`Due ${formatDate(line.due_date)}`}</span>
          )}
        </span>
        <span className="tabular-nums">{formatMoney(line.outstanding)}</span>
      </label>
      {typed !== undefined ? (
        <div className="ml-8 grid justify-items-end gap-1">
          <Input
            aria-label={`Amount for ${name} (₹)`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            inputMode="decimal"
            autoComplete="off"
            className="w-40 scroll-mb-48 text-right tabular-nums"
            value={typed}
            onChange={(event) => onType(event.target.value)}
          />
          {error ? (
            <p id={`${id}-error`} className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
