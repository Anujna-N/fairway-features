import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";
import type { Score } from "@/lib/types";
import { fetchLatestScoresForUser, LATEST_SCORES_LIMIT } from "@/lib/scores";

export default function ScoresPage() {
  const { user } = useAuth();
  const [scores, setScores] = useState<Score[]>([]);
  const [score, setScore] = useState("");
  const [playedAt, setPlayedAt] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);

  const fetchScores = async () => {
    if (!user) return;
    setScores(await fetchLatestScoresForUser(user.id));
  };

  useEffect(() => {
    void fetchScores();
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const scoreNum = parseInt(score);
    if (isNaN(scoreNum) || scoreNum < 18 || scoreNum > 200) {
      toast({ title: "Invalid score", description: "Score must be between 18 and 200.", variant: "destructive" });
      return;
    }
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("scores").insert({ user_id: user.id, score: scoreNum, played_at: playedAt });
    setLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Score added!" });
      setScore("");
      fetchScores();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("scores").delete().eq("id", id);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else fetchScores();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl pb-20 md:pb-0">
        <div>
          <h1 className="font-display text-2xl font-bold">Your Golf Scores</h1>
          <p className="text-muted-foreground">
            Your latest {LATEST_SCORES_LIMIT} scores (by date played, newest first; ties broken by when the row was added) are your draw numbers.
            The database removes older rows when you exceed {LATEST_SCORES_LIMIT}.
          </p>
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Add New Score</CardTitle></CardHeader>
          <CardContent>
            {scores.length >= LATEST_SCORES_LIMIT && (
              <p className="text-sm text-muted-foreground mb-3 rounded-md border border-border bg-muted/40 px-3 py-2">
                You already have {LATEST_SCORES_LIMIT} scores. Adding another will drop the oldest by date played (then by added time).
              </p>
            )}
            <form onSubmit={handleAdd} className="flex gap-3 flex-col sm:flex-row">
              <div className="flex-1">
                <Label htmlFor="score">Score (18-200)</Label>
                <Input id="score" type="number" min={18} max={200} value={score} onChange={(e) => setScore(e.target.value)} placeholder="72" required />
              </div>
              <div className="flex-1">
                <Label htmlFor="date">Date Played</Label>
                <Input id="date" type="date" value={playedAt} onChange={(e) => setPlayedAt(e.target.value)} required />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={loading}>{loading ? "Adding..." : "Add Score"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Your draw numbers (newest → oldest)</CardTitle>
            <p className="text-sm text-muted-foreground font-normal">
              #1 is your most recently played round among the kept scores.
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: LATEST_SCORES_LIMIT }, (_, i) => {
                const s = scores[i];
                return (
                  <div
                    key={s?.id ?? `slot-${i}`}
                    className={`flex items-center justify-between p-4 rounded-lg border ${s ? "bg-secondary/50 border-transparent" : "border-dashed border-border bg-muted/20"}`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`h-12 w-12 shrink-0 rounded-full flex items-center justify-center font-display text-xl font-bold ${s ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                      >
                        {s ? s.score : "—"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {s ? `Draw #${i + 1}` : `Slot #${i + 1} (empty)`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {s ? new Date(s.played_at).toLocaleDateString() : "Add a score to fill this slot"}
                        </p>
                      </div>
                    </div>
                    {s ? (
                      <Button variant="ghost" size="icon" aria-label="Remove score" onClick={() => handleDelete(s.id)}>
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground w-10" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
