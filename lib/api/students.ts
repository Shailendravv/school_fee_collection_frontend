import { request, requestPage } from "./client";
import { PAGE_SIZE, query } from "./query";
import type { components } from "./schema";

type Schemas = components["schemas"];

export type StudentRow = Schemas["StudentListItem"];
export type Student = Schemas["StudentRead"];
export type NewStudent = Schemas["StudentCreate"];
export type StudentChanges = Partial<Schemas["StudentUpdate"]>;
export type Dues = Schemas["DuesRead"];

export interface StudentFilters {
  q?: string;
  class_id?: number;
  status?: string;
}

export const searchStudents = (filters: StudentFilters, page: number) =>
  requestPage<StudentRow>(`/students${query({ ...filters, page, page_size: PAGE_SIZE })}`);
export const getStudent = (id: number) => request<Student>(`/students/${id}`);
export const createStudent = (body: NewStudent) =>
  request<Student>("/students", { method: "POST", body });
export const updateStudent = (id: number, body: StudentChanges) =>
  request<Student>(`/students/${id}`, { method: "PATCH", body });
export const getDues = (id: number) => request<Dues>(`/students/${id}/dues`);
