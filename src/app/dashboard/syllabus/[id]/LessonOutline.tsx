import {
  updateLesson,
  deleteLesson,
  moveLesson,
  addLessonResource,
  removeLessonResource,
} from "../actions";
import {
  inputClass,
  smallButtonClass,
  smallOutlineButtonClass,
  dangerButtonClass,
} from "@/components/form-styles";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import type { Lesson } from "../types";

export default function LessonOutline({
  lesson,
  unitId,
  syllabusId,
  isFirst,
  isLast,
}: {
  lesson: Lesson;
  unitId: string;
  syllabusId: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const objectives = (lesson.objectives ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="rounded-md border border-slate-200">
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <p className="text-sm font-medium text-slate-900">{lesson.title}</p>
        <div className="flex items-center gap-1">
          <form action={moveLesson}>
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="unitId" value={unitId} />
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
          <form action={moveLesson}>
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="unitId" value={unitId} />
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

      <details className="border-t border-slate-100 px-3 py-2">
        <summary className="cursor-pointer text-xs text-slate-500">
          Details
        </summary>

        <div className="mt-3 flex flex-col gap-3 text-sm">
          {lesson.lesson_date && (
            <p className="text-xs text-slate-500">{lesson.lesson_date}</p>
          )}
          {lesson.description && (
            <p className="text-slate-600">{lesson.description}</p>
          )}

          {objectives.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                Objectives
              </p>
              <ul className="list-disc pl-5 text-slate-600">
                {objectives.map((o, i) => (
                  <li key={i}>{o}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
              Files & links
            </p>
            <ul className="flex flex-col gap-1">
              {lesson.lesson_resources.map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-xs">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-700 underline"
                  >
                    {r.label}
                  </a>
                  <form action={removeLessonResource}>
                    <input type="hidden" name="resourceId" value={r.id} />
                    <input type="hidden" name="syllabusId" value={syllabusId} />
                    <button
                      type="submit"
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${r.label}`}
                    >
                      ×
                    </button>
                  </form>
                </li>
              ))}
              {lesson.lesson_resources.length === 0 && (
                <li className="text-xs text-slate-400">None yet</li>
              )}
            </ul>
            <form action={addLessonResource} className="mt-2 flex gap-2">
              <input type="hidden" name="lessonId" value={lesson.id} />
              <input type="hidden" name="syllabusId" value={syllabusId} />
              <input
                name="label"
                placeholder="Label"
                className={`${inputClass} max-w-[8rem] text-xs`}
              />
              <input
                name="url"
                placeholder="https://..."
                className={`${inputClass} text-xs`}
              />
              <button type="submit" className={smallOutlineButtonClass}>
                Add
              </button>
            </form>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-2">
            <details>
              <summary className="cursor-pointer text-xs font-medium text-slate-500">
                Edit lesson
              </summary>
              <form action={updateLesson} className="mt-2 flex flex-col gap-2">
                <input type="hidden" name="lessonId" value={lesson.id} />
                <input type="hidden" name="syllabusId" value={syllabusId} />
                <input
                  name="title"
                  defaultValue={lesson.title}
                  required
                  className={inputClass}
                />
                <textarea
                  name="description"
                  defaultValue={lesson.description ?? ""}
                  rows={2}
                  className={inputClass}
                />
                <textarea
                  name="objectives"
                  defaultValue={lesson.objectives ?? ""}
                  rows={2}
                  placeholder="One objective per line"
                  className={inputClass}
                />
                <input
                  type="date"
                  name="lessonDate"
                  defaultValue={lesson.lesson_date ?? ""}
                  className={inputClass}
                />
                <button type="submit" className={`${smallButtonClass} w-fit`}>
                  Save
                </button>
              </form>
            </details>

            <form action={deleteLesson}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <input type="hidden" name="syllabusId" value={syllabusId} />
              <ConfirmSubmitButton
                confirmMessage={`Delete lesson "${lesson.title}"?`}
                className={dangerButtonClass}
              >
                Delete lesson
              </ConfirmSubmitButton>
            </form>
          </div>
        </div>
      </details>
    </div>
  );
}
