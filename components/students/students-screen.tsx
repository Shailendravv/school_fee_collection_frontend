"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { Pagination } from "@/components/pagination";
import { QueryView } from "@/components/query-view";
import { SelectField } from "@/components/select-field";
import { RoleGate } from "@/components/staff/role-gate";
import { StudentDialog } from "@/components/students/student-dialog";
import { StudentsTable } from "@/components/students/students-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listClasses } from "@/lib/api/fees";
import { searchStudents } from "@/lib/api/students";
import { STAFF_ROLES } from "@/lib/navigation";

const MIN_QUERY = 2;

export function StudentsScreen() {
  return (
    <RoleGate roles={STAFF_ROLES}>
      {(user) => <StudentsList canEdit={user.role !== "cashier"} />}
    </RoleGate>
  );
}

/** The value once typing has paused. */
function useDebounced(value: string, delay: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function StudentsList({ canEdit }: { canEdit: boolean }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("active");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const typed = useDebounced(text.trim(), 150);
  const filters = {
    q: typed.length >= MIN_QUERY ? typed : undefined,
    status: status || undefined,
    class_id: classId ? Number(classId) : undefined,
  };
  const students = useQuery({
    queryKey: ["students", filters, page],
    queryFn: () => searchStudents(filters, page),
    placeholderData: keepPreviousData,
  });
  // Only accounts and admins may list classes.
  const classes = useQuery({ queryKey: ["classes"], queryFn: listClasses, enabled: canEdit });
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };

  return (
    <>
      {canEdit ? (
        <div>
          <Button onClick={() => setAdding(true)}>Add student</Button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid grow gap-2 sm:max-w-sm">
          <Label htmlFor="student-search">Search</Label>
          <Input
            id="student-search"
            type="search"
            placeholder="Name, admission number or phone"
            autoComplete="off"
            value={text}
            onChange={(event) => filter(setText)(event.target.value)}
          />
        </div>
        {canEdit ? (
          <SelectField
            id="student-class"
            label="Class"
            className="w-44"
            value={classId}
            onChange={(event) => filter(setClassId)(event.target.value)}
            options={[
              { value: "", label: "All classes" },
              ...(classes.data ?? []).map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
        ) : null}
        <SelectField
          id="student-status"
          label="Status"
          className="w-36"
          value={status}
          onChange={(event) => filter(setStatus)(event.target.value)}
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
            { value: "", label: "All" },
          ]}
        />
      </div>
      <Card>
        <CardContent aria-live="polite">
          <QueryView query={students} label="students">
            {({ data }) =>
              data.length === 0 ? (
                <p className="text-muted-foreground">No students match.</p>
              ) : (
                <StudentsTable students={data} />
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      <Pagination meta={students.data?.meta} onChange={setPage} />
      {adding ? <StudentDialog onClose={() => setAdding(false)} /> : null}
    </>
  );
}
