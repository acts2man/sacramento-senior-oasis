import { lazy, Suspense } from "react";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
import Communities from "./pages/Communities";
import BoardAndCareHomes from "./pages/BoardAndCareHomes";
import Guides from "./pages/Guides";
import Locations from "./pages/Locations";
import LocationDetail from "./pages/LocationDetail";
import About from "./pages/About";
import Contact from "./pages/Contact";
import MemoryCare from "./pages/MemoryCare";
import AssistedLiving from "./pages/AssistedLiving";
import CityListing from "./pages/CityListing";
import AssistedLivingVsMemoryCareGuide from "./pages/AssistedLivingVsMemoryCareGuide";
import WhatIsAnRcfeGuide from "./pages/WhatIsAnRcfeGuide";
import CheckLicenseGuide from "./pages/CheckLicenseGuide";
import BoardAndCareVsAssistedLivingGuide from "./pages/BoardAndCareVsAssistedLivingGuide";
import MediCalAndAssistedLivingGuide from "./pages/MediCalAndAssistedLivingGuide";
import NextSteps from "./pages/NextSteps";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "./contexts/AuthContext";

// Staff pages load on demand so visitors never download them.
const Login = lazy(() => import("./pages/admin/Login"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const Leads = lazy(() => import("./pages/admin/Leads"));
const ComingSoon = lazy(() => import("./pages/admin/ComingSoon"));

const queryClient = new QueryClient();

/**
 * /senior-living/:citySlug -> /assisted-living/:citySlug
 *
 * The canonical redirect is the 301 in public/_redirects; that is what search
 * engines see and what consolidates the ranking signal. This client-side route
 * is a safety net for the cases Netlify never sees:
 *
 *   - in-app <Link> navigation, which React Router handles without a request
 *   - `vite dev` and `vite preview`, which do not read _redirects
 *
 * Every internal link to /senior-living/ was removed in the same change, so
 * this should be unreachable in practice. It costs a few lines to guarantee a
 * stale link can never render a duplicate page.
 */
const SeniorLivingRedirect = () => {
  const { citySlug } = useParams<{ citySlug: string }>();
  return <Navigate to={`/assisted-living/${citySlug}`} replace />;
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/communities" element={<Communities />} />
              <Route path="/locations" element={<Locations />} />
              <Route path="/memory-care" element={<MemoryCare />} />
              <Route path="/assisted-living" element={<AssistedLiving />} />
              <Route path="/assisted-living/:citySlug" element={<CityListing mode="assisted_living" />} />
              <Route path="/assisted-living/:citySlug/page/:page" element={<CityListing mode="assisted_living" />} />
              <Route path="/senior-living/:citySlug" element={<SeniorLivingRedirect />} />
              <Route path="/board-and-care-homes" element={<BoardAndCareHomes />} />
              <Route path="/board-and-care-homes/:citySlug" element={<CityListing mode="board_and_care" />} />
              <Route path="/board-and-care-homes/:citySlug/page/:page" element={<CityListing mode="board_and_care" />} />
              <Route path="/guides" element={<Guides />} />
              <Route path="/guides/assisted-living-vs-memory-care" element={<AssistedLivingVsMemoryCareGuide />} />
              <Route path="/guides/what-is-an-rcfe" element={<WhatIsAnRcfeGuide />} />
              <Route path="/guides/check-assisted-living-license" element={<CheckLicenseGuide />} />
              <Route path="/guides/board-and-care-vs-assisted-living" element={<BoardAndCareVsAssistedLivingGuide />} />
              <Route path="/resources/medi-cal-and-assisted-living" element={<MediCalAndAssistedLivingGuide />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/next-steps/:leadId" element={<NextSteps />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="leads" element={<Leads />} />
                <Route path="communities" element={<ComingSoon title="Communities" />} />
                <Route path="communications" element={<ComingSoon title="Communications" />} />
                <Route path="analytics" element={<ComingSoon title="Analytics" />} />
                <Route path="settings" element={<ComingSoon title="Settings" />} />
              </Route>
              <Route path="/:id" element={<LocationDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
