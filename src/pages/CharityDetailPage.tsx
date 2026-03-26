import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ExternalLink, ArrowLeft } from "lucide-react";
import type { Charity } from "@/lib/types";

export default function CharityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [charity, setCharity] = useState<Charity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    supabase.from("charities").select("*").eq("id", id).single().then(({ data }) => {
      setCharity(data);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <PublicLayout><div className="flex items-center justify-center py-32"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div></PublicLayout>;
  if (!charity) return <PublicLayout><div className="text-center py-32"><h2 className="font-display text-2xl mb-4">Charity not found</h2><Link to="/charities"><Button variant="outline">Back to Charities</Button></Link></div></PublicLayout>;

  return (
    <PublicLayout>
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <Link to="/charities" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to Charities
          </Link>
          <Card className="overflow-hidden">
            <div className="aspect-video bg-muted">
              <img src={charity.image_url || "/placeholder.svg"} alt={charity.name} className="w-full h-full object-cover" />
            </div>
            <CardContent className="p-6 md:p-8">
              <h1 className="font-display text-3xl font-bold mb-4">{charity.name}</h1>
              <p className="text-muted-foreground mb-6 text-lg leading-relaxed">{charity.description}</p>
              <div className="flex flex-wrap gap-3">
                {charity.website && (
                  <a href={charity.website} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="gap-2"><ExternalLink className="h-4 w-4" /> Visit Website</Button>
                  </a>
                )}
                <Link to="/signup"><Button className="gap-2">Support This Charity</Button></Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
}
