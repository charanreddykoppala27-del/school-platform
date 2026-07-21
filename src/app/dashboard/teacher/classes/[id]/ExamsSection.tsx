import {
  createExam,
  deleteExam,
  addExamQuestion,
  deleteExamQuestion,
  setExamScore,
  gradeWrittenAnswer,
  saveAttemptFeedback,
} from "./actions";
import {
  inputClass,
  smallButtonClass,
  smallOutlineButtonClass,
  dangerButtonClass,
} from "@/components/form-styles";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import type { Exam, RosterStudent, UnitOption } from "./types";

const QUESTION_TYPES = [
  "multiple_choice",
  "true_false",
  "short_answer",
  "essay",
] as const;

const WRITTEN_TYPES = new Set(["short_answer", "essay"]);

function formatDateTime(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString();
}

export default function ExamsSection({
  classId,
  roster,
  exams,
  units,
}: {
  classId: string;
  roster: RosterStudent[];
  exams: Exam[];
  units: UnitOption[];
}) {
  const unitTitleById = new Map(units.map((u) => [u.id, u.title]));
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Exams</h3>

      <div className="mb-4 flex flex-col gap-3">
        {exams.map((exam) => {
          const attemptByStudent = new Map(
            exam.exam_attempts.map((a) => [a.student_id, a])
          );
          const questionById = new Map(exam.exam_questions.map((q) => [q.id, q]));
          const sortedQuestions = [...exam.exam_questions].sort(
            (a, b) => a.order_index - b.order_index
          );

          return (
            <details key={exam.id} className="rounded-md border border-slate-200">
              <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
                <span className="text-sm font-medium text-slate-900">
                  {exam.title}
                </span>
                <span className="text-xs text-slate-500">
                  {exam.exam_date ? `On ${exam.exam_date}` : "No date"} ·{" "}
                  {exam.max_points} pts
                  {exam.time_limit_minutes
                    ? ` · ${exam.time_limit_minutes} min limit`
                    : ""}
                  {exam.unit_id && unitTitleById.has(exam.unit_id)
                    ? ` · ${unitTitleById.get(exam.unit_id)}`
                    : ""}
                </span>
              </summary>

              <div className="border-t border-slate-100 px-3 py-3">
                {(exam.opens_at || exam.closes_at) && (
                  <p className="mb-3 text-xs text-slate-500">
                    {exam.opens_at ? `Opens ${formatDateTime(exam.opens_at)}` : "Opens anytime"}
                    {" – "}
                    {exam.closes_at ? `Closes ${formatDateTime(exam.closes_at)}` : "No close time"}
                  </p>
                )}

                <div className="mb-4">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Questions ({sortedQuestions.length})
                  </p>
                  <ul className="flex flex-col gap-2">
                    {sortedQuestions.map((q, i) => (
                      <li key={q.id} className="rounded-md bg-slate-50 p-2 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <span>
                            {i + 1}. {q.question_text}{" "}
                            <span className="text-xs text-slate-400">
                              ({q.question_type.replace("_", " ")}, +{q.points}
                              {q.negative_points > 0
                                ? ` / -${q.negative_points}`
                                : ""}{" "}
                              pt{q.points === 1 ? "" : "s"})
                            </span>
                          </span>
                          <form action={deleteExamQuestion}>
                            <input type="hidden" name="questionId" value={q.id} />
                            <input type="hidden" name="classId" value={classId} />
                            <button
                              type="submit"
                              className="shrink-0 text-xs text-slate-400 hover:text-red-600"
                            >
                              Remove
                            </button>
                          </form>
                        </div>
                        {q.options && (
                          <p className="mt-1 text-xs text-slate-500">
                            Options: {q.options.join(", ")}
                          </p>
                        )}
                        {q.correct_answer && (
                          <p className="mt-1 text-xs text-slate-500">
                            Correct answer: {q.correct_answer}
                          </p>
                        )}
                      </li>
                    ))}
                    {sortedQuestions.length === 0 && (
                      <li className="text-xs text-slate-400">
                        No questions yet.
                      </li>
                    )}
                  </ul>

                  <details className="mt-2 rounded-md border border-slate-200 p-2">
                    <summary className="cursor-pointer text-xs font-medium text-slate-700">
                      + Add question
                    </summary>
                    <form
                      action={addExamQuestion}
                      className="mt-2 flex flex-col gap-2"
                    >
                      <input type="hidden" name="examId" value={exam.id} />
                      <input type="hidden" name="classId" value={classId} />
                      <textarea
                        name="questionText"
                        required
                        rows={2}
                        placeholder="Question text"
                        className={inputClass}
                      />
                      <select
                        name="questionType"
                        defaultValue="multiple_choice"
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {QUESTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                      <input
                        name="options"
                        placeholder="Options (comma-separated, multiple choice only)"
                        className={inputClass}
                      />
                      <input
                        name="correctAnswer"
                        placeholder="Correct answer (multiple choice / true-false only)"
                        className={inputClass}
                      />
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="mb-1 block text-xs text-slate-500">
                            Points if correct
                          </label>
                          <input
                            type="number"
                            name="points"
                            defaultValue={1}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="mb-1 block text-xs text-slate-500">
                            Points deducted if wrong
                          </label>
                          <input
                            type="number"
                            name="negativePoints"
                            defaultValue={0}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className={`${smallButtonClass} w-fit`}
                      >
                        Add question
                      </button>
                    </form>
                  </details>
                </div>

                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Attempts & grading
                </p>
                <div className="mb-3 flex flex-col gap-3">
                  {roster.map((student) => {
                    const attempt = attemptByStudent.get(student.id);
                    const writtenAnswers = (attempt?.exam_answers ?? []).filter(
                      (a) => WRITTEN_TYPES.has(questionById.get(a.question_id)?.question_type ?? "")
                    );

                    return (
                      <div
                        key={student.id}
                        className="rounded-md border border-slate-100 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {student.full_name || student.email}
                          </span>
                          <span className="text-xs text-slate-500">
                            {!attempt
                              ? "Not started"
                              : !attempt.submitted_at
                                ? `In progress since ${formatDateTime(attempt.started_at)}`
                                : attempt.graded_at
                                  ? `Graded · ${attempt.score ?? 0}/${exam.max_points}`
                                  : `Submitted · ${attempt.score ?? 0}/${exam.max_points} (pending written review)`}
                          </span>
                        </div>

                        {attempt?.submitted_at && writtenAnswers.length > 0 && (
                          <div className="mt-2 flex flex-col gap-2">
                            {writtenAnswers.map((answer) => {
                              const question = questionById.get(answer.question_id);
                              return (
                                <div
                                  key={answer.id}
                                  className="rounded-md bg-slate-50 p-2 text-sm"
                                >
                                  <p className="text-xs font-medium text-slate-700">
                                    {question?.question_text}
                                  </p>
                                  <p className="mt-1 text-slate-600">
                                    {answer.answer_text || (
                                      <span className="text-slate-400">
                                        No answer given.
                                      </span>
                                    )}
                                  </p>
                                  <form
                                    action={gradeWrittenAnswer}
                                    className="mt-2 flex items-center gap-2"
                                  >
                                    <input type="hidden" name="answerId" value={answer.id} />
                                    <input type="hidden" name="attemptId" value={attempt.id} />
                                    <input type="hidden" name="classId" value={classId} />
                                    <input
                                      type="number"
                                      name="points"
                                      step="0.01"
                                      max={question?.points}
                                      defaultValue={answer.points_awarded ?? ""}
                                      placeholder={`/ ${question?.points ?? "?"}`}
                                      className={`${inputClass} w-24`}
                                    />
                                    <button
                                      type="submit"
                                      className={smallOutlineButtonClass}
                                    >
                                      Save score
                                    </button>
                                  </form>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {attempt?.submitted_at && (
                          <form
                            action={saveAttemptFeedback}
                            className="mt-2 flex items-center gap-2"
                          >
                            <input type="hidden" name="attemptId" value={attempt.id} />
                            <input type="hidden" name="classId" value={classId} />
                            <input
                              name="feedback"
                              defaultValue={attempt.feedback ?? ""}
                              placeholder="Feedback for this student"
                              className={`${inputClass} flex-1`}
                            />
                            <button
                              type="submit"
                              className={smallOutlineButtonClass}
                            >
                              Save feedback
                            </button>
                          </form>
                        )}

                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-slate-400">
                            Override score manually
                          </summary>
                          <form
                            action={setExamScore}
                            className="mt-1 flex items-center gap-2"
                          >
                            <input type="hidden" name="examId" value={exam.id} />
                            <input type="hidden" name="studentId" value={student.id} />
                            <input type="hidden" name="classId" value={classId} />
                            <input
                              type="number"
                              name="score"
                              step="0.01"
                              defaultValue={attempt?.score ?? ""}
                              placeholder="Score"
                              className={`${inputClass} w-20`}
                            />
                            <button
                              type="submit"
                              className={smallOutlineButtonClass}
                            >
                              Save
                            </button>
                          </form>
                        </details>
                      </div>
                    );
                  })}
                  {roster.length === 0 && (
                    <p className="py-2 text-xs text-slate-400">
                      No students enrolled yet.
                    </p>
                  )}
                </div>

                <form action={deleteExam}>
                  <input type="hidden" name="examId" value={exam.id} />
                  <input type="hidden" name="classId" value={classId} />
                  <ConfirmSubmitButton
                    confirmMessage={`Delete exam "${exam.title}"?`}
                    className={dangerButtonClass}
                  >
                    Delete exam
                  </ConfirmSubmitButton>
                </form>
              </div>
            </details>
          );
        })}

        {exams.length === 0 && (
          <p className="text-sm text-slate-400">No exams yet.</p>
        )}
      </div>

      <details className="rounded-md border border-slate-200 p-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-700">
          + Add exam
        </summary>
        <form action={createExam} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="classId" value={classId} />
          <input
            name="title"
            required
            placeholder="Exam title"
            className={inputClass}
          />
          <div className="flex gap-2">
            <input type="date" name="examDate" className={inputClass} />
            <input
              type="number"
              name="maxPoints"
              defaultValue={100}
              className={inputClass}
            />
          </div>
          <label className="text-xs font-medium text-slate-700">
            Time limit (minutes, optional)
          </label>
          <input
            type="number"
            name="timeLimitMinutes"
            placeholder="e.g. 45"
            className={inputClass}
          />
          <label className="text-xs font-medium text-slate-700">
            Opens at (optional)
          </label>
          <input type="datetime-local" name="opensAt" className={inputClass} />
          <label className="text-xs font-medium text-slate-700">
            Closes at (optional)
          </label>
          <input type="datetime-local" name="closesAt" className={inputClass} />
          <select
            name="unitId"
            defaultValue=""
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">No unit (general)</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.title}
              </option>
            ))}
          </select>
          <button type="submit" className={`${smallButtonClass} w-fit`}>
            Add exam
          </button>
        </form>
      </details>
    </section>
  );
}
