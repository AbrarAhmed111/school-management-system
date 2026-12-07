/**
 * Supabase adapter. Implements the same surface as mock-api.ts against the schema in
 * supabase/migrations. Until every repository is ported, unported calls fall back to
 * the mock adapter so the app stays fully usable during the cut-over.
 */
import * as mock from "./mock-api";
import { getSupabase } from "@/lib/supabase/client";
import type { Student, StudentFilters, Paginated } from "./types";

type Api = typeof mock;

const rowToStudent = (r: Record<string, unknown>): Student => ({
  id: String(r.id),
  rollNo: Number(r.roll_no),
  name: String(r.name),
  nameUrdu: (r.name_urdu as string) ?? undefined,
  gender: r.gender as Student["gender"],
  dob: String(r.dob),
  bForm: (r.b_form as string) ?? null,
  status: r.status as Student["status"],
  category: r.category as Student["category"],
  classId: String(r.class_id),
  sectionId: String(r.section_id),
  admissionDate: String(r.admission_date),
  familyId: String(r.family_id),
  fatherName: String(r.father_name ?? ""),
  fatherCnic: String(r.father_cnic ?? ""),
  motherName: String(r.mother_name ?? ""),
  phone: String(r.phone ?? ""),
  address: String(r.address ?? ""),
  bloodGroup: String(r.blood_group ?? ""),
  photo: (r.photo_url as string) ?? undefined,
  transportRoute: (r.transport_route as string) ?? null,
});

export const supabaseApi: Api = {
  ...mock,
  students: {
    ...mock.students,
    /** Keyset-style pagination on roll_no with server-side filtering (plan §7.4). */
    async list(filters: StudentFilters = {}, cursor = 0, limit = 500): Promise<Paginated<Student>> {
      const sb = getSupabase();
      if (!sb) return mock.students.list(filters, cursor, limit);
      let q = sb.from("v_student_directory").select("*", { count: "exact" }).order("roll_no").range(cursor, cursor + limit - 1);
      if (filters.classId) q = q.eq("class_id", filters.classId);
      if (filters.sectionId) q = q.eq("section_id", filters.sectionId);
      if (filters.status && filters.status !== "all") q = q.eq("status", filters.status);
      if (filters.gender && filters.gender !== "all") q = q.eq("gender", filters.gender);
      if (filters.q) q = /^\d+$/.test(filters.q) ? q.or(`roll_no.eq.${filters.q},phone.ilike.%${filters.q}%`) : q.textSearch("search_doc", filters.q, { type: "websearch" });
      const { data, count, error } = await q;
      if (error) throw error;
      const total = count ?? 0;
      return { rows: (data ?? []).map(rowToStudent), total, nextCursor: cursor + limit < total ? cursor + limit : null };
    },
  },
};
