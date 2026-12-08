import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StudentRow } from "@/lib/api/students";
import { categoryLabel } from "@/lib/labels";

const classOf = (student: StudentRow) =>
  student.section ? `${student.class}-${student.section}` : student.class;

export function StudentsTable({ students }: { students: StudentRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Student</TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Class
          </TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Category
          </TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Parent phone
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => (
          <TableRow key={student.id}>
            <TableCell className="whitespace-normal">
              <Link
                href={`/students/${student.id}`}
                className="inline-flex min-h-9 items-center font-medium text-primary underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
              >
                {student.name}
              </Link>
              {student.status === "inactive" ? (
                <Badge variant="neutral" className="ml-2">
                  Inactive
                </Badge>
              ) : null}
              <p className="font-mono text-sm text-muted-foreground">{student.admission_no}</p>
              <p className="text-sm text-muted-foreground md:hidden">
                {`${classOf(student)}, ${categoryLabel(student.category)}`}
              </p>
            </TableCell>
            <TableCell className="max-md:hidden">{classOf(student)}</TableCell>
            <TableCell className="max-md:hidden">{categoryLabel(student.category)}</TableCell>
            <TableCell className="tabular-nums max-md:hidden">
              {student.parent_phone_masked ?? "Not recorded"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
