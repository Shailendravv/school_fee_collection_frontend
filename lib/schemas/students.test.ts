import { describe, expect, it } from "vitest";

import { studentSchema } from "./students";

const phone = (value: string) => studentSchema.shape.parent_phone.safeParse(value).success;

describe("parent phone", () => {
  it.each(["98765 43210", "+919876543210", "09876543210", "+971-50-123-4567", ""])(
    "accepts %j",
    (value) => {
      expect(phone(value)).toBe(true);
    },
  );

  it.each(["12345", "abc", "98765432101234567"])("rejects %j", (value) => {
    expect(phone(value)).toBe(false);
  });
});
