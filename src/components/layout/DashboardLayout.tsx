import { Navbar } from "./Navbar";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Target, CreditCard, Trophy, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/scores", label: "Scores", icon: Target },
  { href: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
  { href: "/dashboard/winnings", label: "Winnings", icon: Trophy },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex min-h-0">
        <aside className="hidden md:flex w-60 shrink-0 border-r border-border bg-card/80 flex-col p-4 gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                pathname === item.href
                  ? "bg-primary/10 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </aside>
        <main className="flex-1 min-h-0 p-4 md:p-8 overflow-auto bg-gradient-to-b from-background to-secondary/15">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur-md border-t border-border flex z-50 shadow-[0_-8px_30px_-12px_hsl(220_25%_10%/0.08)] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        aria-label="Dashboard navigation"
      >
        {navItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              "flex-1 flex flex-col items-center py-2.5 text-xs min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              pathname === item.href ? "text-primary font-medium" : "text-muted-foreground"
            )}
          >
            <item.icon className="h-5 w-5 mb-0.5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
