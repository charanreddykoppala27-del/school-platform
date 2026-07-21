import { inputClass, smallButtonClass } from "@/components/form-styles";
import { createUnit } from "../actions";

export default function NewUnitForm({ syllabusId }: { syllabusId: string }) {
  return (
    <details className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <summary className="cursor-pointer text-sm font-medium text-slate-900">
        + Add unit
      </summary>

      <form action={createUnit} className="mt-4 flex flex-col gap-3">
        <input type="hidden" name="syllabusId" value={syllabusId} />

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            name="title"
            required
            placeholder="Unit 1: Fractions"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea name="description" rows={2} className={inputClass} />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Start date
            </label>
            <input type="date" name="startDate" className={inputClass} />
          </div>
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              End date
            </label>
            <input type="date" name="endDate" className={inputClass} />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Common Core standard codes (comma-separated, optional)
          </label>
          <input
            name="standardCodes"
            placeholder="CCSS.MATH.CONTENT.5.NF.B.3, CCSS.MATH.CONTENT.5.NF.B.4"
            className={inputClass}
          />
        </div>

        <button type="submit" className={`${smallButtonClass} w-fit`}>
          Add unit
        </button>
      </form>
    </details>
  );
}
