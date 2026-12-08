import type { Metadata } from "next";

import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <div className="grid max-w-3xl gap-4">
      <h1 className="text-2xl font-semibold">Home</h1>
      <Card>
        <CardContent className="grid gap-1">
          <h2 className="text-lg font-semibold">You are signed in</h2>
          <p className="text-muted-foreground">
            Fee collection, expenses and reports are not built yet. They will appear in the menu as
            each one is ready.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
