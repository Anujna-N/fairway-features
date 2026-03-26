import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/types";

type UserRoleRow = {
  user_id: string;
  role: "admin" | "user";
};

type SubscriptionRow = {
  user_id: string;
  status: "active" | "inactive" | "lapsed" | "cancelled";
};

export default function AdminUsersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, string[]>>({});
  const [subscriptionByUser, setSubscriptionByUser] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("subscriptions").select("user_id, status"),
    ]).then(([profileRes, rolesRes, subRes]) => {
      const profileRows = profileRes.data ?? [];
      setProfiles(profileRows);

      const groupedRoles: Record<string, string[]> = {};
      (rolesRes.data as UserRoleRow[] | null)?.forEach((roleRow) => {
        if (!groupedRoles[roleRow.user_id]) {
          groupedRoles[roleRow.user_id] = [];
        }
        groupedRoles[roleRow.user_id].push(roleRow.role);
      });
      setRolesByUser(groupedRoles);

      const groupedSubs: Record<string, string> = {};
      (subRes.data as SubscriptionRow[] | null)?.forEach((subRow) => {
        groupedSubs[subRow.user_id] = subRow.status;
      });
      setSubscriptionByUser(groupedSubs);
    });
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">User Management</h1>
        <Card>
          <CardHeader><CardTitle className="text-lg">All Users ({profiles.length})</CardTitle></CardHeader>
          <CardContent>
            {profiles.length === 0 ? <p className="text-muted-foreground text-sm">No users yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b"><th className="text-left p-2">Name</th><th className="text-left p-2">Email</th><th className="text-left p-2">Role</th><th className="text-left p-2">Subscription</th><th className="text-left p-2">Charity %</th><th className="text-left p-2">Joined</th></tr></thead>
                  <tbody>
                    {profiles.map((p) => (
                      <tr key={p.id} className="border-b border-border/50">
                        <td className="p-2 font-medium">{p.full_name || "—"}</td>
                        <td className="p-2 text-muted-foreground">{p.email}</td>
                        <td className="p-2">
                          <Badge variant={rolesByUser[p.user_id]?.includes("admin") ? "default" : "outline"}>
                            {rolesByUser[p.user_id]?.includes("admin") ? "admin" : "user"}
                          </Badge>
                        </td>
                        <td className="p-2">
                          <Badge variant={subscriptionByUser[p.user_id] === "active" ? "default" : "outline"}>
                            {subscriptionByUser[p.user_id] ?? "none"}
                          </Badge>
                        </td>
                        <td className="p-2"><Badge variant="outline">{p.charity_percentage}%</Badge></td>
                        <td className="p-2 text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
