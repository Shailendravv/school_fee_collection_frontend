import type { Metadata } from "next";

import { FeeSetupScreen } from "@/components/fees/fee-setup-screen";

export const metadata: Metadata = { title: "Fee setup" };

export default function Page() {
  return (
    <div className="grid max-w-6xl gap-4">
      <h1 className="text-2xl font-semibold">Fee setup</h1>
      <FeeSetupScreen />
    </div>
  );
}
