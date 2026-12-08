import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Student } from "@/lib/api/students";
import { categoryLabel } from "@/lib/labels";

interface StudentStripProps {
  student: Student;
  /** Absent while a payment is in progress. */
  onChange?: () => void;
}

export function StudentStrip({ student, onChange }: StudentStripProps) {
  const klass = student.section ? `${student.class}-${student.section}` : student.class;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 className="text-lg font-semibold">{student.name}</h2>
        <span className="font-mono text-sm">{student.admission_no}</span>
        <span>{klass}</span>
        <span>{categoryLabel(student.category)}</span>
        <span className="tabular-nums">{student.parent_phone ?? "No phone recorded"}</span>
        {student.status === "inactive" ? <Badge variant="neutral">Inactive</Badge> : null}
        {onChange ? (
          <Button type="button" variant="outline" className="ml-auto" onClick={onChange}>
            Change student
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
