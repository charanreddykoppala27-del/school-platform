import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import {
  inputClass,
  buttonClass,
  smallOutlineButtonClass,
  dangerButtonClass,
} from "@/components/form-styles";
import {
  updateClass,
  deleteClass,
  enrollStudent,
  unenrollStudent,
} from "../actions";

type ClassDetail = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  teacher_id: string | null;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
};

type Enrollment = {
  id: string;
  profiles: { id: string; full_name: string | null; email: string | null } | null;
};

export default async function AdminClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: classRaw } = await supabase
    .from("classes")
    .select(
      "id, name, school_year, period, teacher_id, subjects(name), grade_levels(label)"
    )
    .eq("id", id)
    .single();

  const cls = classRaw as unknown as ClassDetail | null;
  if (!cls) notFound();

  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "teacher")
    .order("full_name");

  const { data: enrollmentsRaw } = await supabase
    .from("enrollments")
    .select("id, profiles(id, full_name, email)")
    .eq("class_id", id)
    .eq("status", "active");

  const enrollments = enrollmentsRaw as unknown as Enrollment[] | null;
  const enrolledIds = new Set(
    (enrollments ?? []).map((e) => e.profiles?.id).filter(Boolean)
  );

  const { data: allStudents } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "student")
    .order("full_name");

  const availableStudents = (allStudents ?? []).filter(
    (s) => !enrolledIds.has(s.id)
  );

  const { data: attendanceRaw } = await supabase
    .from("attendance")
    .select("student_id, status")
    .eq("class_id", id);

  const attendanceCountsByStudent = new Map<string, Record<string, number>>();
  for (const a of attendanceRaw ?? []) {
    const counts = attendanceCountsByStudent.get(a.student_id) ?? {};
    counts[a.status] = (counts[a.status] ?? 0) + 1;
    attendanceCountsByStudent.set(a.student_id, counts);
  }

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/admin/classes"
            className="text-sm text-slate-500 hover:underline"
          >
            ← All classes
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {cls.name}
          </h2>
          <p className="text-sm text-slate-500">
            {cls.grade_levels?.label} · {cls.subjects?.name}
          </p>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            Class details
          </h3>
          <form action={updateClass} className="flex flex-col gap-4">
            <input type="hidden" name="classId" value={cls.id} />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                name="name"
                required
                defaultValue={cls.name}
                className={inputClass}
              />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  School year
                </label>
                <input
                  name="schoolYear"
                  required
                  defaultValue={cls.school_year}
                  className={inputClass}
                />
              </div>
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Period
                </label>
                <input
                  name="period"
                  defaultValue={cls.period ?? ""}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Teacher
              </label>
              <select
                name="teacherId"
                defaultValue={cls.teacher_id ?? ""}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              >
                <option value="">Unassigned</option>
                {teachers?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name || t.email}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonClass}>
              Save
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            Roster ({enrollments?.length ?? 0})
          </h3>

          <ul className="mb-4 flex flex-col divide-y divide-slate-100">
            {enrollments?.map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between py-2 text-sm"
              >
                <span>{e.profiles?.full_name || e.profiles?.email}</span>
                <form action={unenrollStudent}>
                  <input type="hidden" name="classId" value={cls.id} />
                  <input type="hidden" name="enrollmentId" value={e.id} />
                  <button
                    type="submit"
                    className="text-xs text-slate-400 hover:text-red-600"
                  >
                    Remove
                  </button>
                </form>
              </li>
            ))}
            {(!enrollments || enrollments.length === 0) && (
              <li className="py-2 text-sm text-slate-400">
                No students enrolled yet.
              </li>
            )}
          </ul>

          <form action={enrollStudent} className="flex gap-2">
            <input type="hidden" name="classId" value={cls.id} />
            <select
              name="studentId"
              required
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select a student…</option>
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.email}
                </option>
              ))}
            </select>
            <button type="submit" className={smallOutlineButtonClass}>
              Enroll
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            Attendance
          </h3>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {enrollments?.map((e) => {
              const counts = e.profiles
                ? attendanceCountsByStudent.get(e.profiles.id)
                : undefined;
              const summary = counts
                ? Object.entries(counts)
                    .map(([status, count]) => `${count} ${status}`)
                    .join(" · ")
                : "No records yet";
              return (
                <li key={e.id} className="flex justify-between py-2">
                  <span>{e.profiles?.full_name || e.profiles?.email}</span>
                  <span className="text-slate-500">{summary}</span>
                </li>
              );
            })}
            {(!enrollments || enrollments.length === 0) && (
              <li className="py-2 text-slate-400">
                No students enrolled yet.
              </li>
            )}
          </ul>
        </section>

        <form action={deleteClass} className="self-start">
          <input type="hidden" name="classId" value={cls.id} />
          <ConfirmSubmitButton
            confirmMessage={`Delete class "${cls.name}"? This removes its roster, assignments, and exams too.`}
            className={dangerButtonClass}
          >
            Delete class
          </ConfirmSubmitButton>
        </form>
      </div>
    </DashboardShell>
  );
}
