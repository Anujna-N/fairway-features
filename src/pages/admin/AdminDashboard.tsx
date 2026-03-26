import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, Heart, CreditCard, Trophy } from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, charities: 0, subscribers: 0, prizePool: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("charities").select("id", { count: "exact", head: true }),
      supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("draws").select("prize_pool").eq("status", "pending").limit(1).single(),
    ]).then(([p, c, s, d]) => {
      setStats({ users: p.count ?? 0, charities: c.count ?? 0, subscribers: s.count ?? 0, prizePool: d.data?.prize_pool ?? 1000 });
    });
  }, []);

  const cards = [
    { label: "Total Users", value: stats.users, icon: Users },
    { label: "Active Subscribers", value: stats.subscribers, icon: CreditCard },
    { label: "Charities", value: stats.charities, icon: Heart },
    { label: "Prize Pool", value: `£${stats.prizePool}`, icon: Trophy },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">Admin Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => (
            <Card key={c.label}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center"><c.icon className="h-6 w-6 text-primary" /></div>
                <div><p className="text-xs text-muted-foreground">{c.label}</p><p className="font-display text-2xl font-bold">{c.value}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Use the sidebar to manage users, charities, draws, and winners.</p>
      </div>
    </AdminLayout>
  );
}
