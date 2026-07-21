import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { smallButtonClass } from "@/components/form-styles";
import { createOrOpenSyllabus } from "@/app/dashboard/syllabus/actions";
import AssignmentsSection from "./AssignmentsSection";
import ExamsSection from "./ExamsSection";
import AttendanceSection from "./AttendanceSection";
import AnnouncementsSection from "./AnnouncementsSection";
import type {
  Announcement,
  Assignment,
  Exam,
  RosterStudent,
  UnitOption,
} from "./types";

type ClassDetail = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  subject_id: string;
  grade_level_id: number;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
};

export default async function TeacherClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id } = await params;
  const { date: dateParam } = await searchParams;
  const date = dateParam || new Date().toISOString().slice(0, 10);
  const profile = await requireRole("teacher");
  const supabase = await createClient();

  const { data: classRaw } = await supabase
    .from("classes")
    .select(
      "id, name, school_year, period, subject_id, grade_level_id, subjects(name), grade_levels(label)"
    )
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .single();

  const cls = classRaw as unknown as ClassDetail | null;
  if (!cls) notFound();

  const { data: rosterRaw } = await supabase
    .from("enrollments")
    .select("profiles(id, full_name, email)")
    .eq("class_id", id)
    .eq("status", "active");

  const roster = (
    (rosterRaw ?? []) as unknown as { profiles: RosterStudent | null }[]
  )
    .map((r) => r.profiles)
    .filter((s): s is RosterStudent => s !== null);

  const { data: assignmentsRaw } = await supabase
    .from("assignments")
    .select(
      "id, title, description, due_date, max_points, unit_id, assignment_submissions(id, student_id, content, file_url, submitted_at, score, feedback)"
    )
    .eq("class_id", id)
    .order("due_date");

  const { data: examsRaw } = await supabase
    .from("exams")
    .select(
      `id, title, exam_date, max_points, unit_id, time_limit_minutes, opens_at, closes_at,
       exam_questions(id, question_text, question_type, options, correct_answer, points, negative_points, order_index),
       exam_attempts(id, student_id, started_at, submitted_at, score, feedback, graded_at,
         exam_answers(id, question_id, answer_text, is_correct, points_awarded))`
    )
    .eq("class_id", id)
    .order("exam_date");

  const assignments = (assignmentsRaw ?? []) as unknown as Assignment[];
  const exams = (examsRaw ?? []) as unknown as Exam[];

  const { data: syllabus } = await supabase
    .from("syllabi")
    .select("id")
    .eq("subject_id", cls.subject_id)
    .eq("grade_level_id", cls.grade_level_id)
    .maybeSingle();

  const { data: unitsRaw } = syllabus
    ? await supabase
        .from("syllabus_units")
        .select("id, title")
        .eq("syllabus_id", syllabus.id)
        .order("order_index")
    : { data: null };

  const units = (unitsRaw ?? []) as UnitOption[];

  const { data: attendanceRaw } = await supabase
    .from("attendance")
    .select("student_id, status")
    .eq("class_id", id)
    .eq("date", date);

  const attendanceByStudent = new Map(
    (attendanceRaw ?? []).map((a) => [a.student_id, a.status])
  );

  const { data: announcementsRaw } = await supabase
    .from("announcements")
    .select("id, title, body, created_at")
    .eq("class_id", id)
    .order("created_at", { ascending: false });

  const announcements = (announcementsRaw ?? []) as Announcement[];

  return (
    <DashboardShell roleLabel="Teacher" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/teacher"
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
            {cls.period ? ` · Period ${cls.period}` : ""}
          </p>
        </div>

        <form action={createOrOpenSyllabus} className="self-start">
          <input
            type="hidden"
            name="gradeLevelId"
            value={cls.grade_level_id}
          />
          <input type="hidden" name="subjectId" value={cls.subject_id} />
          <button type="submit" className={smallButtonClass}>
            Post lessons →
          </button>
        </form>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Roster ({roster.length})
          </h3>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {roster.map((s) => (
              <li key={s.id} className="py-2">
                {s.full_name || s.email}
              </li>
            ))}
            {roster.length === 0 && (
              <li className="py-2 text-slate-400">
                No students enrolled yet.
              </li>
            )}
          </ul>
        </section>

        <AttendanceSection
          classId={cls.id}
          date={date}
          roster={roster}
          attendanceByStudent={attendanceByStudent}
        />

        <AnnouncementsSection classId={cls.id} announcements={announcements} />

        <AssignmentsSection
          classId={cls.id}
          roster={roster}
          assignments={assignments}
          units={units}
        />

        <ExamsSection
          classId={cls.id}
          roster={roster}
          exams={exams}
          units={units}
        />
      </div>
    </DashboardShell>
  );
}
