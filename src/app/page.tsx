import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import SignOutButton from "@/components/SignOutButton";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-3xl font-bold">School Platform</h1>

      {user ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-slate-600">Signed in as {user.email}</p>
          <SignOutButton />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-slate-600">
            Please log in or create an account to continue.
          </p>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100"
            >
              Sign up
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
