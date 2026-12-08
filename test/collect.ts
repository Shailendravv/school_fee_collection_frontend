import { HttpResponse } from "msw";
import { http } from "msw/http";

import { api, server } from "./server";
import { serves } from "./staff";

export const student = {
  id: 5,
  admission_no: "SAMPLE-0005",
  name: "Sample Student 005",
  class_id: 11,
  class: "Sample Class 1",
  section: "A",
  parent_name: "Sample Parent",
  parent_phone: "+919800000005",
  category: "general",
  status: "active",
};

const line = {
  invoice_id: 9,
  fee_head: "Sample Tuition",
  amount: "1200.00",
  line_type: "fee",
};

export const dues = {
  student_id: 5,
  total_outstanding: "1700.50",
  lines: [
    {
      ...line,
      invoice_line_id: 1,
      description: "Sample Tuition",
      period_key: "2026-04",
      due_date: "2026-04-10",
      outstanding: "1200.00",
      overdue_days: 242,
    },
    {
      ...line,
      invoice_line_id: 2,
      description: "Sample Exam",
      period_key: "2026-12",
      due_date: "2026-12-10",
      outstanding: "500.50",
      overdue_days: 0,
    },
  ],
};

export const receipt = {
  receipt_no: "REC-2026-0042",
  issued_at: "2026-12-08T05:00:00Z",
  school_name: null,
  student_id: 5,
  student_name: "Sample Student 005",
  admission_no: "SAMPLE-0005",
  class: "Sample Class 1",
  section: "A",
  payment_mode: "cash",
  reference: null,
  cheque: null,
  collected_by: "Sample Cashier",
  lines: [{ description: "Sample Tuition", period_key: "2026-04", amount: "1200.00" }],
  total: "1200.00",
};

/** One student who can be found, owes money and has a receipt to show. */
export function counterBackend() {
  serves("/students", [{ ...student, parent_phone_masked: "98xxxxxx05" }]);
  server.use(
    http.get(api("/students/5"), () => HttpResponse.json({ data: student })),
    http.get(api("/students/5/dues"), () => HttpResponse.json({ data: dues })),
    http.get(api("/receipts/:number"), () => HttpResponse.json({ data: receipt })),
  );
}
