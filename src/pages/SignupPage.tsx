import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { Charity } from "@/lib/types";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [charityId, setCharityId] = useState("");
  const [charityPct, setCharityPct] = useState(10);
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from("charities")
      .select("id, name")
      .order("name", { ascending: true })
      .then(({ data, error }) => {
        if (error) {
          toast({
            title: "Failed to load charities",
            description: error.message,
            variant: "destructive",
          });
          setCharities([]);
          return;
        }

        setCharities((data as Charity[]) ?? []);
      });
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charityId) {
      toast({ title: "Please select a charity", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          selected_charity_id: charityId,
          charity_percentage: charityPct,
        },
      },
    });
    if (error) {
      toast({ title: "Signup failed", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    if (data.session) {
      setLoading(false);
      toast({ title: "Account created!", description: "Welcome to Fairway Gives." });
      navigate("/dashboard", { replace: true });
      return;
    }

    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);
    if (loginError || !loginData.session) {
      toast({ title: "Account created!", description: "Please log in to continue." });
      navigate("/login", { replace: true });
      return;
    }

    toast({ title: "Account created!", description: "Welcome to Fairway Gives." });
    navigate("/dashboard", { replace: true });
  };

  return (
    <PublicLayout>
      <section className="py-12 md:py-20 flex items-center justify-center px-4">
        <Card className="w-full max-w-md shadow-md border-border/70">
          <CardHeader className="text-center">
            <CardTitle className="font-display text-2xl">Join Fairway Gives</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Start making every round count</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Smith" required />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              </div>
              <div>
                <Label htmlFor="charity">Select Your Charity</Label>
                <select
                  id="charity"
                  name="charity"
                  value={charityId}
                  onChange={(e) => setCharityId(e.target.value)}
                  className="relative z-10 mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  required
                >
                  <option value="">
                    {charities.length === 0 ? "No charities available" : "Choose a charity..."}
                  </option>
                  {charities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Charity Contribution: {charityPct}%</Label>
                <Slider value={[charityPct]} onValueChange={([v]) => setCharityPct(v)} min={10} max={100} step={5} className="mt-2" />
                <p className="text-xs text-muted-foreground mt-1">Minimum 10% of your subscription goes to your chosen charity</p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account? <Link to="/login" className="text-primary hover:underline">Log in</Link>
            </p>
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
