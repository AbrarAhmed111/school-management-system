"use client";

import { use } from "react";
import { StudentProfile } from "@/components/app/student-profile";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <StudentProfile id={id} mode="admin" />;
}
