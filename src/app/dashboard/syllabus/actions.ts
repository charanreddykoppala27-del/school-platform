"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { requireAnyRole, type UserRole } from "@/utils/auth";

const EDITOR_ROLES: UserRole[] = ["admin", "teacher"];

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optionalStr(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value === "" ? null : value;
}

// ----------------------------------------------------------------------------
// Syllabus (the grade+subject picker on the index page)
// ----------------------------------------------------------------------------

export async function createOrOpenSyllabus(formData: FormData) {
  const profile = await requireAnyRole(EDITOR_ROLES);
  const gradeLevelId = str(formData, "gradeLevelId");
  const subjectId = str(formData, "subjectId");
  if (!gradeLevelId || !subjectId || !profile.school_id) return;

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("syllabi")
    .select("id")
    .eq("school_id", profile.school_id)
    .eq("subject_id", subjectId)
    .eq("grade_level_id", gradeLevelId)
    .maybeSingle();

  const syllabusId =
    existing?.id ??
    (
      await supabase
        .from("syllabi")
        .insert({
          school_id: profile.school_id,
          subject_id: subjectId,
          grade_level_id: gradeLevelId,
        })
        .select("id")
        .single()
    ).data?.id;

  if (!syllabusId) return;

  redirect(`/dashboard/syllabus/${syllabusId}`);
}

// ----------------------------------------------------------------------------
// Units
// ----------------------------------------------------------------------------

