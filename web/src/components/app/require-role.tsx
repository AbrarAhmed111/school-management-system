"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldOff } from "lucide-react";
import type { Role } from "@/lib/data/types";
import { useMe } from "@/lib/hooks";
import { ROLE_LABEL } from "@/lib/auth/demo-users";

/**
 * Screen-level guard for admin pages a role shouldn't open by URL. Super Admin and Principal pass
 * everywhere; with Supabase, row-level security enforces the same rule server-side.
 */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const me = useMe();
  if (me.activeRole === "super_admin" || me.activeRole === "principal" || roles.includes(me.activeRole)) return <>{children}</>;
  return (
    <div className="card mx-auto mt-6 grid max-w-xl place-items-center gap-3 p-10 text-center">
      <ShieldOff className="size-8 text-muted" />
      <p className="font-display text-xl">Not available for {ROLE_LABEL[me.activeRole]}</p>
      <p className="text-sm text-muted">Ask the Principal or Super Admin if you need access to this screen.</p>
      <Link href="/admin" className="text-sm font-semibold text-brand">
        Back to dashboard
      </Link>
    </div>
  );
}

/** Actor passed to audited mock-API calls. */
export function useActor() {
  const me = useMe();
  return { name: me.name, role: ROLE_LABEL[me.activeRole], staffId: me.staffId, roles: me.roles };
}
