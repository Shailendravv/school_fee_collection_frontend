"use client";

import { MenuIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/auth/session-provider";
import { FormError } from "@/components/form-error";
import { SessionPending } from "@/components/session-pending";
import { NavLinks } from "@/components/staff/nav-links";
import { StaffQueryProvider } from "@/components/staff/staff-query-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { ROLE_LABELS, visibleNavItems, type NavItem } from "@/lib/navigation";

function MobileMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Open menu">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>EduLedger</SheetTitle>
        </SheetHeader>
        <nav aria-label="Main" className="px-3">
          <NavLinks items={items} onNavigate={() => setOpen(false)} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}

/** Signed-in layout for staff. Redirects are for convenience; the backend enforces access. */
export function StaffShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { state, signOut, retry } = useSession();
  const [signOutFailed, setSignOutFailed] = useState(false);

  useEffect(() => {
    if (state.status === "signed-out") {
      router.replace(state.chosen ? "/login" : `/login?next=${encodeURIComponent(pathname)}`);
    } else if (state.status === "signed-in" && state.user.must_change_password) {
      router.replace("/change-password");
    }
  }, [state, pathname, router]);

  if (state.status !== "signed-in" || state.user.must_change_password) {
    return (
      <main className="mx-auto w-full max-w-sm p-6">
        <SessionPending unreachable={state.status === "unreachable"} onRetry={retry} />
      </main>
    );
  }

  const { user } = state;
  const items = visibleNavItems(user.role);

  const handleSignOut = () => {
    setSignOutFailed(false);
    signOut().catch(() => setSignOutFailed(true));
  };

  return (
    <div className="flex flex-1">
      <aside className="hidden w-60 shrink-0 border-r bg-muted p-3 lg:block print:hidden">
        <p className="px-3 py-2 text-lg font-semibold">EduLedger</p>
        <nav aria-label="Main">
          <NavLinks items={items} />
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center gap-3 border-b bg-card px-4 md:px-6 print:hidden">
          <MobileMenu items={items} />
          <p className="font-semibold max-sm:sr-only lg:hidden">EduLedger</p>
          <div className="ml-auto min-w-0 text-right leading-tight">
            <p className="truncate font-medium">{user.full_name}</p>
            <p className="text-sm text-muted-foreground">{ROLE_LABELS[user.role]}</p>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            Sign out
          </Button>
        </header>
        <main className="w-full max-w-360 flex-1 p-4 md:p-6 print:p-0">
          {signOutFailed ? (
            <div className="mb-4">
              <FormError message="Couldn't sign out: you are still signed in. Try again." />
            </div>
          ) : null}
          <StaffQueryProvider key={user.id}>{children}</StaffQueryProvider>
          <Toaster />
        </main>
      </div>
    </div>
  );
}
