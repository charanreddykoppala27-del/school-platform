import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ProgressBar from "@/components/ProgressBar";
import { smallButtonClass } from "@/components/form-styles";
import { computeUnitProgress, type ScorableItem } from "@/utils/progress";
import ReadOnlySyllabus from "./ReadOnlySyllabus";
import AssignmentSubmissions, {
  type AssignmentDetail,
} from "./AssignmentSubmissions";
import type { Unit } from "@/app/dashboard/syllabus/types";

type ClassDetail = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  subject_id: string;
  grade_level_id: number;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
  teacher: { full_name: string | null } | null;
};

type AssignmentRow = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  max_points: number;
  unit_id: string | null;
  assignment_submissions: {
    content: string | null;
    file_url: string | null;
    submitted_at: string | null;
    score: number | null;
    feedback: string | null;
  }[];
};

type ExamRow = {
  id: string;
  title: string;
  exam_date: string | null;
  max_points: number;
  unit_id: string | null;
  exam_attempts: { score: number | null }[];
};

function isUpcoming(dateStr: string | null, now: number) {
  if (!dateStr) return true;
  return new Date(dateStr).getTime() >= now;
}

export default async function StudentClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: classRaw } = await supabase
    .from("classes")
    .select(
      "id, name, school_year, period, subject_id, grade_level_id, subjects(name), grade_levels(label), teacher:profiles!teacher_id(full_name)"
    )
    .eq("id", id)
    .single();

  const cls = classRaw as unknown as ClassDetail | null;
  if (!cls) notFound();

  const { data: syllabus } = await supabase
    .from("syllabi")
    .select("id")
    .eq("subject_id", cls.subject_id)
    .eq("grade_level_id", cls.grade_level_id)
    .maybeSingle();

  const { data: unitsRaw } = syllabus
    ? await supabase
        .from("syllabus_units")
        .select(
          `id, title, description, start_date, end_date, order_index,
           unit_standards(standards(id, code, description)),
           lessons(id, title, description, objectives, lesson_date, order_index,
             lesson_resources(id, label, url, order_index))`
        )
        .eq("syllabus_id", syllabus.id)
        .order("order_index")
    : { data: null };

  const units: Unit[] = (unitsRaw ?? []).map((u) => ({
    ...u,
    lessons: [...(u.lessons ?? [])]
      .sort((a, b) => a.order_index - b.order_index)
      .map((l) => ({
        ...l,
        lesson_resources: [...(l.lesson_resources ?? [])].sort(
          (a, b) => a.order_index - b.order_index
        ),
      })),
  })) as unknown as Unit[];

  const unitTitleById = new Map(units.map((u) => [u.id, u.title]));

  const { data: assignmentsRaw } = await supabase
    .from("assignments")
    .select(
      "id, title, description, due_date, max_points, unit_id, assignment_submissions(content, file_url, submitted_at, score, feedback)"
    )
    .eq("class_id", id);

  const { data: examsRaw } = await supabase
    .from("exams")
    .select("id, title, exam_date, max_points, unit_id, exam_attempts(score)")
    .eq("class_id", id);

  const assignments = (assignmentsRaw ?? []) as unknown as AssignmentRow[];
  const exams = (examsRaw ?? []) as unknown as ExamRow[];

  const now = Date.now();
  const upcomingAssignments = assignments.filter((a) =>
    isUpcoming(a.due_date, now)
  );
  const pastAssignments = assignments.filter(
    (a) => !isUpcoming(a.due_date, now)
  );
  const upcomingExams = exams.filter((e) => isUpcoming(e.exam_date, now));
  const pastExams = exams.filter((e) => !isUpcoming(e.exam_date, now));

  const gradableItems: ScorableItem[] = [
    ...assignments.map((a) => ({
      unit_id: a.unit_id,
      max_points: a.max_points,
      score: a.assignment_submissions[0]?.score ?? null,
    })),
    ...exams.map((e) => ({
      unit_id: e.unit_id,
      max_points: e.max_points,
      score: e.exam_attempts[0]?.score ?? null,
    })),
  ];
  const unitProgress = computeUnitProgress(gradableItems);

  return (
    <DashboardShell roleLabel="Student" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/student"
            className="text-sm text-slate-500 hover:underline"
          >
            ← Your classes
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {cls.name}
          </h2>
          <p className="text-sm text-slate-500">
            {cls.grade_levels?.label} · {cls.subjects?.name} ·{" "}
            {cls.school_year}
            {cls.period ? ` · Period ${cls.period}` : ""} ·{" "}
            {cls.teacher?.full_name || "Unassigned teacher"}
          </p>
        </div>

        <Link
          href={`/dashboard/student/tutor/${id}`}
          className={`${smallButtonClass} w-fit`}
        >
          Ask the AI Tutor →
        </Link>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Progress by unit
          </h3>
          {unitProgress.length === 0 ? (
            <p className="text-sm text-slate-400">
              No graded work yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {unitProgress.map((up) => (
                <div key={up.unitId ?? "general"}>
                  <p className="mb-1 text-sm text-slate-700">
                    {up.unitId
                      ? unitTitleById.get(up.unitId) ?? "Unit"
                      : "General (no unit)"}
                  </p>
                  <ProgressBar percent={up.percent} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Upcoming
          </h3>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {upcomingAssignments.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span>{a.title}</span>
                <span className="text-slate-500">
                  {a.due_date ? `Due ${a.due_date}` : "No due date"}
                </span>
              </li>
            ))}
            {upcomingExams.map((e) => (
              <li key={e.id} className="flex justify-between py-2">
                <Link
                  href={`/dashboard/student/exams/${e.id}`}
                  className="text-slate-900 underline underline-offset-2"
                >
                  {e.title} (exam)
                </Link>
                <span className="text-slate-500">
                  {e.exam_date ? `On ${e.exam_date}` : "No date"}
                </span>
              </li>
            ))}
            {upcomingAssignments.length === 0 && upcomingExams.length === 0 && (
              <li className="py-2 text-slate-400">Nothing upcoming.</li>
            )}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Past scores
          </h3>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {pastAssignments.map((a) => {
              const submission = a.assignment_submissions[0];
              return (
                <li key={a.id} className="flex justify-between py-2">
                  <span>{a.title}</span>
                  <span className="text-slate-500">
                    {submission?.score != null
                      ? `${submission.score}/${a.max_points}`
                      : "Not graded yet"}
                  </span>
                </li>
              );
            })}
            {pastExams.map((e) => {
              const attempt = e.exam_attempts[0];
              return (
                <li key={e.id} className="flex justify-between py-2">
                  <Link
                    href={`/dashboard/student/exams/${e.id}`}
                    className="text-slate-900 underline underline-offset-2"
                  >
                    {e.title} (exam)
                  </Link>
                  <span className="text-slate-500">
                    {attempt?.score != null
                      ? `${attempt.score}/${e.max_points}`
                      : "Not graded yet"}
                  </span>
                </li>
              );
            })}
            {pastAssignments.length === 0 && pastExams.length === 0 && (
              <li className="py-2 text-slate-400">Nothing here yet.</li>
            )}
          </ul>
        </section>

        <AssignmentSubmissions
          classId={id}
          assignments={assignments as unknown as AssignmentDetail[]}
        />

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Syllabus & lessons
          </h3>
          <ReadOnlySyllabus units={units} />
        </section>
      </div>
    </DashboardShell>
  );
}
