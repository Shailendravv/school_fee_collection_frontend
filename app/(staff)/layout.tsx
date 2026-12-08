import { StaffShell } from "@/components/staff/staff-shell";

export default function StaffLayout({ children }: LayoutProps<"/">) {
  return <StaffShell>{children}</StaffShell>;
}
