import { requireRole, type UserRole } from "@/utils/auth";
import DashboardShell from "@/components/DashboardShell";
import { createClient } from "@/utils/supabase/server";
import { updateUserRole } from "./actions";

const ROLES: UserRole[] = ["admin", "teacher", "student", "parent"];

export default async function ManageUsersPage() {
  const admin = await requireRole("admin");
  const supabase = await createClient();

  // RLS already scopes this to the admin's own school plus any
  // not-yet-assigned (school_id is null) profiles — no app-side filter needed.
  const { data: users } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .order("role")
    .order("email");

  return (
    <DashboardShell roleLabel="Admin" name={admin.full_name}>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users?.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">{u.full_name || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">
                  <form
                    action={updateUserRole}
                    className="flex items-center gap-2"
                  >
                    <input type="hidden" name="userId" value={u.id} />
                    <select
                      name="role"
                      defaultValue={u.role}
                      className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-700"
                    >
                      Save
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users?.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">
            No users yet.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
