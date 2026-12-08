import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FeeHead, FeeStructure, SchoolClass } from "@/lib/api/fees";
import { formatMoney } from "@/lib/format";
import type { Category } from "@/lib/labels";

const cellKey = (classId: number, headId: number) => `${classId}:${headId}`;

/** The list holds every version; the highest one is in force. */
export function latestAmounts(
  structures: FeeStructure[],
  category: Category,
): Map<string, FeeStructure> {
  const cells = new Map<string, FeeStructure>();
  for (const structure of structures) {
    if (structure.category !== category) continue;
    const key = cellKey(structure.class_id, structure.fee_head_id);
    const seen = cells.get(key);
    if (!seen || structure.version > seen.version) cells.set(key, structure);
  }
  return cells;
}

interface AmountsGridProps {
  classes: SchoolClass[];
  heads: FeeHead[];
  structures: Map<string, FeeStructure>;
  onPick: (schoolClass: SchoolClass, head: FeeHead, structure?: FeeStructure) => void;
}

export function AmountsGrid({ classes, heads, structures, onPick }: AmountsGridProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col" className="sticky left-0 bg-card">
            Class
          </TableHead>
          {heads.map((head) => (
            <TableHead key={head.id} scope="col" className="text-right">
              {head.name}
              {head.frequency === "one_time" ? (
                <span className="block text-sm font-normal">not billed monthly</span>
              ) : null}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {classes.map((schoolClass) => (
          <TableRow key={schoolClass.id}>
            <TableHead scope="row" className="sticky left-0 bg-card">
              {schoolClass.name}
            </TableHead>
            {heads.map((head) => {
              const structure = structures.get(cellKey(schoolClass.id, head.id));
              const amount = structure ? formatMoney(structure.amount) : null;
              return (
                <TableCell key={head.id} className="text-right">
                  <Button
                    variant="ghost"
                    className={amount ? "tabular-nums" : "text-muted-foreground"}
                    aria-label={`${head.name} for ${schoolClass.name}: ${amount ?? "not set"}`}
                    onClick={() => onPick(schoolClass, head, structure)}
                  >
                    {amount ?? "Add"}
                  </Button>
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
