import type { Metadata } from "next";

import { CollectScreen } from "@/components/collect/collect-screen";

export const metadata: Metadata = { title: "Collect" };

export default async function Page({ searchParams }: PageProps<"/collect">) {
  const { student } = await searchParams;
  const id = typeof student === "string" && /^[1-9]\d{0,8}$/.test(student) ? student : undefined;
  return (
    <div className="grid max-w-6xl gap-4">
      <h1 className="text-2xl font-semibold print:hidden">Collect</h1>
      <CollectScreen key={id ?? "search"} studentId={id ? Number(id) : undefined} />
    </div>
  );
}
