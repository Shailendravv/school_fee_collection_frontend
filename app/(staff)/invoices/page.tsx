import type { Metadata } from "next";

import { InvoicesScreen } from "@/components/invoices/invoices-screen";

export const metadata: Metadata = { title: "Invoices" };

export default function Page() {
  return (
    <div className="grid max-w-5xl gap-4">
      <h1 className="text-2xl font-semibold">Invoices</h1>
      <InvoicesScreen />
    </div>
  );
}
