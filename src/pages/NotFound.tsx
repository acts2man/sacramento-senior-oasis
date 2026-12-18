import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import SEO from "../components/SEO";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-100">
      <SEO
        title="Page not found"
        description="This page could not be found. Browse licensed assisted living and board & care homes across the Sacramento area."
        noindex
      />
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">404</h1>
        <p className="text-xl text-neutral-600 mb-4">Oops! Page not found</p>
        <a href="/" className="text-teal-700 hover:text-teal-800 underline">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
