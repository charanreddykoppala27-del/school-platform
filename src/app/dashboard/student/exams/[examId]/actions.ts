"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/utils/auth";

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveExamAnswer(formData: FormData) {
  await requireRole("student");
  const attemptId = str(formData, "attemptId");
  const questionId = str(formData, "questionId");
  const examId = str(formData, "examId");
  const answerText = str(formData, "answerText");
  if (!attemptId || !questionId || !examId) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_exam_answer", {
    p_attempt_id: attemptId,
    p_question_id: questionId,
    p_answer_text: answerText,
  });

  revalidatePath(`/dashboard/student/exams/${examId}`);

  if (error) {
    redirect(
      `/dashboard/student/exams/${examId}?error=${encodeURIComponent(error.message)}`
    );
  }

  redirect(`/dashboard/student/exams/${examId}`);
}

export async function finishExamAttempt(formData: FormData) {
  await requireRole("student");
  const attemptId = str(formData, "attemptId");
  const examId = str(formData, "examId");
  if (!attemptId || !examId) return;

  const supabase = await createClient();
  await supabase.rpc("submit_exam_attempt", { p_attempt_id: attemptId });

  revalidatePath(`/dashboard/student/exams/${examId}`);
  redirect(`/dashboard/student/exams/${examId}`);
}
