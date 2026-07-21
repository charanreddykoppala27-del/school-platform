import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { inputClass, smallButtonClass } from "@/components/form-styles";
import { createClass } from "./actions";

type ClassListRow = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
  teacher: { full_name: string | null } | null;
  enrollments: { id: string }[] | null;
};

export default async function AdminClassesPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: gradeLevels } = await supabase
    .from("grade_levels")
    .select("id, label")
    .order("id");
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, name")
    .order("name");
  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "teacher")
    .order("full_name");
  const { data: classesRaw } = await supabase
    .from("classes")
    .select(
      "id, name, school_year, period, subjects(name), grade_levels(label), teacher:profiles!teacher_id(full_name), enrollments(id)"
    )
    .order("school_year", { ascending: false });

  const classes = classesRaw as unknown as ClassListRow[] | null;

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Create a class
          </h2>
          <form action={createClass} className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                name="name"
                required
                placeholder="5th Grade Math"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Grade
              </label>
              <select
                name="gradeLevelId"
                required
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {gradeLevels?.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Subject
              </label>
              <select
                name="subjectId"
                required
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {subjects?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Teacher
              </label>
              <select
                name="teacherId"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Unassigned</option>
                {teachers?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name || t.email}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                School year
              </label>
              <input
                name="schoolYear"
                required
                placeholder="2026-2027"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Period
              </label>
              <input name="period" placeholder="3" className={inputClass} />
            </div>

            <button type="submit" className={smallButtonClass}>
              Create class
            </button>
          </form>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Classes
          </h2>

          {!classes || classes.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No classes yet — create the first one above.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {classes.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/admin/classes/${c.id}`}
                    className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow"
                  >
                    <p className="font-medium text-slate-900">{c.name}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {c.grade_levels?.label} · {c.subjects?.name} ·{" "}
                      {c.school_year}
                      {c.period ? ` · Period ${c.period}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {c.teacher?.full_name || "Unassigned teacher"} ·{" "}
                      {c.enrollments?.length ?? 0} student
                      {c.enrollments?.length === 1 ? "" : "s"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
