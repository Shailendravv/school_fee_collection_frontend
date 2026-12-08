import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { pageBody, records, renderStaff, serves, signedInAs } from "@/test/staff";

import { StudentsScreen } from "./students-screen";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const row = {
  id: 5,
  admission_no: "SAMPLE-0005",
  name: "Sample Student 005",
  class: "Sample Class 1",
  section: "A",
  category: "staff_ward",
  status: "active",
  parent_phone_masked: "98xxxxxx05",
};

/** Records the query string of every search. */
function searches() {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get(api("/students"), ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return pageBody([row]);
    }),
  );
  return asked;
}

async function pickClass(user: ReturnType<typeof userEvent.setup>) {
  const dialog = screen.getByRole("dialog");
  await within(dialog).findByRole("option", { name: "Sample Class 1" });
  await user.selectOptions(within(dialog).getByLabelText("Class"), "11");
}

describe("StudentsScreen", () => {
  beforeEach(() => {
    location.pathname = "/students";
  });

  it("shows a cashier active students, without adding or a class filter", async () => {
    signedInAs("cashier");
    const asked = searches();
    renderStaff(<StudentsScreen />);

    const link = await screen.findByRole("link", { name: "Sample Student 005" });
    expect(link).toHaveAttribute("href", "/students/5");
    expect(link.closest("tr")).toHaveTextContent("SAMPLE-0005");
    expect(link.closest("tr")).toHaveTextContent("Sample Class 1-A");
    expect(link.closest("tr")).toHaveTextContent("98xxxxxx05");
    expect(link.closest("tr")).toHaveTextContent("Staff ward");
    expect(screen.queryByRole("button", { name: "Add student" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Class")).not.toBeInTheDocument();
    expect(asked[0].get("status")).toBe("active");
  });

  it("searches only once two characters are typed", async () => {
    signedInAs("cashier");
    const asked = searches();
    renderStaff(<StudentsScreen />);
    await screen.findByRole("link", { name: "Sample Student 005" });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Search"), "s");
    await user.type(screen.getByLabelText("Search"), "a");

    await waitFor(() => expect(asked.at(-1)?.get("q")).toBe("sa"));
    expect(asked.map((params) => params.get("q"))).not.toContain("s");
  });

  it("adds a student, leaving blank details out", async () => {
    signedInAs("accountant");
    searches();
    serves("/classes", [{ id: 11, name: "Sample Class 1", sort: 1 }]);
    const sent = records("post", "/students", { id: 6 }, 201);
    renderStaff(<StudentsScreen />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add student" }));
    await user.type(screen.getByLabelText("Admission number"), "SAMPLE-0006");
    await user.type(screen.getByLabelText("Student name"), "Sample Student 006");
    await pickClass(user);
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([
        {
          admission_no: "SAMPLE-0006",
          name: "Sample Student 006",
          class_id: 11,
          section: null,
          parent_name: null,
          parent_phone: null,
          category: "general",
        },
      ]),
    );
  });

  it("puts a taken admission number next to its field", async () => {
    signedInAs("accountant");
    searches();
    serves("/classes", [{ id: 11, name: "Sample Class 1", sort: 1 }]);
    server.use(
      http.post(api("/students"), () =>
        failure(409, "ADMISSION_NO_TAKEN", "Another student already has this admission number."),
      ),
    );
    renderStaff(<StudentsScreen />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add student" }));
    await user.type(screen.getByLabelText("Admission number"), "SAMPLE-0005");
    await user.type(screen.getByLabelText("Student name"), "Sample Student 006");
    await pickClass(user);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/already has this admission number/)).toBeInTheDocument();
    expect(screen.getByLabelText("Admission number")).toHaveAttribute("aria-invalid", "true");
  });

  it("says when nobody matches", async () => {
    signedInAs("cashier");
    serves("/students", []);
    renderStaff(<StudentsScreen />);

    expect(await screen.findByText("No students match.")).toBeInTheDocument();
  });
});
