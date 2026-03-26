import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Target, CreditCard, Heart, Trophy } from "lucide-react";
import type { Subscription, Score, Winner, Charity } from "@/lib/types";
import { fetchLatestScoresForUser, LATEST_SCORES_LIMIT } from "@/lib/scores";

export default function DashboardPage() {
  const { profile, user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [scores, setScores] = useState<Score[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [charity, setCharity] = useState<Charity | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => setSubscription(data));
    void fetchLatestScoresForUser(user.id).then(setScores);
    supabase.from("winners").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data }) => setWinners(data ?? []));
  }, [user]);

  useEffect(() => {
    if (profile?.selected_charity_id) {
      supabase.from("charities").select("*").eq("id", profile.selected_charity_id).single().then(({ data }) => setCharity(data));
    }
  }, [profile]);

  const statusColor: Record<string, string> = {
    active: "bg-success text-success-foreground",
    inactive: "bg-muted text-muted-foreground",
    lapsed: "bg-warning text-warning-foreground",
    cancelled: "bg-destructive text-destructive-foreground",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl pb-20 md:pb-0">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold">
            Welcome back{profile?.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="text-muted-foreground">Here's your Fairway Gives overview.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <CreditCard className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Subscription</p>
                <Badge className={statusColor[subscription?.status ?? "inactive"]}>{subscription?.status ?? "inactive"}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Heart className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Charity</p>
                <p className="text-sm font-medium truncate">{charity?.name ?? "Not selected"}</p>
                <p className="text-xs text-muted-foreground">{profile?.charity_percentage ?? 10}% contribution</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Scores</p>
                <p className="text-sm font-medium">
                  {scores.length}/{LATEST_SCORES_LIMIT} draw numbers
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Trophy className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Winnings</p>
                <p className="text-sm font-medium">£{winners.reduce((s, w) => s + Number(w.prize_amount), 0).toFixed(2)}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Latest Scores */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-display text-lg">Latest {LATEST_SCORES_LIMIT} (newest first)</CardTitle>
            <Link to="/dashboard/scores"><Button variant="outline" size="sm">Manage Scores</Button></Link>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Ordered by date played (newest = #1), then by time added. Only these {LATEST_SCORES_LIMIT} count toward the draw.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {Array.from({ length: LATEST_SCORES_LIMIT }, (_, i) => {
                const s = scores[i];
                return (
                  <div
                    key={s?.id ?? `empty-${i}`}
                    className={`text-center p-3 rounded-lg border ${s ? "bg-secondary border-transparent" : "border-dashed border-border bg-muted/30"}`}
                  >
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">#{i + 1}</div>
                    {s ? (
                      <>
                        <div className="font-display text-2xl font-bold text-primary">{s.score}</div>
                        <div className="text-xs text-muted-foreground">{new Date(s.played_at).toLocaleDateString()}</div>
                      </>
                    ) : (
                      <div className="text-sm text-muted-foreground py-2">—</div>
                    )}
                  </div>
                );
              })}
            </div>
            {scores.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No scores yet. Add scores from the Scores page.</p>
            )}
          </CardContent>
        </Card>

        {/* Winnings History */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-display text-lg">Recent Winnings</CardTitle>
            <Link to="/dashboard/winnings"><Button variant="outline" size="sm">View All</Button></Link>
          </CardHeader>
          <CardContent>
            {winners.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No winnings yet. Keep playing!</p>
            ) : (
              <div className="space-y-2">
                {winners.slice(0, 3).map((w) => (
                  <div key={w.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                    <div>
                      <Badge variant="outline">{w.match_type}</Badge>
                      <span className="text-xs text-muted-foreground ml-2">{new Date(w.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">£{Number(w.prize_amount).toFixed(2)}</span>
                      <Badge className={w.verification_status === "approved" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}>
                        {w.verification_status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
