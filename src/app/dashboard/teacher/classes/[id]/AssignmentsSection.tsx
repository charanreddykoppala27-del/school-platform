import {
  createAssignment,
  deleteAssignment,
  setAssignmentScore,
} from "./actions";
import {
  inputClass,
  smallButtonClass,
  smallOutlineButtonClass,
  dangerButtonClass,
} from "@/components/form-styles";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import type { Assignment, RosterStudent, UnitOption } from "./types";

export default function AssignmentsSection({
  classId,
  roster,
  assignments,
  units,
}: {
  classId: string;
  roster: RosterStudent[];
  assignments: Assignment[];
  units: UnitOption[];
}) {
  const unitTitleById = new Map(units.map((u) => [u.id, u.title]));
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        Assignments
      </h3>

      <div className="mb-4 flex flex-col gap-3">
        {assignments.map((a) => {
          const scoreByStudent = new Map(
            a.assignment_submissions.map((s) => [s.student_id, s])
          );

          return (
            <details key={a.id} className="rounded-md border border-slate-200">
              <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
                <span className="text-sm font-medium text-slate-900">
                  {a.title}
                </span>
                <span className="text-xs text-slate-500">
                  {a.due_date ? `Due ${a.due_date}` : "No due date"} ·{" "}
                  {a.max_points} pts
                  {a.unit_id && unitTitleById.has(a.unit_id)
                    ? ` · ${unitTitleById.get(a.unit_id)}`
                    : ""}
                </span>
              </summary>

              <div className="border-t border-slate-100 px-3 py-3">
                {a.description && (
                  <p className="mb-3 text-sm text-slate-600">
                    {a.description}
                  </p>
                )}

                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Scores
                </p>
                <div className="mb-3 flex flex-col divide-y divide-slate-100">
                  {roster.map((student) => {
                    const submission = scoreByStudent.get(student.id);
                    return (
                      <div key={student.id} className="flex flex-col gap-1 py-2 text-sm">
                        <span className="font-medium text-slate-900">
                          {student.full_name || student.email}
                          {submission?.submitted_at && (
                            <span className="ml-2 text-xs font-normal text-slate-400">
                              Submitted{" "}
                              {new Date(submission.submitted_at).toLocaleString()}
                            </span>
                          )}
                        </span>

                        {submission?.content && (
                          <p className="rounded-md bg-slate-50 p-2 text-slate-700">
                            {submission.content}
                          </p>
                        )}
                        {submission?.file_url && (
                          <a
                            href={submission.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-slate-700 underline"
                          >
                            {submission.file_url}
                          </a>
                        )}
                        {!submission?.content && !submission?.file_url && (
                          <p className="text-xs text-slate-400">
                            No submission yet.
                          </p>
                        )}

                        <form
                          action={setAssignmentScore}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="hidden"
                            name="assignmentId"
                            value={a.id}
                          />
                          <input
                            type="hidden"
                            name="studentId"
                            value={student.id}
                          />
                          <input type="hidden" name="classId" value={classId} />
                          <input
                            type="number"
                            name="score"
                            step="0.01"
                            defaultValue={submission?.score ?? ""}
                            placeholder="Score"
                            className={`${inputClass} w-20`}
                          />
                          <input
                            name="feedback"
                            defaultValue={submission?.feedback ?? ""}
                            placeholder="Feedback"
                            className={`${inputClass} w-40`}
                          />
                          <button
                            type="submit"
                            className={smallOutlineButtonClass}
                          >
                            Save
                          </button>
                        </form>
                      </div>
                    );
                  })}
                  {roster.length === 0 && (
                    <p className="py-2 text-xs text-slate-400">
                      No students enrolled yet.
                    </p>
                  )}
                </div>

                <form action={deleteAssignment}>
                  <input type="hidden" name="assignmentId" value={a.id} />
                  <input type="hidden" name="classId" value={classId} />
                  <ConfirmSubmitButton
                    confirmMessage={`Delete assignment "${a.title}"?`}
                    className={dangerButtonClass}
                  >
                    Delete assignment
                  </ConfirmSubmitButton>
                </form>
              </div>
            </details>
          );
        })}

        {assignments.length === 0 && (
          <p className="text-sm text-slate-400">No assignments yet.</p>
        )}
      </div>

      <details className="rounded-md border border-slate-200 p-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-700">
          + Add assignment
        </summary>
        <form action={createAssignment} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="classId" value={classId} />
          <input
            name="title"
            required
            placeholder="Assignment title"
            className={inputClass}
          />
          <textarea
            name="description"
            rows={2}
            placeholder="Description"
            className={inputClass}
          />
          <div className="flex gap-2">
            <input type="date" name="dueDate" className={inputClass} />
            <input
              type="number"
              name="maxPoints"
              defaultValue={100}
              className={inputClass}
            />
          </div>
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
            Add assignment
          </button>
        </form>
      </details>
    </section>
  );
}
