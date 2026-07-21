import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { inputClass, buttonClass } from "@/components/form-styles";
import { createAnnouncement, deleteAnnouncement } from "./actions";

type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  class_id: string | null;
  classes: { name: string } | null;
};

type ClassOption = {
  id: string;
  name: string;
};

export default async function AdminAnnouncementsPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .order("name");

  const { data: announcementsRaw } = await supabase
    .from("announcements")
    .select("id, title, body, created_at, class_id, classes(name)")
    .order("created_at", { ascending: false });

  const announcements = (announcementsRaw ?? []) as unknown as Announcement[];
  const classOptions = (classes ?? []) as ClassOption[];

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Post an announcement
          </h2>
          <form action={createAnnouncement} className="flex flex-col gap-3">
            <input
              name="title"
              required
              placeholder="Title"
              className={inputClass}
            />
            <textarea
              name="body"
              required
              rows={3}
              placeholder="Message"
              className={inputClass}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Audience
              </label>
              <select
                name="classId"
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              >
                <option value="">Whole school</option>
                {classOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={`${buttonClass} w-fit`}>
              Post
            </button>
          </form>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Posted announcements
          </h2>
          {announcements.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No announcements yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {announcements.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {a.title}{" "}
                      <span className="font-normal text-slate-400">
                        · {a.classes?.name ?? "Whole school"}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                      {a.body}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                  <form action={deleteAnnouncement}>
                    <input type="hidden" name="announcementId" value={a.id} />
                    <ConfirmSubmitButton
                      confirmMessage={`Delete announcement "${a.title}"?`}
                      className="shrink-0 text-xs text-slate-400 hover:text-red-600"
                    >
                      Remove
                    </ConfirmSubmitButton>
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
