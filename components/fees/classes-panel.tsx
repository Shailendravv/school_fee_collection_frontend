"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormDialog } from "@/components/form-dialog";
import { FormField } from "@/components/form-field";
import { QueryView } from "@/components/query-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClass, listClasses, updateClass, type SchoolClass } from "@/lib/api/fees";
import { classSchema, type ClassValues } from "@/lib/schemas/fees";
import { useSave } from "@/lib/use-save";

export function ClassesPanel() {
  const classes = useQuery({ queryKey: ["classes"], queryFn: listClasses });
  const [open, setOpen] = useState<{ schoolClass?: SchoolClass } | null>(null);

  return (
    <div className="grid gap-4">
      <div>
        <Button onClick={() => setOpen({})}>Add class</Button>
      </div>
      <Card>
        <CardContent>
          <QueryView query={classes} label="classes">
            {(rows) =>
              rows.length === 0 ? (
                <p className="text-muted-foreground">No classes yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Class</TableHead>
                      <TableHead scope="col">Order</TableHead>
                      <TableHead scope="col">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((schoolClass) => (
                      <TableRow key={schoolClass.id}>
                        <TableCell className="font-medium">{schoolClass.name}</TableCell>
                        <TableCell>{schoolClass.sort}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            aria-label={`Edit ${schoolClass.name}`}
                            onClick={() => setOpen({ schoolClass })}
                          >
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      {open ? <ClassDialog schoolClass={open.schoolClass} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

interface ClassDialogProps {
  schoolClass?: SchoolClass;
  onClose: () => void;
}

function ClassDialog({ schoolClass, onClose }: ClassDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClassValues>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      name: schoolClass?.name ?? "",
      sort: schoolClass ? String(schoolClass.sort) : "",
    },
  });
  const save = useSave(
    (values: ClassValues) => {
      const body = { name: values.name, sort: Number(values.sort) };
      return schoolClass ? updateClass(schoolClass.id, body) : createClass(body);
    },
    { invalidates: ["classes"], onSaved: onClose },
  );

  return (
    <FormDialog
      title={schoolClass ? `Edit ${schoolClass.name}` : "Add class"}
      onClose={onClose}
      pending={save.isPending}
      error={save.error?.message}
      onSubmit={handleSubmit((values) => save.mutate(values))}
    >
      <FormField
        id="name"
        label="Name"
        autoComplete="off"
        error={errors.name?.message}
        {...register("name")}
      />
      <FormField
        id="sort"
        label="Order"
        hint="Lower numbers are listed first."
        inputMode="numeric"
        autoComplete="off"
        error={errors.sort?.message}
        {...register("sort")}
      />
    </FormDialog>
  );
}
