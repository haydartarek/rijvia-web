// Shared helpers for admin list pages. The URL is user-editable, so values read
// from it are validated before they reach state or the API.

/** A non-negative page index; anything else (NaN, negative, fractions) becomes 0. */
export function parsePageParam(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** Returns `value` only when it is one of `allowed`, otherwise `fallback`. */
export function parseOptionParam<T extends string | number>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.find((option) => String(option) === value) ?? fallback;
}

/** Page indexes to show: first, last and the two on each side of the current page. */
export function generatePageNumbers(current: number, total: number): number[] {
  const pages: number[] = [];
  for (let i = 0; i < total; i++) {
    if (i === 0 || i === total - 1 || Math.abs(i - current) <= 2) pages.push(i);
  }
  return pages;
}
