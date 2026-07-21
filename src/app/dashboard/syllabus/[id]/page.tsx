import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import UnitOutline from "./UnitOutline";
import NewUnitForm from "./NewUnitForm";
import type { Unit } from "../types";

export default async function SyllabusDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireAnyRole(["admin", "teacher"]);
  const supabase = await createClient();

  const { data: syllabusRaw } = await supabase
    .from("syllabi")
    .select("id, subjects(name), grade_levels(label)")
    .eq("id", id)
    .single();

  const syllabus = syllabusRaw as unknown as {
    id: string;
    subjects: { name: string } | null;
    grade_levels: { label: string } | null;
  } | null;

  if (!syllabus) notFound();

  const { data: unitsRaw } = await supabase
    .from("syllabus_units")
    .select(
      `id, title, description, start_date, end_date, order_index,
       unit_standards(standards(id, code, description)),
       lessons(id, title, description, objectives, lesson_date, order_index,
         lesson_resources(id, label, url, order_index))`
    )
    .eq("syllabus_id", id)
    .order("order_index");

  const units: Unit[] = (unitsRaw ?? []).map((u) => ({
    ...u,
    lessons: [...(u.lessons ?? [])]
      .sort((a, b) => a.order_index - b.order_index)
      .map((l) => ({
        ...l,
        lesson_resources: [...(l.lesson_resources ?? [])].sort(
          (a, b) => a.order_index - b.order_index
        ),
      })),
  })) as unknown as Unit[];

  const roleLabel =
    profile.role.charAt(0).toUpperCase() + profile.role.slice(1);
  const subjectName = syllabus.subjects?.name;
  const gradeLabel = syllabus.grade_levels?.label;

  return (
    <DashboardShell roleLabel={roleLabel} name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div>
          <Link
            href="/dashboard/syllabus"
            className="text-sm text-slate-500 hover:underline"
          >
            ← All syllabi
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {gradeLabel} · {subjectName}
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          {units.map((unit, index) => (
            <UnitOutline
              key={unit.id}
              unit={unit}
              syllabusId={id}
              isFirst={index === 0}
              isLast={index === units.length - 1}
            />
          ))}

          {units.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No units yet — add the first one below.
            </p>
          )}
        </div>

        <NewUnitForm syllabusId={id} />
      </div>
    </DashboardShell>
  );
}
