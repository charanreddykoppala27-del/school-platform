"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/utils/auth";

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const RELATIONSHIPS = ["mother", "father", "guardian", "other"];

export async function linkParent(formData: FormData) {
  await requireRole("admin");
  const parentId = str(formData, "parentId");
  const studentId = str(formData, "studentId");
  const relationship = str(formData, "relationship") || "guardian";
  if (!parentId || !studentId || !RELATIONSHIPS.includes(relationship)) return;

  const supabase = await createClient();
  await supabase
    .from("parent_student_links")
    .upsert(
      { parent_id: parentId, student_id: studentId, relationship },
      { onConflict: "parent_id,student_id" }
    );

  revalidatePath("/dashboard/admin/families");
}

export async function unlinkParent(formData: FormData) {
  await requireRole("admin");
  const linkId = str(formData, "linkId");
  if (!linkId) return;

  const supabase = await createClient();
  await supabase.from("parent_student_links").delete().eq("id", linkId);

  revalidatePath("/dashboard/admin/families");
}
