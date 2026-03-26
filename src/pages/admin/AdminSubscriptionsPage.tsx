import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Subscription } from "@/lib/types";

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  const fetchSubscriptions = async () => {
    const { data } = await supabase.from("subscriptions").select("*").order("created_at", { ascending: false });
    setSubscriptions(data ?? []);
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const markLapsed = async (id: string) => {
    const { error } = await supabase.from("subscriptions").update({ status: "lapsed" }).eq("id", id);
    if (error) {
      toast({ title: "Failed to update subscription", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Subscription marked as lapsed" });
    fetchSubscriptions();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">Subscription Management</h1>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">All Subscriptions ({subscriptions.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {subscriptions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No subscriptions yet.</p>
            ) : (
              subscriptions.map((sub) => (
                <div key={sub.id} className="flex flex-wrap items-center justify-between p-4 bg-secondary/50 rounded-lg gap-3">
                  <div>
                    <p className="font-medium capitalize">{sub.plan} plan</p>
                    <p className="text-xs text-muted-foreground">
                      User: {sub.user_id.substring(0, 8)}...
                      {" | "}
                      Renewal: {sub.renewal_date ? new Date(sub.renewal_date).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={sub.status === "active" ? "default" : "outline"}>{sub.status}</Badge>
                    {sub.status === "active" && (
                      <Button size="sm" variant="outline" onClick={() => markLapsed(sub.id)}>
                        Mark Lapsed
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
