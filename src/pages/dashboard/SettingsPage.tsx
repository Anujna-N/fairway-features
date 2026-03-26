import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Charity } from "@/lib/types";

export default function SettingsPage() {
  const { profile, user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [charityId, setCharityId] = useState("");
  const [charityPct, setCharityPct] = useState(10);
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setCharityId(profile.selected_charity_id ?? "");
      setCharityPct(profile.charity_percentage);
    }
  }, [profile]);

  useEffect(() => {
    supabase.from("charities").select("*").eq("active", true).then(({ data }) => setCharities(data ?? []));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("profiles").update({
      full_name: fullName,
      selected_charity_id: charityId || null,
      charity_percentage: charityPct,
    }).eq("user_id", user.id);
    setLoading(false);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Settings saved!" });
      refreshProfile();
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl pb-20 md:pb-0">
        <div>
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Update your profile and charity preferences.</p>
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Profile</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={profile?.email ?? ""} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Selected Charity</Label>
                <Select value={charityId} onValueChange={setCharityId}>
                  <SelectTrigger><SelectValue placeholder="Choose a charity..." /></SelectTrigger>
                  <SelectContent>
                    {charities.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Charity Contribution: {charityPct}%</Label>
                <Slider value={[charityPct]} onValueChange={([v]) => setCharityPct(v)} min={10} max={100} step={5} className="mt-2" />
              </div>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Changes"}</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
