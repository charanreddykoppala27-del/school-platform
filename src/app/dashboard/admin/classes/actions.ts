"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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

export async function createClass(formData: FormData) {
  const profile = await requireRole("admin");
  if (!profile.school_id) return;

  const name = str(formData, "name");
  const subjectId = str(formData, "subjectId");
  const gradeLevelId = str(formData, "gradeLevelId");
  const schoolYear = str(formData, "schoolYear");
  if (!name || !subjectId || !gradeLevelId || !schoolYear) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("classes")
    .insert({
      school_id: profile.school_id,
      name,
      subject_id: subjectId,
      grade_level_id: gradeLevelId,
      school_year: schoolYear,
      period: optionalStr(formData, "period"),
      teacher_id: optionalStr(formData, "teacherId"),
    })
    .select("id")
    .single();

  revalidatePath("/dashboard/admin/classes");
  if (data) redirect(`/dashboard/admin/classes/${data.id}`);
}

export async function updateClass(formData: FormData) {
  await requireRole("admin");
  const classId = str(formData, "classId");
  const name = str(formData, "name");
  const schoolYear = str(formData, "schoolYear");
  if (!classId || !name || !schoolYear) return;

  const supabase = await createClient();
  await supabase
    .from("classes")
    .update({
      name,
      school_year: schoolYear,
      period: optionalStr(formData, "period"),
      teacher_id: optionalStr(formData, "teacherId"),
    })
    .eq("id", classId);

  revalidatePath(`/dashboard/admin/classes/${classId}`);
  revalidatePath("/dashboard/admin/classes");
}

export async function deleteClass(formData: FormData) {
  await requireRole("admin");
  const classId = str(formData, "classId");
  if (!classId) return;

  const supabase = await createClient();
  await supabase.from("classes").delete().eq("id", classId);

  revalidatePath("/dashboard/admin/classes");
  redirect("/dashboard/admin/classes");
}

export async function enrollStudent(formData: FormData) {
  await requireRole("admin");
  const classId = str(formData, "classId");
  const studentId = str(formData, "studentId");
  if (!classId || !studentId) return;

  const supabase = await createClient();
  await supabase
    .from("enrollments")
    .upsert(
      { class_id: classId, student_id: studentId, status: "active" },
      { onConflict: "class_id,student_id" }
    );

  revalidatePath(`/dashboard/admin/classes/${classId}`);
}

export async function unenrollStudent(formData: FormData) {
  await requireRole("admin");
  const classId = str(formData, "classId");
  const enrollmentId = str(formData, "enrollmentId");
  if (!classId || !enrollmentId) return;

  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("id", enrollmentId);

  revalidatePath(`/dashboard/admin/classes/${classId}`);
}
