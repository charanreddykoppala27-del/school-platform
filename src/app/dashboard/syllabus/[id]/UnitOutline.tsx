import {
  updateUnit,
  deleteUnit,
  moveUnit,
  addUnitStandard,
  removeUnitStandard,
  createLesson,
} from "../actions";
import {
  inputClass,
  smallButtonClass,
  smallOutlineButtonClass,
  dangerButtonClass,
} from "@/components/form-styles";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import LessonOutline from "./LessonOutline";
import type { Unit } from "../types";

export default function UnitOutline({
  unit,
  syllabusId,
  isFirst,
  isLast,
}: {
  unit: Unit;
  syllabusId: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const standards = unit.unit_standards
    .map((us) => us.standards)
    .filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="font-medium text-slate-900">{unit.title}</p>
        <div className="flex items-center gap-1">
          <form action={moveUnit}>
            <input type="hidden" name="unitId" value={unit.id} />
            <input type="hidden" name="syllabusId" value={syllabusId} />
            <input type="hidden" name="direction" value="up" />
            <button
              type="submit"
              disabled={isFirst}
              className={`${smallOutlineButtonClass} disabled:opacity-30`}
            >
              ↑
            </button>
          </form>
          <form action={moveUnit}>
            <input type="hidden" name="unitId" value={unit.id} />
            <input type="hidden" name="syllabusId" value={syllabusId} />
            <input type="hidden" name="direction" value="down" />
            <button
              type="submit"
              disabled={isLast}
              className={`${smallOutlineButtonClass} disabled:opacity-30`}
            >
              ↓
            </button>
          </form>
        </div>
      </div>

      <details className="border-t border-slate-100" open>
        <summary className="cursor-pointer px-4 py-2 text-xs text-slate-500">
          Details & lessons
        </summary>

        <div className="px-4 pb-4">
          {unit.description && (
            <p className="mb-3 text-sm text-slate-600">{unit.description}</p>
          )}
          {(unit.start_date || unit.end_date) && (
            <p className="mb-3 text-xs text-slate-500">
              {unit.start_date ?? "?"} – {unit.end_date ?? "?"}
            </p>
          )}

          <div className="mb-4">
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              Standards
            </p>
            <div className="mb-2 flex flex-wrap gap-2">
              {standards.map((s) => (
                <span
                  key={s.id}
                  title={s.description}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {s.code}
                  <form action={removeUnitStandard} className="inline">
                    <input type="hidden" name="unitId" value={unit.id} />
                    <input
                      type="hidden"
                      name="syllabusId"
                      value={syllabusId}
                    />
                    <input type="hidden" name="standardId" value={s.id} />
                    <button
                      type="submit"
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${s.code}`}
                    >
                      ×
                    </button>
                  </form>
                </span>
              ))}
              {standards.length === 0 && (
                <span className="text-xs text-slate-400">None yet</span>
              )}
            </div>
            <form action={addUnitStandard} className="flex gap-2">
              <input type="hidden" name="unitId" value={unit.id} />
              <input type="hidden" name="syllabusId" value={syllabusId} />
              <input
                name="code"
                placeholder="CCSS.MATH.CONTENT.3.OA.A.1"
                className={`${inputClass} max-w-xs text-xs`}
              />
              <button type="submit" className={smallOutlineButtonClass}>
                Add
              </button>
            </form>
          </div>

          <div className="mb-4 flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Lessons
            </p>
            {unit.lessons.map((lesson, index) => (
              <LessonOutline
                key={lesson.id}
                lesson={lesson}
                unitId={unit.id}
                syllabusId={syllabusId}
                isFirst={index === 0}
                isLast={index === unit.lessons.length - 1}
              />
            ))}
            {unit.lessons.length === 0 && (
              <p className="text-xs text-slate-400">No lessons yet.</p>
            )}
          </div>

          <details className="mb-4 rounded-md border border-slate-200 p-3">
            <summary className="cursor-pointer text-xs font-medium text-slate-700">
              + Add lesson
            </summary>
            <form action={createLesson} className="mt-3 flex flex-col gap-2">
              <input type="hidden" name="unitId" value={unit.id} />
              <input type="hidden" name="syllabusId" value={syllabusId} />
              <input
                name="title"
                required
                placeholder="Lesson title"
                className={inputClass}
              />
              <textarea
                name="description"
                rows={2}
                placeholder="Description"
                className={inputClass}
              />
              <textarea
                name="objectives"
                rows={2}
                placeholder="Objectives, one per line"
                className={inputClass}
              />
              <input type="date" name="lessonDate" className={inputClass} />
              <button type="submit" className={`${smallButtonClass} w-fit`}>
                Add lesson
              </button>
            </form>
          </details>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <details>
              <summary className="cursor-pointer text-xs font-medium text-slate-500">
                Edit unit
              </summary>
              <form action={updateUnit} className="mt-3 flex flex-col gap-2">
                <input type="hidden" name="unitId" value={unit.id} />
                <input type="hidden" name="syllabusId" value={syllabusId} />
                <input
                  name="title"
                  defaultValue={unit.title}
                  required
                  className={inputClass}
                />
                <textarea
                  name="description"
                  defaultValue={unit.description ?? ""}
                  rows={2}
                  className={inputClass}
                />
                <div className="flex gap-2">
                  <input
                    type="date"
                    name="startDate"
                    defaultValue={unit.start_date ?? ""}
                    className={inputClass}
                  />
                  <input
                    type="date"
                    name="endDate"
                    defaultValue={unit.end_date ?? ""}
                    className={inputClass}
                  />
                </div>
                <button type="submit" className={`${smallButtonClass} w-fit`}>
                  Save
                </button>
              </form>
            </details>

            <form action={deleteUnit}>
              <input type="hidden" name="unitId" value={unit.id} />
              <input type="hidden" name="syllabusId" value={syllabusId} />
              <ConfirmSubmitButton
                confirmMessage={`Delete unit "${unit.title}" and all its lessons?`}
                className={dangerButtonClass}
              >
                Delete unit
              </ConfirmSubmitButton>
            </form>
          </div>
        </div>
      </details>
    </div>
  );
}
