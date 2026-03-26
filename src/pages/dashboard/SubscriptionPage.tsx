import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Subscription } from "@/lib/types";

export default function SubscriptionPage() {
  const { user } = useAuth();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setSub(data);
      setLoading(false);
    });
  }, [user]);

  // Mock subscribe flow (would integrate with Stripe in production)
  const handleSubscribe = async (plan: string) => {
    if (!user) return;
    setLoading(true);
    if (sub) {
      await supabase.from("subscriptions").update({
        plan,
        status: "active" as const,
        renewal_date: new Date(Date.now() + (plan === "annual" ? 365 : 30) * 86400000).toISOString(),
        stripe_customer_id: `cus_mock_${user.id.substring(0, 8)}`,
        stripe_subscription_id: `sub_mock_${Date.now()}`,
      }).eq("user_id", user.id);
    } else {
      await supabase.from("subscriptions").insert({
        user_id: user.id,
        plan,
        status: "active" as const,
        renewal_date: new Date(Date.now() + (plan === "annual" ? 365 : 30) * 86400000).toISOString(),
        stripe_customer_id: `cus_mock_${user.id.substring(0, 8)}`,
        stripe_subscription_id: `sub_mock_${Date.now()}`,
      });
    }
    const { data } = await supabase.from("subscriptions").select("*").eq("user_id", user.id).single();
    setSub(data);
    setLoading(false);
    toast({ title: "Subscription activated!", description: `You're now on the ${plan} plan. (Test mode)` });
  };

  const handleCancel = async () => {
    if (!user || !sub) return;
    await supabase.from("subscriptions").update({ status: "cancelled" as const }).eq("user_id", user.id);
    const { data } = await supabase.from("subscriptions").select("*").eq("user_id", user.id).single();
    setSub(data);
    toast({ title: "Subscription cancelled" });
  };

  const statusColor: Record<string, string> = {
    active: "bg-success text-success-foreground",
    inactive: "bg-muted text-muted-foreground",
    cancelled: "bg-destructive text-destructive-foreground",
    lapsed: "bg-warning text-warning-foreground",
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl pb-20 md:pb-0">
        <div>
          <h1 className="font-display text-2xl font-bold">Subscription</h1>
          <p className="text-muted-foreground">Manage your Fairway Gives membership.</p>
        </div>

        {sub && sub.status === "active" ? (
          <Card>
            <CardHeader><CardTitle className="font-display text-lg">Current Plan</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold capitalize">{sub.plan} Plan</p>
                  <p className="text-sm text-muted-foreground">
                    Renews {sub.renewal_date ? new Date(sub.renewal_date).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <Badge className={statusColor[sub.status]}>{sub.status}</Badge>
              </div>
              <div className="text-xs text-muted-foreground p-3 bg-secondary/50 rounded-lg">
                <strong>Note:</strong> This is running in test mode. In production, Stripe checkout would handle billing.
                {sub.stripe_subscription_id && <p className="mt-1">Subscription ID: {sub.stripe_subscription_id}</p>}
              </div>
              <Button variant="destructive" size="sm" onClick={handleCancel}>Cancel Subscription</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border">
              <CardContent className="p-6 text-center">
                <h3 className="font-display text-xl font-bold mb-2">Monthly</h3>
                <p className="font-display text-3xl font-bold mb-1">£9.99<span className="text-base font-normal text-muted-foreground">/mo</span></p>
                <p className="text-sm text-muted-foreground mb-4">Full access to all features</p>
                <Button onClick={() => handleSubscribe("monthly")} className="w-full">Subscribe Monthly</Button>
              </CardContent>
            </Card>
            <Card className="border-primary ring-1 ring-primary/20">
              <CardContent className="p-6 text-center">
                <Badge className="mb-2 bg-primary">Save 25%</Badge>
                <h3 className="font-display text-xl font-bold mb-2">Annual</h3>
                <p className="font-display text-3xl font-bold mb-1">£89.99<span className="text-base font-normal text-muted-foreground">/yr</span></p>
                <p className="text-sm text-muted-foreground mb-4">Best value + bonus draw</p>
                <Button onClick={() => handleSubscribe("annual")} className="w-full">Subscribe Annually</Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
