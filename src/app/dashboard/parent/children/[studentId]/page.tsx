import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ProgressBar from "@/components/ProgressBar";

type ChildProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
};

type ChildClass = {
  id: string;
  name: string;
  school_year: string;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
};

type AssignmentRow = {
  id: string;
  title: string;
  due_date: string | null;
  max_points: number;
};

type ExamRow = {
  id: string;
  title: string;
  exam_date: string | null;
  max_points: number;
};

type AttendanceRow = {
  id: string;
  date: string;
  status: string;
};

type FeeRecord = {
  id: string;
  description: string;
  amount_owed: number;
  amount_paid: number;
  due_date: string | null;
};

export default async function ParentChildDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  const profile = await requireRole("parent");
  const supabase = await createClient();

  const { data: childRaw } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("id", studentId)
    .single();

  const child = childRaw as ChildProfile | null;
  if (!child) notFound();

  const { data: enrollmentsRaw } = await supabase
    .from("enrollments")
    .select("classes(id, name, school_year, subjects(name), grade_levels(label))")
    .eq("student_id", studentId)
    .eq("status", "active");

  const classes = (
    (enrollmentsRaw ?? []) as unknown as { classes: ChildClass | null }[]
  )
    .map((e) => e.classes)
    .filter((c): c is ChildClass => c !== null);

  const classSections = await Promise.all(
    classes.map(async (cls) => {
      const { data: assignmentsRaw } = await supabase
        .from("assignments")
        .select("id, title, due_date, max_points")
        .eq("class_id", cls.id);

      const { data: submissionsRaw } = await supabase
        .from("assignment_submissions")
        .select("assignment_id, score, feedback")
        .eq("student_id", studentId);

      const { data: examsRaw } = await supabase
        .from("exams")
        .select("id, title, exam_date, max_points")
        .eq("class_id", cls.id);

      const { data: attemptsRaw } = await supabase
        .from("exam_attempts")
        .select("exam_id, score")
        .eq("student_id", studentId);

      const assignments = (assignmentsRaw ?? []) as AssignmentRow[];
      const exams = (examsRaw ?? []) as ExamRow[];
      const scoreByAssignment = new Map(
        (submissionsRaw ?? []).map((s) => [s.assignment_id, s])
      );
      const scoreByExam = new Map(
        (attemptsRaw ?? []).map((a) => [a.exam_id, a.score])
      );

      let earned = 0;
      let possible = 0;
      for (const a of assignments) {
        const s = scoreByAssignment.get(a.id);
        if (s?.score != null) {
          earned += s.score;
          possible += a.max_points;
        }
      }
      for (const e of exams) {
        const score = scoreByExam.get(e.id);
        if (score != null) {
          earned += score;
          possible += e.max_points;
        }
      }
      const percent = possible > 0 ? Math.round((earned / possible) * 100) : null;

      return { cls, assignments, exams, scoreByAssignment, scoreByExam, percent };
    })
  );

  const { data: attendanceRaw } = await supabase
    .from("attendance")
    .select("id, date, status")
    .eq("student_id", studentId)
    .order("date", { ascending: false })
    .limit(20);

  const attendance = (attendanceRaw ?? []) as AttendanceRow[];
  const attendanceCounts = attendance.reduce<Record<string, number>>(
    (acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const { data: feesRaw } = await supabase
    .from("fee_records")
    .select("id, description, amount_owed, amount_paid, due_date")
    .eq("student_id", studentId)
    .order("due_date");

  const fees = (feesRaw ?? []) as FeeRecord[];
  const totalOwed = fees.reduce((sum, f) => sum + f.amount_owed, 0);
  const totalPaid = fees.reduce((sum, f) => sum + f.amount_paid, 0);

  return (
    <DashboardShell roleLabel="Parent" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/parent"
            className="text-sm text-slate-500 hover:underline"
          >
            ← Your children
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {child.full_name || child.email}
          </h2>
        </div>

        {classSections.map(({ cls, assignments, exams, scoreByAssignment, scoreByExam, percent }) => (
          <section
            key={cls.id}
            className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="mb-1 text-sm font-semibold text-slate-900">
              {cls.name}
            </h3>
            <p className="mb-3 text-xs text-slate-500">
              {cls.grade_levels?.label} · {cls.subjects?.name} ·{" "}
              {cls.school_year}
            </p>

            <div className="mb-4">
              <ProgressBar percent={percent} />
            </div>

            <ul className="flex flex-col divide-y divide-slate-100 text-sm">
              {assignments.map((a) => {
                const s = scoreByAssignment.get(a.id);
                return (
                  <li key={a.id} className="flex justify-between py-2">
                    <span>{a.title}</span>
                    <span className="text-slate-500">
                      {s?.score != null
                        ? `${s.score}/${a.max_points}`
                        : a.due_date
                          ? `Due ${a.due_date}`
                          : "Not graded yet"}
                    </span>
                  </li>
                );
              })}
              {exams.map((e) => {
                const score = scoreByExam.get(e.id);
                return (
                  <li key={e.id} className="flex justify-between py-2">
                    <span>{e.title} (exam)</span>
                    <span className="text-slate-500">
                      {score != null
                        ? `${score}/${e.max_points}`
                        : e.exam_date
                          ? `On ${e.exam_date}`
                          : "Not graded yet"}
                    </span>
                  </li>
                );
              })}
              {assignments.length === 0 && exams.length === 0 && (
                <li className="py-2 text-slate-400">Nothing here yet.</li>
              )}
            </ul>
          </section>
        ))}

        {classSections.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            Not enrolled in any classes yet.
          </p>
        )}

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Attendance
          </h3>
          <p className="mb-3 text-xs text-slate-500">
            {Object.entries(attendanceCounts)
              .map(([status, count]) => `${count} ${status}`)
              .join(" · ") || "No attendance recorded yet."}
          </p>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {attendance.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span>{a.date}</span>
                <span className="capitalize text-slate-500">{a.status}</span>
              </li>
            ))}
            {attendance.length === 0 && (
              <li className="py-2 text-slate-400">Nothing recorded yet.</li>
            )}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Fees</h3>
            <p className="text-xs text-slate-500">
              Balance: ${(totalOwed - totalPaid).toFixed(2)}
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {fees.map((f) => (
              <li key={f.id} className="flex flex-col gap-0.5 py-2">
                <div className="flex justify-between">
                  <span>{f.description}</span>
                  <span className="text-slate-500">
                    ${f.amount_paid.toFixed(2)} / ${f.amount_owed.toFixed(2)}
                  </span>
                </div>
                {f.due_date && (
                  <span className="text-xs text-slate-400">
                    Due {f.due_date}
                  </span>
                )}
              </li>
            ))}
            {fees.length === 0 && (
              <li className="py-2 text-slate-400">No fee records yet.</li>
            )}
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}
