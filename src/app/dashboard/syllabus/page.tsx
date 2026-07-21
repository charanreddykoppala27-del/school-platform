import Link from "next/link";
import { requireAnyRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { createOrOpenSyllabus } from "./actions";

type SyllabusListRow = {
  id: string;
  grade_levels: { id: number; label: string } | null;
  subjects: { name: string } | null;
  syllabus_units: { id: string }[] | null;
};

export default async function SyllabusIndexPage() {
  const profile = await requireAnyRole(["admin", "teacher"]);
  const supabase = await createClient();

  const { data: gradeLevels } = await supabase
    .from("grade_levels")
    .select("id, label")
    .order("id");
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, name")
    .order("name");
  const { data: syllabiRaw } = await supabase
    .from("syllabi")
    .select(
      "id, subject_id, grade_level_id, subjects(name), grade_levels(id, label), syllabus_units(id)"
    );

  const syllabi = syllabiRaw as unknown as SyllabusListRow[] | null;

  const sortedSyllabi = [...(syllabi ?? [])].sort(
    (a, b) => (a.grade_levels?.id ?? 0) - (b.grade_levels?.id ?? 0)
  );

  const roleLabel = profile.role.charAt(0).toUpperCase() + profile.role.slice(1);

  return (
    <DashboardShell roleLabel={roleLabel} name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Start or open a syllabus
          </h2>
          <form
            action={createOrOpenSyllabus}
            className="flex flex-wrap items-end gap-3"
          >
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

            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Open syllabus
            </button>
          </form>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Existing syllabi
          </h2>

          {sortedSyllabi.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No syllabi yet — pick a grade and subject above to create the
              first one.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {sortedSyllabi.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/dashboard/syllabus/${s.id}`}
                    className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow"
                  >
                    <p className="font-medium text-slate-900">
                      {s.grade_levels?.label} · {s.subjects?.name}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {s.syllabus_units?.length ?? 0} unit
                      {s.syllabus_units?.length === 1 ? "" : "s"}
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
