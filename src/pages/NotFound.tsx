import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Seo } from "@/components/seo/Seo";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4">
      <Seo title="Page Not Found" description="The page you were looking for could not be found." noindex nofollow />
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-6 text-xl text-muted-foreground">Sorry, we couldn&apos;t find that page.</p>
        <nav className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/demo" className="text-primary underline hover:text-primary/90">
            Explore the free demo
          </Link>
          <span className="hidden sm:inline text-muted-foreground">·</span>
          <Link to="/login" className="text-primary underline hover:text-primary/90">
            Sign in
          </Link>
        </nav>
      </div>
    </main>
  );
};

export default NotFound;
