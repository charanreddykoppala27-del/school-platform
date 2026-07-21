import { requireRole } from "@/utils/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardShell from "@/components/DashboardShell";
import StatCard from "@/components/StatCard";
import NavCard from "@/components/NavCard";

export default async function AdminDashboard() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { count: teacherCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "teacher");
  const { count: studentCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "student");
  const { count: parentCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "parent");
  const { count: classCount } = await supabase
    .from("classes")
    .select("*", { count: "exact", head: true });

  const stats = [
    { label: "Teachers", value: teacherCount ?? 0 },
    { label: "Students", value: studentCount ?? 0 },
    { label: "Parents", value: parentCount ?? 0 },
    { label: "Classes", value: classCount ?? 0 },
  ];

  return (
    <DashboardShell roleLabel="Admin" name={profile.full_name}>
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <StatCard key={s.label} label={s.label} value={s.value} />
          ))}
        </section>

        <section className="flex flex-wrap gap-3">
          <NavCard
            href="/dashboard/admin/classes"
            label="Classes"
            description="Create classes, assign teachers, enroll students"
          />
          <NavCard
            href="/dashboard/admin/users"
            label="Manage users"
            description="Promote signups to teacher, parent, or admin"
          />
          <NavCard
            href="/dashboard/admin/families"
            label="Families"
            description="Link parent accounts to their children"
          />
          <NavCard
            href="/dashboard/syllabus"
            label="Syllabus"
            description="Build curriculum by grade and subject"
          />
          <NavCard
            href="/dashboard/admin/school"
            label="School settings"
            description="Edit your school's name and details"
          />
          <NavCard
            href="/dashboard/admin/announcements"
            label="Announcements"
            description="Post school-wide or per-class messages"
          />
          <NavCard
            href="/dashboard/admin/fees"
            label="Fees"
            description="Record what each family owes and has paid"
          />
        </section>
      </div>
    </DashboardShell>
  );
}
