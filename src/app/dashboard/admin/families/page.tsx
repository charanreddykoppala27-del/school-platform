import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { smallOutlineButtonClass } from "@/components/form-styles";
import { linkParent, unlinkParent } from "./actions";

type LinkRow = {
  id: string;
  relationship: string;
  parent: { full_name: string | null; email: string | null } | null;
  student: { full_name: string | null; email: string | null } | null;
};

const RELATIONSHIPS = ["guardian", "mother", "father", "other"];

export default async function FamiliesPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: parents } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "parent")
    .order("full_name");

  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "student")
    .order("full_name");

  const { data: linksRaw } = await supabase
    .from("parent_student_links")
    .select(
      "id, relationship, parent:profiles!parent_id(full_name, email), student:profiles!student_id(full_name, email)"
    );

  const links = linksRaw as unknown as LinkRow[] | null;

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Link a parent to a student
          </h2>
          <form action={linkParent} className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Parent
              </label>
              <select
                name="parentId"
                required
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {parents?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name || p.email}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Student
              </label>
              <select
                name="studentId"
                required
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {students?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.email}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Relationship
              </label>
              <select
                name="relationship"
                defaultValue="guardian"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={smallOutlineButtonClass}>
              Link
            </button>
          </form>
          {(!parents || parents.length === 0) && (
            <p className="mt-3 text-xs text-slate-500">
              No parent accounts yet — promote a signup to &quot;parent&quot;
              on the Manage Users page first.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Existing links
          </h2>
          {!links || links.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No parent-student links yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {links.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span>
                    {l.parent?.full_name || l.parent?.email} ({l.relationship}
                    ) → {l.student?.full_name || l.student?.email}
                  </span>
                  <form action={unlinkParent}>
                    <input type="hidden" name="linkId" value={l.id} />
                    <button
                      type="submit"
                      className="text-xs text-slate-400 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
