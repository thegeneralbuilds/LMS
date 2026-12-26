import type { PostgrestError } from "@supabase/supabase-js";
import { LmsDataError } from "../repositories/contracts";
import { logLmsError } from "../../lib/logger";

type SupabaseResult<T> = {
  data: T | null;
  error: PostgrestError | null;
};

/** Normalises Supabase/PostgREST failures at the data boundary. */
export async function executeSupabaseQuery<T>(
  operation: string,
  query: PromiseLike<SupabaseResult<T>>,
): Promise<T> {
  let result: SupabaseResult<T>;
  try {
    result = await query;
  } catch (error) {\n    logLmsError("SUPABASE_QUERY_REJECTED", error, { operation });
    throw new LmsDataError("QUERY_FAILED", `Supabase operation failed: ${operation}.`, error);
  }
  if (result.error) {\n    logLmsError("SUPABASE_QUERY_ERROR", result.error, { operation, code: result.error.code });
    const detail = result.error.code ? ` (${result.error.code})` : "";
    throw new LmsDataError("QUERY_FAILED", `Supabase operation failed: ${operation}${detail}: ${result.error.message}`, result.error);
  }
  if (result.data === null) {
    throw new LmsDataError("QUERY_FAILED", `Supabase operation returned no data: ${operation}.`);
  }
  return result.data;
}

/**
 * Reads a bounded result set in deterministic offset pages.
 * The caller supplies an ordered query so page boundaries remain stable.
 */
export async function fetchSupabasePages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<SupabaseResult<T[]>>,
  options: { pageSize?: number; maxRows?: number } = {},
): Promise<T[]> {
  const pageSize = Math.max(1, Math.min(options.pageSize ?? 500, 1000));
  const maxRows = Math.max(pageSize, options.maxRows ?? 10_000);
  const rows: T[] = [];

  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const page = await executeSupabaseQuery("paged select", fetchPage(offset, Math.min(offset + pageSize - 1, maxRows - 1)));
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }

  // Distinguish an exact-cap result from a result that was silently truncated.
  const overflow = await executeSupabaseQuery("pagination safety check", fetchPage(maxRows, maxRows));
  if (overflow.length > 0) {
    throw new LmsDataError("QUERY_FAILED", `Supabase result exceeded the configured safety limit of ${maxRows} rows.`);
  }
  return rows;
}

export function toLmsDataError(operation: string, error: unknown): LmsDataError {
  if (error instanceof LmsDataError) return error;
  return new LmsDataError("QUERY_FAILED", `Data operation failed: ${operation}.`, error);
}
