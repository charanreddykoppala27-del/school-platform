import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export type UserRole = "admin" | "teacher" | "student" | "parent";

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  school_id: string | null;
};

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, email, school_id")
    .eq("id", user.id)
    .single();

  return profile;
}

// Redirects to /login if signed out, or to the caller's own dashboard if
// they're signed in as a different role than the page requires.
export async function requireRole(role: UserRole): Promise<Profile> {
  const profile = await getCurrentProfile();

  if (!profile) redirect("/login");
  if (profile.role !== role) redirect(`/dashboard/${profile.role}`);

  return profile;
}

// Same idea, but for pages shared by more than one role (e.g. the syllabus
// editor, which both admins and teachers can use).
export async function requireAnyRole(roles: UserRole[]): Promise<Profile> {
  const profile = await getCurrentProfile();

  if (!profile) redirect("/login");
  if (!roles.includes(profile.role)) redirect(`/dashboard/${profile.role}`);

  return profile;
}
