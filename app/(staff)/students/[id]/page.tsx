import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudentProfile } from "@/components/students/student-profile";

export const metadata: Metadata = { title: "Student" };

export default async function Page({ params }: PageProps<"/students/[id]">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  return (
    <div className="grid max-w-5xl gap-4">
      <StudentProfile id={Number(id)} />
    </div>
  );
}
