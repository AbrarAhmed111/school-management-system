/**
 * Data access entry point. Screens import from here only.
 *
 * NEXT_PUBLIC_DATA_SOURCE=mock      → in-memory deterministic dataset (default)
 * NEXT_PUBLIC_DATA_SOURCE=supabase  → Supabase adapter (src/lib/data/supabase-api.ts)
 *
 * Both adapters expose the same functions, so switching needs no screen changes.
 */
import * as mock from "./mock-api";
import { supabaseApi } from "./supabase-api";

const source = process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase" ? "supabase" : "mock";

export const api = source === "supabase" ? supabaseApi : mock;
export const dataSource = source;
export { labelSection, labelClass, staffName, SCHOOL, TODAY } from "./mock-api";
export type * from "./types";
