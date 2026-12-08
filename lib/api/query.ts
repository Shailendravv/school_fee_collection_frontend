import { requestPage } from "./client";

export const PAGE_SIZE = 20;

/** A query string from the values that are set. */
export function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** For the short setup lists that screens need whole. The API gives at most 100 a page. */
export async function requestAll<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; ; page += 1) {
    const result = await requestPage<T>(`${path}${query({ ...params, page, page_size: 100 })}`);
    rows.push(...result.data);
    if (!result.data.length || rows.length >= result.meta.total) return rows;
  }
}
