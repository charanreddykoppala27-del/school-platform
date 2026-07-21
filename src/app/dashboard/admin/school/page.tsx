import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import { inputClass, buttonClass } from "@/components/form-styles";
import { updateSchool } from "./actions";

export default async function SchoolSettingsPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: school } = profile.school_id
    ? await supabase
        .from("schools")
        .select("id, name, district, address")
        .eq("id", profile.school_id)
        .single()
    : { data: null };

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto max-w-md">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          School settings
        </h2>

        {!school ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            Your account isn&apos;t attached to a school yet.
          </p>
        ) : (
          <form
            action={updateSchool}
            className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                name="name"
                required
                defaultValue={school.name}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                District
              </label>
              <input
                name="district"
                defaultValue={school.district ?? ""}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                name="address"
                defaultValue={school.address ?? ""}
                className={inputClass}
              />
            </div>
            <button type="submit" className={buttonClass}>
              Save
            </button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}
