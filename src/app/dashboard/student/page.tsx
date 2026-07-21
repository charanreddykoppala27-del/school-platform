import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";

type StudentClassRow = {
  id: string;
  name: string;
  school_year: string;
  period: string | null;
  subjects: { name: string } | null;
  grade_levels: { label: string } | null;
  teacher: { full_name: string | null } | null;
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  class_id: string | null;
};

export default async function StudentDashboard() {
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: enrollmentsRaw } = await supabase
    .from("enrollments")
    .select(
      "classes(id, name, school_year, period, subjects(name), grade_levels(label), teacher:profiles!teacher_id(full_name))"
    )
    .eq("student_id", profile.id)
    .eq("status", "active");

  const classes = (
    (enrollmentsRaw ?? []) as unknown as { classes: StudentClassRow | null }[]
  )
    .map((e) => e.classes)
    .filter((c): c is StudentClassRow => c !== null);

  const classIds = classes.map((c) => c.id);
  const orFilter =
    classIds.length > 0
      ? `class_id.is.null,class_id.in.(${classIds.join(",")})`
      : "class_id.is.null";

  const { data: announcementsRaw } = await supabase
    .from("announcements")
    .select("id, title, body, created_at, class_id")
    .or(orFilter)
    .order("created_at", { ascending: false })
    .limit(20);

  const announcements = (announcementsRaw ?? []) as Announcement[];
  const classNameById = new Map(classes.map((c) => [c.id, c.name]));

  return (
    <DashboardShell roleLabel="Student" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Announcements
          </h3>
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {announcements.map((a) => (
              <li key={a.id} className="py-2">
                <p className="font-medium text-slate-900">
                  {a.title}{" "}
                  <span className="font-normal text-slate-400">
                    · {a.class_id ? classNameById.get(a.class_id) ?? "Class" : "Whole school"}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-slate-600">
                  {a.body}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(a.created_at).toLocaleString()}
                </p>
              </li>
            ))}
            {announcements.length === 0 && (
              <li className="py-2 text-slate-400">No announcements yet.</li>
            )}
          </ul>
        </section>

        <h2 className="text-base font-semibold text-slate-900">
          Your classes
        </h2>

        {classes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            You&apos;re not enrolled in any classes yet — an admin needs to do
            that from the Classes page.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {classes.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/student/classes/${c.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow"
                >
                  <p className="font-medium text-slate-900">{c.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {c.grade_levels?.label} · {c.subjects?.name} ·{" "}
                    {c.school_year}
                    {c.period ? ` · Period ${c.period}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.teacher?.full_name || "Unassigned teacher"}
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
