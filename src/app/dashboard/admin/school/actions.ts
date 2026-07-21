"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/utils/auth";

export async function updateSchool(formData: FormData) {
  const profile = await requireRole("admin");
  if (!profile.school_id) return;

  const name = formData.get("name");
  if (typeof name !== "string" || name.trim() === "") return;

  const district = formData.get("district");
  const address = formData.get("address");

  const supabase = await createClient();
  await supabase
    .from("schools")
    .update({
      name: name.trim(),
      district: typeof district === "string" && district.trim() ? district.trim() : null,
      address: typeof address === "string" && address.trim() ? address.trim() : null,
    })
    .eq("id", profile.school_id);

  revalidatePath("/dashboard/admin/school");
}
