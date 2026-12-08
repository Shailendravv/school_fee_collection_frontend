import type { Metadata } from "next";

import { StudentsScreen } from "@/components/students/students-screen";

export const metadata: Metadata = { title: "Students" };

export default function Page() {
  return (
    <div className="grid max-w-5xl gap-4">
      <h1 className="text-2xl font-semibold">Students</h1>
      <StudentsScreen />
    </div>
  );
}
