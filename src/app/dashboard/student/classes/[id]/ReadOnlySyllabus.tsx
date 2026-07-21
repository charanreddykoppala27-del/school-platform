import type { Unit } from "@/app/dashboard/syllabus/types";

export default function ReadOnlySyllabus({ units }: { units: Unit[] }) {
  if (units.length === 0) {
    return <p className="text-sm text-slate-400">No lessons posted yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {units.map((unit) => (
        <details
          key={unit.id}
          className="rounded-md border border-slate-200 p-3"
        >
          <summary className="cursor-pointer text-sm font-medium text-slate-900">
            {unit.title}
          </summary>

          <div className="mt-3 flex flex-col gap-3 text-sm">
            {unit.description && (
              <p className="text-slate-600">{unit.description}</p>
            )}
            {(unit.start_date || unit.end_date) && (
              <p className="text-xs text-slate-500">
                {unit.start_date ?? "?"} – {unit.end_date ?? "?"}
              </p>
            )}

            {unit.unit_standards.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {unit.unit_standards.map((us) =>
                  us.standards ? (
                    <span
                      key={us.standards.id}
                      title={us.standards.description}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {us.standards.code}
                    </span>
                  ) : null
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {unit.lessons.map((lesson) => {
                const objectives = (lesson.objectives ?? "")
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean);

                return (
                  <div key={lesson.id} className="rounded-md bg-slate-50 p-2">
                    <p className="text-sm font-medium text-slate-900">
                      {lesson.title}
                    </p>
                    {lesson.lesson_date && (
                      <p className="text-xs text-slate-500">
                        {lesson.lesson_date}
                      </p>
                    )}
                    {lesson.description && (
                      <p className="mt-1 text-sm text-slate-600">
                        {lesson.description}
                      </p>
                    )}
                    {objectives.length > 0 && (
                      <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                        {objectives.map((o, i) => (
                          <li key={i}>{o}</li>
                        ))}
                      </ul>
                    )}
                    {lesson.lesson_resources.length > 0 && (
                      <ul className="mt-1 flex flex-col gap-0.5">
                        {lesson.lesson_resources.map((r) => (
                          <li key={r.id}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-slate-700 underline"
                            >
                              {r.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {unit.lessons.length === 0 && (
                <p className="text-xs text-slate-400">No lessons yet.</p>
              )}
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
