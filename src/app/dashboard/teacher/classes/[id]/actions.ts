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

function optionalNumber(formData: FormData, key: string): number | null {
  const value = str(formData, key);
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// ----------------------------------------------------------------------------
// Assignments
// ----------------------------------------------------------------------------

export async function createAssignment(formData: FormData) {
  const profile = await requireRole("teacher");
  const classId = str(formData, "classId");
  const title = str(formData, "title");
  if (!classId || !title) return;

  const supabase = await createClient();
  await supabase.from("assignments").insert({
    class_id: classId,
    unit_id: optionalStr(formData, "unitId"),
    title,
    description: optionalStr(formData, "description"),
    due_date: optionalStr(formData, "dueDate"),
    max_points: optionalNumber(formData, "maxPoints") ?? 100,
    created_by: profile.id,
  });

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function deleteAssignment(formData: FormData) {
  await requireRole("teacher");
  const assignmentId = str(formData, "assignmentId");
  const classId = str(formData, "classId");
  if (!assignmentId) return;

  const supabase = await createClient();
  await supabase.from("assignments").delete().eq("id", assignmentId);

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function setAssignmentScore(formData: FormData) {
  const profile = await requireRole("teacher");
  const assignmentId = str(formData, "assignmentId");
  const studentId = str(formData, "studentId");
  const classId = str(formData, "classId");
  if (!assignmentId || !studentId) return;

  const supabase = await createClient();
  await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      student_id: studentId,
      score: optionalNumber(formData, "score"),
      feedback: optionalStr(formData, "feedback"),
      graded_by: profile.id,
      graded_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" }
  );

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

// ----------------------------------------------------------------------------
// Exams
// ----------------------------------------------------------------------------

export async function createExam(formData: FormData) {
  const profile = await requireRole("teacher");
  const classId = str(formData, "classId");
  const title = str(formData, "title");
  if (!classId || !title) return;

  const supabase = await createClient();
  await supabase.from("exams").insert({
    class_id: classId,
    unit_id: optionalStr(formData, "unitId"),
    title,
    exam_date: optionalStr(formData, "examDate"),
    max_points: optionalNumber(formData, "maxPoints") ?? 100,
    time_limit_minutes: optionalNumber(formData, "timeLimitMinutes"),
    opens_at: optionalStr(formData, "opensAt"),
    closes_at: optionalStr(formData, "closesAt"),
    created_by: profile.id,
  });

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function deleteExam(formData: FormData) {
  await requireRole("teacher");
  const examId = str(formData, "examId");
  const classId = str(formData, "classId");
  if (!examId) return;

  const supabase = await createClient();
  await supabase.from("exams").delete().eq("id", examId);

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function addExamQuestion(formData: FormData) {
  await requireRole("teacher");
  const examId = str(formData, "examId");
  const classId = str(formData, "classId");
  const questionText = str(formData, "questionText");
  const questionType = str(formData, "questionType") || "multiple_choice";
  if (!examId || !questionText) return;

  const optionsRaw = str(formData, "options");
  const options =
    questionType === "multiple_choice" && optionsRaw
      ? optionsRaw
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean)
      : questionType === "true_false"
        ? ["True", "False"]
        : null;

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("exam_questions")
    .select("order_index")
    .eq("exam_id", examId)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("exam_questions").insert({
    exam_id: examId,
    question_text: questionText,
    question_type: questionType,
    options,
    correct_answer: optionalStr(formData, "correctAnswer"),
    points: optionalNumber(formData, "points") ?? 1,
    negative_points: optionalNumber(formData, "negativePoints") ?? 0,
    order_index: (last?.order_index ?? -1) + 1,
  });

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function deleteExamQuestion(formData: FormData) {
  await requireRole("teacher");
  const questionId = str(formData, "questionId");
  const classId = str(formData, "classId");
  if (!questionId) return;

  const supabase = await createClient();
  await supabase.from("exam_questions").delete().eq("id", questionId);

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function setExamScore(formData: FormData) {
  const profile = await requireRole("teacher");
  const examId = str(formData, "examId");
  const studentId = str(formData, "studentId");
  const classId = str(formData, "classId");
  if (!examId || !studentId) return;

  const supabase = await createClient();
  await supabase.from("exam_attempts").upsert(
    {
      exam_id: examId,
      student_id: studentId,
      score: optionalNumber(formData, "score"),
      graded_by: profile.id,
    },
    { onConflict: "exam_id,student_id" }
  );

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

// Grades one short_answer/essay answer. Once every answer on the attempt
// has a non-null points_awarded, marks the attempt as fully graded -- the
// score itself is recomputed automatically by the DB trigger, never set here.
export async function gradeWrittenAnswer(formData: FormData) {
  const profile = await requireRole("teacher");
  const answerId = str(formData, "answerId");
  const attemptId = str(formData, "attemptId");
  const classId = str(formData, "classId");
  if (!answerId || !attemptId) return;

  const supabase = await createClient();
  await supabase
    .from("exam_answers")
    .update({ points_awarded: optionalNumber(formData, "points") })
    .eq("id", answerId);

  const { data: answers } = await supabase
    .from("exam_answers")
    .select("points_awarded")
    .eq("attempt_id", attemptId);

  if ((answers ?? []).every((a) => a.points_awarded !== null)) {
    await supabase
      .from("exam_attempts")
      .update({ graded_at: new Date().toISOString(), graded_by: profile.id })
      .eq("id", attemptId);
  }

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function saveAttemptFeedback(formData: FormData) {
  await requireRole("teacher");
  const attemptId = str(formData, "attemptId");
  const classId = str(formData, "classId");
  if (!attemptId) return;

  const supabase = await createClient();
  await supabase
    .from("exam_attempts")
    .update({ feedback: optionalStr(formData, "feedback") })
    .eq("id", attemptId);

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

// ----------------------------------------------------------------------------
// Attendance
// ----------------------------------------------------------------------------

const ATTENDANCE_STATUS_VALUES = ["present", "absent", "tardy", "excused"];

// One row per roster student, read from fields named `status_<studentId>`
// that AttendanceSection renders for every currently-enrolled student.
export async function saveAttendance(formData: FormData) {
  const profile = await requireRole("teacher");
  const classId = str(formData, "classId");
  const date = str(formData, "date");
  if (!classId || !date) return;

  const rows: { class_id: string; student_id: string; date: string; status: string; recorded_by: string }[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("status_") || typeof value !== "string") continue;
    const studentId = key.slice("status_".length);
    if (!ATTENDANCE_STATUS_VALUES.includes(value)) continue;
    rows.push({
      class_id: classId,
      student_id: studentId,
      date,
      status: value,
      recorded_by: profile.id,
    });
  }
  if (rows.length === 0) return;

  const supabase = await createClient();
  await supabase
    .from("attendance")
    .upsert(rows, { onConflict: "class_id,student_id,date" });

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

// ----------------------------------------------------------------------------
// Announcements
// ----------------------------------------------------------------------------

export async function postClassAnnouncement(formData: FormData) {
  const profile = await requireRole("teacher");
  const classId = str(formData, "classId");
  const title = str(formData, "title");
  const body = str(formData, "body");
  if (!classId || !title || !body || !profile.school_id) return;

  const supabase = await createClient();
  await supabase.from("announcements").insert({
    school_id: profile.school_id,
    class_id: classId,
    author_id: profile.id,
    title,
    body,
  });

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}

export async function deleteClassAnnouncement(formData: FormData) {
  await requireRole("teacher");
  const announcementId = str(formData, "announcementId");
  const classId = str(formData, "classId");
  if (!announcementId) return;

  const supabase = await createClient();
  await supabase.from("announcements").delete().eq("id", announcementId);

  revalidatePath(`/dashboard/teacher/classes/${classId}`);
}
