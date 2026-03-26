import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Draw } from "@/lib/types";
import type { DrawMode } from "@/lib/draw-engine";
import {
  aggregateLatestFiveScoresByUser,
  pickDrawNumbers,
  findDrawMatchWinners,
  splitPrizesForWinners,
  type DrawScoreRow,
} from "@/lib/draw-engine";
import { LATEST_SCORES_LIMIT } from "@/lib/scores";

export default function AdminDrawsPage() {
  const [draws, setDraws] = useState<Draw[]>([]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [prizePool, setPrizePool] = useState("1000");
  const [mode, setMode] = useState<DrawMode>("random");
  const [runningId, setRunningId] = useState<string | null>(null);

  const fetchDraws = async () => {
    const { data, error } = await supabase.from("draws").select("*").order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Could not load draws", description: error.message, variant: "destructive" });
      return;
    }
    setDraws(data ?? []);
  };

  useEffect(() => {
    void fetchDraws();
  }, []);

  const createDraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const pool = parseFloat(prizePool);
    if (Number.isNaN(pool) || pool < 0) {
      toast({ title: "Invalid prize pool", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("draws").insert({
      month,
      year,
      prize_pool: pool,
      mode,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Draw created!" });
      void fetchDraws();
    }
  };

  const runDraw = async (draw: Draw) => {
    if (draw.status !== "pending") return;
    setRunningId(draw.id);

    const activeSubsRes = await supabase.from("subscriptions").select("user_id").eq("status", "active");
    if (activeSubsRes.error) {
      toast({ title: "Draw failed", description: activeSubsRes.error.message, variant: "destructive" });
      setRunningId(null);
      return;
    }

    const activeSubs = activeSubsRes.data ?? [];
    const userIds = activeSubs.map((s) => s.user_id);

    let latestByUser: Record<string, number[]> = {};
    if (userIds.length > 0) {
      const scoresRes = await supabase
        .from("scores")
        .select("user_id, score, played_at, created_at")
        .in("user_id", userIds);
      if (scoresRes.error) {
        toast({ title: "Draw failed", description: scoresRes.error.message, variant: "destructive" });
        setRunningId(null);
        return;
      }
      latestByUser = aggregateLatestFiveScoresByUser((scoresRes.data ?? []) as DrawScoreRow[]);
    }

    const drawMode = (draw.mode === "weighted" ? "weighted" : "random") as DrawMode;
    const drawNumbers = pickDrawNumbers(drawMode, latestByUser);

    const { error: drawUpdateError } = await supabase
      .from("draws")
      .update({ draw_numbers: drawNumbers, status: "completed" })
      .eq("id", draw.id);

    if (drawUpdateError) {
      toast({ title: "Failed to run draw", description: drawUpdateError.message, variant: "destructive" });
      setRunningId(null);
      return;
    }

    if (userIds.length === 0) {
      toast({
        title: "Draw completed",
        description: `Numbers: ${drawNumbers.join(", ")}. No active subscribers were eligible.`,
      });
      setRunningId(null);
      void fetchDraws();
      return;
    }

    const matchedWinners = findDrawMatchWinners(drawNumbers, latestByUser);
    const eligibleWithFive = Object.values(latestByUser).filter((s) => s.length >= LATEST_SCORES_LIMIT).length;

    const { results, newRollover } = splitPrizesForWinners(
      Number(draw.prize_pool),
      Number(draw.jackpot_rollover_amount),
      matchedWinners
    );

    if (results.length > 0) {
      const { error: winnersInsertError } = await supabase.from("winners").insert(
        results.map((r) => ({
          draw_id: draw.id,
          user_id: r.userId,
          match_type: r.matchType,
          prize_amount: r.prizeAmount,
        }))
      );
      if (winnersInsertError) {
        toast({ title: "Failed to save winners", description: winnersInsertError.message, variant: "destructive" });
      }
    }

    if (newRollover > 0) {
      const { data: nextPendingDraw } = await supabase
        .from("draws")
        .select("*")
        .eq("status", "pending")
        .neq("id", draw.id)
        .order("year", { ascending: true })
        .order("month", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (nextPendingDraw) {
        const { error: rollErr } = await supabase
          .from("draws")
          .update({
            jackpot_rollover_amount: Number(nextPendingDraw.jackpot_rollover_amount) + newRollover,
          })
          .eq("id", nextPendingDraw.id);
        if (rollErr) {
          toast({ title: "Rollover not saved", description: rollErr.message, variant: "destructive" });
        }
      } else {
        const nextMonth = draw.month === 12 ? 1 : draw.month + 1;
        const nextYear = draw.month === 12 ? draw.year + 1 : draw.year;
        const { error: insertErr } = await supabase.from("draws").insert({
          month: nextMonth,
          year: nextYear,
          mode: draw.mode,
          prize_pool: Number(draw.prize_pool),
          jackpot_rollover_amount: newRollover,
          status: "pending",
        });
        if (insertErr) {
          toast({ title: "Could not create next draw for rollover", description: insertErr.message, variant: "destructive" });
        }
      }
    }

    toast({
      title: "Draw complete",
      description: [
        `Numbers: ${drawNumbers.join(", ")} (${drawMode}).`,
        `${eligibleWithFive} subscriber(s) had ${LATEST_SCORES_LIMIT} scores.`,
        `${results.length} winner row(s).`,
        newRollover > 0 ? `£${newRollover.toFixed(2)} rolled over (no 5-match split).` : "",
      ]
        .filter(Boolean)
        .join(" "),
    });

    setRunningId(null);
    void fetchDraws();
  };

  const publishDraw = async (id: string) => {
    const { error } = await supabase.from("draws").update({ status: "published" }).eq("id", id);
    if (error) {
      toast({ title: "Publish failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Draw published!" });
    void fetchDraws();
  };

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Draw Management</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Run monthly draws: 5 numbers (random uniform 50–130, or weighted toward active subscribers’ latest scores).
            Only users with an active subscription and {LATEST_SCORES_LIMIT} scores are matched. Prizes: 40% / 35% / 25%
            by tier; if nobody hits 5-match, the 40% tier rolls into the next pending draw (or a new month is created).
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Create Draw</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createDraw} className="flex flex-wrap gap-3 items-end">
              <div>
                <Label>Month</Label>
                <Select value={String(month)} onValueChange={(v) => setMonth(parseInt(v, 10))}>
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthNames.map((m, i) => (
                      <SelectItem key={m} value={String(i + 1)}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Year</Label>
                <Input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value, 10) || year)}
                  className="w-24"
                />
              </div>
              <div>
                <Label>Prize Pool (£)</Label>
                <Input type="number" value={prizePool} onChange={(e) => setPrizePool(e.target.value)} className="w-28" />
              </div>
              <div>
                <Label>Mode</Label>
                <Select value={mode} onValueChange={(v) => setMode(v as DrawMode)}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="random">Random (50–130)</SelectItem>
                    <SelectItem value="weighted">Weighted (by scores)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit">Create</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">All Draws</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {draws.length === 0 ? (
              <p className="text-sm text-muted-foreground">No draws yet.</p>
            ) : (
              draws.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between p-4 bg-secondary/50 rounded-lg gap-3"
                >
                  <div>
                    <p className="font-semibold">
                      {monthNames[d.month - 1]} {d.year}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Pool: £{d.prize_pool} | Rollover in: £{d.jackpot_rollover_amount} | Mode: {d.mode}
                    </p>
                    {d.draw_numbers && d.draw_numbers.length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {d.draw_numbers.map((n, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {n}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        d.status === "published"
                          ? "bg-success text-success-foreground"
                          : d.status === "completed"
                            ? "bg-warning text-warning-foreground"
                            : "bg-muted text-muted-foreground"
                      }
                    >
                      {d.status}
                    </Badge>
                    {d.status === "pending" && (
                      <Button size="sm" disabled={runningId === d.id} onClick={() => void runDraw(d)}>
                        {runningId === d.id ? "Running…" : "Run Draw"}
                      </Button>
                    )}
                    {d.status === "completed" && (
                      <Button size="sm" variant="outline" onClick={() => void publishDraw(d.id)}>
                        Publish
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
