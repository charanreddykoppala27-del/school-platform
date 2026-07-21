"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/utils/auth";

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optionalStr(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value === "" ? null : value;
}

export async function submitAssignmentWork(formData: FormData) {
  const profile = await requireRole("student");
  const assignmentId = str(formData, "assignmentId");
  const classId = str(formData, "classId");
  if (!assignmentId || !classId) return;

  const supabase = await createClient();
  await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      student_id: profile.id,
      content: optionalStr(formData, "content"),
      file_url: optionalStr(formData, "fileUrl"),
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" }
  );

  revalidatePath(`/dashboard/student/classes/${classId}`);
}
