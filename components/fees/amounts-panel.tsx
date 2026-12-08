"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AmountDialog, type AmountTarget } from "@/components/fees/amount-dialog";
import { AmountsGrid, latestAmounts } from "@/components/fees/amounts-grid";
import { QueryView } from "@/components/query-view";
import { SelectField } from "@/components/select-field";
import { Card, CardContent } from "@/components/ui/card";
import {
  listClasses,
  listHeads,
  listStructures,
  listYears,
  type AcademicYear,
} from "@/lib/api/fees";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/labels";

export function AmountsPanel() {
  const years = useQuery({ queryKey: ["years"], queryFn: listYears });
  return (
    <QueryView query={years} label="academic years">
      {(rows) =>
        rows.length === 0 ? (
          <p className="text-muted-foreground">Add an academic year first.</p>
        ) : (
          <Amounts years={rows} />
        )
      }
    </QueryView>
  );
}

function Amounts({ years }: { years: AcademicYear[] }) {
  const [yearId, setYearId] = useState(
    () => (years.find((year) => year.is_current) ?? years[0]).id,
  );
  const [category, setCategory] = useState<Category>("general");
  const [target, setTarget] = useState<AmountTarget | null>(null);
  const grid = useQuery({
    queryKey: ["structures", yearId],
    queryFn: async () => {
      const [classes, heads, structures] = await Promise.all([
        listClasses(),
        listHeads(),
        listStructures(yearId),
      ]);
      return { classes, heads: heads.filter((head) => head.is_active), structures };
    },
    // Classes and fee heads may have changed on another tab.
    staleTime: 0,
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <SelectField
          id="amount-year"
          label="Academic year"
          className="w-44"
          value={yearId}
          onChange={(event) => setYearId(Number(event.target.value))}
          options={years.map((year) => ({ value: year.id, label: year.label }))}
        />
        <SelectField
          id="amount-category"
          label="Category"
          className="w-44"
          value={category}
          onChange={(event) => setCategory(event.target.value as Category)}
          options={CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }))}
        />
      </div>
      <Card>
        <CardContent>
          <QueryView query={grid} label="fee amounts">
            {({ classes, heads, structures }) =>
              classes.length === 0 || heads.length === 0 ? (
                <p className="text-muted-foreground">Add classes and fee heads first.</p>
              ) : (
                <AmountsGrid
                  classes={classes}
                  heads={heads}
                  structures={latestAmounts(structures, category)}
                  onPick={(schoolClass, head, structure) =>
                    setTarget({ yearId, category, schoolClass, head, structure })
                  }
                />
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      {target ? <AmountDialog target={target} onClose={() => setTarget(null)} /> : null}
    </div>
  );
}
