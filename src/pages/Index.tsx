import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Heart, Target, Trophy, Users, ArrowRight, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Charity } from "@/lib/types";

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const steps = [
  { icon: Users, title: "Subscribe", desc: "Choose a plan that fits you. A portion of every subscription goes directly to charity." },
  { icon: Target, title: "Enter Your Scores", desc: "Log your latest 5 golf scores. These become your unique draw numbers." },
  { icon: Trophy, title: "Win Prizes", desc: "Every month, 5 numbers are drawn. Match them with your scores to win big." },
  { icon: Heart, title: "Support Charity", desc: "Your chosen percentage goes to the charity you care about most." },
];

const stats = [
  { label: "Raised for Charity", value: "£24,500+" },
  { label: "Active Members", value: "1,200+" },
  { label: "Monthly Prize Pool", value: "£5,000" },
  { label: "Charities Supported", value: "15+" },
];

export default function LandingPage() {
  const [charities, setCharities] = useState<Charity[]>([]);

  useEffect(() => {
    supabase.from("charities").select("*").eq("active", true).limit(4).then(({ data }) => {
      if (data) setCharities(data);
    });
  }, []);

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="container mx-auto px-4 relative">
          <motion.div
            className="max-w-3xl mx-auto text-center"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <Star className="h-4 w-4" /> Every round makes a difference
            </motion.div>
            <motion.h1 variants={fadeUp} className="font-display text-4xl md:text-6xl font-bold leading-tight mb-6">
              Play Golf. Win Prizes.{" "}
              <span className="text-gradient">Change Lives.</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Fairway Gives turns your golf scores into chances to win monthly prizes — while funding the charities that matter to you most.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup">
                <Button size="lg" className="gap-2 text-base">
                  Start Giving <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button size="lg" variant="outline" className="text-base">View Plans</Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border bg-card/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="font-display text-2xl md:text-3xl font-bold text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-3">How It Works</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">Four simple steps to making every round count.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {steps.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border-border/50 hover:border-primary/30 transition-colors">
                  <CardContent className="p-6">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <step.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-xs font-semibold text-primary mb-1">Step {i + 1}</div>
                    <h3 className="font-display text-lg font-semibold mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Charities */}
      {charities.length > 0 && (
        <section className="py-20 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-display text-3xl md:text-4xl font-bold mb-3">Featured Charities</h2>
              <p className="text-muted-foreground">Your subscription directly supports these incredible organizations.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {charities.map((charity) => (
                <Link key={charity.id} to={`/charities/${charity.id}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow overflow-hidden group">
                    <div className="aspect-video bg-muted overflow-hidden">
                      <img
                        src={charity.image_url || "/placeholder.svg"}
                        alt={charity.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-display font-semibold mb-1">{charity.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">{charity.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            <div className="text-center mt-8">
              <Link to="/charities">
                <Button variant="outline" className="gap-2">View All Charities <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">
              Ready to Make Every Round Count?
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Join thousands of golfers who are turning their passion into purpose. Subscribe today and start changing lives.
            </p>
            <Link to="/signup">
              <Button size="lg" className="gap-2 text-base">
                Join Fairway Gives <Heart className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
