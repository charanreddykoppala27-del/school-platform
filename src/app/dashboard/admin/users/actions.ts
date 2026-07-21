"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { requireRole, type UserRole } from "@/utils/auth";

const ROLES: UserRole[] = ["admin", "teacher", "student", "parent"];

export async function updateUserRole(formData: FormData) {
  const admin = await requireRole("admin");

  const userId = formData.get("userId");
  const role = formData.get("role");

  if (typeof userId !== "string" || typeof role !== "string") return;
  if (!ROLES.includes(role as UserRole)) return;

  const supabase = await createClient();

  // Also attaches the profile to the admin's school — new signups start
  // with school_id = null, which is what let the admin see them here.
  await supabase
    .from("profiles")
    .update({ role, school_id: admin.school_id })
    .eq("id", userId);

  revalidatePath("/dashboard/admin/users");
}
