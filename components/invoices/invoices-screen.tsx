"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { GenerateDialog } from "@/components/invoices/generate-dialog";
import { InvoiceDialog } from "@/components/invoices/invoice-dialog";
import { STATUS } from "@/components/invoices/invoice-status";
import { InvoicesTable } from "@/components/invoices/invoices-table";
import { Pagination } from "@/components/pagination";
import { QueryView } from "@/components/query-view";
import { SelectField } from "@/components/select-field";
import { RoleGate } from "@/components/staff/role-gate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listClasses, listYears } from "@/lib/api/fees";
import { listInvoices, type Invoice } from "@/lib/api/invoices";
import { formatMonth, monthsBetween } from "@/lib/format";
import { STAFF_ROLES } from "@/lib/navigation";

export function InvoicesScreen() {
  return (
    <RoleGate roles={STAFF_ROLES}>
      {(user) => <InvoicesList canGenerate={user.role !== "cashier"} />}
    </RoleGate>
  );
}

function InvoicesList({ canGenerate }: { canGenerate: boolean }) {
  const [month, setMonth] = useState("");
  const [status, setStatus] = useState("");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const filters = {
    period_key: month || undefined,
    status: status || undefined,
    class_id: classId ? Number(classId) : undefined,
  };
  const invoices = useQuery({
    queryKey: ["invoices", filters, page],
    queryFn: () => listInvoices(filters, page),
    placeholderData: keepPreviousData,
  });
  const years = useQuery({ queryKey: ["years"], queryFn: listYears });
  // Only accounts and admins may list classes.
  const classes = useQuery({ queryKey: ["classes"], queryFn: listClasses, enabled: canGenerate });
  const months = (years.data ?? []).flatMap((year) => monthsBetween(year.starts_on, year.ends_on));
  const filter = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setPage(1);
  };

  return (
    <>
      {canGenerate ? (
        <div>
          <Button onClick={() => setGenerating(true)}>Generate invoices</Button>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <SelectField
          id="invoice-month"
          label="Month"
          className="w-44"
          value={month}
          onChange={filter(setMonth)}
          options={[
            { value: "", label: "All months" },
            ...[...new Set(months)].map((key) => ({ value: key, label: formatMonth(key) })),
          ]}
        />
        {canGenerate ? (
          <SelectField
            id="invoice-class"
            label="Class"
            className="w-44"
            value={classId}
            onChange={filter(setClassId)}
            options={[
              { value: "", label: "All classes" },
              ...(classes.data ?? []).map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
        ) : null}
        <SelectField
          id="invoice-status"
          label="Status"
          className="w-36"
          value={status}
          onChange={filter(setStatus)}
          options={[
            { value: "", label: "All" },
            ...Object.entries(STATUS).map(([value, { label }]) => ({ value, label })),
          ]}
        />
      </div>
      <Card>
        <CardContent>
          <QueryView query={invoices} label="invoices">
            {({ data }) =>
              data.length === 0 ? (
                <p className="text-muted-foreground">No invoices match.</p>
              ) : (
                <InvoicesTable invoices={data} onView={setViewing} withStudent />
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      <Pagination meta={invoices.data?.meta} onChange={setPage} />
      {generating ? <GenerateDialog onClose={() => setGenerating(false)} /> : null}
      {viewing ? <InvoiceDialog invoice={viewing} onClose={() => setViewing(null)} /> : null}
    </>
  );
}
