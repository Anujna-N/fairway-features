import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-background to-secondary/30 px-4">
      <div className="text-center max-w-md">
        <p className="font-display text-8xl font-bold text-primary/90 leading-none mb-2">404</p>
        <h1 className="font-display text-2xl font-semibold mb-2">Page not found</h1>
        <p className="mb-6 text-muted-foreground">That route does not exist or may have moved.</p>
        <Button asChild>
          <Link to="/">Return home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
