import { request, requestPage } from "./client";
import type { components } from "./schema";

export type StaffUser = components["schemas"]["StaffRead"];
export type StaffWithPassword = components["schemas"]["StaffWithPassword"];
export type NewStaff = components["schemas"]["UserCreate"];
export type StaffChanges = Partial<components["schemas"]["UserUpdate"]>;

export const PAGE_SIZE = 20;

export const listUsers = (page: number) =>
  requestPage<StaffUser>(`/users?page=${page}&page_size=${PAGE_SIZE}`);

export const createUser = (body: NewStaff) =>
  request<StaffWithPassword>("/users", { method: "POST", body });

export const updateUser = (id: number, body: StaffChanges) =>
  request<StaffWithPassword>(`/users/${id}`, { method: "PATCH", body });
