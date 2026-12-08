"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { QueryView } from "@/components/query-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDues, type Dues } from "@/lib/api/students";
import { formatDate, formatMoney, formatMonth } from "@/lib/format";

export function StudentDues({ id }: { id: number }) {
  const dues = useQuery({ queryKey: ["students", id, "dues"], queryFn: () => getDues(id) });
  return (
    <section aria-labelledby="student-dues" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="student-dues" className="text-lg font-semibold">
          Dues
        </h2>
        {dues.data?.lines.length ? (
          <Button asChild>
            <Link href={`/collect?student=${id}`}>Collect payment</Link>
          </Button>
        ) : null}
      </div>
      <Card>
        <CardContent>
          <QueryView query={dues} label="dues">
            {(data) => <DueList dues={data} />}
          </QueryView>
        </CardContent>
      </Card>
    </section>
  );
}

function DueList({ dues }: { dues: Dues }) {
  if (dues.lines.length === 0) return <p className="text-muted-foreground">Nothing is owed.</p>;
  return (
    <>
      <p className="text-sm text-muted-foreground">Total outstanding</p>
      <p className="text-2xl font-semibold tabular-nums">{formatMoney(dues.total_outstanding)}</p>
      <ul className="mt-3 divide-y border-t">
        {dues.lines.map((line) => (
          <li key={line.invoice_line_id} className="flex items-start justify-between gap-3 py-3">
            <div>
              <p>{`${line.description}, ${formatMonth(line.period_key)}`}</p>
              {line.overdue_days > 0 ? (
                <Badge variant="destructive">
                  {`Overdue ${line.overdue_days} ${line.overdue_days === 1 ? "day" : "days"}`}
                </Badge>
              ) : (
                <p className="text-sm text-muted-foreground">{`Due ${formatDate(line.due_date)}`}</p>
              )}
            </div>
            <p className="tabular-nums">{formatMoney(line.outstanding)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
