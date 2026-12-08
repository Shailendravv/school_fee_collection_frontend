"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { InvoiceDialog } from "@/components/invoices/invoice-dialog";
import { InvoicesTable } from "@/components/invoices/invoices-table";
import { Pagination } from "@/components/pagination";
import { QueryView } from "@/components/query-view";
import { RoleGate } from "@/components/staff/role-gate";
import { StudentDialog } from "@/components/students/student-dialog";
import { StudentDues } from "@/components/students/student-dues";
import { StudentReceipts } from "@/components/students/student-receipts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listInvoices, type Invoice } from "@/lib/api/invoices";
import { getStudent, updateStudent, type Student } from "@/lib/api/students";
import { categoryLabel } from "@/lib/labels";
import { STAFF_ROLES } from "@/lib/navigation";

export function StudentProfile({ id }: { id: number }) {
  return (
    <RoleGate roles={STAFF_ROLES}>
      {(user) => <Profile id={id} canEdit={user.role !== "cashier"} />}
    </RoleGate>
  );
}

function Profile({ id, canEdit }: { id: number; canEdit: boolean }) {
  const student = useQuery({ queryKey: ["students", id], queryFn: () => getStudent(id) });
  return (
    <>
      <p>
        <Link
          href="/students"
          className="inline-flex min-h-9 items-center text-primary underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
        >
          Back to students
        </Link>
      </p>
      <QueryView query={student} label="student">
        {(data) => (
          <>
            <Details student={data} canEdit={canEdit} />
            <StudentDues id={id} />
            <StudentReceipts id={id} />
            <StudentInvoices id={id} />
          </>
        )}
      </QueryView>
    </>
  );
}

function Details({ student, canEdit }: { student: Student; canEdit: boolean }) {
  const [open, setOpen] = useState<"edit" | "status" | null>(null);
  const close = () => setOpen(null);
  const active = student.status === "active";
  const facts = [
    ["Admission number", student.admission_no],
    ["Class", student.section ? `${student.class}-${student.section}` : student.class],
    ["Category", categoryLabel(student.category)],
    ["Parent or guardian", student.parent_name ?? "Not recorded"],
    ["Parent phone", student.parent_phone ?? "Not recorded"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{student.name}</h1>
        <Badge variant={active ? "success" : "neutral"}>{active ? "Active" : "Inactive"}</Badge>
        {canEdit ? (
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={() => setOpen("edit")}>
              Edit
            </Button>
            <Button variant="outline" onClick={() => setOpen("status")}>
              {active ? "Deactivate" : "Reactivate"}
            </Button>
          </div>
        ) : null}
      </div>
      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      {open === "edit" ? <StudentDialog student={student} onClose={close} /> : null}
      {open === "status" ? (
        <ConfirmDialog
          title={active ? `Deactivate ${student.name}?` : `Reactivate ${student.name}?`}
          description={
            active
              ? "No new invoices will be made for them. Existing invoices and dues stay."
              : "Future invoice runs will include them again."
          }
          confirmLabel={active ? "Deactivate student" : "Reactivate student"}
          destructive={active}
          invalidates={["students"]}
          action={() => updateStudent(student.id, { status: active ? "inactive" : "active" })}
          onClose={close}
        />
      ) : null}
    </>
  );
}

function StudentInvoices({ id }: { id: number }) {
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const invoices = useQuery({
    queryKey: ["invoices", { student_id: id }, page],
    queryFn: () => listInvoices({ student_id: id }, page),
    placeholderData: keepPreviousData,
  });
  return (
    <section aria-labelledby="student-invoices" className="grid gap-3">
      <h2 id="student-invoices" className="text-lg font-semibold">
        Invoices
      </h2>
      <Card>
        <CardContent>
          <QueryView query={invoices} label="invoices">
            {({ data }) =>
              data.length === 0 ? (
                <p className="text-muted-foreground">No invoices yet.</p>
              ) : (
                <InvoicesTable invoices={data} onView={setViewing} />
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      <Pagination meta={invoices.data?.meta} onChange={setPage} />
      {viewing ? <InvoiceDialog invoice={viewing} onClose={() => setViewing(null)} /> : null}
    </section>
  );
}
