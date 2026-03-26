import { Navbar } from "./Navbar";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, Heart, Dice5, Trophy, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/admin/charities", label: "Charities", icon: Heart },
  { href: "/admin/draws", label: "Draws", icon: Dice5 },
  { href: "/admin/winners", label: "Winners", icon: Trophy },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex min-h-0">
        <aside className="hidden md:flex w-60 shrink-0 border-r border-border bg-card/80 flex-col p-4 gap-1">
          <div className="px-3 py-2 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Admin Panel</span>
          </div>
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
    </div>
  );
}
