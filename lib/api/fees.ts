import { request } from "./client";
import { requestAll } from "./query";
import type { components } from "./schema";

type Schemas = components["schemas"];

export type AcademicYear = Schemas["AcademicYearRead"];
export type SchoolClass = Schemas["ClassRead"];
export type FeeHead = Schemas["FeeHeadRead"];
export type FeeStructure = Schemas["FeeStructureRead"];

export const listYears = () => requestAll<AcademicYear>("/academic-years");
export const createYear = (body: Schemas["AcademicYearCreate"]) =>
  request<AcademicYear>("/academic-years", { method: "POST", body });
export const updateYear = (id: number, body: Partial<Schemas["AcademicYearUpdate"]>) =>
  request<AcademicYear>(`/academic-years/${id}`, { method: "PATCH", body });

export const listClasses = () => requestAll<SchoolClass>("/classes");
export const createClass = (body: Schemas["ClassCreate"]) =>
  request<SchoolClass>("/classes", { method: "POST", body });
export const updateClass = (id: number, body: Partial<Schemas["ClassUpdate"]>) =>
  request<SchoolClass>(`/classes/${id}`, { method: "PATCH", body });

export const listHeads = () => requestAll<FeeHead>("/fee-heads");
export const createHead = (body: Schemas["FeeHeadCreate"]) =>
  request<FeeHead>("/fee-heads", { method: "POST", body });
export const updateHead = (id: number, body: Partial<Schemas["FeeHeadUpdate"]>) =>
  request<FeeHead>(`/fee-heads/${id}`, { method: "PATCH", body });

export const listStructures = (academicYearId: number) =>
  requestAll<FeeStructure>("/fee-structures", { academic_year_id: academicYearId });
export const createStructure = (body: Schemas["FeeStructureCreate"]) =>
  request<FeeStructure>("/fee-structures", { method: "POST", body });
export const updateStructure = (id: number, body: Partial<Schemas["FeeStructureUpdate"]>) =>
  request<FeeStructure>(`/fee-structures/${id}`, { method: "PATCH", body });
