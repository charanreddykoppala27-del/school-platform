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

function numberOrZero(formData: FormData, key: string): number {
  const value = str(formData, key);
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export async function createFeeRecord(formData: FormData) {
  const profile = await requireRole("admin");
  const studentId = str(formData, "studentId");
  const description = str(formData, "description");
  if (!studentId || !description || !profile.school_id) return;

  const supabase = await createClient();
  await supabase.from("fee_records").insert({
    school_id: profile.school_id,
    student_id: studentId,
    description,
    amount_owed: numberOrZero(formData, "amountOwed"),
    amount_paid: numberOrZero(formData, "amountPaid"),
    due_date: optionalStr(formData, "dueDate"),
  });

  revalidatePath("/dashboard/admin/fees");
}

export async function updateFeeRecord(formData: FormData) {
  await requireRole("admin");
  const feeId = str(formData, "feeId");
  if (!feeId) return;

  const supabase = await createClient();
  await supabase
    .from("fee_records")
    .update({
      amount_owed: numberOrZero(formData, "amountOwed"),
      amount_paid: numberOrZero(formData, "amountPaid"),
      due_date: optionalStr(formData, "dueDate"),
      updated_at: new Date().toISOString(),
    })
    .eq("id", feeId);

  revalidatePath("/dashboard/admin/fees");
}

export async function deleteFeeRecord(formData: FormData) {
  await requireRole("admin");
  const feeId = str(formData, "feeId");
  if (!feeId) return;

  const supabase = await createClient();
  await supabase.from("fee_records").delete().eq("id", feeId);

  revalidatePath("/dashboard/admin/fees");
}
