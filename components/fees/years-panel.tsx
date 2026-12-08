"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormDialog } from "@/components/form-dialog";
import { FormField } from "@/components/form-field";
import { QueryView } from "@/components/query-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createYear, listYears, updateYear, type AcademicYear } from "@/lib/api/fees";
import { formatDate } from "@/lib/format";
import { yearSchema, type YearValues } from "@/lib/schemas/fees";
import { useSave } from "@/lib/use-save";

type Open = { kind: "add" } | { kind: "edit" | "current"; year: AcademicYear };

export function YearsPanel({ isAdmin }: { isAdmin: boolean }) {
  const years = useQuery({ queryKey: ["years"], queryFn: listYears });
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="grid gap-4">
      <div>
        <Button onClick={() => setOpen({ kind: "add" })}>Add year</Button>
      </div>
      <Card>
        <CardContent>
          <QueryView query={years} label="academic years">
            {(rows) =>
              rows.length === 0 ? (
                <p className="text-muted-foreground">No academic years yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Year</TableHead>
                      <TableHead scope="col">Dates</TableHead>
                      {isAdmin ? (
                        <TableHead scope="col">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((year) => (
                      <TableRow key={year.id}>
                        <TableCell className="font-medium">
                          {year.label}
                          {year.is_current ? (
                            <Badge variant="success" className="ml-2">
                              Current
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <span className="whitespace-nowrap">{formatDate(year.starts_on)}</span> to{" "}
                          <span className="whitespace-nowrap">{formatDate(year.ends_on)}</span>
                        </TableCell>
                        {isAdmin ? (
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              aria-label={`Edit dates of ${year.label}`}
                              onClick={() => setOpen({ kind: "edit", year })}
                            >
                              Edit
                            </Button>
                            {year.is_current ? null : (
                              <Button
                                variant="ghost"
                                aria-label={`Make ${year.label} current`}
                                onClick={() => setOpen({ kind: "current", year })}
                              >
                                Make current
                              </Button>
                            )}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      {open?.kind === "add" ? <YearDialog onClose={close} /> : null}
      {open?.kind === "edit" ? <YearDialog year={open.year} onClose={close} /> : null}
      {open?.kind === "current" ? (
        <ConfirmDialog
          title={`Make ${open.year.label} the current year?`}
          description="New work will default to this year. Existing invoices don't change."
          confirmLabel="Make current"
          invalidates={["years"]}
          action={() => updateYear(open.year.id, { is_current: true })}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

function YearDialog({ year, onClose }: { year?: AcademicYear; onClose: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<YearValues>({
    resolver: zodResolver(yearSchema),
    defaultValues: {
      label: year?.label ?? "",
      starts_on: year?.starts_on ?? "",
      ends_on: year?.ends_on ?? "",
    },
  });
  const save = useSave(
    ({ label, starts_on, ends_on }: YearValues) =>
      year
        ? updateYear(year.id, { starts_on, ends_on })
        : createYear({ label, starts_on, ends_on }),
    { invalidates: ["years"], onSaved: onClose },
  );

  return (
    <FormDialog
      title={year ? `Edit ${year.label}` : "Add academic year"}
      description={year ? "Dates can't change once invoices exist for the year." : undefined}
      onClose={onClose}
      pending={save.isPending}
      error={save.error?.message}
      onSubmit={handleSubmit((values) => save.mutate(values))}
    >
      {year ? null : (
        <FormField
          id="label"
          label="Label"
          hint="Such as 2026-27."
          autoComplete="off"
          error={errors.label?.message}
          {...register("label")}
        />
      )}
      <FormField
        id="starts_on"
        label="Starts on"
        type="date"
        error={errors.starts_on?.message}
        {...register("starts_on")}
      />
      <FormField
        id="ends_on"
        label="Ends on"
        type="date"
        error={errors.ends_on?.message}
        {...register("ends_on")}
      />
    </FormDialog>
  );
}
