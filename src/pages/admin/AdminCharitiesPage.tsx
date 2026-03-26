import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import type { Charity } from "@/lib/types";

export default function AdminCharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const fetch = async () => {
    const { data } = await supabase.from("charities").select("*").order("created_at", { ascending: false });
    setCharities(data ?? []);
  };

  useEffect(() => { fetch(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("charities").insert({ name, description, website, image_url: imageUrl });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else { toast({ title: "Charity added!" }); setName(""); setDescription(""); setWebsite(""); setImageUrl(""); fetch(); }
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from("charities").update({ active: !active }).eq("id", id);
    fetch();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">Charity Management</h1>
        <Card>
          <CardHeader><CardTitle className="text-lg">Add Charity</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><Label>Website</Label><Input value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
              </div>
              <div><Label>Image URL</Label><Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} /></div>
              <div><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
              <Button type="submit">Add Charity</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-lg">All Charities ({charities.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {charities.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                <div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground truncate max-w-md">{c.description}</p></div>
                <div className="flex items-center gap-2">
                  <Badge variant={c.active ? "default" : "outline"}>{c.active ? "Active" : "Inactive"}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(c.id, c.active)}>{c.active ? "Deactivate" : "Activate"}</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
