export type ScorableItem = {
  unit_id: string | null;
  max_points: number;
  score: number | null;
};

export type UnitProgress = {
  unitId: string | null;
  earned: number;
  possible: number;
  percent: number | null;
};

// Combines assignment + exam scores into a per-unit percentage. A unit with
// nothing graded yet reports percent: null instead of 0, so the UI can show
// "no grades yet" rather than an artificially low progress bar.
export function computeUnitProgress(items: ScorableItem[]): UnitProgress[] {
  const byUnit = new Map<
    string | null,
    { earned: number; possible: number; graded: boolean }
  >();

  for (const item of items) {
    const bucket = byUnit.get(item.unit_id) ?? {
      earned: 0,
      possible: 0,
      graded: false,
    };
    if (item.score !== null) {
      bucket.earned += item.score;
      bucket.possible += item.max_points;
      bucket.graded = true;
    }
    byUnit.set(item.unit_id, bucket);
  }

  return [...byUnit.entries()].map(([unitId, b]) => ({
    unitId,
    earned: b.earned,
    possible: b.possible,
    percent: b.graded && b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : null,
  }));
}
