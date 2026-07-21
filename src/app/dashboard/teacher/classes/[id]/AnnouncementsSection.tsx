import { postClassAnnouncement, deleteClassAnnouncement } from "./actions";
import { inputClass, smallButtonClass } from "@/components/form-styles";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import type { Announcement } from "./types";

export default function AnnouncementsSection({
  classId,
  announcements,
}: {
  classId: string;
  announcements: Announcement[];
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        Announcements
      </h3>

      <div className="mb-4 flex flex-col divide-y divide-slate-100">
        {announcements.map((a) => (
          <div key={a.id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {a.title}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                  {a.body}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(a.created_at).toLocaleString()}
                </p>
              </div>
              <form action={deleteClassAnnouncement}>
                <input type="hidden" name="announcementId" value={a.id} />
                <input type="hidden" name="classId" value={classId} />
                <ConfirmSubmitButton
                  confirmMessage={`Delete announcement "${a.title}"?`}
                  className="shrink-0 text-xs text-slate-400 hover:text-red-600"
                >
                  Remove
                </ConfirmSubmitButton>
              </form>
            </div>
          </div>
        ))}
        {announcements.length === 0 && (
          <p className="py-2 text-sm text-slate-400">
            No announcements posted yet.
          </p>
        )}
      </div>

      <details className="rounded-md border border-slate-200 p-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-700">
          + Post announcement
        </summary>
        <form
          action={postClassAnnouncement}
          className="mt-3 flex flex-col gap-2"
        >
          <input type="hidden" name="classId" value={classId} />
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
            placeholder="Message for this class's students and parents"
            className={inputClass}
          />
          <button type="submit" className={`${smallButtonClass} w-fit`}>
            Post
          </button>
        </form>
      </details>
    </section>
  );
}
