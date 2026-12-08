"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Card, CardContent } from "@/components/ui/card";
import { searchStudents } from "@/lib/api/students";
import { useDebounced } from "@/lib/use-debounced";
import { useShortcut } from "@/lib/use-shortcut";

const MIN_QUERY = 2;

export function StudentSearch({ onPick }: { onPick: (id: number) => void }) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useShortcut("/", () => input.current?.focus());
  const typed = useDebounced(text.trim(), 150);
  const ready = typed.length >= MIN_QUERY;
  const matches = useQuery({
    queryKey: ["students", { q: typed }, 1],
    queryFn: () => searchStudents({ q: typed }, 1),
    enabled: ready,
  });
  const students = ready ? (matches.data?.data ?? []) : [];
  const message = !ready
    ? "Type a name, admission number or phone."
    : matches.isError
      ? matches.error.message
      : matches.isPending
        ? "Searching…"
        : "No students match.";

  return (
    <Card>
      <CardContent>
        {/* The server does the matching; filtering here would hide phone and typo matches. */}
        <Command shouldFilter={false} label="Find a student">
          <CommandInput
            ref={input}
            autoFocus
            placeholder="Find a student (press / to come back here)"
            value={text}
            onValueChange={setText}
          />
          <CommandList aria-live="polite">
            <CommandEmpty>{message}</CommandEmpty>
            {students.map((student) => (
              <CommandItem
                key={student.id}
                value={String(student.id)}
                onSelect={() => onPick(student.id)}
              >
                <span className="font-medium">{student.name}</span>
                <span className="font-mono text-sm text-muted-foreground">
                  {student.admission_no}
                </span>
                <span className="text-sm text-muted-foreground">
                  {student.section ? `${student.class}-${student.section}` : student.class}
                  {student.parent_phone_masked ? `, ${student.parent_phone_masked}` : ""}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CardContent>
    </Card>
  );
}
