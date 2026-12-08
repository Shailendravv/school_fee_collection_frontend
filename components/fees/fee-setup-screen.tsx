"use client";

import { AmountsPanel } from "@/components/fees/amounts-panel";
import { ClassesPanel } from "@/components/fees/classes-panel";
import { HeadsPanel } from "@/components/fees/heads-panel";
import { YearsPanel } from "@/components/fees/years-panel";
import { RoleGate } from "@/components/staff/role-gate";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = [
  { value: "years", label: "Academic years" },
  { value: "classes", label: "Classes" },
  { value: "heads", label: "Fee heads" },
  { value: "amounts", label: "Fee amounts" },
];

export function FeeSetupScreen() {
  return (
    <RoleGate roles={["accountant", "admin"]}>
      {(user) => (
        <Tabs defaultValue="years" className="gap-4">
          <TabsList className="h-auto! flex-wrap justify-start">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="h-9! flex-none">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="years">
            <YearsPanel isAdmin={user.role === "admin"} />
          </TabsContent>
          <TabsContent value="classes">
            <ClassesPanel />
          </TabsContent>
          <TabsContent value="heads">
            <HeadsPanel />
          </TabsContent>
          <TabsContent value="amounts">
            <AmountsPanel />
          </TabsContent>
        </Tabs>
      )}
    </RoleGate>
  );
}
