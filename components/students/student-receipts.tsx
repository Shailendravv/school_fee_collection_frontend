"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { Pagination } from "@/components/pagination";
import { QueryView } from "@/components/query-view";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listReceipts } from "@/lib/api/collections";
import { formatDateTime, formatMoney } from "@/lib/format";
import { MODE_LABELS } from "@/lib/labels";

export function StudentReceipts({ id }: { id: number }) {
  const [page, setPage] = useState(1);
  const receipts = useQuery({
    queryKey: ["students", id, "receipts", page],
    queryFn: () => listReceipts(id, page),
    placeholderData: keepPreviousData,
  });
  return (
    <section aria-labelledby="student-receipts" className="grid gap-3">
      <h2 id="student-receipts" className="text-lg font-semibold">
        Receipts
      </h2>
      <Card>
        <CardContent>
          <QueryView query={receipts} label="receipts">
            {({ data }) =>
              data.length === 0 ? (
                <p className="text-muted-foreground">No payments yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Receipt</TableHead>
                      <TableHead scope="col" className="max-md:hidden">
                        Paid by
                      </TableHead>
                      <TableHead scope="col" className="text-right">
                        Amount
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.map((receipt) => (
                      <TableRow key={receipt.receipt_no}>
                        <TableCell className="whitespace-normal">
                          <Link
                            href={`/receipts/${receipt.receipt_no}`}
                            className="inline-flex min-h-9 items-center font-mono text-primary underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
                          >
                            {receipt.receipt_no}
                          </Link>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(receipt.issued_at)}
                          </p>
                        </TableCell>
                        <TableCell className="max-md:hidden">
                          {MODE_LABELS[receipt.payment_mode]}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatMoney(receipt.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      <Pagination meta={receipts.data?.meta} onChange={setPage} />
    </section>
  );
}
