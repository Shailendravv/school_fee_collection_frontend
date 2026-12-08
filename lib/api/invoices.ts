import { request, requestPage } from "./client";
import { PAGE_SIZE, query } from "./query";
import type { components } from "./schema";

type Schemas = components["schemas"];

export type Invoice = Schemas["InvoiceRead"];
export type InvoiceDetail = Schemas["InvoiceDetail"];
export type GenerateRequest = Schemas["InvoiceGenerate"];
export type GenerateResult = Schemas["GenerateResult"];

export interface InvoiceFilters {
  student_id?: number;
  period_key?: string;
  status?: string;
  class_id?: number;
}

export const listInvoices = (filters: InvoiceFilters, page: number) =>
  requestPage<Invoice>(`/invoices${query({ ...filters, page, page_size: PAGE_SIZE })}`);
export const getInvoice = (id: number) => request<InvoiceDetail>(`/invoices/${id}`);
export const generateInvoices = (body: GenerateRequest) =>
  request<GenerateResult>("/invoices/generate", { method: "POST", body });
