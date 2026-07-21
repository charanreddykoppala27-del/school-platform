"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/utils/auth";

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createAnnouncement(formData: FormData) {
  const profile = await requireRole("admin");
  const title = str(formData, "title");
  const body = str(formData, "body");
  const classId = str(formData, "classId");
  if (!title || !body || !profile.school_id) return;

  const supabase = await createClient();
  await supabase.from("announcements").insert({
    school_id: profile.school_id,
    class_id: classId || null,
    author_id: profile.id,
    title,
    body,
  });

  revalidatePath("/dashboard/admin/announcements");
}

export async function deleteAnnouncement(formData: FormData) {
  await requireRole("admin");
  const announcementId = str(formData, "announcementId");
  if (!announcementId) return;

  const supabase = await createClient();
  await supabase.from("announcements").delete().eq("id", announcementId);

  revalidatePath("/dashboard/admin/announcements");
}
