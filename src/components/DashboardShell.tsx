import SignOutButton from "@/components/SignOutButton";

export default function DashboardShell({
  roleLabel,
  name,
  children,
}: {
  roleLabel: string;
  name: string | null;
  children?: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {roleLabel} dashboard
          </p>
          <h1 className="text-lg font-semibold text-slate-900">
            Welcome{name ? `, ${name}` : ""}
          </h1>
        </div>
        <SignOutButton />
      </header>

      <div className="p-6">{children}</div>
    </main>
  );
}
