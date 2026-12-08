import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReceiptView } from "@/components/collect/receipt-view";

export const metadata: Metadata = { title: "Receipt" };

export default async function Page({ params }: PageProps<"/receipts/[receiptNo]">) {
  const { receiptNo } = await params;
  if (!/^[A-Z]{1,10}-\d{4}-\d{4,9}$/.test(receiptNo)) notFound();
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold print:hidden">Receipt</h1>
      <ReceiptView receiptNo={receiptNo} duplicate />
    </div>
  );
}
