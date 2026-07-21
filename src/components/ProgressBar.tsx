export default function ProgressBar({ percent }: { percent: number | null }) {
  if (percent === null) {
    return <p className="text-xs text-slate-400">No grades yet</p>;
  }

  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-slate-900"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-xs font-medium text-slate-600">{clamped}%</span>
    </div>
  );
}
