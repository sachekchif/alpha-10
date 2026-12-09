/** Pull a readable message out of an RTK Query error. */
export function errorMessage(error: unknown): string | undefined {
  const e = error as { data?: { statusMessage?: string; detail?: string }; error?: string; status?: number | string } | undefined;
  return e?.data?.statusMessage || e?.data?.detail || e?.error || (e?.status ? `Request failed (${e.status})` : undefined);
}

/** A 404 from these endpoints means "nothing there yet", not a failure. */
export function isNotFound(error: unknown): boolean {
  return (error as { status?: number } | undefined)?.status === 404;
}

/** What a failed RTK Query call or thrown fetch error may carry. Every field is optional. */
export type ApiFailure = {
  status?: number | string;
  statusMessage?: string;
  message?: string;
  error?: string;
  data?: {
    statusCode?: number;
    statusMessage?: string;
    message?: string;
    error?: string;
    title?: string;
    detail?: string;
    errors?: unknown;
  };
};
