import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export interface Option {
  value: string | number;
  label: string;
}

interface SelectFieldProps extends Omit<React.ComponentProps<typeof NativeSelect>, "id"> {
  id: string;
  label: string;
  options: Option[];
}

export function SelectField({ id, label, options, className, ...props }: SelectFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect id={id} className={className ?? "w-full"} {...props}>
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
