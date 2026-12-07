"use client";

import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useAppSelector } from "@/store/store";

/** Current signed-in user (non-null inside portal layouts). */
export function useMe() {
  return useAppSelector((s) => s.auth.user)!;
}

/** Thin wrapper so every screen reads data the same way (cached, deduped, refetch on focus). */
export function useData<T>(key: QueryKey, fn: () => Promise<T>, opts: { enabled?: boolean; staleTime?: number } = {}) {
  return useQuery({ queryKey: key, queryFn: fn, ...opts });
}

/** Invalidate one or more query roots after a mutation. */
export function useInvalidate() {
  const qc = useQueryClient();
  return (...roots: string[]) => roots.forEach((r) => qc.invalidateQueries({ queryKey: [r] }));
}

export function useEnabled(feature: string) {
  return useAppSelector((s) => s.config.enabled[feature] !== false);
}
