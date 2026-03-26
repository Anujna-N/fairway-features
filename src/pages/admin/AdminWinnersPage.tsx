import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Winner } from "@/lib/types";

type WinnerProofRow = {
  id: string;
  winner_id: string;
  file_url: string;
  notes: string | null;
  created_at: string;
};

export default function AdminWinnersPage() {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [proofsByWinner, setProofsByWinner] = useState<Record<string, WinnerProofRow[]>>({});

  const fetchWinners = async () => {
    const { data } = await supabase.from("winners").select("*").order("created_at", { ascending: false });
    const winnerRows = data ?? [];
    setWinners(winnerRows);

    if (winnerRows.length === 0) {
      setProofsByWinner({});
      return;
    }

    const winnerIds = winnerRows.map((w) => w.id);
    const { data: proofRows } = await supabase
      .from("winner_proofs")
      .select("*")
      .in("winner_id", winnerIds)
      .order("created_at", { ascending: false });

    const grouped: Record<string, WinnerProofRow[]> = {};
    (proofRows ?? []).forEach((proof) => {
      if (!grouped[proof.winner_id]) {
        grouped[proof.winner_id] = [];
      }
      grouped[proof.winner_id].push(proof);
    });
    setProofsByWinner(grouped);
  };

  useEffect(() => { fetchWinners(); }, []);

  const updateVerification = async (id: string, status: "approved" | "rejected") => {
    await supabase.from("winners").update({ verification_status: status as any }).eq("id", id);
    toast({ title: `Winner ${status}` });
    fetchWinners();
  };

  const updatePayout = async (id: string) => {
    await supabase.from("winners").update({ payout_status: "paid" as any }).eq("id", id);
    toast({ title: "Marked as paid" });
    fetchWinners();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">Winner Management</h1>
        <Card>
          <CardHeader><CardTitle className="text-lg">All Winners ({winners.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {winners.length === 0 ? <p className="text-sm text-muted-foreground">No winners yet. Run a draw first.</p> : winners.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between p-4 bg-secondary/50 rounded-lg gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{w.match_type}</Badge>
                    <span className="font-semibold">£{Number(w.prize_amount).toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">User: {w.user_id.substring(0, 8)}... | {new Date(w.created_at).toLocaleDateString()}</p>
                  <div className="mt-1">
                    {proofsByWinner[w.id]?.length ? (
                      <div className="flex flex-wrap gap-2">
                        {proofsByWinner[w.id].map((proof) => {
                          return (
                            <span key={proof.id} className="text-xs text-muted-foreground">
                              {proof.file_url.startsWith("placeholder://") ? "proof placeholder" : `proof: ${proof.file_url}`}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">No proof uploaded</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={w.verification_status === "approved" ? "bg-success text-success-foreground" : w.verification_status === "rejected" ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground"}>
                    {w.verification_status}
                  </Badge>
                  <Badge variant="outline">{w.payout_status}</Badge>
                  {w.verification_status === "pending" && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => updateVerification(w.id, "approved")}>Approve</Button>
                      <Button size="sm" variant="ghost" onClick={() => updateVerification(w.id, "rejected")}>Reject</Button>
                    </>
                  )}
                  {w.verification_status === "approved" && w.payout_status === "pending" && (
                    <Button size="sm" onClick={() => updatePayout(w.id)}>Mark Paid</Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
