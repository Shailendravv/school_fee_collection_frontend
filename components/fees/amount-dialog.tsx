"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/components/form-dialog";
import { FormField } from "@/components/form-field";
import {
  createStructure,
  updateStructure,
  type FeeHead,
  type FeeStructure,
  type SchoolClass,
} from "@/lib/api/fees";
import { toMoney } from "@/lib/format";
import { CATEGORY_LABELS, type Category } from "@/lib/labels";
import { amountSchema, type AmountValues } from "@/lib/schemas/fees";
import { useSave } from "@/lib/use-save";

export interface AmountTarget {
  yearId: number;
  category: Category;
  schoolClass: SchoolClass;
  head: FeeHead;
  /** Absent when no amount has been set yet. */
  structure?: FeeStructure;
}

interface AmountDialogProps {
  target: AmountTarget;
  onClose: () => void;
}

async function saveAmount(target: AmountTarget, values: AmountValues) {
  // The schema has already checked that this is an amount.
  const amount = toMoney(values.amount) ?? values.amount;
  const due_day = Number(values.due_day);
  const { structure } = target;
  if (!structure) {
    return createStructure({
      academic_year_id: target.yearId,
      class_id: target.schoolClass.id,
      category: target.category,
      fee_head_id: target.head.id,
      amount,
      due_day,
    });
  }
  const changes = {
    ...(amount === structure.amount ? {} : { amount }),
    ...(due_day === structure.due_day ? {} : { due_day }),
  };
  return Object.keys(changes).length ? updateStructure(structure.id, changes) : null;
}

export function AmountDialog({ target, onClose }: AmountDialogProps) {
  const { structure, head, schoolClass, category } = target;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AmountValues>({
    resolver: zodResolver(amountSchema),
    defaultValues: {
      amount: structure?.amount ?? "",
      due_day: structure ? String(structure.due_day) : "",
    },
  });
  const save = useSave((values: AmountValues) => saveAmount(target, values), {
    invalidates: ["structures"],
    onSaved: (result) => {
      if (result && structure && result.version > structure.version) {
        toast.success(
          `Saved as version ${result.version}. Invoices already issued keep the old amount.`,
        );
      } else if (result) {
        toast.success("Amount saved");
      }
      onClose();
    },
  });

  return (
    <FormDialog
      title={`${head.name} for ${schoolClass.name}`}
      description={`${CATEGORY_LABELS[category]} category. Enter 0 to stop billing it.`}
      onClose={onClose}
      pending={save.isPending}
      error={save.error?.message}
      onSubmit={handleSubmit((values) => save.mutate(values))}
    >
      <FormField
        id="amount"
        label="Amount (₹)"
        inputMode="decimal"
        autoComplete="off"
        className="text-right tabular-nums"
        error={errors.amount?.message}
        {...register("amount")}
      />
      <FormField
        id="due_day"
        label="Due day of the month"
        inputMode="numeric"
        autoComplete="off"
        error={errors.due_day?.message}
        {...register("due_day")}
      />
    </FormDialog>
  );
}
