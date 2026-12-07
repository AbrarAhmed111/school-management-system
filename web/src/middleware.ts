import { NextResponse, type NextRequest } from "next/server";

/**
 * Route guard. With the mock data source the session lives in a cookie set at sign-in.
 * With Supabase this is replaced by @supabase/ssr session refresh + the same portal checks.
 * Permissions are ALSO enforced in the data layer (RLS) — this only keeps people out of the wrong portal.
 */
const PORTAL_ROLES: Record<string, string[]> = {
  admin: ["super_admin", "principal", "vice_principal", "registrar", "accountant", "cashier", "exam_controller", "timetable_coordinator", "receptionist", "auditor", "hr_officer", "librarian"],
  teacher: ["teacher"],
  parent: ["parent"],
  student: ["student"],
  platform: ["website_owner"],
};

export function middleware(req: NextRequest) {
  const portal = req.nextUrl.pathname.split("/")[1];
  const allowed = PORTAL_ROLES[portal];
  if (!allowed) return NextResponse.next();
  const role = req.cookies.get("smis_role")?.value;
  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  if (!allowed.includes(role)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?denied=1";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/teacher/:path*", "/parent/:path*", "/student/:path*", "/platform/:path*"] };
