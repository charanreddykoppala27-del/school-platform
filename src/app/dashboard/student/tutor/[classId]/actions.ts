"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/utils/supabase/server";
import { createClient as createAnthropicClient } from "@/utils/anthropic/client";
import { requireRole } from "@/utils/auth";

// Simple per-student cost control: this many tutor questions per rolling
// calendar day (UTC), across all of a student's class tutor threads.
const DAILY_QUESTION_LIMIT = 20;

// Only the most recent messages are sent as context, to keep each request's
// token usage (and cost) bounded even as a conversation grows long.
const HISTORY_MESSAGES_SENT = 20;

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function askTutor(formData: FormData) {
  const profile = await requireRole("student");
  const conversationId = str(formData, "conversationId");
  const classId = str(formData, "classId");
  const question = str(formData, "question");
  if (!conversationId || !classId || !question) return;

  const supabase = await createClient();

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const { count } = await supabase
    .from("tutor_messages")
    .select("id, tutor_conversations!inner(student_id)", {
      count: "exact",
      head: true,
    })
    .eq("role", "user")
    .eq("tutor_conversations.student_id", profile.id)
    .gte("created_at", startOfDay.toISOString());

  if ((count ?? 0) >= DAILY_QUESTION_LIMIT) {
    redirect(
      `/dashboard/student/tutor/${classId}?error=${encodeURIComponent(
        `You've reached today's limit of ${DAILY_QUESTION_LIMIT} tutor questions. Try again tomorrow!`
      )}`
    );
  }

  const { data: clsRaw } = await supabase
    .from("classes")
    .select("grade_levels(label), subjects(name)")
    .eq("id", classId)
    .single();
  const cls = clsRaw as unknown as {
    grade_levels: { label: string } | null;
    subjects: { name: string } | null;
  } | null;
  const gradeLabel = cls?.grade_levels?.label ?? "school";
  const subjectName = cls?.subjects?.name ?? "this subject";

  // Log the student's question first so it's part of the history sent below.
  await supabase.rpc("add_tutor_message", {
    p_conversation_id: conversationId,
    p_role: "user",
    p_content: question,
  });

  const { data: historyRaw } = await supabase
    .from("tutor_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_MESSAGES_SENT);

  const history = (historyRaw ?? [])
    .slice()
    .reverse()
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  const systemPrompt = `You are a friendly, patient AI tutor helping a ${gradeLabel} student with ${subjectName}.

Guide the student step by step instead of just giving final answers — explain the reasoning, ask short check-in questions, and work through a similar example before applying it to their actual problem. Keep explanations short, clear, and appropriate for a ${gradeLabel} reading level.

Be warm and encouraging, especially if the student seems confused or frustrated. Never provide harmful, explicit, or age-inappropriate content. Stay focused on schoolwork — if asked something unrelated or inappropriate, gently redirect back to ${subjectName}.`;

  const anthropic = createAnthropicClient();

  let errorMessage: string | null = null;
  let replyText = "";

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 1024,
      system: systemPrompt,
      messages: history,
    });

    for (const block of response.content) {
      if (block.type === "text") {
        replyText += block.text;
      }
    }
    if (!replyText) {
      replyText =
        "I'm not sure how to respond to that — could you rephrase your question?";
    }
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      errorMessage =
        "The tutor is getting a lot of questions right now. Please try again in a minute.";
    } else {
      errorMessage =
        "The tutor is temporarily unavailable. Please try again in a moment.";
    }
  }

  if (errorMessage) {
    revalidatePath(`/dashboard/student/tutor/${classId}`);
    redirect(
      `/dashboard/student/tutor/${classId}?error=${encodeURIComponent(errorMessage)}`
    );
  }

  await supabase.rpc("add_tutor_message", {
    p_conversation_id: conversationId,
    p_role: "assistant",
    p_content: replyText,
  });

  revalidatePath(`/dashboard/student/tutor/${classId}`);
  redirect(`/dashboard/student/tutor/${classId}`);
}
