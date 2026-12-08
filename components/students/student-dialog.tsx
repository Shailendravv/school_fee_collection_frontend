"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Modal, ModalForm } from "@/components/form-dialog";
import { FormField } from "@/components/form-field";
import { SelectField } from "@/components/select-field";
import { ApiError } from "@/lib/api/client";
import { listClasses, type SchoolClass } from "@/lib/api/fees";
import {
  createStudent,
  updateStudent,
  type Student,
  type StudentChanges,
} from "@/lib/api/students";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/labels";
import { studentSchema, type StudentValues } from "@/lib/schemas/students";
import { useSave } from "@/lib/use-save";

interface StudentDialogProps {
  /** Absent when adding someone new. */
  student?: Student;
  onClose: () => void;
}

function toBody(values: StudentValues) {
  return {
    name: values.name,
    class_id: Number(values.class_id),
    section: values.section || null,
    parent_name: values.parent_name || null,
    parent_phone: values.parent_phone || null,
    category: values.category,
  };
}

async function saveStudent(student: Student | undefined, values: StudentValues) {
  const body = toBody(values);
  if (!student) return createStudent({ admission_no: values.admission_no, ...body });
  const changes = Object.fromEntries(
    Object.entries(body).filter(([key, value]) => student[key as keyof typeof body] !== value),
  ) as StudentChanges;
  return Object.keys(changes).length ? updateStudent(student.id, changes) : null;
}

export function StudentDialog({ student, onClose }: StudentDialogProps) {
  const classes = useQuery({ queryKey: ["classes"], queryFn: listClasses });
  return (
    <Modal title={student ? `Edit ${student.name}` : "Add student"} onClose={onClose}>
      {/* The form starts once the classes are in, so the student's class can be preselected. */}
      {classes.data ? (
        <StudentForm student={student} classes={classes.data} onClose={onClose} />
      ) : (
        <p className="text-muted-foreground">{classes.error?.message ?? "Loading classes…"}</p>
      )}
    </Modal>
  );
}

function StudentForm({
  student,
  classes,
  onClose,
}: StudentDialogProps & { classes: SchoolClass[] }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<StudentValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      admission_no: student?.admission_no ?? "",
      name: student?.name ?? "",
      class_id: student ? String(student.class_id) : "",
      section: student?.section ?? "",
      parent_name: student?.parent_name ?? "",
      parent_phone: student?.parent_phone ?? "",
      category: (student?.category as Category | undefined) ?? "general",
    },
  });
  const save = useSave(
    async (values: StudentValues) => {
      try {
        return await saveStudent(student, values);
      } catch (error) {
        if (error instanceof ApiError && error.code === "ADMISSION_NO_TAKEN") {
          setError("admission_no", { message: error.message }, { shouldFocus: true });
        }
        throw error;
      }
    },
    {
      invalidates: ["students"],
      onSaved: (result) => {
        if (result) toast.success("Student saved");
        onClose();
      },
    },
  );
  const taken = save.error instanceof ApiError && save.error.code === "ADMISSION_NO_TAKEN";

  return (
    <ModalForm
      pending={save.isPending}
      error={taken ? undefined : save.error?.message}
      onSubmit={handleSubmit((values) => save.mutate(values))}
    >
      {student ? null : (
        <FormField
          id="admission_no"
          label="Admission number"
          autoComplete="off"
          error={errors.admission_no?.message}
          {...register("admission_no")}
        />
      )}
      <FormField
        id="name"
        label="Student name"
        autoComplete="off"
        error={errors.name?.message}
        {...register("name")}
      />
      <div className="grid gap-2">
        <SelectField
          id="class_id"
          label="Class"
          aria-invalid={errors.class_id ? true : undefined}
          aria-describedby={errors.class_id ? "class_id-error" : undefined}
          options={[
            { value: "", label: "Choose a class" },
            ...classes.map((item) => ({ value: item.id, label: item.name })),
          ]}
          {...register("class_id")}
        />
        {errors.class_id ? (
          <p id="class_id-error" className="text-sm text-destructive">
            {errors.class_id.message}
          </p>
        ) : null}
      </div>
      <FormField
        id="section"
        label="Section"
        autoComplete="off"
        error={errors.section?.message}
        {...register("section")}
      />
      <SelectField
        id="category"
        label="Category"
        options={CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }))}
        {...register("category")}
      />
      <FormField
        id="parent_name"
        label="Parent or guardian"
        autoComplete="off"
        error={errors.parent_name?.message}
        {...register("parent_name")}
      />
      <FormField
        id="parent_phone"
        label="Parent phone"
        type="tel"
        autoComplete="off"
        error={errors.parent_phone?.message}
        {...register("parent_phone")}
      />
    </ModalForm>
  );
}
