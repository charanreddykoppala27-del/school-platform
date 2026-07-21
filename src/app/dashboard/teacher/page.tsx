import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";

type TeacherClassRow = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
  enrollments: { id: string }[] | null;
};

export default async function TeacherDashboard() {
  const profile = await requireRole("teacher");
  const supabase = await createClient();

  const { data: classesRaw } = await supabase
    .from("classes")
    .select(
      "id, name, school_year, period, subjects(name), grade_levels(label), enrollments(id)"
    )
    .eq("teacher_id", profile.id)
    .order("school_year", { ascending: false });

  const classes = classesRaw as unknown as TeacherClassRow[] | null;

  return (
    <DashboardShell roleLabel="Teacher" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">
          Your classes
        </h2>

        {!classes || classes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            You haven&apos;t been assigned any classes yet — an admin needs to
            do that from the Classes page.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {classes.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/teacher/classes/${c.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow"
                >
                  <p className="font-medium text-slate-900">{c.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {c.grade_levels?.label} · {c.subjects?.name} ·{" "}
                    {c.school_year}
                    {c.period ? ` · Period ${c.period}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.enrollments?.length ?? 0} student
                    {c.enrollments?.length === 1 ? "" : "s"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
