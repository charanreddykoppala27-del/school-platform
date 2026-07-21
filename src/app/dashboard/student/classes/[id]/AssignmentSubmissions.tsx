import { submitAssignmentWork } from "./actions";
import { inputClass, smallButtonClass } from "@/components/form-styles";

type Submission = {
  content: string | null;
  file_url: string | null;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
};

export type AssignmentDetail = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  max_points: number;
  assignment_submissions: Submission[];
};

export default function AssignmentSubmissions({
  classId,
  assignments,
}: {
  classId: string;
  assignments: AssignmentDetail[];
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        Assignments
      </h3>
      <div className="flex flex-col gap-3">
        {assignments.map((a) => {
          const submission = a.assignment_submissions[0];
          return (
            <details
              key={a.id}
              className="rounded-md border border-slate-200 p-3"
            >
              <summary className="cursor-pointer text-sm font-medium text-slate-900">
                {a.title}
                <span className="ml-2 text-xs font-normal text-slate-500">
                  {a.due_date ? `Due ${a.due_date}` : "No due date"}
                  {submission?.submitted_at ? " · Submitted" : ""}
                  {submission?.score != null
                    ? ` · ${submission.score}/${a.max_points}`
                    : ""}
                </span>
              </summary>

              <div className="mt-3 flex flex-col gap-3 text-sm">
                {a.description && (
                  <p className="text-slate-600">{a.description}</p>
                )}

                {submission?.score != null && (
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="font-medium text-slate-900">
                      Score: {submission.score} / {a.max_points}
                    </p>
                    {submission.feedback && (
                      <p className="mt-1 text-slate-600">
                        {submission.feedback}
                      </p>
                    )}
                  </div>
                )}

                <form
                  action={submitAssignmentWork}
                  className="flex flex-col gap-2"
                >
                  <input type="hidden" name="assignmentId" value={a.id} />
                  <input type="hidden" name="classId" value={classId} />
                  <textarea
                    name="content"
                    rows={4}
                    defaultValue={submission?.content ?? ""}
                    placeholder="Type your answer here"
                    className={inputClass}
                  />
                  <input
                    name="fileUrl"
                    defaultValue={submission?.file_url ?? ""}
                    placeholder="Link to a file (Google Drive, etc.) — optional"
                    className={inputClass}
                  />
                  <button type="submit" className={`${smallButtonClass} w-fit`}>
                    {submission?.submitted_at ? "Update submission" : "Submit"}
                  </button>
                  {submission?.submitted_at && (
                    <p className="text-xs text-slate-400">
                      Last submitted{" "}
                      {new Date(submission.submitted_at).toLocaleString()}
                    </p>
                  )}
                </form>
              </div>
            </details>
          );
        })}
        {assignments.length === 0 && (
          <p className="text-sm text-slate-400">No assignments yet.</p>
        )}
      </div>
    </section>
  );
}
