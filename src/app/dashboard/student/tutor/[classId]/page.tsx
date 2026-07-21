import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { inputClass, buttonClass } from "@/components/form-styles";
import { askTutor } from "./actions";

const DAILY_QUESTION_LIMIT = 20;

type ClassInfo = {
  id: string;
  name: string;
  grade_levels: { label: string } | null;
  subjects: { name: string } | null;
};

type TutorMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default async function TutorPage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { classId } = await params;
  const { error } = await searchParams;
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: clsRaw } = await supabase
    .from("classes")
    .select("id, name, grade_levels(label), subjects(name)")
    .eq("id", classId)
    .single();

  const cls = clsRaw as unknown as ClassInfo | null;
  if (!cls) notFound();

  const { data: existing } = await supabase
    .from("tutor_conversations")
    .select("id")
    .eq("student_id", profile.id)
    .eq("class_id", classId)
    .maybeSingle();

  let conversationId = existing?.id ?? null;
  if (!conversationId) {
    const { data: created } = await supabase
      .from("tutor_conversations")
      .insert({ student_id: profile.id, class_id: classId })
      .select("id")
      .maybeSingle();
    conversationId = created?.id ?? null;

    if (!conversationId) {
      // Race with a concurrent create, or RLS blocked it (not enrolled).
      const { data: retry } = await supabase
        .from("tutor_conversations")
        .select("id")
        .eq("student_id", profile.id)
        .eq("class_id", classId)
        .maybeSingle();
      conversationId = retry?.id ?? null;
    }
  }
  if (!conversationId) notFound();

  const { data: messagesRaw } = await supabase
    .from("tutor_messages")
    .select("id, role, content")
    .eq("conversation_id", conversationId)
    .order("created_at");

  const messages = (messagesRaw ?? []) as TutorMessage[];

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const { count: usedToday } = await supabase
    .from("tutor_messages")
    .select("id, tutor_conversations!inner(student_id)", {
      count: "exact",
      head: true,
    })
    .eq("role", "user")
    .eq("tutor_conversations.student_id", profile.id)
    .gte("created_at", startOfDay.toISOString());

  const remaining = Math.max(0, DAILY_QUESTION_LIMIT - (usedToday ?? 0));

  return (
    <DashboardShell roleLabel="Student" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div>
          <Link
            href={`/dashboard/student/classes/${classId}`}
            className="text-sm text-slate-500 hover:underline"
          >
            ← {cls.name}
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            AI Tutor — {cls.grade_levels?.label} {cls.subjects?.name}
          </h2>
          <p className="text-xs text-slate-500">
            This is an AI, not a person — it&apos;s here to help you
            understand, not to just give answers. Always check important work
            with your teacher.
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          {messages.length === 0 && (
            <p className="text-sm text-slate-400">
              Ask a question about {cls.subjects?.name ?? "this class"} to
              get started.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-auto max-w-[85%] rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
                  : "mr-auto max-w-[85%] whitespace-pre-wrap rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-800"
              }
            >
              {m.content}
            </div>
          ))}
        </div>

        {remaining > 0 ? (
          <form action={askTutor} className="flex flex-col gap-2">
            <input
              type="hidden"
              name="conversationId"
              value={conversationId}
            />
            <input type="hidden" name="classId" value={classId} />
            <textarea
              name="question"
              required
              rows={3}
              placeholder="Ask a question in your own words…"
              className={inputClass}
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                {remaining} question{remaining === 1 ? "" : "s"} left today
              </p>
              <button type="submit" className={`${buttonClass} w-fit`}>
                Ask
              </button>
            </div>
          </form>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
            You&apos;ve used all {DAILY_QUESTION_LIMIT} tutor questions for
            today — come back tomorrow!
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
