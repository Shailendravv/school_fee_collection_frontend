"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormDialog } from "@/components/form-dialog";
import { FormField } from "@/components/form-field";
import { QueryView } from "@/components/query-view";
import { SelectField } from "@/components/select-field";
import { Badge } from "@/components/ui/badge";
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
import { createHead, listHeads, updateHead, type FeeHead } from "@/lib/api/fees";
import { FREQUENCY_LABELS } from "@/lib/labels";
import { headSchema, type HeadValues } from "@/lib/schemas/fees";
import { useSave } from "@/lib/use-save";

type Open = { kind: "add" } | { kind: "edit" | "toggle"; head: FeeHead };

export function HeadsPanel() {
  const heads = useQuery({ queryKey: ["heads"], queryFn: listHeads });
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="grid gap-4">
      <div>
        <Button onClick={() => setOpen({ kind: "add" })}>Add fee head</Button>
      </div>
      <Card>
        <CardContent>
          <QueryView query={heads} label="fee heads">
            {(rows) =>
              rows.length === 0 ? (
                <p className="text-muted-foreground">No fee heads yet.</p>
              ) : (
                <HeadsTable
                  heads={rows}
                  onEdit={(head) => setOpen({ kind: "edit", head })}
                  onToggle={(head) => setOpen({ kind: "toggle", head })}
                />
              )
            }
          </QueryView>
        </CardContent>
      </Card>
      {open?.kind === "add" ? <HeadDialog onClose={close} /> : null}
      {open?.kind === "edit" ? <HeadDialog head={open.head} onClose={close} /> : null}
      {open?.kind === "toggle" ? (
        <ConfirmDialog
          title={
            open.head.is_active ? `Stop using ${open.head.name}?` : `Use ${open.head.name} again?`
          }
          description={
            open.head.is_active
              ? "Future invoices will leave it out. Existing invoices don't change."
              : "Future invoices will include it again."
          }
          confirmLabel={open.head.is_active ? "Stop using it" : "Use it again"}
          invalidates={["heads", "structures"]}
          action={() => updateHead(open.head.id, { is_active: !open.head.is_active })}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

interface HeadsTableProps {
  heads: FeeHead[];
  onEdit: (head: FeeHead) => void;
  onToggle: (head: FeeHead) => void;
}

function HeadsTable({ heads, onEdit, onToggle }: HeadsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Fee head</TableHead>
          <TableHead scope="col" className="max-sm:hidden">
            How often
          </TableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {heads.map((head) => (
          <TableRow key={head.id}>
            <TableCell className="whitespace-normal">
              <span className="font-medium">{head.name}</span>
              {head.is_active ? null : (
                <Badge variant="neutral" className="ml-2">
                  Not used
                </Badge>
              )}
              <p className="text-sm text-muted-foreground sm:hidden">
                {FREQUENCY_LABELS[head.frequency]}
              </p>
            </TableCell>
            <TableCell className="max-sm:hidden">{FREQUENCY_LABELS[head.frequency]}</TableCell>
            <TableCell className="text-right">
              <Button
                variant="ghost"
                aria-label={`Rename ${head.name}`}
                onClick={() => onEdit(head)}
              >
                Rename
              </Button>
              <Button
                variant="ghost"
                aria-label={head.is_active ? `Stop using ${head.name}` : `Use ${head.name} again`}
                onClick={() => onToggle(head)}
              >
                {head.is_active ? "Stop using" : "Use again"}
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function HeadDialog({ head, onClose }: { head?: FeeHead; onClose: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HeadValues>({
    resolver: zodResolver(headSchema),
    defaultValues: {
      name: head?.name ?? "",
      // A term head can't be made, but renaming one must still pass the form's check.
      frequency: head && head.frequency !== "term" ? head.frequency : "monthly",
    },
  });
  const save = useSave(
    (values: HeadValues) =>
      head ? updateHead(head.id, { name: values.name }) : createHead(values),
    { invalidates: ["heads", "structures"], onSaved: onClose },
  );

  return (
    <FormDialog
      title={head ? `Rename ${head.name}` : "Add fee head"}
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
      {head ? null : (
        <>
          <SelectField
            id="frequency"
            label="How often"
            options={headSchema.shape.frequency.options.map((value) => ({
              value,
              label: FREQUENCY_LABELS[value],
            }))}
            {...register("frequency")}
          />
          <p className="text-sm text-muted-foreground">
            This can&apos;t be changed later. One-time fees are not billed by monthly runs.
          </p>
        </>
      )}
    </FormDialog>
  );
}
