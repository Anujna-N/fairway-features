import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import type { Charity } from "@/lib/types";

export default function CharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("charities").select("*").eq("active", true).then(({ data }) => {
      setCharities(data ?? []);
      setLoading(false);
    });
  }, []);

  return (
    <PublicLayout>
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">Our Charities</h1>
            <p className="text-lg text-muted-foreground max-w-lg mx-auto">
              Choose the cause that matters most to you. Your subscription directly supports these organizations.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <div className="aspect-video bg-muted" />
                  <CardContent className="p-6"><div className="h-4 bg-muted rounded w-3/4 mb-2" /><div className="h-3 bg-muted rounded w-full" /></CardContent>
                </Card>
              ))}
            </div>
          ) : charities.length === 0 ? (
            <p className="text-center text-muted-foreground">No charities available yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {charities.map((charity) => (
                <Link key={charity.id} to={`/charities/${charity.id}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow overflow-hidden group">
                    <div className="aspect-video bg-muted overflow-hidden">
                      <img src={charity.image_url || "/placeholder.svg"} alt={charity.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    </div>
                    <CardContent className="p-6">
                      <h3 className="font-display text-lg font-semibold mb-2">{charity.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">{charity.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
