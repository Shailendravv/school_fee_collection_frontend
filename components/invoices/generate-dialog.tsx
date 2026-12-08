"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Modal, ModalForm } from "@/components/form-dialog";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { listClasses, listYears, type AcademicYear, type SchoolClass } from "@/lib/api/fees";
import { generateInvoices, type GenerateRequest, type GenerateResult } from "@/lib/api/invoices";
import { formatMonth, monthsBetween } from "@/lib/format";
import { useSave } from "@/lib/use-save";

export function GenerateDialog({ onClose }: { onClose: () => void }) {
  const years = useQuery({ queryKey: ["years"], queryFn: listYears });
  const classes = useQuery({ queryKey: ["classes"], queryFn: listClasses });
  const waiting =
    years.error?.message ??
    classes.error?.message ??
    (years.data?.length === 0 ? "Add an academic year in Fee setup first." : "Loading…");
  // One Modal throughout, so closing it still knows where the keyboard came from.
  return (
    <Modal title="Generate invoices" onClose={onClose}>
      {years.data?.length && classes.data ? (
        <GenerateForm years={years.data} classes={classes.data} onClose={onClose} />
      ) : (
        <p className="text-muted-foreground">{waiting}</p>
      )}
    </Modal>
  );
}

/** This month if the year covers it, otherwise the year's first month. */
function defaultMonth(year: AcademicYear): string {
  const months = monthsBetween(year.starts_on, year.ends_on);
  // India is UTC+5:30 all year.
  const now = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 7);
  return months.includes(now) ? now : months[0];
}

interface GenerateFormProps {
  years: AcademicYear[];
  classes: SchoolClass[];
  onClose: () => void;
}

function GenerateForm({ years, classes, onClose }: GenerateFormProps) {
  const [year, setYear] = useState(() => years.find((item) => item.is_current) ?? years[0]);
  const [month, setMonth] = useState(() => defaultMonth(year));
  const [classId, setClassId] = useState("");
  const save = useSave((body: GenerateRequest) => generateInvoices(body), {
    invalidates: ["invoices", "students"],
    onSaved: () => undefined,
  });
  const className = classes.find((item) => String(item.id) === classId)?.name ?? "all classes";

  if (save.data) {
    return (
      <>
        <Result result={save.data} />
        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </>
    );
  }

  return (
    <ModalForm
      submitLabel="Generate"
      pending={save.isPending}
      error={save.error?.message}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          academic_year_id: year.id,
          period_key: month,
          class_id: classId ? Number(classId) : null,
        });
      }}
    >
      <SelectField
        id="generate-year"
        label="Academic year"
        value={year.id}
        onChange={(event) => {
          const next = years.find((item) => item.id === Number(event.target.value));
          if (!next) return;
          setYear(next);
          setMonth(defaultMonth(next));
        }}
        options={years.map((item) => ({ value: item.id, label: item.label }))}
      />
      <SelectField
        id="generate-month"
        label="Month"
        value={month}
        onChange={(event) => setMonth(event.target.value)}
        options={monthsBetween(year.starts_on, year.ends_on).map((key) => ({
          value: key,
          label: formatMonth(key),
        }))}
      />
      <SelectField
        id="generate-class"
        label="Class"
        value={classId}
        onChange={(event) => setClassId(event.target.value)}
        options={[
          { value: "", label: "All classes" },
          ...classes.map((item) => ({ value: item.id, label: item.name })),
        ]}
      />
      <p>
        {`This creates ${formatMonth(month)} invoices for ${className}. `}
        Invoices can&apos;t be deleted, and students who already have one are skipped.
      </p>
    </ModalForm>
  );
}

const students = (count: number) => (count === 1 ? "1 student has" : `${count} students have`);

function Result({ result }: { result: GenerateResult }) {
  return (
    <div className="grid gap-2" role="status">
      <p className="text-lg font-semibold">
        {`${result.created} ${result.created === 1 ? "invoice" : "invoices"} created`}
      </p>
      <p>{`${result.skipped_existing} already had one`}</p>
      <p>{`${result.skipped_nothing_due} had nothing due`}</p>
      {result.skipped_no_structure > 0 ? (
        <p className="rounded-md bg-warning-tint p-3 text-warning">
          {`${students(result.skipped_no_structure)} no fee amounts set for their class and category. Check Fee setup.`}
        </p>
      ) : null}
    </div>
  );
}
