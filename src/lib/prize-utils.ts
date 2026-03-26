/**
 * Prize calculation utilities for the Fairway Gives draw engine.
 *
 * Prize pool distribution:
 * - 5-match = 40%
 * - 4-match = 35%
 * - 3-match = 25%
 *
 * If no 5-match winner, that 40% rolls over to the next draw jackpot.
 */

export const PRIZE_DISTRIBUTION = {
  "5-match": 0.4,
  "4-match": 0.35,
  "3-match": 0.25,
} as const;

export function countMatches(userScores: number[], drawNumbers: number[]): number {
  const drawSet = new Set(drawNumbers);
  return userScores.filter((s) => drawSet.has(s)).length;
}

export function getMatchType(matchCount: number): "5-match" | "4-match" | "3-match" | null {
  if (matchCount >= 5) return "5-match";
  if (matchCount === 4) return "4-match";
  if (matchCount === 3) return "3-match";
  return null;
}

export function calculatePrizes(
  prizePool: number,
  jackpotRollover: number,
  winners: { userId: string; matchType: "3-match" | "4-match" | "5-match" }[]
) {
  const totalPool = prizePool + jackpotRollover;
  const tierAmounts = {
    "5-match": totalPool * PRIZE_DISTRIBUTION["5-match"],
    "4-match": totalPool * PRIZE_DISTRIBUTION["4-match"],
    "3-match": totalPool * PRIZE_DISTRIBUTION["3-match"],
  };

  const tierCounts = { "5-match": 0, "4-match": 0, "3-match": 0 };
  winners.forEach((w) => tierCounts[w.matchType]++);

  let newRollover = 0;
  if (tierCounts["5-match"] === 0) {
    newRollover = tierAmounts["5-match"];
  }

  const results = winners.map((w) => ({
    userId: w.userId,
    matchType: w.matchType,
    prizeAmount: tierCounts[w.matchType] > 0
      ? Math.round((tierAmounts[w.matchType] / tierCounts[w.matchType]) * 100) / 100
      : 0,
  }));

  return { results, newRollover };
}

export function generateDrawNumbers(count: number = 5, min: number = 50, max: number = 130): number[] {
  const numbers = new Set<number>();
  while (numbers.size < count) {
    numbers.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return Array.from(numbers).sort((a, b) => a - b);
}
