import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { inputClass, buttonClass, smallOutlineButtonClass } from "@/components/form-styles";
import { createFeeRecord, updateFeeRecord, deleteFeeRecord } from "./actions";

type StudentOption = {
  id: string;
  full_name: string | null;
  email: string | null;
};

type FeeRecord = {
  id: string;
  student_id: string;
  description: string;
  amount_owed: number;
  amount_paid: number;
  due_date: string | null;
};

export default async function AdminFeesPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "student")
    .order("full_name");

  const { data: feesRaw } = await supabase
    .from("fee_records")
    .select("id, student_id, description, amount_owed, amount_paid, due_date")
    .order("due_date");

  const studentOptions = (students ?? []) as StudentOption[];
  const fees = (feesRaw ?? []) as FeeRecord[];
  const studentById = new Map(studentOptions.map((s) => [s.id, s]));

  const feesByStudent = new Map<string, FeeRecord[]>();
  for (const f of fees) {
    const list = feesByStudent.get(f.student_id) ?? [];
    list.push(f);
    feesByStudent.set(f.student_id, list);
  }

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Record a fee
          </h2>
          <form action={createFeeRecord} className="flex flex-col gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Student
              </label>
              <select
                name="studentId"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              >
                {studentOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.email}
                  </option>
                ))}
              </select>
            </div>
            <input
              name="description"
              required
              placeholder="Description (e.g. Field trip, Lunch account)"
              className={inputClass}
            />
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Amount owed
                </label>
                <input
                  type="number"
                  name="amountOwed"
                  step="0.01"
                  defaultValue={0}
                  className={inputClass}
                />
              </div>
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Amount paid
                </label>
                <input
                  type="number"
                  name="amountPaid"
                  step="0.01"
                  defaultValue={0}
                  className={inputClass}
                />
              </div>
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Due date
                </label>
                <input type="date" name="dueDate" className={inputClass} />
              </div>
            </div>
            <button type="submit" className={`${buttonClass} w-fit`}>
              Add
            </button>
          </form>
          {studentOptions.length === 0 && (
            <p className="mt-3 text-xs text-slate-500">
              No student accounts yet.
            </p>
          )}
        </section>

        <section className="flex flex-col gap-6">
          <h2 className="text-base font-semibold text-slate-900">
            Fee records by student
          </h2>
          {feesByStudent.size === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No fee records yet.
            </p>
          ) : (
            [...feesByStudent.entries()].map(([studentId, records]) => {
              const student = studentById.get(studentId);
              const totalOwed = records.reduce((sum, r) => sum + r.amount_owed, 0);
              const totalPaid = records.reduce((sum, r) => sum + r.amount_paid, 0);
              return (
                <div
                  key={studentId}
                  className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="mb-3 flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {student?.full_name || student?.email || "Unknown student"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Balance: ${(totalOwed - totalPaid).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex flex-col divide-y divide-slate-100">
                    {records.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-end gap-2 py-3"
                      >
                        <form
                          action={updateFeeRecord}
                          className="flex flex-wrap items-end gap-2"
                        >
                          <input type="hidden" name="feeId" value={r.id} />
                          <div className="basis-full text-sm font-medium text-slate-900">
                            {r.description}
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-slate-500">
                              Owed
                            </label>
                            <input
                              type="number"
                              name="amountOwed"
                              step="0.01"
                              defaultValue={r.amount_owed}
                              className={`${inputClass} w-24`}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-slate-500">
                              Paid
                            </label>
                            <input
                              type="number"
                              name="amountPaid"
                              step="0.01"
                              defaultValue={r.amount_paid}
                              className={`${inputClass} w-24`}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-slate-500">
                              Due
                            </label>
                            <input
                              type="date"
                              name="dueDate"
                              defaultValue={r.due_date ?? ""}
                              className={`${inputClass} w-36`}
                            />
                          </div>
                          <button type="submit" className={smallOutlineButtonClass}>
                            Save
                          </button>
                        </form>
                        <form action={deleteFeeRecord}>
                          <input type="hidden" name="feeId" value={r.id} />
                          <ConfirmSubmitButton
                            confirmMessage={`Delete fee record "${r.description}"?`}
                            className="text-xs text-slate-400 hover:text-red-600"
                          >
                            Remove
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
