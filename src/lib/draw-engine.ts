import {
  generateDrawNumbers,
  countMatches,
  getMatchType,
  calculatePrizes,
} from "@/lib/prize-utils";
import { LATEST_SCORES_LIMIT } from "@/lib/scores";

export type DrawMode = "random" | "weighted";

/** Minimal score row for grouping (matches Supabase select shape). */
export type DrawScoreRow = {
  user_id: string;
  score: number;
  played_at: string;
  created_at: string;
};

function sortRowsLatestFirst(rows: DrawScoreRow[]): DrawScoreRow[] {
  return [...rows].sort((a, b) => {
    const playedDiff = new Date(b.played_at).getTime() - new Date(a.played_at).getTime();
    if (playedDiff !== 0) return playedDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/**
 * From all score rows for eligible users, keep each user's latest 5 by played_at then created_at.
 */
export function aggregateLatestFiveScoresByUser(rows: DrawScoreRow[]): Record<string, number[]> {
  const grouped: Record<string, DrawScoreRow[]> = {};
  for (const r of rows) {
    if (!grouped[r.user_id]) grouped[r.user_id] = [];
    grouped[r.user_id].push(r);
  }
  const result: Record<string, number[]> = {};
  for (const userId of Object.keys(grouped)) {
    const sorted = sortRowsLatestFirst(grouped[userId]);
    result[userId] = sorted.slice(0, LATEST_SCORES_LIMIT).map((x) => x.score);
  }
  return result;
}

/**
 * Weighted: sample 5 distinct integers in [min,max] biased by frequency of scores in active users' latest 5.
 * Falls back to uniform random if the pool is too sparse.
 */
export function generateWeightedDrawNumbers(
  latestByUser: Record<string, number[]>,
  count: number = 5,
  min: number = 50,
  max: number = 130
): number[] {
  const pool: number[] = [];
  for (const scores of Object.values(latestByUser)) {
    for (const n of scores) {
      if (n >= min && n <= max) pool.push(n);
    }
  }

  if (pool.length < count) {
    return generateDrawNumbers(count, min, max);
  }

  const freq = new Map<number, number>();
  for (const n of pool) {
    freq.set(n, (freq.get(n) ?? 0) + 1);
  }
  const choices = [...freq.keys()];
  const weights = choices.map((c) => freq.get(c)!);
  const picked = new Set<number>();

  while (picked.size < count && choices.length > 0) {
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) break;
    let r = Math.random() * total;
    let idx = -1;
    for (let i = 0; i < choices.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    if (idx < 0) idx = choices.length - 1;
    picked.add(choices[idx]);
    choices.splice(idx, 1);
    weights.splice(idx, 1);
  }

  while (picked.size < count) {
    picked.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }

  return Array.from(picked).slice(0, count).sort((a, b) => a - b);
}

export function pickDrawNumbers(mode: DrawMode, latestByUser: Record<string, number[]>): number[] {
  if (mode === "weighted") {
    return generateWeightedDrawNumbers(latestByUser);
  }
  return generateDrawNumbers(5);
}

export type MatchWinner = { userId: string; matchType: "3-match" | "4-match" | "5-match" };

export function findDrawMatchWinners(
  drawNumbers: number[],
  latestByUser: Record<string, number[]>
): MatchWinner[] {
  const matched: MatchWinner[] = [];
  for (const [userId, scores] of Object.entries(latestByUser)) {
    if (scores.length < LATEST_SCORES_LIMIT) continue;
    const matches = countMatches(scores, drawNumbers);
    const type = getMatchType(matches);
    if (type) matched.push({ userId, matchType: type });
  }
  return matched;
}

export function splitPrizesForWinners(
  prizePool: number,
  jackpotRollover: number,
  winners: MatchWinner[]
) {
  return calculatePrizes(prizePool, jackpotRollover, winners);
}
