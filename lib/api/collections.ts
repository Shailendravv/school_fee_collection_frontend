import { request, requestPage } from "./client";
import { PAGE_SIZE, query } from "./query";
import type { components } from "./schema";

type Schemas = components["schemas"];

export type NewCollection = Schemas["CollectionCreate"];
export type CounterMode = NewCollection["payment_mode"];
export type Collection = Schemas["CollectionRead"];
export type Receipt = Schemas["ReceiptRead"];
export type ReceiptSummary = Schemas["ReceiptSummary"];

/** The same key with the same body can be sent again safely: it pays once. */
export const postCollection = (body: NewCollection, key: string) =>
  request<Collection>("/collections", {
    method: "POST",
    body,
    headers: { "Idempotency-Key": key },
  });
export const getReceipt = (receiptNo: string) =>
  request<Receipt>(`/receipts/${encodeURIComponent(receiptNo)}`);
export const listReceipts = (studentId: number, page: number) =>
  requestPage<ReceiptSummary>(
    `/students/${studentId}/receipts${query({ page, page_size: PAGE_SIZE })}`,
  );
