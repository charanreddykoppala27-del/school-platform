import { saveAttendance } from "./actions";
import { smallButtonClass } from "@/components/form-styles";
import { ATTENDANCE_STATUSES } from "./types";
import type { RosterStudent } from "./types";

export default function AttendanceSection({
  classId,
  date,
  roster,
  attendanceByStudent,
}: {
  classId: string;
  date: string;
  roster: RosterStudent[];
  attendanceByStudent: Map<string, string>;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900">Attendance</h3>
        <form method="get" className="flex items-center gap-2">
          <input
            type="date"
            name="date"
            defaultValue={date}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <button type="submit" className={smallButtonClass}>
            Go
          </button>
        </form>
      </div>

      {roster.length === 0 ? (
        <p className="text-sm text-slate-400">No students enrolled yet.</p>
      ) : (
        <form action={saveAttendance} className="flex flex-col gap-3">
          <input type="hidden" name="classId" value={classId} />
          <input type="hidden" name="date" value={date} />
          <div className="flex flex-col divide-y divide-slate-100">
            {roster.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span>{student.full_name || student.email}</span>
                <select
                  name={`status_${student.id}`}
                  defaultValue={attendanceByStudent.get(student.id) ?? "present"}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs capitalize"
                >
                  {ATTENDANCE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <button type="submit" className={`${smallButtonClass} w-fit`}>
            Save attendance for {date}
          </button>
        </form>
      )}
    </section>
  );
}
