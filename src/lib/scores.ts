import { supabase } from "@/integrations/supabase/client";
import type { Score } from "@/lib/types";

/** Matches DB trigger: keep newest 5 by played_at, then created_at. */
export const LATEST_SCORES_LIMIT = 5;

export function sortScoresLatestFirst(scores: Score[]): Score[] {
  return [...scores].sort((a, b) => {
    const playedDiff = new Date(b.played_at).getTime() - new Date(a.played_at).getTime();
    if (playedDiff !== 0) return playedDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/** Latest N scores for draws and UI (newest first). */
export async function fetchLatestScoresForUser(userId: string): Promise<Score[]> {
  const { data, error } = await supabase
    .from("scores")
    .select("*")
    .eq("user_id", userId)
    .order("played_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(LATEST_SCORES_LIMIT);

  if (error) {
    console.error("[scores] fetchLatestScoresForUser:", error.message);
    return [];
  }

  return sortScoresLatestFirst(data ?? []).slice(0, LATEST_SCORES_LIMIT);
}
