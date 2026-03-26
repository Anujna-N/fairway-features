import { Heart } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-border bg-secondary/40 py-12 mt-auto">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold mb-3">
              <Heart className="h-5 w-5 text-primary fill-primary" />
              Fairway Gives
            </div>
            <p className="text-sm text-muted-foreground">Play golf. Win prizes. Change lives.</p>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-3">Platform</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <Link
                to="/pricing"
                className="block rounded-sm hover:text-foreground transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Pricing
              </Link>
              <Link
                to="/charities"
                className="block rounded-sm hover:text-foreground transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Charities
              </Link>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-3">Account</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <Link
                to="/login"
                className="block rounded-sm hover:text-foreground transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="block rounded-sm hover:text-foreground transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Sign Up
              </Link>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-3">Legal</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <span className="block">Privacy Policy</span>
              <span className="block">Terms of Service</span>
            </div>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Fairway Gives. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