export async function createUnit(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const syllabusId = str(formData, "syllabusId");
  const title = str(formData, "title");
  if (!syllabusId || !title) return;

  const supabase = await createClient();

  const { data: last } = await supabase
    .from("syllabus_units")
    .select("order_index")
    .eq("syllabus_id", syllabusId)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: unit } = await supabase
    .from("syllabus_units")
    .insert({
      syllabus_id: syllabusId,
      title,
      description: optionalStr(formData, "description"),
      start_date: optionalStr(formData, "startDate"),
      end_date: optionalStr(formData, "endDate"),
      order_index: (last?.order_index ?? -1) + 1,
    })
    .select("id")
    .single();

  const codes = str(formData, "standardCodes")
    .split(/[\s,]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (unit && codes.length > 0) {
    await linkStandardCodes(unit.id, codes);
  }

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function updateUnit(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const title = str(formData, "title");
  if (!unitId || !title) return;

  const supabase = await createClient();
  await supabase
    .from("syllabus_units")
    .update({
      title,
      description: optionalStr(formData, "description"),
      start_date: optionalStr(formData, "startDate"),
      end_date: optionalStr(formData, "endDate"),
    })
    .eq("id", unitId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function deleteUnit(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  if (!unitId) return;

  const supabase = await createClient();
  await supabase.from("syllabus_units").delete().eq("id", unitId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function moveUnit(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const direction = str(formData, "direction");
  if (!unitId || !syllabusId) return;

  const supabase = await createClient();
  const { data: siblings } = await supabase
    .from("syllabus_units")
    .select("id, order_index")
    .eq("syllabus_id", syllabusId)
    .order("order_index");

  if (!siblings) return;

  const index = siblings.findIndex((u) => u.id === unitId);
  const neighborIndex = direction === "up" ? index - 1 : index + 1;
  const current = siblings[index];
  const neighbor = siblings[neighborIndex];
  if (!current || !neighbor) return;

  await supabase
    .from("syllabus_units")
    .update({ order_index: neighbor.order_index })
    .eq("id", current.id);
  await supabase
    .from("syllabus_units")
    .update({ order_index: current.order_index })
    .eq("id", neighbor.id);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

// ----------------------------------------------------------------------------
// Standards
// ----------------------------------------------------------------------------

async function linkStandardCodes(unitId: string, codes: string[]) {
  const supabase = await createClient();
  const { data: standards } = await supabase
    .from("standards")
    .select("id, code")
    .in("code", codes);

  if (!standards || standards.length === 0) return;

  await supabase
    .from("unit_standards")
    .upsert(
      standards.map((s) => ({ unit_id: unitId, standard_id: s.id })),
      { onConflict: "unit_id,standard_id", ignoreDuplicates: true }
    );
}

export async function addUnitStandard(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const code = str(formData, "code");
  if (!unitId || !code) return;

  await linkStandardCodes(unitId, [code]);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function removeUnitStandard(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const standardId = str(formData, "standardId");
  if (!unitId || !standardId) return;

  const supabase = await createClient();
  await supabase
    .from("unit_standards")
    .delete()
    .eq("unit_id", unitId)
    .eq("standard_id", standardId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

// ----------------------------------------------------------------------------
// Lessons
// ----------------------------------------------------------------------------

export async function createLesson(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const title = str(formData, "title");
  if (!unitId || !title) return;

  const supabase = await createClient();

  const { data: last } = await supabase
    .from("lessons")
    .select("order_index")
    .eq("unit_id", unitId)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("lessons").insert({
    unit_id: unitId,
    title,
    description: optionalStr(formData, "description"),
    objectives: optionalStr(formData, "objectives"),
    lesson_date: optionalStr(formData, "lessonDate"),
    order_index: (last?.order_index ?? -1) + 1,
  });

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function updateLesson(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const lessonId = str(formData, "lessonId");
  const syllabusId = str(formData, "syllabusId");
  const title = str(formData, "title");
  if (!lessonId || !title) return;

  const supabase = await createClient();
  await supabase
    .from("lessons")
    .update({
      title,
      description: optionalStr(formData, "description"),
      objectives: optionalStr(formData, "objectives"),
      lesson_date: optionalStr(formData, "lessonDate"),
    })
    .eq("id", lessonId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function deleteLesson(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const lessonId = str(formData, "lessonId");
  const syllabusId = str(formData, "syllabusId");
  if (!lessonId) return;

  const supabase = await createClient();
  await supabase.from("lessons").delete().eq("id", lessonId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function moveLesson(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const lessonId = str(formData, "lessonId");
  const unitId = str(formData, "unitId");
  const syllabusId = str(formData, "syllabusId");
  const direction = str(formData, "direction");
  if (!lessonId || !unitId) return;

  const supabase = await createClient();
  const { data: siblings } = await supabase
    .from("lessons")
    .select("id, order_index")
    .eq("unit_id", unitId)
    .order("order_index");

  if (!siblings) return;

  const index = siblings.findIndex((l) => l.id === lessonId);
  const neighborIndex = direction === "up" ? index - 1 : index + 1;
  const current = siblings[index];
  const neighbor = siblings[neighborIndex];
  if (!current || !neighbor) return;

  await supabase
    .from("lessons")
    .update({ order_index: neighbor.order_index })
    .eq("id", current.id);
  await supabase
    .from("lessons")
    .update({ order_index: current.order_index })
    .eq("id", neighbor.id);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

// ----------------------------------------------------------------------------
// Lesson resources (attached files/links)
// ----------------------------------------------------------------------------

export async function addLessonResource(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const lessonId = str(formData, "lessonId");
  const syllabusId = str(formData, "syllabusId");
  const label = str(formData, "label");
  const url = str(formData, "url");
  if (!lessonId || !label || !url) return;

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("lesson_resources")
    .select("order_index")
    .eq("lesson_id", lessonId)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("lesson_resources").insert({
    lesson_id: lessonId,
    label,
    url,
    order_index: (last?.order_index ?? -1) + 1,
  });

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}

export async function removeLessonResource(formData: FormData) {
  await requireAnyRole(EDITOR_ROLES);
  const resourceId = str(formData, "resourceId");
  const syllabusId = str(formData, "syllabusId");
  if (!resourceId) return;

  const supabase = await createClient();
  await supabase.from("lesson_resources").delete().eq("id", resourceId);

  revalidatePath(`/dashboard/syllabus/${syllabusId}`);
}
