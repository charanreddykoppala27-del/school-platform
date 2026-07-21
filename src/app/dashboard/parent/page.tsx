import Link from "next/link";
import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";

type ChildRow = {
  relationship: string;
  student: { id: string; full_name: string | null; email: string | null } | null;
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  class_id: string | null;
  classes: { name: string } | null;
};

export default async function ParentDashboard() {
  const profile = await requireRole("parent");
  const supabase = await createClient();

  const { data: linksRaw } = await supabase
    .from("parent_student_links")
    .select("relationship, student:profiles!student_id(id, full_name, email)");

  const children = (
    (linksRaw ?? []) as unknown as ChildRow[]
  ).filter((l) => l.student !== null);

  const childIds = children.map((c) => c.student!.id);

  const { data: enrollmentsRaw } = await supabase
    .from("enrollments")
    .select("class_id")
    .in("student_id", childIds.length > 0 ? childIds : [""])
    .eq("status", "active");

  const classIds = [...new Set((enrollmentsRaw ?? []).map((e) => e.class_id))];
  const orFilter =
    classIds.length > 0
      ? `class_id.is.null,class_id.in.(${classIds.join(",")})`
      : "class_id.is.null";

  const { data: announcementsRaw } = await supabase
    .from("announcements")
    .select("id, title, body, created_at, class_id, classes(name)")
    .or(orFilter)
    .order("created_at", { ascending: false })
    .limit(20);

  const announcements = (announcementsRaw ?? []) as unknown as Announcement[];

  return (
    <DashboardShell roleLabel="Parent" name={profile.full_name}>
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
                    · {a.classes?.name ?? "Whole school"}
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
          Your children
        </h2>

        {children.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No children linked to your account yet — an admin needs to do
            that from the Families page.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {children.map((c) => (
              <li key={c.student!.id}>
                <Link
                  href={`/dashboard/parent/children/${c.student!.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow"
                >
                  <p className="font-medium text-slate-900">
                    {c.student!.full_name || c.student!.email}
                  </p>
                  <p className="mt-1 text-sm capitalize text-slate-500">
                    {c.relationship}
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
