import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { inputClass, smallOutlineButtonClass, buttonClass } from "@/components/form-styles";
import { saveExamAnswer, finishExamAttempt } from "./actions";
import ExamTimer from "./ExamTimer";
import type { Attempt, AttemptQuestion, ExamMeta } from "./types";

export default async function TakeExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ examId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { examId } = await params;
  const { error: errorParam } = await searchParams;
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: examRaw } = await supabase
    .from("exams")
    .select(
      "id, title, max_points, time_limit_minutes, opens_at, closes_at, class_id"
    )
    .eq("id", examId)
    .single();

  const exam = examRaw as ExamMeta | null;

  if (!exam) {
    return (
      <DashboardShell roleLabel="Student" name={profile.full_name}>
        <div className="mx-auto max-w-2xl">
          <Link
            href="/dashboard/student"
            className="text-sm text-slate-500 hover:underline"
          >
            ← Your classes
          </Link>
          <p className="mt-4 text-sm text-slate-500">
            Exam not found, or you&apos;re not enrolled in this class.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const { data: attemptRaw, error: startError } = await supabase.rpc(
    "start_exam_attempt",
    { p_exam_id: examId }
  );
  const attempt = attemptRaw as Attempt | null;

  if (startError || !attempt) {
    return (
      <DashboardShell roleLabel="Student" name={profile.full_name}>
        <div className="mx-auto max-w-2xl">
          <Link
            href="/dashboard/student"
            className="text-sm text-slate-500 hover:underline"
          >
            ← Your classes
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {exam.title}
          </h2>
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {startError?.message || "This exam isn't available right now."}
          </p>
        </div>
      </DashboardShell>
    );
  }

  const { data: questionsRaw } = await supabase.rpc(
    "get_exam_attempt_questions",
    { p_attempt_id: attempt.id }
  );
  const questions = (questionsRaw ?? []) as AttemptQuestion[];

  const isSubmitted = attempt.submitted_at !== null;

  const gradedAnswers = new Map<
    string,
    { is_correct: boolean | null; points_awarded: number | null }
  >();
  if (isSubmitted) {
    const { data: answersRaw } = await supabase
      .from("exam_answers")
      .select("question_id, is_correct, points_awarded")
      .eq("attempt_id", attempt.id);
    for (const a of answersRaw ?? []) {
      gradedAnswers.set(a.question_id, {
        is_correct: a.is_correct,
        points_awarded: a.points_awarded,
      });
    }
  }

  const deadline =
    !isSubmitted && exam.time_limit_minutes != null
      ? new Date(
          new Date(attempt.started_at).getTime() +
            exam.time_limit_minutes * 60000
        ).toISOString()
      : null;

  return (
    <DashboardShell roleLabel="Student" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/student"
            className="text-sm text-slate-500 hover:underline"
          >
            ← Your classes
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {exam.title}
          </h2>
          <p className="text-sm text-slate-500">{exam.max_points} points</p>
        </div>

        {errorParam && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorParam}
          </p>
        )}

        {deadline && (
          <ExamTimer
            deadline={deadline}
            attemptId={attempt.id}
            examId={examId}
          />
        )}

        {isSubmitted ? (
          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-1 text-sm font-semibold text-slate-900">
              {attempt.graded_at ? "Final result" : "Submitted — pending review"}
            </h3>
            <p className="mb-4 text-2xl font-semibold text-slate-900">
              {attempt.score ?? 0}
              <span className="text-sm font-normal text-slate-500">
                {" "}
                / {exam.max_points}
              </span>
            </p>
            {attempt.feedback && (
              <p className="mb-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                {attempt.feedback}
              </p>
            )}

            <div className="flex flex-col gap-3">
              {questions.map((q, i) => {
                const graded = gradedAnswers.get(q.question_id);
                return (
                  <div
                    key={q.question_id}
                    className="rounded-md bg-slate-50 p-3 text-sm"
                  >
                    <p className="font-medium text-slate-900">
                      {i + 1}. {q.question_text}
                    </p>
                    <p className="mt-1 text-slate-600">
                      Your answer:{" "}
                      {q.my_answer || (
                        <span className="text-slate-400">
                          No answer given.
                        </span>
                      )}
                    </p>
                    {graded?.is_correct !== null &&
                      graded?.is_correct !== undefined && (
                        <p
                          className={`mt-1 text-xs font-medium ${
                            graded.is_correct
                              ? "text-green-700"
                              : "text-red-600"
                          }`}
                        >
                          {graded.is_correct ? "Correct" : "Incorrect"}
                        </p>
                      )}
                    <p className="mt-1 text-xs text-slate-500">
                      {graded?.points_awarded != null
                        ? `${graded.points_awarded} / ${q.points} pts`
                        : "Pending review"}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {questions.map((q, i) => (
                <div
                  key={q.question_id}
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <p className="mb-2 text-sm font-medium text-slate-900">
                    {i + 1}. {q.question_text}{" "}
                    <span className="text-xs text-slate-400">
                      ({q.points} pt{q.points === 1 ? "" : "s"})
                    </span>
                  </p>
                  <form action={saveExamAnswer} className="flex flex-col gap-2">
                    <input type="hidden" name="attemptId" value={attempt.id} />
                    <input type="hidden" name="questionId" value={q.question_id} />
                    <input type="hidden" name="examId" value={examId} />

                    {q.question_type === "multiple_choice" && q.options && (
                      <div className="flex flex-col gap-1">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className="flex items-center gap-2 text-sm text-slate-700"
                          >
                            <input
                              type="radio"
                              name="answerText"
                              value={opt}
                              defaultChecked={q.my_answer === opt}
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    )}

                    {q.question_type === "true_false" && (
                      <div className="flex gap-4">
                        {["True", "False"].map((opt) => (
                          <label
                            key={opt}
                            className="flex items-center gap-2 text-sm text-slate-700"
                          >
                            <input
                              type="radio"
                              name="answerText"
                              value={opt}
                              defaultChecked={q.my_answer === opt}
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    )}

                    {q.question_type === "short_answer" && (
                      <input
                        name="answerText"
                        defaultValue={q.my_answer ?? ""}
                        className={inputClass}
                      />
                    )}

                    {q.question_type === "essay" && (
                      <textarea
                        name="answerText"
                        rows={4}
                        defaultValue={q.my_answer ?? ""}
                        className={inputClass}
                      />
                    )}

                    <button
                      type="submit"
                      className={`${smallOutlineButtonClass} w-fit`}
                    >
                      Save answer
                    </button>
                  </form>
                </div>
              ))}

              {questions.length === 0 && (
                <p className="text-sm text-slate-400">
                  This exam has no questions yet.
                </p>
              )}
            </div>

            <form action={finishExamAttempt}>
              <input type="hidden" name="attemptId" value={attempt.id} />
              <input type="hidden" name="examId" value={examId} />
              <ConfirmSubmitButton
                confirmMessage="Submit this exam? You won't be able to change your answers after this."
                className={buttonClass}
              >
                Submit exam
              </ConfirmSubmitButton>
            </form>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
