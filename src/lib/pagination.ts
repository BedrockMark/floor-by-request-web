/** Pure client/server pagination helper for item lists and room directories. */

export interface PageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  showAll: boolean;
}

/**
 * Slice an array into a bounded 1-indexed page, or return all items when showAll is enabled.
 */
export function paginateItems<T>(
  list: readonly T[],
  requestedPage: number,
  pageSize: number,
  showAll = false,
): PageSlice<T> {
  const totalItems = list.length;
  const safeSize = Math.max(1, Math.trunc(pageSize));
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));

  if (showAll || totalItems === 0) {
    return {
      items: [...list],
      page: 1,
      totalPages,
      totalItems,
      startIndex: totalItems === 0 ? 0 : 1,
      endIndex: totalItems,
      showAll,
    };
  }

  const page = Math.min(totalPages, Math.max(1, Math.trunc(requestedPage) || 1));
  const start = (page - 1) * safeSize;
  const end = Math.min(totalItems, start + safeSize);

  return {
    items: list.slice(start, end),
    page,
    totalPages,
    totalItems,
    startIndex: start + 1,
    endIndex: end,
    showAll: false,
  };
}
